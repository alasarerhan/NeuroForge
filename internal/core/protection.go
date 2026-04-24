package core

import "strings"

func ValidateTypingChallenge(settings ProtectionSettings, input string) bool {
	if !settings.RequireTypingTest {
		return true
	}
	return strings.TrimSpace(input) == strings.TrimSpace(settings.ChallengeText)
}
