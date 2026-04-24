package core

import (
	"testing"
	"time"
)

func TestShouldTriggerSchedule(t *testing.T) {
	now := time.Date(2026, 3, 9, 9, 0, 0, 0, time.UTC) // Monday
	s := Schedule{ID: 1, Enabled: true, Weekdays: []int{1, 2, 3, 4, 5}, StartTime: "09:00"}
	if !ShouldTriggerSchedule(s, now, map[int64]time.Time{}) {
		t.Fatalf("expected schedule trigger")
	}
	if ShouldTriggerSchedule(s, now, map[int64]time.Time{1: now.Add(-time.Minute)}) {
		t.Fatalf("should not re-trigger same day")
	}
}
