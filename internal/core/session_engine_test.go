package core

import (
	"testing"
	"time"
)

func TestRemainingSecondsFinite(t *testing.T) {
	start := time.Date(2026, 1, 1, 10, 0, 0, 0, time.UTC)
	s := Session{StartedAt: start, DurationMinutes: 60, Infinite: false}
	now := start.Add(30 * time.Minute)
	if got := RemainingSeconds(s, now); got != 1800 {
		t.Fatalf("expected 1800, got %d", got)
	}
}

func TestRemainingSecondsInfinite(t *testing.T) {
	s := Session{Infinite: true}
	if got := RemainingSeconds(s, time.Now()); got != -1 {
		t.Fatalf("expected -1, got %d", got)
	}
}
