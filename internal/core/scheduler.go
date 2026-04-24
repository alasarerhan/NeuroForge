package core

import (
	"strconv"
	"strings"
	"time"
)

func ShouldTriggerSchedule(schedule Schedule, now time.Time, lastRun map[int64]time.Time) bool {
	if !schedule.Enabled {
		return false
	}
	if !containsWeekday(schedule.Weekdays, now.Weekday()) {
		return false
	}
	parts := strings.Split(schedule.StartTime, ":")
	if len(parts) != 2 {
		return false
	}
	hour, errH := strconv.Atoi(parts[0])
	minute, errM := strconv.Atoi(parts[1])
	if errH != nil || errM != nil {
		return false
	}
	if now.Hour() != hour || now.Minute() != minute {
		return false
	}
	if last, ok := lastRun[schedule.ID]; ok {
		ly, lm, ld := last.Date()
		ny, nm, nd := now.Date()
		if ly == ny && lm == nm && ld == nd {
			return false
		}
	}
	return true
}

func containsWeekday(weekdays []int, weekday time.Weekday) bool {
	idx := int(weekday)
	if idx == 0 {
		idx = 7
	}
	for _, w := range weekdays {
		if w == idx {
			return true
		}
	}
	return false
}
