package core

import (
	"context"
	"database/sql"
	"encoding/csv"
	"encoding/json"
	"errors"
	"fmt"
	"os"
	"path/filepath"
	"sort"
	"strings"
	"time"
)

func (s *Store) IntegrityPolicy(ctx context.Context) (IntegrityPolicy, error) {
	raw, err := s.setting(ctx, "integrity_policy")
	if err != nil {
		return IntegrityPolicy{}, err
	}
	var result IntegrityPolicy
	if err := json.Unmarshal([]byte(raw), &result); err != nil {
		return IntegrityPolicy{}, err
	}
	if result.Strictness == "" {
		result.Strictness = StrictnessBalanced
	}
	if result.CooldownSeconds <= 0 {
		result.CooldownSeconds = DefaultIntegrityCooldown
	}
	return result, nil
}

func (s *Store) SetIntegrityPolicy(ctx context.Context, policy IntegrityPolicy) error {
	if policy.Strictness == "" {
		policy.Strictness = StrictnessBalanced
	}
	if policy.CooldownSeconds <= 0 {
		policy.CooldownSeconds = DefaultIntegrityCooldown
	}
	payload, _ := json.Marshal(policy)
	_, err := s.db.ExecContext(ctx, `INSERT INTO settings(key, value) VALUES ('integrity_policy', ?) ON CONFLICT(key) DO UPDATE SET value=excluded.value;`, string(payload))
	return err
}

func (s *Store) BreakPolicy(ctx context.Context) (BreakPolicy, error) {
	raw, err := s.setting(ctx, "break_policy")
	if err != nil {
		return BreakPolicy{}, err
	}
	var result BreakPolicy
	if err := json.Unmarshal([]byte(raw), &result); err != nil {
		return BreakPolicy{}, err
	}
	if result.DailyBreakCount <= 0 {
		result.DailyBreakCount = 2
	}
	if result.BreakMinutes <= 0 {
		result.BreakMinutes = 5
	}
	return result, nil
}

func (s *Store) SetBreakPolicy(ctx context.Context, policy BreakPolicy) error {
	if policy.DailyBreakCount <= 0 {
		policy.DailyBreakCount = 2
	}
	if policy.BreakMinutes <= 0 {
		policy.BreakMinutes = 5
	}
	payload, _ := json.Marshal(policy)
	_, err := s.db.ExecContext(ctx, `INSERT INTO settings(key, value) VALUES ('break_policy', ?) ON CONFLICT(key) DO UPDATE SET value=excluded.value;`, string(payload))
	return err
}

func (s *Store) LimitRules(ctx context.Context) ([]LimitRule, error) {
	rows, err := s.db.QueryContext(ctx, `SELECT id, target_type, target, daily_minutes, daily_launches, enabled FROM limit_rules ORDER BY id ASC;`)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	items := []LimitRule{}
	for rows.Next() {
		var item LimitRule
		var enabled int
		if err := rows.Scan(&item.ID, &item.TargetType, &item.Target, &item.DailyMinutes, &item.DailyLaunches, &enabled); err != nil {
			return nil, err
		}
		item.Enabled = enabled == 1
		items = append(items, item)
	}
	return items, rows.Err()
}

func (s *Store) UpsertLimitRule(ctx context.Context, rule LimitRule) (LimitRule, error) {
	rule.TargetType = normalizeTargetType(rule.TargetType)
	if rule.TargetType == TargetTypeWeb {
		rule.Target = NormalizeWebRuleValue(rule.Target)
	} else {
		rule.Target = NormalizeRuleValue(rule.Target)
	}
	if rule.TargetType != TargetTypeAny && rule.Target == "" {
		return LimitRule{}, errors.New("target is required")
	}
	if rule.DailyMinutes < 0 || rule.DailyLaunches < 0 {
		return LimitRule{}, errors.New("limits must be positive or zero")
	}
	if rule.ID == 0 {
		result, err := s.db.ExecContext(ctx, `INSERT INTO limit_rules(target_type, target, daily_minutes, daily_launches, enabled) VALUES (?, ?, ?, ?, ?);`, rule.TargetType, rule.Target, rule.DailyMinutes, rule.DailyLaunches, boolToInt(rule.Enabled))
		if err != nil {
			return LimitRule{}, err
		}
		id, err := result.LastInsertId()
		if err != nil {
			return LimitRule{}, err
		}
		rule.ID = id
		return rule, nil
	}
	_, err := s.db.ExecContext(ctx, `UPDATE limit_rules SET target_type=?, target=?, daily_minutes=?, daily_launches=?, enabled=? WHERE id=?;`, rule.TargetType, rule.Target, rule.DailyMinutes, rule.DailyLaunches, boolToInt(rule.Enabled), rule.ID)
	return rule, err
}

func (s *Store) DeleteLimitRule(ctx context.Context, id int64) error {
	result, err := s.db.ExecContext(ctx, `DELETE FROM limit_rules WHERE id=?;`, id)
	if err != nil {
		return err
	}
	affected, _ := result.RowsAffected()
	if affected == 0 {
		return ErrNotFound
	}
	return nil
}

func (s *Store) ExceptionRules(ctx context.Context) ([]ExceptionRule, error) {
	rows, err := s.db.QueryContext(ctx, `SELECT id, target_type, target, start_at, end_at, reason, enabled FROM exception_rules ORDER BY id ASC;`)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	items := []ExceptionRule{}
	for rows.Next() {
		var item ExceptionRule
		var startRaw, endRaw sql.NullString
		var enabled int
		if err := rows.Scan(&item.ID, &item.TargetType, &item.Target, &startRaw, &endRaw, &item.Reason, &enabled); err != nil {
			return nil, err
		}
		item.Enabled = enabled == 1
		if item.TargetType == TargetTypeWeb {
			item.Target = NormalizeWebRuleValue(item.Target)
		} else {
			item.Target = NormalizeRuleValue(item.Target)
		}
		item.StartAt = parseNullableTime(startRaw)
		item.EndAt = parseNullableTime(endRaw)
		items = append(items, item)
	}
	return items, rows.Err()
}

func (s *Store) ActiveExceptionSet(ctx context.Context, now time.Time) (map[string]struct{}, error) {
	items, err := s.ExceptionRules(ctx)
	if err != nil {
		return nil, err
	}
	set := map[string]struct{}{}
	for _, item := range items {
		if !item.Enabled {
			continue
		}
		if item.StartAt != nil && now.Before(*item.StartAt) {
			continue
		}
		if item.EndAt != nil && now.After(*item.EndAt) {
			continue
		}
		set[exceptionKey(item.TargetType, item.Target)] = struct{}{}
	}
	return set, nil
}

func (s *Store) UpsertExceptionRule(ctx context.Context, item ExceptionRule) (ExceptionRule, error) {
	item.TargetType = normalizeTargetType(item.TargetType)
	if item.TargetType == TargetTypeWeb {
		item.Target = NormalizeWebRuleValue(item.Target)
	} else {
		item.Target = NormalizeRuleValue(item.Target)
	}
	if item.TargetType != TargetTypeAny && item.Target == "" {
		return ExceptionRule{}, errors.New("target is required")
	}
	if strings.TrimSpace(item.Reason) == "" {
		item.Reason = "temporary exception"
	}
	if item.ID == 0 {
		result, err := s.db.ExecContext(ctx, `INSERT INTO exception_rules(target_type, target, start_at, end_at, reason, enabled) VALUES (?, ?, ?, ?, ?, ?);`, item.TargetType, item.Target, nullTime(item.StartAt), nullTime(item.EndAt), item.Reason, boolToInt(item.Enabled))
		if err != nil {
			return ExceptionRule{}, err
		}
		id, err := result.LastInsertId()
		if err != nil {
			return ExceptionRule{}, err
		}
		item.ID = id
		return item, nil
	}
	_, err := s.db.ExecContext(ctx, `UPDATE exception_rules SET target_type=?, target=?, start_at=?, end_at=?, reason=?, enabled=? WHERE id=?;`, item.TargetType, item.Target, nullTime(item.StartAt), nullTime(item.EndAt), item.Reason, boolToInt(item.Enabled), item.ID)
	return item, err
}

func (s *Store) DeleteExceptionRule(ctx context.Context, id int64) error {
	result, err := s.db.ExecContext(ctx, `DELETE FROM exception_rules WHERE id=?;`, id)
	if err != nil {
		return err
	}
	affected, _ := result.RowsAffected()
	if affected == 0 {
		return ErrNotFound
	}
	return nil
}

func (s *Store) IncrementDailyUsage(ctx context.Context, dateKey string, targetType TargetType, target string, minutesDelta, launchesDelta int) error {
	targetType = normalizeTargetType(targetType)
	target = NormalizeRuleValue(target)
	if targetType == TargetTypeAny {
		target = ""
	}
	_, err := s.db.ExecContext(ctx, `
INSERT INTO daily_usage_counters(date_key, target_type, target, minutes_used, launches_used)
VALUES (?, ?, ?, ?, ?)
ON CONFLICT(date_key, target_type, target) DO UPDATE SET
minutes_used = daily_usage_counters.minutes_used + excluded.minutes_used,
launches_used = daily_usage_counters.launches_used + excluded.launches_used;
`, dateKey, targetType, target, max(minutesDelta, 0), max(launchesDelta, 0))
	return err
}

func (s *Store) DailyUsage(ctx context.Context, dateKey string, targetType TargetType, target string) (int, int, error) {
	targetType = normalizeTargetType(targetType)
	target = NormalizeRuleValue(target)
	if targetType == TargetTypeAny {
		target = ""
	}
	row := s.db.QueryRowContext(ctx, `SELECT minutes_used, launches_used FROM daily_usage_counters WHERE date_key=? AND target_type=? AND target=?;`, dateKey, targetType, target)
	var minutesUsed, launchesUsed int
	if err := row.Scan(&minutesUsed, &launchesUsed); err != nil {
		if errors.Is(err, sql.ErrNoRows) {
			return 0, 0, nil
		}
		return 0, 0, err
	}
	return minutesUsed, launchesUsed, nil
}

func (s *Store) RecordUsageEvent(ctx context.Context, event UsageEvent) error {
	if event.TS.IsZero() {
		event.TS = time.Now().UTC()
	}
	if event.EventType == "" {
		event.EventType = UsageEventBlockHit
	}
	event.TargetType = normalizeTargetType(event.TargetType)
	event.Target = NormalizeRuleValue(event.Target)
	if event.Metadata == "" {
		event.Metadata = "{}"
	}
	_, err := s.db.ExecContext(ctx, `INSERT INTO usage_events(ts, event_type, session_id, target_type, target, metadata) VALUES (?, ?, ?, ?, ?, ?);`, event.TS.Format(time.RFC3339), event.EventType, event.SessionID, event.TargetType, event.Target, event.Metadata)
	return err
}

func (s *Store) UsageEvents(ctx context.Context, filter EventsFilter) ([]UsageEvent, error) {
	if filter.RangeDays <= 0 {
		filter.RangeDays = 7
	}
	if filter.Limit <= 0 {
		filter.Limit = 200
	}
	since := time.Now().AddDate(0, 0, -filter.RangeDays).UTC().Format(time.RFC3339)
	query := `SELECT id, ts, event_type, session_id, target_type, target, metadata FROM usage_events WHERE ts >= ?`
	args := []any{since}
	if strings.TrimSpace(filter.EventType) != "" {
		query += ` AND event_type = ?`
		args = append(args, filter.EventType)
	}
	query += ` ORDER BY ts DESC LIMIT ?`
	args = append(args, filter.Limit)
	rows, err := s.db.QueryContext(ctx, query, args...)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	items := []UsageEvent{}
	for rows.Next() {
		var item UsageEvent
		var tsRaw string
		if err := rows.Scan(&item.ID, &tsRaw, &item.EventType, &item.SessionID, &item.TargetType, &item.Target, &item.Metadata); err != nil {
			return nil, err
		}
		ts, err := time.Parse(time.RFC3339, tsRaw)
		if err != nil {
			return nil, err
		}
		item.TS = ts
		items = append(items, item)
	}
	return items, rows.Err()
}

func (s *Store) GetTodayUsage(ctx context.Context, dateKey string) (TodayUsage, error) {
	focusMinutes, launchesUsed, err := s.DailyUsage(ctx, dateKey, TargetTypeAny, "")
	if err != nil {
		return TodayUsage{}, err
	}
	blockedHits, err := s.eventCountByType(ctx, dateKey, string(UsageEventBlockHit))
	if err != nil {
		return TodayUsage{}, err
	}
	limitHits, err := s.eventCountByType(ctx, dateKey, string(UsageEventLimitHit))
	if err != nil {
		return TodayUsage{}, err
	}
	rules, err := s.LimitRules(ctx)
	if err != nil {
		return TodayUsage{}, err
	}
	remaining := 0
	for _, rule := range rules {
		if !rule.Enabled || rule.TargetType != TargetTypeAny || rule.DailyMinutes <= 0 {
			continue
		}
		candidate := max(rule.DailyMinutes-focusMinutes, 0)
		if remaining == 0 || candidate < remaining {
			remaining = candidate
		}
	}
	return TodayUsage{
		Date:           dateKey,
		FocusMinutes:   focusMinutes,
		BlockedHits:    blockedHits,
		LimitHits:      limitHits,
		LaunchesUsed:   launchesUsed,
		RemainingQuota: remaining,
	}, nil
}

func (s *Store) Dashboard(ctx context.Context, rangeDays int) (DashboardMetrics, error) {
	if rangeDays <= 0 {
		rangeDays = 7
	}
	filter := EventsFilter{RangeDays: rangeDays, Limit: 5000}
	events, err := s.UsageEvents(ctx, filter)
	if err != nil {
		return DashboardMetrics{}, err
	}
	metrics := DashboardMetrics{RangeDays: rangeDays}
	blockedAgg := map[string]int{}
	focusDays := map[string]int{}
	for _, ev := range events {
		dayKey := ev.TS.In(time.Local).Format("2006-01-02")
		switch ev.EventType {
		case UsageEventBlockHit:
			metrics.BypassAttempts++
			if ev.Target != "" {
				blockedAgg[ev.Target]++
			}
		case UsageEventLimitHit:
			metrics.LimitHits++
		case UsageEventChallengeFail:
			metrics.ChallengeFailures++
		case UsageEventSessionStop:
			metrics.SessionStops++
		}
		if ev.EventType == UsageEventSessionStart || ev.EventType == UsageEventSessionStop {
			focusDays[dayKey] = 1
		}
	}
	metrics.TotalFocusMinutes, _, _ = s.sumDailyUsage(ctx, rangeDays)
	metrics.CurrentStreakDays = streakFromDays(focusDays)

	top := make([]TopTarget, 0, len(blockedAgg))
	for target, count := range blockedAgg {
		top = append(top, TopTarget{Target: target, Count: count})
	}
	sort.Slice(top, func(i, j int) bool { return top[i].Count > top[j].Count })
	if len(top) > 5 {
		top = top[:5]
	}
	metrics.TopBlockedTargets = top
	return metrics, nil
}

func (s *Store) ExportEvents(ctx context.Context, format string, filter EventsFilter) (ExportResult, error) {
	items, err := s.UsageEvents(ctx, filter)
	if err != nil {
		return ExportResult{}, err
	}
	if format == "" {
		format = "json"
	}
	format = strings.ToLower(format)
	exportsDir := filepath.Join(DataRoot(), "exports")
	if err := os.MkdirAll(exportsDir, 0o755); err != nil {
		return ExportResult{}, err
	}
	ts := time.Now().UTC().Format("20060102_150405")
	var outPath string
	switch format {
	case "csv":
		outPath = filepath.Join(exportsDir, "events_"+ts+".csv")
		file, err := os.Create(outPath)
		if err != nil {
			return ExportResult{}, err
		}
		defer file.Close()
		w := csv.NewWriter(file)
		_ = w.Write([]string{"id", "ts", "event_type", "session_id", "target_type", "target", "metadata"})
		for _, item := range items {
			_ = w.Write([]string{
				fmt.Sprintf("%d", item.ID),
				item.TS.Format(time.RFC3339),
				string(item.EventType),
				item.SessionID,
				string(item.TargetType),
				item.Target,
				item.Metadata,
			})
		}
		w.Flush()
		if err := w.Error(); err != nil {
			return ExportResult{}, err
		}
	default:
		format = "json"
		outPath = filepath.Join(exportsDir, "events_"+ts+".json")
		payload, _ := json.MarshalIndent(items, "", "  ")
		if err := os.WriteFile(outPath, payload, 0o644); err != nil {
			return ExportResult{}, err
		}
	}
	return ExportResult{Path: outPath, Format: format, Count: len(items)}, nil
}

func (s *Store) setting(ctx context.Context, key string) (string, error) {
	row := s.db.QueryRowContext(ctx, `SELECT value FROM settings WHERE key=?;`, key)
	var raw string
	if err := row.Scan(&raw); err != nil {
		return "", err
	}
	return raw, nil
}

func (s *Store) eventCountByType(ctx context.Context, dateKey, eventType string) (int, error) {
	from := dateKey + "T00:00:00"
	toDate, _ := time.Parse("2006-01-02", dateKey)
	to := toDate.Add(24 * time.Hour).Format("2006-01-02T15:04:05")
	row := s.db.QueryRowContext(ctx, `SELECT COUNT(1) FROM usage_events WHERE ts >= ? AND ts < ? AND event_type = ?;`, from, to, eventType)
	var count int
	if err := row.Scan(&count); err != nil {
		return 0, err
	}
	return count, nil
}

func (s *Store) sumDailyUsage(ctx context.Context, rangeDays int) (minutes int, launches int, err error) {
	if rangeDays <= 0 {
		rangeDays = 7
	}
	since := time.Now().In(time.Local).AddDate(0, 0, -rangeDays).Format("2006-01-02")
	row := s.db.QueryRowContext(ctx, `SELECT COALESCE(SUM(minutes_used),0), COALESCE(SUM(launches_used),0) FROM daily_usage_counters WHERE target_type = ? AND date_key >= ?;`, TargetTypeAny, since)
	err = row.Scan(&minutes, &launches)
	return
}

func normalizeTargetType(t TargetType) TargetType {
	switch t {
	case TargetTypeAny, TargetTypeWeb, TargetTypeApp:
		return t
	default:
		return TargetTypeAny
	}
}

func parseNullableTime(raw sql.NullString) *time.Time {
	if !raw.Valid || strings.TrimSpace(raw.String) == "" {
		return nil
	}
	ts, err := time.Parse(time.RFC3339, raw.String)
	if err != nil {
		return nil
	}
	return &ts
}

func exceptionKey(targetType TargetType, target string) string {
	normalizedType := normalizeTargetType(targetType)
	if normalizedType == TargetTypeWeb {
		return string(normalizedType) + "|" + NormalizeWebRuleValue(target)
	}
	return string(normalizedType) + "|" + NormalizeRuleValue(target)
}

func max(a, b int) int {
	if a > b {
		return a
	}
	return b
}

func streakFromDays(days map[string]int) int {
	if len(days) == 0 {
		return 0
	}
	count := 0
	cursor := time.Now().In(time.Local)
	for {
		key := cursor.Format("2006-01-02")
		if _, ok := days[key]; !ok {
			break
		}
		count++
		cursor = cursor.AddDate(0, 0, -1)
	}
	return count
}
