package core

import "testing"

func TestWebIsBlockedBlacklist(t *testing.T) {
	rules := []Rule{{Type: RuleTypeWeb, Value: "youtube.com", Enabled: true}}
	if !WebIsBlocked(BlockModeBlacklist, "youtube.com", rules) {
		t.Fatalf("expected blocked")
	}
	if WebIsBlocked(BlockModeBlacklist, "docs.google.com", rules) {
		t.Fatalf("expected not blocked")
	}
}

func TestWebIsBlockedWhitelist(t *testing.T) {
	rules := []Rule{{Type: RuleTypeWeb, Value: "docs.google.com", Enabled: true}}
	if !WebIsBlocked(BlockModeWhitelist, "github.com", rules) {
		t.Fatalf("expected blocked in whitelist mode")
	}
	if WebIsBlocked(BlockModeWhitelist, "docs.google.com", rules) {
		t.Fatalf("expected allowed rule to not be blocked")
	}
}

func TestAppIsBlockedBlacklist(t *testing.T) {
	rules := []Rule{{Type: RuleTypeApp, Value: "discord.exe", Enabled: true}}
	if !AppIsBlocked(BlockModeBlacklist, "discord.exe", rules) {
		t.Fatalf("expected app blocked")
	}
}

func TestAppWhitelistDenyCandidatesUsesInstalledApps(t *testing.T) {
	allow := map[string]struct{}{
		"visual studio code": {},
	}
	deny := appWhitelistDenyCandidates(
		allow,
		[]InstalledApp{
			{Name: "Visual Studio Code", Value: "Visual Studio Code", Path: "/Applications/Visual Studio Code.app"},
			{Name: "Discord", Value: "Discord", Path: "/Applications/Discord.app"},
			{Name: "NeuroForge", Value: "NeuroForge", Path: "/Applications/NeuroForge.app"},
		},
		nil,
	)
	if _, ok := deny["visual studio code"]; ok {
		t.Fatalf("allowed app must not be denied in whitelist mode")
	}
	if _, ok := deny["discord"]; !ok {
		t.Fatalf("installed app outside whitelist should be denied")
	}
	if _, ok := deny["neuroforge"]; ok {
		t.Fatalf("NeuroForge must not deny itself")
	}
}
