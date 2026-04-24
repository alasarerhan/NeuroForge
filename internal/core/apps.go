package core

import (
	"encoding/json"
	"os"
	"os/exec"
	"path/filepath"
	"runtime"
	"sort"
	"strings"
	"sync"
	"time"
)

var installedAppsCache = struct {
	sync.Mutex
	items     []InstalledApp
	expiresAt time.Time
}{}

func InstalledApps() []InstalledApp {
	switch runtime.GOOS {
	case "darwin":
		return installedMacApps()
	case "windows":
		return installedWindowsApps()
	default:
		return nil
	}
}

func cachedInstalledApps() []InstalledApp {
	now := time.Now()
	installedAppsCache.Lock()
	defer installedAppsCache.Unlock()
	if now.Before(installedAppsCache.expiresAt) {
		return append([]InstalledApp(nil), installedAppsCache.items...)
	}
	items := InstalledApps()
	installedAppsCache.items = append([]InstalledApp(nil), items...)
	installedAppsCache.expiresAt = now.Add(30 * time.Second)
	return items
}

func installedMacApps() []InstalledApp {
	home, _ := os.UserHomeDir()
	roots := []string{"/Applications", "/System/Applications"}
	if home != "" {
		roots = append(roots, filepath.Join(home, "Applications"))
	}
	items := map[string]InstalledApp{}
	for _, root := range roots {
		entries, err := os.ReadDir(root)
		if err != nil {
			continue
		}
		for _, entry := range entries {
			if !entry.IsDir() || !strings.HasSuffix(entry.Name(), ".app") {
				continue
			}
			name := strings.TrimSuffix(entry.Name(), ".app")
			if name == "" {
				continue
			}
			displayName, executable := macBundleAppInfo(filepath.Join(root, entry.Name()), name)
			key := NormalizeRuleValue(executable)
			if _, exists := items[key]; exists {
				continue
			}
			items[key] = InstalledApp{
				Name:  displayName,
				Value: executable,
				Path:  filepath.Join(root, entry.Name()),
			}
		}
	}
	return sortedInstalledApps(items)
}

func macBundleAppInfo(appPath string, fallback string) (string, string) {
	infoPath := filepath.Join(appPath, "Contents", "Info.plist")
	output, err := exec.Command("plutil", "-convert", "json", "-o", "-", infoPath).Output()
	if err != nil {
		return fallback, fallback
	}
	var info struct {
		CFBundleDisplayName string `json:"CFBundleDisplayName"`
		CFBundleExecutable  string `json:"CFBundleExecutable"`
		CFBundleName        string `json:"CFBundleName"`
	}
	if err := json.Unmarshal(output, &info); err != nil {
		return fallback, fallback
	}
	executable := strings.TrimSpace(info.CFBundleExecutable)
	if executable == "" {
		executable = fallback
	}
	displayName := strings.TrimSpace(info.CFBundleDisplayName)
	if displayName == "" {
		displayName = strings.TrimSpace(info.CFBundleName)
	}
	if displayName == "" {
		displayName = fallback
	}
	return displayName, executable
}

func installedWindowsApps() []InstalledApp {
	roots := []string{}
	for _, env := range []string{"ProgramFiles", "ProgramFiles(x86)", "LocalAppData"} {
		if v := os.Getenv(env); v != "" {
			if env == "LocalAppData" {
				v = filepath.Join(v, "Programs")
			}
			roots = append(roots, v)
		}
	}
	items := map[string]InstalledApp{}
	for _, root := range roots {
		root = filepath.Clean(root)
		_ = filepath.WalkDir(root, func(path string, entry os.DirEntry, err error) error {
			if err != nil {
				return nil
			}
			if entry.IsDir() {
				if path == root {
					return nil
				}
				if depth(root, path) > 4 || shouldSkipAppDir(entry.Name()) {
					return filepath.SkipDir
				}
				return nil
			}
			if !strings.EqualFold(filepath.Ext(entry.Name()), ".exe") {
				return nil
			}
			value := entry.Name()
			name := strings.TrimSuffix(value, filepath.Ext(value))
			if !looksLikeUserApp(name) {
				return nil
			}
			key := NormalizeRuleValue(value)
			if _, exists := items[key]; exists {
				return nil
			}
			items[key] = InstalledApp{Name: name, Value: value, Path: path}
			return nil
		})
	}
	return sortedInstalledApps(items)
}

func sortedInstalledApps(items map[string]InstalledApp) []InstalledApp {
	result := make([]InstalledApp, 0, len(items))
	for _, item := range items {
		result = append(result, item)
	}
	sort.Slice(result, func(i, j int) bool {
		return strings.ToLower(result[i].Name) < strings.ToLower(result[j].Name)
	})
	if len(result) > 500 {
		return result[:500]
	}
	return result
}

func depth(root, path string) int {
	rel, err := filepath.Rel(root, path)
	if err != nil || rel == "." {
		return 0
	}
	return len(strings.Split(rel, string(filepath.Separator)))
}

func shouldSkipAppDir(name string) bool {
	n := strings.ToLower(name)
	return n == "windowsapps" || n == "common files" || strings.Contains(n, "uninstall") || strings.Contains(n, "update")
}

func looksLikeUserApp(name string) bool {
	n := strings.ToLower(name)
	if n == "" {
		return false
	}
	blockedFragments := []string{"unins", "setup", "install", "update", "crash", "helper", "service", "broker", "host", "daemon"}
	for _, fragment := range blockedFragments {
		if strings.Contains(n, fragment) {
			return false
		}
	}
	return true
}
