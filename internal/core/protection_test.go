package core

import "testing"

func TestValidateTypingChallenge(t *testing.T) {
	settings := ProtectionSettings{RequireTypingTest: true, ChallengeText: "abc"}
	if ValidateTypingChallenge(settings, "xyz") {
		t.Fatalf("expected mismatch")
	}
	if !ValidateTypingChallenge(settings, "abc") {
		t.Fatalf("expected match")
	}
}

func TestValidateTypingChallengeDisabled(t *testing.T) {
	settings := ProtectionSettings{RequireTypingTest: false, ChallengeText: "abc"}
	if !ValidateTypingChallenge(settings, "") {
		t.Fatalf("expected true when typing test disabled")
	}
}
