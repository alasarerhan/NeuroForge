package core

import (
	"context"
	"database/sql"
	"encoding/json"
	"errors"
	"fmt"
	"os"
	"path/filepath"
	"runtime"
	"strings"
	"time"

	_ "modernc.org/sqlite"
)

var ErrNotFound = errors.New("not found")

type Store struct {
	db *sql.DB
}

func DataRoot() string {
	if runtime.GOOS == "windows" {
		if pd := os.Getenv("ProgramData"); pd != "" {
			return filepath.Join(pd, "NeuroForge")
		}
	}
	if runtime.GOOS == "darwin" {
		if configDir, err := os.UserConfigDir(); err == nil && configDir != "" {
			return filepath.Join(configDir, "NeuroForge")
		}
	}
	return filepath.Join(os.TempDir(), "NeuroForge")
}

func OpenStore(ctx context.Context, dataRoot string) (*Store, error) {
	if err := os.MkdirAll(dataRoot, 0o755); err != nil {
		return nil, err
	}
	db, err := sql.Open("sqlite", filepath.Join(dataRoot, "data.db"))
	if err != nil {
		return nil, err
	}
	if _, err := db.ExecContext(ctx, "PRAGMA journal_mode=WAL;"); err != nil {
		return nil, err
	}
	s := &Store{db: db}
	if err := s.migrate(ctx); err != nil {
		return nil, err
	}
	if err := s.seedDefaults(ctx); err != nil {
		return nil, err
	}
	return s, nil
}

func (s *Store) Close() error { return s.db.Close() }

func (s *Store) migrate(ctx context.Context) error {
	const migrationSQL = `
CREATE TABLE IF NOT EXISTS settings (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS sessions (
  id TEXT PRIMARY KEY,
  mode TEXT NOT NULL,
  started_at TEXT NOT NULL,
  ends_at TEXT,
  locked INTEGER NOT NULL,
  state TEXT NOT NULL,
  infinite INTEGER NOT NULL,
  duration_minutes INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS rules (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  type TEXT NOT NULL,
  value TEXT NOT NULL,
  enabled INTEGER NOT NULL,
  UNIQUE(type, value)
);

CREATE TABLE IF NOT EXISTS schedules (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  weekdays TEXT NOT NULL,
  start_time TEXT NOT NULL,
  duration_minutes INTEGER NOT NULL,
  infinite INTEGER NOT NULL,
  enabled INTEGER NOT NULL,
  locked INTEGER NOT NULL,
  mode TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS limit_rules (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  target_type TEXT NOT NULL,
  target TEXT NOT NULL,
  daily_minutes INTEGER NOT NULL,
  daily_launches INTEGER NOT NULL,
  enabled INTEGER NOT NULL,
  UNIQUE(target_type, target)
);

CREATE TABLE IF NOT EXISTS exception_rules (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  target_type TEXT NOT NULL,
  target TEXT NOT NULL,
  start_at TEXT,
  end_at TEXT,
  reason TEXT NOT NULL,
  enabled INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS usage_events (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  ts TEXT NOT NULL,
  event_type TEXT NOT NULL,
  session_id TEXT NOT NULL,
  target_type TEXT NOT NULL,
  target TEXT NOT NULL,
  metadata TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS daily_usage_counters (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  date_key TEXT NOT NULL,
  target_type TEXT NOT NULL,
  target TEXT NOT NULL,
  minutes_used INTEGER NOT NULL,
  launches_used INTEGER NOT NULL,
  UNIQUE(date_key, target_type, target)
);`
	if _, err := s.db.ExecContext(ctx, migrationSQL); err != nil {
		return err
	}
	return s.migrateRulesUniqueConstraint(ctx)
}

func (s *Store) migrateRulesUniqueConstraint(ctx context.Context) error {
	rows, err := s.db.QueryContext(ctx, `PRAGMA index_list(rules);`)
	if err != nil {
		return err
	}
	defer rows.Close()

	hasValueOnlyUnique := false
	for rows.Next() {
		var seq int
		var name string
		var unique int
		var origin string
		var partial int
		if err := rows.Scan(&seq, &name, &unique, &origin, &partial); err != nil {
			return err
		}
		if unique != 1 {
			continue
		}
		infoRows, err := s.db.QueryContext(ctx, `PRAGMA index_info(`+name+`);`)
		if err != nil {
			return err
		}
		columns := []string{}
		for infoRows.Next() {
			var idxSeq int
			var cid int
			var column string
			if err := infoRows.Scan(&idxSeq, &cid, &column); err != nil {
				_ = infoRows.Close()
				return err
			}
			columns = append(columns, column)
		}
		if err := infoRows.Close(); err != nil {
			return err
		}
		if len(columns) == 1 && columns[0] == "value" {
			hasValueOnlyUnique = true
			break
		}
	}
	if err := rows.Err(); err != nil {
		return err
	}
	if !hasValueOnlyUnique {
		return nil
	}

	tx, err := s.db.BeginTx(ctx, nil)
	if err != nil {
		return err
	}
	defer tx.Rollback()
	if _, err := tx.ExecContext(ctx, `
CREATE TABLE rules_next (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  type TEXT NOT NULL,
  value TEXT NOT NULL,
  enabled INTEGER NOT NULL,
  UNIQUE(type, value)
);
INSERT INTO rules_next(id, type, value, enabled)
SELECT MIN(id), type, value, MAX(enabled)
FROM rules
GROUP BY type, value;
DROP TABLE rules;
ALTER TABLE rules_next RENAME TO rules;
`); err != nil {
		return err
	}
	return tx.Commit()
}

func (s *Store) seedDefaults(ctx context.Context) error {
	_, err := s.db.ExecContext(ctx, `INSERT OR IGNORE INTO settings(key, value) VALUES (?, ?);`, "block_mode", string(BlockModeBlacklist))
	if err != nil {
		return err
	}
	payload, _ := json.Marshal(ProtectionSettings{
		PreventTermination: true,
		RequireTypingTest:  true,
		ChallengeText:      DefaultChallengeText,
	})
	_, err = s.db.ExecContext(ctx, `INSERT OR IGNORE INTO settings(key, value) VALUES (?, ?);`, "protection_settings", string(payload))
	if err != nil {
		return err
	}
	integrityPayload, _ := json.Marshal(DefaultIntegrityPolicy)
	_, err = s.db.ExecContext(ctx, `INSERT OR IGNORE INTO settings(key, value) VALUES (?, ?);`, "integrity_policy", string(integrityPayload))
	if err != nil {
		return err
	}
	breakPayload, _ := json.Marshal(DefaultBreakPolicy)
	_, err = s.db.ExecContext(ctx, `INSERT OR IGNORE INTO settings(key, value) VALUES (?, ?);`, "break_policy", string(breakPayload))
	return err
}

func (s *Store) SaveSession(ctx context.Context, session Session) error {
	_, err := s.db.ExecContext(ctx, `
INSERT INTO sessions(id, mode, started_at, ends_at, locked, state, infinite, duration_minutes)
VALUES (?, ?, ?, ?, ?, ?, ?, ?)
ON CONFLICT(id) DO UPDATE SET
mode=excluded.mode,
started_at=excluded.started_at,
ends_at=excluded.ends_at,
locked=excluded.locked,
state=excluded.state,
infinite=excluded.infinite,
duration_minutes=excluded.duration_minutes;
`,
		session.ID,
		session.Mode,
		session.StartedAt.Format(time.RFC3339),
		nullTime(session.EndsAt),
		boolToInt(session.Locked),
		session.State,
		boolToInt(session.Infinite),
		session.DurationMinutes,
	)
	return err
}

func (s *Store) ActiveSession(ctx context.Context) (*Session, error) {
	row := s.db.QueryRowContext(ctx, `SELECT id, mode, started_at, ends_at, locked, state, infinite, duration_minutes FROM sessions WHERE state = ? ORDER BY started_at DESC LIMIT 1;`, SessionStateRunning)
	session, err := scanSession(row)
	if errors.Is(err, sql.ErrNoRows) {
		return nil, nil
	}
	return session, err
}

func (s *Store) SessionHistory(ctx context.Context, limit int) ([]Session, error) {
	if limit <= 0 {
		limit = 50
	}
	rows, err := s.db.QueryContext(ctx, `SELECT id, mode, started_at, ends_at, locked, state, infinite, duration_minutes FROM sessions ORDER BY started_at DESC LIMIT ?;`, limit)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	items := make([]Session, 0, limit)
	for rows.Next() {
		s, err := scanSession(rows)
		if err != nil {
			return nil, err
		}
		items = append(items, *s)
	}
	return items, rows.Err()
}

func (s *Store) Rules(ctx context.Context) ([]Rule, error) {
	rows, err := s.db.QueryContext(ctx, `SELECT id, type, value, enabled FROM rules ORDER BY id ASC;`)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	res := []Rule{}
	for rows.Next() {
		var r Rule
		var enabled int
		if err := rows.Scan(&r.ID, &r.Type, &r.Value, &enabled); err != nil {
			return nil, err
		}
		r.Enabled = enabled == 1
		res = append(res, r)
	}
	return res, rows.Err()
}

func (s *Store) UpsertRule(ctx context.Context, req UpsertRuleRequest) (Rule, error) {
	if req.Type != RuleTypeWeb && req.Type != RuleTypeApp {
		return Rule{}, fmt.Errorf("invalid rule type: %s", req.Type)
	}
	val := strings.TrimSpace(req.Value)
	if req.Type == RuleTypeWeb {
		val = NormalizeWebRuleValue(val)
	} else {
		val = NormalizeRuleValue(val)
	}
	if val == "" {
		return Rule{}, errors.New("rule value is required")
	}
	if req.ID == 0 {
		result, err := s.db.ExecContext(ctx, `
INSERT INTO rules(type, value, enabled) VALUES (?, ?, ?)
ON CONFLICT(type, value) DO UPDATE SET enabled=excluded.enabled;
`, req.Type, val, boolToInt(req.Enabled))
		if err != nil {
			return Rule{}, err
		}
		id, err := result.LastInsertId()
		if err != nil {
			return Rule{}, err
		}
		if id == 0 {
			row := s.db.QueryRowContext(ctx, `SELECT id FROM rules WHERE type=? AND value=?;`, req.Type, val)
			if err := row.Scan(&id); err != nil {
				return Rule{}, err
			}
		}
		return Rule{ID: id, Type: req.Type, Value: val, Enabled: req.Enabled}, nil
	}
	_, err := s.db.ExecContext(ctx, `UPDATE rules SET type=?, value=?, enabled=? WHERE id=?;`, req.Type, val, boolToInt(req.Enabled), req.ID)
	if err != nil {
		return Rule{}, err
	}
	return Rule{ID: req.ID, Type: req.Type, Value: val, Enabled: req.Enabled}, nil
}

func (s *Store) DeleteRule(ctx context.Context, id int64) error {
	result, err := s.db.ExecContext(ctx, `DELETE FROM rules WHERE id = ?;`, id)
	if err != nil {
		return err
	}
	affected, _ := result.RowsAffected()
	if affected == 0 {
		return ErrNotFound
	}
	return nil
}

func (s *Store) BlockMode(ctx context.Context) (BlockMode, error) {
	row := s.db.QueryRowContext(ctx, `SELECT value FROM settings WHERE key='block_mode';`)
	var mode string
	if err := row.Scan(&mode); err != nil {
		return "", err
	}
	return BlockMode(mode), nil
}

func (s *Store) SetBlockMode(ctx context.Context, mode BlockMode) error {
	if mode != BlockModeWhitelist && mode != BlockModeBlacklist {
		return fmt.Errorf("invalid block mode: %s", mode)
	}
	_, err := s.db.ExecContext(ctx, `INSERT INTO settings(key, value) VALUES ('block_mode', ?) ON CONFLICT(key) DO UPDATE SET value=excluded.value;`, mode)
	return err
}

func (s *Store) Schedules(ctx context.Context) ([]Schedule, error) {
	rows, err := s.db.QueryContext(ctx, `SELECT id, weekdays, start_time, duration_minutes, infinite, enabled, locked, mode FROM schedules ORDER BY id ASC;`)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	items := []Schedule{}
	for rows.Next() {
		var sItem Schedule
		var weekdays string
		var inf, en, locked int
		if err := rows.Scan(&sItem.ID, &weekdays, &sItem.StartTime, &sItem.DurationMinutes, &inf, &en, &locked, &sItem.Mode); err != nil {
			return nil, err
		}
		sItem.Infinite = inf == 1
		sItem.Enabled = en == 1
		sItem.Locked = locked == 1
		if err := json.Unmarshal([]byte(weekdays), &sItem.Weekdays); err != nil {
			return nil, err
		}
		items = append(items, sItem)
	}
	return items, rows.Err()
}

func (s *Store) UpsertSchedule(ctx context.Context, schedule Schedule) (Schedule, error) {
	if len(schedule.Weekdays) == 0 {
		schedule.Weekdays = []int{1, 2, 3, 4, 5}
	}
	if schedule.StartTime == "" {
		schedule.StartTime = "09:00"
	}
	if schedule.Mode == "" {
		schedule.Mode = "manual"
	}
	if !schedule.Infinite && schedule.DurationMinutes <= 0 {
		schedule.DurationMinutes = 60
	}
	wJSON, _ := json.Marshal(schedule.Weekdays)
	if schedule.ID == 0 {
		result, err := s.db.ExecContext(ctx, `INSERT INTO schedules(weekdays, start_time, duration_minutes, infinite, enabled, locked, mode) VALUES (?, ?, ?, ?, ?, ?, ?);`, string(wJSON), schedule.StartTime, schedule.DurationMinutes, boolToInt(schedule.Infinite), boolToInt(schedule.Enabled), boolToInt(schedule.Locked), schedule.Mode)
		if err != nil {
			return Schedule{}, err
		}
		id, err := result.LastInsertId()
		if err != nil {
			return Schedule{}, err
		}
		schedule.ID = id
		return schedule, nil
	}
	_, err := s.db.ExecContext(ctx, `UPDATE schedules SET weekdays=?, start_time=?, duration_minutes=?, infinite=?, enabled=?, locked=?, mode=? WHERE id=?;`, string(wJSON), schedule.StartTime, schedule.DurationMinutes, boolToInt(schedule.Infinite), boolToInt(schedule.Enabled), boolToInt(schedule.Locked), schedule.Mode, schedule.ID)
	return schedule, err
}

func (s *Store) DeleteSchedule(ctx context.Context, id int64) error {
	result, err := s.db.ExecContext(ctx, `DELETE FROM schedules WHERE id=?;`, id)
	if err != nil {
		return err
	}
	affected, _ := result.RowsAffected()
	if affected == 0 {
		return ErrNotFound
	}
	return nil
}

func (s *Store) ToggleSchedule(ctx context.Context, id int64, enabled bool) error {
	result, err := s.db.ExecContext(ctx, `UPDATE schedules SET enabled=? WHERE id=?;`, boolToInt(enabled), id)
	if err != nil {
		return err
	}
	affected, _ := result.RowsAffected()
	if affected == 0 {
		return ErrNotFound
	}
	return nil
}

func (s *Store) Protection(ctx context.Context) (ProtectionSettings, error) {
	row := s.db.QueryRowContext(ctx, `SELECT value FROM settings WHERE key='protection_settings';`)
	var raw string
	if err := row.Scan(&raw); err != nil {
		return ProtectionSettings{}, err
	}
	var p ProtectionSettings
	if err := json.Unmarshal([]byte(raw), &p); err != nil {
		return ProtectionSettings{}, err
	}
	if p.ChallengeText == "" {
		p.ChallengeText = DefaultChallengeText
	}
	return p, nil
}

func (s *Store) SetProtection(ctx context.Context, settings ProtectionSettings) error {
	if settings.ChallengeText == "" {
		settings.ChallengeText = DefaultChallengeText
	}
	payload, _ := json.Marshal(settings)
	_, err := s.db.ExecContext(ctx, `INSERT INTO settings(key, value) VALUES ('protection_settings', ?) ON CONFLICT(key) DO UPDATE SET value=excluded.value;`, string(payload))
	return err
}

func boolToInt(v bool) int {
	if v {
		return 1
	}
	return 0
}

func nullTime(v *time.Time) any {
	if v == nil {
		return nil
	}
	return v.Format(time.RFC3339)
}

type scanner interface {
	Scan(dest ...any) error
}

func scanSession(s scanner) (*Session, error) {
	var result Session
	var startedAtRaw string
	var endsAtRaw sql.NullString
	var locked, infinite int
	if err := s.Scan(&result.ID, &result.Mode, &startedAtRaw, &endsAtRaw, &locked, &result.State, &infinite, &result.DurationMinutes); err != nil {
		return nil, err
	}
	startedAt, err := time.Parse(time.RFC3339, startedAtRaw)
	if err != nil {
		return nil, err
	}
	result.StartedAt = startedAt
	if endsAtRaw.Valid {
		e, err := time.Parse(time.RFC3339, endsAtRaw.String)
		if err != nil {
			return nil, err
		}
		result.EndsAt = &e
	}
	result.Locked = locked == 1
	result.Infinite = infinite == 1
	return &result, nil
}
