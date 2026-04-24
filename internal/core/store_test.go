package core

import (
	"context"
	"path/filepath"
	"testing"
)

func TestStoreDefaultsAndRules(t *testing.T) {
	ctx := context.Background()
	dir := t.TempDir()
	store, err := OpenStore(ctx, filepath.Join(dir, "data"))
	if err != nil {
		t.Fatalf("open store: %v", err)
	}
	defer store.Close()

	mode, err := store.BlockMode(ctx)
	if err != nil {
		t.Fatalf("mode read: %v", err)
	}
	if mode != BlockModeBlacklist {
		t.Fatalf("expected default blacklist, got %s", mode)
	}

	rule, err := store.UpsertRule(ctx, UpsertRuleRequest{Type: RuleTypeWeb, Value: "example.com", Enabled: true})
	if err != nil {
		t.Fatalf("upsert rule: %v", err)
	}
	if rule.ID == 0 {
		t.Fatalf("expected rule id")
	}
	items, err := store.Rules(ctx)
	if err != nil {
		t.Fatalf("list rules: %v", err)
	}
	if len(items) != 1 {
		t.Fatalf("expected 1 rule, got %d", len(items))
	}
}

func TestStoreUpsertAppRuleIsIdempotent(t *testing.T) {
	ctx := context.Background()
	store, err := OpenStore(ctx, filepath.Join(t.TempDir(), "data"))
	if err != nil {
		t.Fatalf("open store: %v", err)
	}
	defer store.Close()

	first, err := store.UpsertRule(ctx, UpsertRuleRequest{Type: RuleTypeApp, Value: "Calculator", Enabled: true})
	if err != nil {
		t.Fatalf("first calculator upsert: %v", err)
	}
	second, err := store.UpsertRule(ctx, UpsertRuleRequest{Type: RuleTypeApp, Value: "Calculator", Enabled: true})
	if err != nil {
		t.Fatalf("duplicate calculator upsert: %v", err)
	}
	if second.ID != first.ID {
		t.Fatalf("expected duplicate upsert to reuse id %d, got %d", first.ID, second.ID)
	}

	items, err := store.Rules(ctx)
	if err != nil {
		t.Fatalf("list rules: %v", err)
	}
	if len(items) != 1 {
		t.Fatalf("expected one app rule after duplicate upsert, got %d", len(items))
	}
	if items[0].Type != RuleTypeApp || items[0].Value != "calculator" || !items[0].Enabled {
		t.Fatalf("unexpected app rule: %+v", items[0])
	}
}

func TestStoreAllowsSameValueAcrossRuleTypes(t *testing.T) {
	ctx := context.Background()
	store, err := OpenStore(ctx, filepath.Join(t.TempDir(), "data"))
	if err != nil {
		t.Fatalf("open store: %v", err)
	}
	defer store.Close()

	if _, err := store.UpsertRule(ctx, UpsertRuleRequest{Type: RuleTypeWeb, Value: "calculator", Enabled: true}); err != nil {
		t.Fatalf("web upsert: %v", err)
	}
	if _, err := store.UpsertRule(ctx, UpsertRuleRequest{Type: RuleTypeApp, Value: "Calculator", Enabled: true}); err != nil {
		t.Fatalf("app upsert with same value: %v", err)
	}
	items, err := store.Rules(ctx)
	if err != nil {
		t.Fatalf("list rules: %v", err)
	}
	if len(items) != 2 {
		t.Fatalf("expected web and app rules to coexist, got %d", len(items))
	}
}
