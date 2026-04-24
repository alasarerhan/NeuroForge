package core

import (
	"bufio"
	"context"
	"errors"
	"fmt"
	"net"
	"os"
	"os/exec"
	"path/filepath"
	"runtime"
	"sort"
	"strings"
	"sync"
	"time"
)

type Blocker interface {
	Apply(ctx context.Context, rules []Rule, mode BlockMode, exceptions map[string]struct{}, limitDenied map[string]struct{}) error
	Clear(ctx context.Context) error
	EnforceApps(ctx context.Context, rules []Rule, mode BlockMode, exceptions map[string]struct{}, limitDenied map[string]struct{}, bus *EventBus)
}

type PlatformBlocker struct {
	mu                 sync.Mutex
	hostsPath          string
	backupPath         string
	pfRulesPath        string
	macDomainsPath     string
	macIPsPath         string
	macTokenPath       string
	macLastSignature   string
	hostsMarkerStart   string
	hostsMarkerEnd     string
	hostsChangesActive bool
}

func NewPlatformBlocker(dataRoot string) *PlatformBlocker {
	return newBlocker(dataRoot, platformHostsPath(dataRoot))
}

func NewTestBlocker(dataRoot string) *PlatformBlocker {
	hosts := filepath.Join(os.Getenv("SystemRoot"), "System32", "drivers", "etc", "hosts")
	if runtime.GOOS != "windows" || os.Getenv("SystemRoot") == "" {
		hosts = filepath.Join(dataRoot, "hosts.test")
		_ = os.WriteFile(hosts, []byte(""), 0o644)
	}
	return newBlocker(dataRoot, hosts)
}

func newBlocker(dataRoot string, hosts string) *PlatformBlocker {
	return &PlatformBlocker{
		hostsPath:        hosts,
		backupPath:       filepath.Join(dataRoot, "hosts.backup"),
		pfRulesPath:      filepath.Join(dataRoot, "neuroforge.pf.conf"),
		macDomainsPath:   filepath.Join(dataRoot, "neuroforge.domains"),
		macIPsPath:       filepath.Join(dataRoot, "neuroforge.blocked-ips"),
		macTokenPath:     filepath.Join(dataRoot, "neuroforge-block-active"),
		hostsMarkerStart: "# neuroforge:start",
		hostsMarkerEnd:   "# neuroforge:end",
	}
}

func platformHostsPath(dataRoot string) string {
	switch runtime.GOOS {
	case "windows":
		if root := os.Getenv("SystemRoot"); root != "" {
			return filepath.Join(root, "System32", "drivers", "etc", "hosts")
		}
	case "darwin", "linux":
		return "/etc/hosts"
	}
	hosts := filepath.Join(dataRoot, "hosts.test")
	_ = os.WriteFile(hosts, []byte(""), 0o644)
	return hosts
}

func (b *PlatformBlocker) Apply(ctx context.Context, rules []Rule, mode BlockMode, exceptions map[string]struct{}, limitDenied map[string]struct{}) error {
	b.mu.Lock()
	defer b.mu.Unlock()

	domains := b.resolveWebDenyDomains(rules, mode, exceptions, limitDenied)
	if len(domains) == 0 {
		if runtime.GOOS == "darwin" && b.hostsPath == "/etc/hosts" {
			return b.clearMacSystemRulesLocked(ctx)
		}
		if err := b.clearHostsEntriesLocked(ctx); err != nil {
			return err
		}
		return b.clearFirewallRules(ctx)
	}

	firewallIPs := resolveFirewallIPs(ctx, domains)
	if runtime.GOOS == "darwin" && b.hostsPath == "/etc/hosts" {
		return b.applyMacSystemRulesLocked(ctx, domains, firewallIPs)
	}
	if err := b.applyHostsEntriesLocked(ctx, domains); err != nil {
		return err
	}
	if err := b.applyFirewallRules(ctx, domains, firewallIPs); err != nil {
		// hosts-level enforcement still works if firewall updates fail.
		return err
	}
	return nil
}

func (b *PlatformBlocker) resolveWebDenyDomains(rules []Rule, mode BlockMode, exceptions map[string]struct{}, limitDenied map[string]struct{}) []string {
	deny := map[string]struct{}{}
	allow := map[string]struct{}{}
	for _, rule := range rules {
		if !rule.Enabled || rule.Type != RuleTypeWeb {
			continue
		}
		d := NormalizeWebRuleValue(rule.Value)
		if d == "" {
			continue
		}
		if mode == BlockModeBlacklist {
			addWebDeny(deny, d)
		} else {
			addWebDeny(allow, d)
		}
	}

	if mode == BlockModeWhitelist {
		for _, d := range knownDistractingDomains() {
			for _, candidate := range expandWebDenyDomains(d) {
				if _, ok := allow[candidate]; !ok {
					deny[candidate] = struct{}{}
				}
			}
		}
	}

	for key := range limitDenied {
		parts := strings.SplitN(key, "|", 2)
		if len(parts) != 2 {
			continue
		}
		if TargetType(parts[0]) == TargetTypeWeb || TargetType(parts[0]) == TargetTypeAny {
			if parts[1] == "" {
				for _, d := range knownDistractingDomains() {
					addWebDeny(deny, d)
				}
			} else {
				addWebDeny(deny, NormalizeWebRuleValue(parts[1]))
			}
		}
	}

	for key := range exceptions {
		parts := strings.SplitN(key, "|", 2)
		if len(parts) != 2 {
			continue
		}
		typePart := TargetType(parts[0])
		target := NormalizeWebRuleValue(parts[1])
		if typePart == TargetTypeWeb {
			for _, candidate := range expandWebDenyDomains(target) {
				delete(deny, candidate)
			}
		}
		if typePart == TargetTypeAny {
			for k := range deny {
				delete(deny, k)
			}
		}
	}

	result := make([]string, 0, len(deny))
	for d := range deny {
		if d != "" {
			result = append(result, d)
		}
	}
	sort.Strings(result)
	return result
}

func (b *PlatformBlocker) applyHostsEntriesLocked(ctx context.Context, domains []string) error {
	original, err := os.ReadFile(b.hostsPath)
	if err != nil {
		return err
	}
	if !b.hostsChangesActive {
		_ = os.WriteFile(b.backupPath, original, 0o644)
	}
	cleaned := b.stripManagedEntries(string(original))
	var builder strings.Builder
	builder.WriteString(cleaned)
	if !strings.HasSuffix(cleaned, "\n") {
		builder.WriteString("\n")
	}
	builder.WriteString(b.hostsMarkerStart + "\n")
	for _, d := range domains {
		for _, host := range hostEntryVariants(d) {
			builder.WriteString("127.0.0.1 " + host + "\n")
			builder.WriteString("::1 " + host + "\n")
		}
	}
	builder.WriteString(b.hostsMarkerEnd + "\n")
	if err := writeHostsFile(ctx, b.hostsPath, []byte(builder.String())); err != nil {
		return err
	}
	b.hostsChangesActive = true
	flushDNSCache(ctx)
	return nil
}

func (b *PlatformBlocker) applyFirewallRules(ctx context.Context, domains []string, ips []string) error {
	if runtime.GOOS != "windows" && runtime.GOOS != "darwin" {
		return nil
	}
	if runtime.GOOS == "darwin" && b.hostsPath != "/etc/hosts" {
		return nil
	}
	if err := b.clearFirewallRules(ctx); err != nil {
		return err
	}
	if len(ips) == 0 {
		return nil
	}
	if runtime.GOOS == "darwin" {
		return b.applyMacPFRules(ctx, ips)
	}
	for _, domain := range domains {
		domainIPs, err := resolveDomainIPs(ctx, domain)
		if err != nil || len(domainIPs) == 0 {
			continue
		}
		name := "NeuroForgeWebBlock-" + sanitizeRuleName(domain)
		args := []string{"advfirewall", "firewall", "add", "rule", fmt.Sprintf("name=%s", name), "dir=out", "action=block", fmt.Sprintf("remoteip=%s", strings.Join(domainIPs, ",")), "enable=yes"}
		_ = exec.CommandContext(ctx, "netsh", args...).Run()
	}
	return nil
}

func (b *PlatformBlocker) clearFirewallRules(ctx context.Context) error {
	if runtime.GOOS != "windows" && runtime.GOOS != "darwin" {
		return nil
	}
	if runtime.GOOS == "darwin" {
		return nil
	}
	_ = exec.CommandContext(ctx, "netsh", "advfirewall", "firewall", "delete", "rule", "name=NeuroForgeWebBlock-").Run()
	return nil
}

func (b *PlatformBlocker) Clear(ctx context.Context) error {
	b.mu.Lock()
	defer b.mu.Unlock()
	if runtime.GOOS == "darwin" && b.hostsPath == "/etc/hosts" {
		return b.clearMacSystemRulesLocked(ctx)
	}
	if err := b.clearHostsEntriesLocked(ctx); err != nil {
		return err
	}
	return b.clearFirewallRules(ctx)
}

func (b *PlatformBlocker) applyMacSystemRulesLocked(ctx context.Context, domains []string, ips []string) error {
	signature := strings.Join(domains, "\n") + "\n---\n" + strings.Join(ips, "\n")
	if signature == b.macLastSignature {
		if _, err := os.Stat(b.macTokenPath); err == nil {
			return nil
		}
	}

	current, err := os.ReadFile(b.hostsPath)
	if err != nil {
		return err
	}
	cleaned := b.stripManagedEntries(string(current))
	if !b.hostsChangesActive {
		if err := os.WriteFile(b.backupPath, []byte(cleaned), 0o644); err != nil {
			return err
		}
	}

	var hosts strings.Builder
	hosts.WriteString(strings.TrimRight(cleaned, "\n"))
	if hosts.Len() > 0 {
		hosts.WriteString("\n\n")
	}
	hosts.WriteString(b.hostsMarkerStart + "\n")
	for _, d := range domains {
		for _, host := range hostEntryVariants(d) {
			hosts.WriteString("127.0.0.1 " + host + "\n")
			hosts.WriteString("::1 " + host + "\n")
		}
	}
	hosts.WriteString(b.hostsMarkerEnd + "\n")

	var pf strings.Builder
	pf.WriteString("table <neuroforge_block> persist\n")
	pf.WriteString("block drop out quick proto { tcp udp } to <neuroforge_block>\n")
	pf.WriteString("block drop in quick proto { tcp udp } from <neuroforge_block>\n")
	if err := os.WriteFile(b.pfRulesPath, []byte(pf.String()), 0o600); err != nil {
		return err
	}
	if err := os.WriteFile(b.macDomainsPath, []byte(strings.Join(domains, "\n")+"\n"), 0o644); err != nil {
		return err
	}
	if err := os.WriteFile(b.macIPsPath, []byte(strings.Join(ips, "\n")+"\n"), 0o644); err != nil {
		return err
	}

	hostsTmp, err := writeTempFile("neuroforge-hosts-*", []byte(hosts.String()), 0o644)
	if err != nil {
		return err
	}
	defer os.Remove(hostsTmp)
	if err := os.WriteFile(b.macTokenPath, []byte(signature), 0o644); err != nil {
		return err
	}

	script := b.macApplyAndWatchScript(hostsTmp)
	if err := runMacAdminShell(ctx, script); err != nil {
		_ = os.Remove(b.macTokenPath)
		return fmt.Errorf("administrator consent required to start system blocking: %w", err)
	}
	b.hostsChangesActive = true
	b.macLastSignature = signature
	flushDNSCache(ctx)
	return nil
}

func (b *PlatformBlocker) clearMacSystemRulesLocked(ctx context.Context) error {
	_ = os.Remove(b.macTokenPath)
	b.hostsChangesActive = false
	b.macLastSignature = ""
	flushDNSCache(ctx)
	return nil
}

func (b *PlatformBlocker) clearHostsEntriesLocked(ctx context.Context) error {
	if !b.hostsChangesActive {
		current, err := os.ReadFile(b.hostsPath)
		if err != nil {
			return nil
		}
		cleaned := b.stripManagedEntries(string(current))
		if cleaned != string(current) {
			if err := writeHostsFile(ctx, b.hostsPath, []byte(cleaned)); err != nil {
				return err
			}
		}
		return nil
	}
	backup, err := os.ReadFile(b.backupPath)
	if err == nil {
		if writeErr := writeHostsFile(ctx, b.hostsPath, backup); writeErr != nil {
			return writeErr
		}
	} else {
		current, readErr := os.ReadFile(b.hostsPath)
		if readErr != nil {
			return readErr
		}
		cleaned := b.stripManagedEntries(string(current))
		if err := writeHostsFile(ctx, b.hostsPath, []byte(cleaned)); err != nil {
			return err
		}
	}
	b.hostsChangesActive = false
	flushDNSCache(ctx)
	return nil
}

func (b *PlatformBlocker) EnforceApps(ctx context.Context, rules []Rule, mode BlockMode, exceptions map[string]struct{}, limitDenied map[string]struct{}, bus *EventBus) {
	allow := map[string]struct{}{}
	deny := map[string]struct{}{}
	for _, r := range rules {
		if !r.Enabled || r.Type != RuleTypeApp {
			continue
		}
		app := NormalizeRuleValue(r.Value)
		if app == "" {
			continue
		}
		if mode == BlockModeWhitelist {
			allow[app] = struct{}{}
		} else {
			deny[app] = struct{}{}
		}
	}

	if mode == BlockModeWhitelist {
		for app := range appWhitelistDenyCandidates(allow, cachedInstalledApps(), knownDistractingApps()) {
			deny[app] = struct{}{}
		}
	}

	for key := range limitDenied {
		parts := strings.SplitN(key, "|", 2)
		if len(parts) != 2 {
			continue
		}
		typePart := TargetType(parts[0])
		app := NormalizeRuleValue(parts[1])
		if typePart == TargetTypeApp {
			if app != "" {
				deny[app] = struct{}{}
			}
		}
		if typePart == TargetTypeAny {
			for _, candidate := range knownDistractingApps() {
				deny[candidate] = struct{}{}
			}
		}
	}

	for key := range exceptions {
		parts := strings.SplitN(key, "|", 2)
		if len(parts) != 2 {
			continue
		}
		typePart := TargetType(parts[0])
		app := NormalizeRuleValue(parts[1])
		if typePart == TargetTypeApp {
			delete(deny, app)
		}
		if typePart == TargetTypeAny {
			for k := range deny {
				delete(deny, k)
			}
		}
	}

	for app := range deny {
		if err := killApp(ctx, app); err == nil {
			bus.Publish("blocker:hit", map[string]any{"type": "app", "value": app, "at": time.Now().UTC()})
		}
	}
}

func (b *PlatformBlocker) stripManagedEntries(content string) string {
	scanner := bufio.NewScanner(strings.NewReader(content))
	lines := []string{}
	inside := false
	for scanner.Scan() {
		line := scanner.Text()
		trim := strings.TrimSpace(line)
		if trim == b.hostsMarkerStart {
			inside = true
			continue
		}
		if trim == b.hostsMarkerEnd {
			inside = false
			continue
		}
		if !inside {
			lines = append(lines, line)
		}
	}
	return strings.Join(lines, "\n") + "\n"
}

func killApp(ctx context.Context, exe string) error {
	exe = strings.TrimSpace(exe)
	if exe == "" {
		return errors.New("empty executable")
	}
	if runtime.GOOS == "windows" {
		if filepath.Ext(exe) == "" {
			exe += ".exe"
		}
		cmd := exec.CommandContext(ctx, "taskkill", "/IM", exe, "/F")
		if err := cmd.Run(); err != nil {
			return fmt.Errorf("taskkill %s failed: %w", exe, err)
		}
		return nil
	}
	if runtime.GOOS == "darwin" {
		name := normalizeMacAppName(exe)
		if err := exec.CommandContext(ctx, "pkill", "-ix", name).Run(); err != nil {
			return fmt.Errorf("pkill %s failed: %w", name, err)
		}
		return nil
	}
	return errors.New("app enforcement is unsupported on this platform")
}

func writeHostsFile(ctx context.Context, path string, content []byte) error {
	if err := os.WriteFile(path, content, 0o644); err != nil {
		if runtime.GOOS == "darwin" && path == "/etc/hosts" && os.IsPermission(err) {
			return writeHostsFileWithMacConsent(ctx, path, content)
		}
		return err
	}
	return nil
}

func writeTempFile(pattern string, content []byte, perm os.FileMode) (string, error) {
	tmp, err := os.CreateTemp("", pattern)
	if err != nil {
		return "", err
	}
	path := tmp.Name()
	if _, err := tmp.Write(content); err != nil {
		_ = tmp.Close()
		_ = os.Remove(path)
		return "", err
	}
	if err := tmp.Close(); err != nil {
		_ = os.Remove(path)
		return "", err
	}
	if err := os.Chmod(path, perm); err != nil {
		_ = os.Remove(path)
		return "", err
	}
	return path, nil
}

func writeHostsFileWithMacConsent(ctx context.Context, path string, content []byte) error {
	tmp, err := os.CreateTemp("", "neuroforge-hosts-*")
	if err != nil {
		return err
	}
	tmpPath := tmp.Name()
	defer os.Remove(tmpPath)
	if _, err := tmp.Write(content); err != nil {
		_ = tmp.Close()
		return err
	}
	if err := tmp.Close(); err != nil {
		return err
	}
	script := fmt.Sprintf(
		"cat %s > %s",
		shellQuote(tmpPath),
		shellQuote(path),
	)
	if err := runMacAdminShell(ctx, script); err != nil {
		return fmt.Errorf("administrator consent required to update %s: %w", path, err)
	}
	return nil
}

func (b *PlatformBlocker) macApplyAndWatchScript(hostsTmp string) string {
	return fmt.Sprintf(`set -e
cat %s > /etc/hosts
pfctl -a com.apple/neuroforge -f %s
pfctl -E >/dev/null 2>&1 || true
update_neuroforge_table() {
  tmp=%s.tmp
  : > "$tmp"
  if [ -f %s ]; then
    while IFS= read -r domain; do
      [ -n "$domain" ] || continue
      dscacheutil -q host -a name "$domain" 2>/dev/null | awk '/ip_address:/ { print $2 }' >> "$tmp" || true
      if command -v dig >/dev/null 2>&1; then
        dig +short A "$domain" 2>/dev/null >> "$tmp" || true
        dig +short AAAA "$domain" 2>/dev/null >> "$tmp" || true
      fi
    done < %s
  fi
  awk '/^[0-9]+\.[0-9]+\.[0-9]+\.[0-9]+$/ || /^[0-9A-Fa-f:]+$/ { print }' "$tmp" | sort -u > %s
  if [ -s %s ]; then
    pfctl -a com.apple/neuroforge -t neuroforge_block -T replace -f %s >/dev/null 2>&1 || true
    while IFS= read -r ip; do
      [ -n "$ip" ] || continue
      pfctl -k 0.0.0.0/0 -k "$ip" >/dev/null 2>&1 || true
      pfctl -k ::/0 -k "$ip" >/dev/null 2>&1 || true
    done < %s
  else
    pfctl -a com.apple/neuroforge -t neuroforge_block -T flush >/dev/null 2>&1 || true
  fi
}
update_neuroforge_table
dscacheutil -flushcache >/dev/null 2>&1 || true
killall -HUP mDNSResponder >/dev/null 2>&1 || true
(
  ticks=0
  while [ -f %s ] && [ "$ticks" -lt 43200 ]; do
    update_neuroforge_table
    sleep 5
    ticks=$((ticks + 1))
  done
  if [ -f %s ]; then
    cat %s > /etc/hosts
  fi
  pfctl -a com.apple/neuroforge -F rules >/dev/null 2>&1 || true
  pfctl -a com.apple/neuroforge -F Tables >/dev/null 2>&1 || true
  dscacheutil -flushcache >/dev/null 2>&1 || true
  killall -HUP mDNSResponder >/dev/null 2>&1 || true
) >/dev/null 2>&1 &
`, shellQuote(hostsTmp), shellQuote(b.pfRulesPath), shellQuote(b.macIPsPath), shellQuote(b.macDomainsPath), shellQuote(b.macDomainsPath), shellQuote(b.macIPsPath), shellQuote(b.macIPsPath), shellQuote(b.macIPsPath), shellQuote(b.macIPsPath), shellQuote(b.macTokenPath), shellQuote(b.backupPath), shellQuote(b.backupPath))
}

func (b *PlatformBlocker) applyMacPFRules(ctx context.Context, ips []string) error {
	var builder strings.Builder
	builder.WriteString("table <neuroforge_block> persist { ")
	builder.WriteString(strings.Join(ips, ", "))
	builder.WriteString(" }\n")
	builder.WriteString("block drop out quick to <neuroforge_block>\n")
	builder.WriteString("block drop in quick from <neuroforge_block>\n")
	if err := os.WriteFile(b.pfRulesPath, []byte(builder.String()), 0o600); err != nil {
		return err
	}
	var stateFlush strings.Builder
	for _, ip := range ips {
		stateFlush.WriteString("pfctl -k 0.0.0.0/0 -k ")
		stateFlush.WriteString(shellQuote(ip))
		stateFlush.WriteString(" >/dev/null 2>&1 || true\n")
		stateFlush.WriteString("pfctl -k ::/0 -k ")
		stateFlush.WriteString(shellQuote(ip))
		stateFlush.WriteString(" >/dev/null 2>&1 || true\n")
	}
	cmd := fmt.Sprintf(
		"pfctl -a com.apple/neuroforge -f %s && pfctl -E >/dev/null 2>&1 || true\n%s",
		shellQuote(b.pfRulesPath),
		stateFlush.String(),
	)
	if err := runMacAdminShell(ctx, cmd); err != nil {
		return fmt.Errorf("administrator consent required to update packet filter rules: %w", err)
	}
	return nil
}

func clearMacPFRules(ctx context.Context) error {
	cmd := "pfctl -a com.apple/neuroforge -F rules >/dev/null 2>&1 || true\npfctl -a com.apple/neuroforge -F Tables >/dev/null 2>&1 || true"
	if err := runMacAdminShell(ctx, cmd); err != nil {
		return fmt.Errorf("administrator consent required to clear packet filter rules: %w", err)
	}
	return nil
}

func runMacAdminShell(ctx context.Context, command string) error {
	script := fmt.Sprintf("do shell script %q with administrator privileges", command)
	return exec.CommandContext(ctx, "osascript", "-e", script).Run()
}

func normalizeMacAppName(v string) string {
	name := strings.TrimSpace(v)
	name = strings.TrimSuffix(filepath.Base(name), ".app")
	name = strings.TrimSuffix(name, ".exe")
	return name
}

func appWhitelistDenyCandidates(allow map[string]struct{}, installed []InstalledApp, known []string) map[string]struct{} {
	deny := map[string]struct{}{}
	for _, app := range installed {
		value := NormalizeRuleValue(app.Value)
		if value == "" || isAlwaysAllowedApp(value) {
			continue
		}
		if _, ok := allow[value]; ok {
			continue
		}
		deny[value] = struct{}{}
	}
	for _, app := range known {
		value := NormalizeRuleValue(app)
		if value == "" || isAlwaysAllowedApp(value) {
			continue
		}
		if _, ok := allow[value]; ok {
			continue
		}
		deny[value] = struct{}{}
	}
	return deny
}

func isAlwaysAllowedApp(value string) bool {
	switch NormalizeRuleValue(value) {
	case "neuroforge", "neuroforge.exe", "neuroforge-guard", "neuroforge-guard.exe":
		return true
	default:
		return false
	}
}

func shellQuote(v string) string {
	return "'" + strings.ReplaceAll(v, "'", "'\\''") + "'"
}

func addWebDeny(target map[string]struct{}, domain string) {
	for _, candidate := range expandWebDenyDomains(domain) {
		if candidate != "" {
			target[candidate] = struct{}{}
		}
	}
}

func expandWebDenyDomains(domain string) []string {
	domain = NormalizeWebRuleValue(domain)
	if domain == "" {
		return nil
	}
	expanded := map[string]struct{}{domain: {}}
	if aliases, ok := webDomainAliases()[domain]; ok {
		for _, alias := range aliases {
			if normalized := NormalizeWebRuleValue(alias); normalized != "" {
				expanded[normalized] = struct{}{}
			}
		}
	}
	result := make([]string, 0, len(expanded))
	for item := range expanded {
		result = append(result, item)
	}
	sort.Strings(result)
	return result
}

func hostEntryVariants(domain string) []string {
	domain = NormalizeWebRuleValue(domain)
	if domain == "" {
		return nil
	}
	variants := map[string]struct{}{domain: {}}
	if !strings.HasPrefix(domain, "www.") {
		variants["www."+domain] = struct{}{}
	}
	result := make([]string, 0, len(variants))
	for item := range variants {
		result = append(result, item)
	}
	sort.Strings(result)
	return result
}

func webDomainAliases() map[string][]string {
	return map[string][]string{
		"youtube.com": {
			"youtube.com",
			"www.youtube.com",
			"m.youtube.com",
			"music.youtube.com",
			"studio.youtube.com",
			"accounts.youtube.com",
			"kids.youtube.com",
			"youtubei.googleapis.com",
			"youtube.googleapis.com",
			"youtube-nocookie.com",
			"www.youtube-nocookie.com",
			"youtu.be",
			"yt.be",
			"ytimg.com",
			"i.ytimg.com",
			"s.ytimg.com",
			"yt3.ggpht.com",
			"yt4.ggpht.com",
			"googlevideo.com",
			"manifest.googlevideo.com",
			"redirector.googlevideo.com",
			"youtubeeducation.com",
			"www.youtubeeducation.com",
		},
		"youtu.be": {
			"youtube.com",
			"youtu.be",
		},
		"instagram.com": {
			"instagram.com",
			"www.instagram.com",
			"cdninstagram.com",
			"threads.net",
		},
		"facebook.com": {
			"facebook.com",
			"www.facebook.com",
			"m.facebook.com",
			"fb.com",
			"fbcdn.net",
			"messenger.com",
		},
		"tiktok.com": {
			"tiktok.com",
			"www.tiktok.com",
			"m.tiktok.com",
			"tiktokcdn.com",
			"tiktokv.com",
		},
		"x.com": {
			"x.com",
			"twitter.com",
			"www.twitter.com",
			"mobile.twitter.com",
			"t.co",
			"twimg.com",
		},
		"twitter.com": {
			"x.com",
			"twitter.com",
			"www.twitter.com",
			"mobile.twitter.com",
			"t.co",
			"twimg.com",
		},
		"reddit.com": {
			"reddit.com",
			"www.reddit.com",
			"old.reddit.com",
			"new.reddit.com",
			"redd.it",
			"redditmedia.com",
			"redditstatic.com",
		},
		"twitch.tv": {
			"twitch.tv",
			"www.twitch.tv",
			"m.twitch.tv",
			"ttvnw.net",
			"jtvnw.net",
		},
	}
}

func knownDistractingDomains() []string {
	return []string{
		"youtube.com", "facebook.com", "instagram.com", "x.com", "twitter.com", "reddit.com", "tiktok.com", "netflix.com", "twitch.tv", "pinterest.com", "9gag.com", "linkedin.com", "news.ycombinator.com",
	}
}

func knownDistractingApps() []string {
	return []string{
		"discord.exe", "steam.exe", "spotify.exe", "slack.exe", "teams.exe", "telegram.exe", "whatsapp.exe", "chrome.exe", "msedge.exe", "firefox.exe",
		"discord", "steam", "spotify", "slack", "microsoft teams", "telegram", "whatsapp", "google chrome", "microsoft edge", "firefox",
	}
}

func flushDNSCache(ctx context.Context) {
	switch runtime.GOOS {
	case "windows":
		_ = exec.CommandContext(ctx, "ipconfig", "/flushdns").Run()
	case "darwin":
		_ = exec.CommandContext(ctx, "dscacheutil", "-flushcache").Run()
		_ = exec.CommandContext(ctx, "killall", "-HUP", "mDNSResponder").Run()
	}
}

func resolveFirewallIPs(ctx context.Context, domains []string) []string {
	seen := map[string]struct{}{}
	for _, domain := range domains {
		for _, host := range hostEntryVariants(domain) {
			ips, err := resolveDomainIPs(ctx, host)
			if err != nil {
				continue
			}
			for _, ip := range ips {
				seen[ip] = struct{}{}
			}
		}
	}
	result := make([]string, 0, len(seen))
	for ip := range seen {
		result = append(result, ip)
	}
	sort.Strings(result)
	return result
}

func resolveDomainIPs(ctx context.Context, domain string) ([]string, error) {
	addrs, err := net.DefaultResolver.LookupIPAddr(ctx, domain)
	if err != nil {
		return nil, err
	}
	result := []string{}
	for _, addr := range addrs {
		result = append(result, addr.IP.String())
	}
	sort.Strings(result)
	return result, nil
}

func sanitizeRuleName(v string) string {
	r := strings.NewReplacer(".", "-", " ", "-", ":", "-", "\\", "-", "/", "-")
	return r.Replace(v)
}
