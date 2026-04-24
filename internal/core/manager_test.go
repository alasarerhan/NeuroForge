package core

import (
	"context"
	"path/filepath"
	"testing"
	"time"
)

type testBlocker struct {
	applyCount int
	clearCount int
}

func (m *testBlocker) Apply(context.Context, []Rule, BlockMode, map[string]struct{}, map[string]struct{}) error {
	m.applyCount++
	return nil
}
func (m *testBlocker) Clear(context.Context) error {
	m.clearCount++
	return nil
}
func (m *testBlocker) EnforceApps(context.Context, []Rule, BlockMode, map[string]struct{}, map[string]struct{}, *EventBus) {
}

func TestManagerStartStopSession(t *testing.T) {
	ctx := context.Background()
	store, err := OpenStore(ctx, filepath.Join(t.TempDir(), "data"))
	if err != nil {
		t.Fatalf("open store: %v", err)
	}
	defer store.Close()

	mgr := NewManager(store, NewEventBus(), &testBlocker{})
	if err := mgr.Start(ctx); err != nil {
		t.Fatalf("start manager: %v", err)
	}

	session, err := mgr.StartSession(ctx, StartSessionRequest{Mode: "manual", DurationMinutes: 1, Infinite: false, Locked: true})
	if err != nil {
		t.Fatalf("start session: %v", err)
	}
	if session.State != SessionStateRunning {
		t.Fatalf("expected running state")
	}

	if err := mgr.StopSessionRequest(ctx, StopSessionRequest{TypingInput: DefaultChallengeText}); err != nil {
		t.Fatalf("stop session: %v", err)
	}
	active, err := mgr.GetActiveSession(ctx)
	if err != nil {
		t.Fatalf("get active: %v", err)
	}
	if active != nil {
		t.Fatalf("expected no active session")
	}
	mgr.Shutdown(context.Background())
	time.Sleep(50 * time.Millisecond)
}

func TestManagerRuleChangesDoNotApplyBlockers(t *testing.T) {
	ctx := context.Background()
	store, err := OpenStore(ctx, filepath.Join(t.TempDir(), "data"))
	if err != nil {
		t.Fatalf("open store: %v", err)
	}
	defer store.Close()

	blocker := &testBlocker{}
	mgr := NewManager(store, NewEventBus(), blocker)
	rule, err := mgr.UpsertRule(ctx, UpsertRuleRequest{Type: RuleTypeWeb, Value: "youtube.com", Enabled: true})
	if err != nil {
		t.Fatalf("upsert rule: %v", err)
	}
	if err := mgr.SetMode(ctx, SetModeRequest{Mode: BlockModeBlacklist}); err != nil {
		t.Fatalf("set mode: %v", err)
	}
	if err := mgr.DeleteRule(ctx, rule.ID); err != nil {
		t.Fatalf("delete rule: %v", err)
	}
	if blocker.applyCount != 0 || blocker.clearCount != 0 {
		t.Fatalf("rule editing must not apply blockers, got apply=%d clear=%d", blocker.applyCount, blocker.clearCount)
	}
}
