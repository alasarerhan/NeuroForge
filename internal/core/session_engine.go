package core

import "time"

func RemainingSeconds(session Session, now time.Time) int {
	if session.Infinite {
		return -1
	}
	if session.DurationMinutes <= 0 {
		return 0
	}
	deadline := session.StartedAt.Add(time.Duration(session.DurationMinutes) * time.Minute)
	remaining := int(deadline.Sub(now).Seconds())
	if remaining < 0 {
		return 0
	}
	return remaining
}

func SessionCompleted(session Session, now time.Time) bool {
	if session.Infinite {
		return false
	}
	return RemainingSeconds(session, now) <= 0
}
