package core

import (
	"net/url"
	"strings"
)

func NormalizeRuleValue(v string) string {
	return strings.ToLower(strings.TrimSpace(v))
}

func NormalizeWebRuleValue(v string) string {
	v = NormalizeRuleValue(v)
	if v == "" {
		return ""
	}
	if parsed, err := url.Parse(v); err == nil && parsed.Hostname() != "" {
		v = parsed.Hostname()
	}
	v = strings.TrimPrefix(v, "www.")
	if i := strings.IndexByte(v, '/'); i >= 0 {
		v = v[:i]
	}
	if i := strings.IndexByte(v, ':'); i >= 0 {
		v = v[:i]
	}
	return strings.Trim(v, ".")
}

func WebIsBlocked(mode BlockMode, domain string, rules []Rule) bool {
	domain = NormalizeWebRuleValue(domain)
	if domain == "" {
		return false
	}
	active := map[string]struct{}{}
	for _, r := range rules {
		if r.Type == RuleTypeWeb && r.Enabled {
			for _, candidate := range expandWebDenyDomains(NormalizeWebRuleValue(r.Value)) {
				active[candidate] = struct{}{}
			}
		}
	}
	_, exists := active[domain]
	if mode == BlockModeWhitelist {
		return !exists
	}
	return exists
}

func AppIsBlocked(mode BlockMode, exe string, rules []Rule) bool {
	exe = NormalizeRuleValue(exe)
	if exe == "" {
		return false
	}
	active := map[string]struct{}{}
	for _, r := range rules {
		if r.Type == RuleTypeApp && r.Enabled {
			active[NormalizeRuleValue(r.Value)] = struct{}{}
		}
	}
	_, exists := active[exe]
	if mode == BlockModeWhitelist {
		return !exists
	}
	return exists
}
