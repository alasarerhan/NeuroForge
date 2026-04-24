package core

import (
	"context"
	"os"
	"path/filepath"
	"strings"
	"testing"
	"time"
)

func TestResolveWebDenyDomains_Precedence(t *testing.T) {
	blocker := NewTestBlocker(t.TempDir())
	rules := []Rule{
		{Type: RuleTypeWeb, Value: "docs.google.com", Enabled: true},
	}

	deny := blocker.resolveWebDenyDomains(
		rules,
		BlockModeWhitelist,
		map[string]struct{}{
			exceptionKey(TargetTypeWeb, "youtube.com"): {},
		},
		map[string]struct{}{},
	)

	if contains(deny, "docs.google.com") {
		t.Fatalf("allow-listed domain must not be denied in whitelist mode")
	}
	if contains(deny, "youtube.com") {
		t.Fatalf("explicit exception must override mode deny")
	}
	if !contains(deny, "reddit.com") {
		t.Fatalf("known distracting domain should remain denied in whitelist mode")
	}
}

func TestResolveWebDenyDomains_LimitAnyAppliesGlobalDeny(t *testing.T) {
	blocker := NewTestBlocker(t.TempDir())
	deny := blocker.resolveWebDenyDomains(
		nil,
		BlockModeBlacklist,
		map[string]struct{}{},
		map[string]struct{}{
			exceptionKey(TargetTypeAny, ""): {},
		},
	)
	if len(deny) == 0 {
		t.Fatalf("global limit hit should deny known distracting domains")
	}
}

func TestResolveWebDenyDomains_ExpandsYoutubeAliases(t *testing.T) {
	blocker := NewTestBlocker(t.TempDir())
	deny := blocker.resolveWebDenyDomains(
		[]Rule{{Type: RuleTypeWeb, Value: "https://www.youtube.com/watch?v=test", Enabled: true}},
		BlockModeBlacklist,
		map[string]struct{}{},
		map[string]struct{}{},
	)
	for _, expected := range []string{
		"youtube.com",
		"m.youtube.com",
		"youtubei.googleapis.com",
		"ytimg.com",
		"googlevideo.com",
		"youtu.be",
	} {
		if !contains(deny, expected) {
			t.Fatalf("expected YouTube deny expansion to include %q, got %v", expected, deny)
		}
	}
}

func TestResolveWebDenyDomains_ExceptionRemovesExpandedAliases(t *testing.T) {
	blocker := NewTestBlocker(t.TempDir())
	deny := blocker.resolveWebDenyDomains(
		[]Rule{{Type: RuleTypeWeb, Value: "youtube.com", Enabled: true}},
		BlockModeBlacklist,
		map[string]struct{}{
			exceptionKey(TargetTypeWeb, "youtube.com"): {},
		},
		map[string]struct{}{},
	)
	if contains(deny, "youtube.com") || contains(deny, "googlevideo.com") || contains(deny, "ytimg.com") {
		t.Fatalf("expected YouTube exception to remove expanded aliases, got %v", deny)
	}
}

func TestApplyHostsEntriesIncludesIPv4AndIPv6Loopback(t *testing.T) {
	ctx := context.Background()
	blocker := NewTestBlocker(t.TempDir())
	err := blocker.Apply(ctx, []Rule{
		{Type: RuleTypeWeb, Value: "example.com", Enabled: true},
	}, BlockModeBlacklist, map[string]struct{}{}, map[string]struct{}{})
	if err != nil {
		t.Fatalf("apply hosts entries: %v", err)
	}

	content, err := os.ReadFile(blocker.hostsPath)
	if err != nil {
		t.Fatalf("read hosts file: %v", err)
	}
	hosts := string(content)
	for _, expected := range []string{
		"127.0.0.1 example.com",
		"127.0.0.1 www.example.com",
		"::1 example.com",
		"::1 www.example.com",
	} {
		if !strings.Contains(hosts, expected) {
			t.Fatalf("hosts file missing %q:\n%s", expected, hosts)
		}
	}
}

func TestStoreVNext_ExceptionWindowAndDailyUsage(t *testing.T) {
	ctx := context.Background()
	store, err := OpenStore(ctx, filepath.Join(t.TempDir(), "data"))
	if err != nil {
		t.Fatalf("open store: %v", err)
	}
	defer store.Close()

	now := time.Now().UTC()
	start := now.Add(-5 * time.Minute)
	end := now.Add(10 * time.Minute)
	_, err = store.UpsertExceptionRule(ctx, ExceptionRule{
		TargetType: TargetTypeWeb,
		Target:     "youtube.com",
		StartAt:    &start,
		EndAt:      &end,
		Reason:     "meeting prep",
		Enabled:    true,
	})
	if err != nil {
		t.Fatalf("upsert exception: %v", err)
	}

	active, err := store.ActiveExceptionSet(ctx, now)
	if err != nil {
		t.Fatalf("active exceptions: %v", err)
	}
	if _, ok := active[exceptionKey(TargetTypeWeb, "youtube.com")]; !ok {
		t.Fatalf("expected active timed exception")
	}

	dateKey := todayKey()
	if err := store.IncrementDailyUsage(ctx, dateKey, TargetTypeAny, "", 45, 1); err != nil {
		t.Fatalf("increment daily usage: %v", err)
	}
	usage, err := store.GetTodayUsage(ctx, dateKey)
	if err != nil {
		t.Fatalf("get today usage: %v", err)
	}
	if usage.FocusMinutes != 45 {
		t.Fatalf("expected focus minutes to be tracked, got %d", usage.FocusMinutes)
	}
	if usage.LaunchesUsed != 1 {
		t.Fatalf("expected launches to be tracked, got %d", usage.LaunchesUsed)
	}
}

func TestManager_StartBlockedByGlobalDailyLimit(t *testing.T) {
	ctx := context.Background()
	store, err := OpenStore(ctx, filepath.Join(t.TempDir(), "data"))
	if err != nil {
		t.Fatalf("open store: %v", err)
	}
	defer store.Close()

	_, err = store.UpsertLimitRule(ctx, LimitRule{
		TargetType:   TargetTypeAny,
		Target:       "",
		DailyMinutes: 1,
		Enabled:      true,
	})
	if err != nil {
		t.Fatalf("upsert limit: %v", err)
	}
	if err := store.IncrementDailyUsage(ctx, todayKey(), TargetTypeAny, "", 1, 0); err != nil {
		t.Fatalf("increment usage: %v", err)
	}

	mgr := NewManager(store, NewEventBus(), &testBlocker{})
	if err := mgr.Start(ctx); err != nil {
		t.Fatalf("start manager: %v", err)
	}
	defer mgr.Shutdown(ctx)

	_, err = mgr.StartSession(ctx, StartSessionRequest{
		Mode:            "manual",
		DurationMinutes: 25,
		Infinite:        false,
		Locked:          true,
	})
	if err == nil {
		t.Fatalf("expected session start to be denied after global daily limit is hit")
	}
}

func contains(items []string, target string) bool {
	for _, item := range items {
		if item == target {
			return true
		}
	}
	return false
}
