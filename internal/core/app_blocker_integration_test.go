package core

import (
	"context"
	"os"
	"os/exec"
	"runtime"
	"testing"
	"time"
)

func TestRealMacAppBlockerKillsCalculator(t *testing.T) {
	if os.Getenv("NEUROFORGE_REAL_APP_BLOCK_TEST") != "1" {
		t.Skip("set NEUROFORGE_REAL_APP_BLOCK_TEST=1 to run the real macOS app blocking test")
	}
	if runtime.GOOS != "darwin" {
		t.Skip("real app blocking test is macOS-only")
	}

	ctx, cancel := context.WithTimeout(context.Background(), 15*time.Second)
	defer cancel()
	_ = exec.CommandContext(ctx, "pkill", "-ix", "Calculator").Run()

	if err := exec.CommandContext(ctx, "open", "-a", "Calculator").Run(); err != nil {
		t.Fatalf("open Calculator: %v", err)
	}
	if err := waitForProcessState(ctx, "Calculator", true); err != nil {
		t.Fatalf("Calculator did not start: %v", err)
	}

	blocker := NewPlatformBlocker(t.TempDir())
	blocker.EnforceApps(ctx, []Rule{
		{ID: 1, Type: RuleTypeApp, Value: "Calculator", Enabled: true},
	}, BlockModeBlacklist, map[string]struct{}{}, map[string]struct{}{}, NewEventBus())

	if err := waitForProcessState(ctx, "Calculator", false); err != nil {
		_ = exec.CommandContext(context.Background(), "pkill", "-ix", "Calculator").Run()
		t.Fatalf("Calculator was not blocked: %v", err)
	}
}

func waitForProcessState(ctx context.Context, name string, running bool) error {
	tick := time.NewTicker(200 * time.Millisecond)
	defer tick.Stop()
	for {
		err := exec.CommandContext(ctx, "pgrep", "-ix", name).Run()
		if running == (err == nil) {
			return nil
		}
		select {
		case <-ctx.Done():
			return ctx.Err()
		case <-tick.C:
		}
	}
}
