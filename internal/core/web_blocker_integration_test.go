package core

import (
	"context"
	"net"
	"os"
	"runtime"
	"testing"
	"time"
)

func TestRealMacWebBlockerBlocksExampleDotCom(t *testing.T) {
	if os.Getenv("NEUROFORGE_REAL_WEB_BLOCK_TEST") != "1" {
		t.Skip("set NEUROFORGE_REAL_WEB_BLOCK_TEST=1 to run the real macOS web blocking test")
	}
	if runtime.GOOS != "darwin" {
		t.Skip("real web blocking test is macOS-only")
	}

	ctx, cancel := context.WithTimeout(context.Background(), 30*time.Second)
	defer cancel()
	blocker := NewPlatformBlocker(t.TempDir())
	defer func() {
		_ = blocker.Clear(context.Background())
	}()

	if err := dialTCP(ctx, "example.com:443"); err != nil {
		t.Fatalf("precondition failed, example.com was not reachable before blocking: %v", err)
	}
	if err := blocker.Apply(ctx, []Rule{
		{ID: 1, Type: RuleTypeWeb, Value: "example.com", Enabled: true},
	}, BlockModeBlacklist, map[string]struct{}{}, map[string]struct{}{}); err != nil {
		t.Fatalf("apply web block: %v", err)
	}
	if err := dialTCP(ctx, "example.com:443"); err == nil {
		t.Fatalf("expected example.com:443 to be blocked")
	}
}

func dialTCP(ctx context.Context, address string) error {
	dialer := net.Dialer{Timeout: 3 * time.Second}
	conn, err := dialer.DialContext(ctx, "tcp", address)
	if err != nil {
		return err
	}
	_ = conn.Close()
	return nil
}
