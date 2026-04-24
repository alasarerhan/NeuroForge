package core

import "time"

type RuleType string

type BlockMode string

type SessionState string

type TargetType string

type StrictnessPreset string

type UsageEventType string

const (
	RuleTypeWeb RuleType = "web"
	RuleTypeApp RuleType = "app"

	BlockModeWhitelist BlockMode = "whitelist"
	BlockModeBlacklist BlockMode = "blacklist"

	SessionStateIdle      SessionState = "idle"
	SessionStateRunning   SessionState = "running"
	SessionStateCompleted SessionState = "completed"

	TargetTypeAny TargetType = "any"
	TargetTypeWeb TargetType = "web"
	TargetTypeApp TargetType = "app"

	StrictnessBalanced StrictnessPreset = "balanced"
	StrictnessHard     StrictnessPreset = "hard"
	StrictnessSoft     StrictnessPreset = "soft"

	UsageEventSessionStart     UsageEventType = "session_start"
	UsageEventSessionStop      UsageEventType = "session_stop"
	UsageEventBlockHit         UsageEventType = "block_hit"
	UsageEventLimitHit         UsageEventType = "limit_hit"
	UsageEventOverride         UsageEventType = "override"
	UsageEventChallengeFail    UsageEventType = "challenge_fail"
	UsageEventChallengeSuccess UsageEventType = "challenge_success"
)

type Session struct {
	ID                     string       `json:"id"`
	Mode                   string       `json:"mode"`
	StartedAt              time.Time    `json:"started_at"`
	EndsAt                 *time.Time   `json:"ends_at,omitempty"`
	Locked                 bool         `json:"locked"`
	State                  SessionState `json:"state"`
	Infinite               bool         `json:"infinite"`
	DurationMinutes        int          `json:"duration_minutes"`
	RemainingBudgetMinutes int          `json:"remaining_budget_minutes"`
	Strictness             string       `json:"strictness"`
	ResumeRequired         bool         `json:"resume_required"`
}

type Rule struct {
	ID      int64    `json:"id"`
	Type    RuleType `json:"type"`
	Value   string   `json:"value"`
	Enabled bool     `json:"enabled"`
}

type Schedule struct {
	ID              int64  `json:"id"`
	Weekdays        []int  `json:"weekdays"`
	StartTime       string `json:"start_time"`
	DurationMinutes int    `json:"duration_minutes"`
	Infinite        bool   `json:"infinite"`
	Enabled         bool   `json:"enabled"`
	Locked          bool   `json:"locked"`
	Mode            string `json:"mode"`
}

type ProtectionSettings struct {
	PreventTermination bool   `json:"prevent_termination"`
	RequireTypingTest  bool   `json:"require_typing_test"`
	ChallengeText      string `json:"challenge_text"`
}

type IntegrityPolicy struct {
	Strictness          StrictnessPreset `json:"strictness"`
	RequireTyping       bool             `json:"require_typing"`
	CooldownSeconds     int              `json:"cooldown_seconds"`
	AllowEmergencyBreak bool             `json:"allow_emergency_break"`
	CloseToTrayWhenBusy bool             `json:"close_to_tray_when_busy"`
}

type BreakPolicy struct {
	Enabled          bool `json:"enabled"`
	DailyBreakCount  int  `json:"daily_break_count"`
	BreakMinutes     int  `json:"break_minutes"`
	UsedBreaksToday  int  `json:"used_breaks_today"`
	UsedMinutesToday int  `json:"used_minutes_today"`
}

type LimitRule struct {
	ID            int64      `json:"id"`
	TargetType    TargetType `json:"target_type"`
	Target        string     `json:"target"`
	DailyMinutes  int        `json:"daily_minutes"`
	DailyLaunches int        `json:"daily_launches"`
	Enabled       bool       `json:"enabled"`
}

type ExceptionRule struct {
	ID         int64      `json:"id"`
	TargetType TargetType `json:"target_type"`
	Target     string     `json:"target"`
	StartAt    *time.Time `json:"start_at,omitempty"`
	EndAt      *time.Time `json:"end_at,omitempty"`
	Reason     string     `json:"reason"`
	Enabled    bool       `json:"enabled"`
}

type TodayUsage struct {
	Date           string `json:"date"`
	FocusMinutes   int    `json:"focus_minutes"`
	BlockedHits    int    `json:"blocked_hits"`
	LimitHits      int    `json:"limit_hits"`
	LaunchesUsed   int    `json:"launches_used"`
	RemainingQuota int    `json:"remaining_quota"`
}

type UsageEvent struct {
	ID         int64          `json:"id"`
	TS         time.Time      `json:"ts"`
	EventType  UsageEventType `json:"event_type"`
	SessionID  string         `json:"session_id"`
	TargetType TargetType     `json:"target_type"`
	Target     string         `json:"target"`
	Metadata   string         `json:"metadata"`
}

type DashboardMetrics struct {
	RangeDays         int         `json:"range_days"`
	TotalFocusMinutes int         `json:"total_focus_minutes"`
	CurrentStreakDays int         `json:"current_streak_days"`
	TopBlockedTargets []TopTarget `json:"top_blocked_targets"`
	BypassAttempts    int         `json:"bypass_attempts"`
	LimitHits         int         `json:"limit_hits"`
	ChallengeFailures int         `json:"challenge_failures"`
	SessionStops      int         `json:"session_stops"`
}

type TopTarget struct {
	Target string `json:"target"`
	Count  int    `json:"count"`
}

type EventsFilter struct {
	RangeDays int    `json:"range_days"`
	EventType string `json:"event_type"`
	Limit     int    `json:"limit"`
}

type ExportResult struct {
	Path   string `json:"path"`
	Format string `json:"format"`
	Count  int    `json:"count"`
}

type PlatformInfo struct {
	OS                         string   `json:"os"`
	Arch                       string   `json:"arch"`
	DataRoot                   string   `json:"data_root"`
	HostsPath                  string   `json:"hosts_path"`
	WebBlockingSupported       bool     `json:"web_blocking_supported"`
	AppBlockingSupported       bool     `json:"app_blocking_supported"`
	RequiresWebBlockingConsent bool     `json:"requires_web_blocking_consent"`
	AppNameExamples            []string `json:"app_name_examples"`
}

type InstalledApp struct {
	Name  string `json:"name"`
	Value string `json:"value"`
	Path  string `json:"path"`
}

type StartSessionRequest struct {
	Mode            string `json:"mode"`
	DurationMinutes int    `json:"duration_minutes"`
	Infinite        bool   `json:"infinite"`
	Locked          bool   `json:"locked"`
}

type StopSessionRequest struct {
	TypingInput    string `json:"typing_input"`
	Reason         string `json:"reason"`
	EmergencyBreak bool   `json:"emergency_break"`
}

type UpsertRuleRequest struct {
	ID      int64    `json:"id,omitempty"`
	Type    RuleType `json:"type"`
	Value   string   `json:"value"`
	Enabled bool     `json:"enabled"`
}

type SetModeRequest struct {
	Mode BlockMode `json:"mode"`
}

type ToggleScheduleRequest struct {
	Enabled bool `json:"enabled"`
}

const (
	DefaultChallengeText     = "Every moment of discipline is an investment in your future self."
	DefaultIntegrityCooldown = 15
)

var DefaultIntegrityPolicy = IntegrityPolicy{
	Strictness:          StrictnessBalanced,
	RequireTyping:       true,
	CooldownSeconds:     DefaultIntegrityCooldown,
	AllowEmergencyBreak: true,
	CloseToTrayWhenBusy: true,
}

var DefaultBreakPolicy = BreakPolicy{
	Enabled:         true,
	DailyBreakCount: 2,
	BreakMinutes:    5,
}
