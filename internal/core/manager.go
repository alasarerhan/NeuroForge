package core

import (
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"runtime"
	"strings"
	"sync"
	"time"
)

type Manager struct {
	store   *Store
	bus     *EventBus
	blocker Blocker

	mu             sync.Mutex
	activeSession  *Session
	sessionCancel  context.CancelFunc
	scheduleStop   context.CancelFunc
	eventStop      context.CancelFunc
	lastSchedule   map[int64]time.Time
	limitNotified  map[string]time.Time
	cooldownUntil  time.Time
	emergencyUntil time.Time
}

func NewManager(store *Store, bus *EventBus, blocker Blocker) *Manager {
	return &Manager{
		store:         store,
		bus:           bus,
		blocker:       blocker,
		lastSchedule:  map[int64]time.Time{},
		limitNotified: map[string]time.Time{},
	}
}

func (m *Manager) Start(ctx context.Context) error {
	active, err := m.store.ActiveSession(ctx)
	if err != nil {
		return err
	}
	if active != nil {
		m.activeSession = active
		m.runSessionLoop(*active)
	}
	loopCtx, cancel := context.WithCancel(context.Background())
	m.scheduleStop = cancel
	go m.runScheduleLoop(loopCtx)

	eventCtx, eventCancel := context.WithCancel(context.Background())
	m.eventStop = eventCancel
	go m.runEventPersistLoop(eventCtx)
	return nil
}

func (m *Manager) Shutdown(ctx context.Context) {
	m.mu.Lock()
	if m.sessionCancel != nil {
		m.sessionCancel()
		m.sessionCancel = nil
	}
	if m.scheduleStop != nil {
		m.scheduleStop()
		m.scheduleStop = nil
	}
	if m.eventStop != nil {
		m.eventStop()
		m.eventStop = nil
	}
	m.mu.Unlock()
	_ = m.blocker.Clear(ctx)
}

func (m *Manager) StartSession(ctx context.Context, req StartSessionRequest) (*Session, error) {
	m.mu.Lock()
	defer m.mu.Unlock()

	if m.activeSession != nil && m.activeSession.State == SessionStateRunning {
		return nil, errors.New("session already running")
	}

	if denied, err := m.limitDeniedSet(ctx); err == nil {
		if _, hit := denied[exceptionKey(TargetTypeAny, "")]; hit {
			return nil, errors.New("daily limit reached")
		}
	} else {
		return nil, err
	}

	if !req.Infinite && req.DurationMinutes <= 0 {
		return nil, errors.New("duration_minutes must be positive for finite sessions")
	}
	if req.Mode == "" {
		req.Mode = "manual"
	}
	now := time.Now().UTC()
	session := Session{
		ID:              fmt.Sprintf("%d", now.UnixNano()),
		Mode:            req.Mode,
		StartedAt:       now,
		Locked:          req.Locked,
		State:           SessionStateRunning,
		Infinite:        req.Infinite,
		DurationMinutes: req.DurationMinutes,
	}
	if !session.Infinite {
		end := session.StartedAt.Add(time.Duration(session.DurationMinutes) * time.Minute)
		session.EndsAt = &end
	}
	if err := m.store.SaveSession(ctx, session); err != nil {
		return nil, err
	}
	dateKey := todayKey()
	_ = m.store.IncrementDailyUsage(ctx, dateKey, TargetTypeAny, "", 0, 1)
	_ = m.store.RecordUsageEvent(ctx, UsageEvent{
		TS:        now,
		EventType: UsageEventSessionStart,
		SessionID: session.ID,
		Metadata:  `{"mode":"` + req.Mode + `"}`,
	})

	if err := m.applyBlockers(ctx); err != nil {
		m.bus.Publish("blocker:hit", map[string]any{"type": "warning", "value": err.Error(), "at": now})
	}
	m.activeSession = &session
	m.runSessionLoop(session)
	m.bus.Publish("session:state_changed", session)
	return &session, nil
}

func (m *Manager) StopSessionRequest(ctx context.Context, req StopSessionRequest) error {
	m.mu.Lock()
	defer m.mu.Unlock()
	if m.activeSession == nil {
		return nil
	}

	integrity, err := m.store.IntegrityPolicy(ctx)
	if err != nil {
		return err
	}
	if req.EmergencyBreak {
		return m.requestEmergencyBreakLocked(ctx, req.Reason)
	}

	if time.Now().UTC().Before(m.cooldownUntil) {
		return errors.New("cooldown active before another stop request")
	}

	protection, err := m.store.Protection(ctx)
	if err != nil {
		return err
	}
	requireTyping := protection.RequireTypingTest && integrity.RequireTyping
	if requireTyping && !ValidateTypingChallenge(protection, req.TypingInput) {
		m.cooldownUntil = time.Now().UTC().Add(time.Duration(integrity.CooldownSeconds) * time.Second)
		m.bus.Publish("protection:challenge_required", map[string]any{"message": "Typing challenge failed"})
		_ = m.store.RecordUsageEvent(ctx, UsageEvent{
			TS:        time.Now().UTC(),
			EventType: UsageEventChallengeFail,
			SessionID: m.activeSession.ID,
			Metadata:  `{"reason":"typing_mismatch"}`,
		})
		return errors.New("typing challenge mismatch")
	}
	if requireTyping {
		_ = m.store.RecordUsageEvent(ctx, UsageEvent{
			TS:        time.Now().UTC(),
			EventType: UsageEventChallengeSuccess,
			SessionID: m.activeSession.ID,
			Metadata:  `{"reason":"typing_ok"}`,
		})
	}
	if strings.TrimSpace(req.Reason) == "" {
		req.Reason = "user_request"
	}
	return m.completeActiveSessionLocked(ctx, req.Reason)
}

func (m *Manager) requestEmergencyBreakLocked(ctx context.Context, reason string) error {
	if m.activeSession == nil {
		return errors.New("no active session")
	}
	integrity, err := m.store.IntegrityPolicy(ctx)
	if err != nil {
		return err
	}
	if !integrity.AllowEmergencyBreak {
		return errors.New("emergency break disabled by policy")
	}
	breakPolicy, err := m.store.BreakPolicy(ctx)
	if err != nil {
		return err
	}
	dateKey := todayKey()
	_, usedBreaks, err := m.store.DailyUsage(ctx, dateKey, TargetTypeApp, "__break__")
	if err != nil {
		return err
	}
	if breakPolicy.Enabled && usedBreaks >= breakPolicy.DailyBreakCount {
		return errors.New("daily break quota exhausted")
	}
	m.emergencyUntil = time.Now().UTC().Add(time.Duration(breakPolicy.BreakMinutes) * time.Minute)
	_ = m.store.IncrementDailyUsage(ctx, dateKey, TargetTypeApp, "__break__", breakPolicy.BreakMinutes, 1)
	if strings.TrimSpace(reason) == "" {
		reason = "emergency_break"
	}
	_ = m.store.RecordUsageEvent(ctx, UsageEvent{
		TS:         time.Now().UTC(),
		EventType:  UsageEventOverride,
		SessionID:  m.activeSession.ID,
		TargetType: TargetTypeAny,
		Metadata:   `{"reason":"` + reason + `","minutes":` + fmt.Sprintf("%d", breakPolicy.BreakMinutes) + `}`,
	})
	m.bus.Publish("session:state_changed", map[string]any{"state": "emergency_break", "until": m.emergencyUntil})
	return m.blocker.Clear(ctx)
}

func (m *Manager) GetActiveSession(ctx context.Context) (*Session, error) {
	m.mu.Lock()
	defer m.mu.Unlock()

	var base *Session
	if m.activeSession != nil {
		copy := *m.activeSession
		base = &copy
	} else {
		active, err := m.store.ActiveSession(ctx)
		if err != nil {
			return nil, err
		}
		base = active
	}
	if base == nil {
		return nil, nil
	}
	remaining, _ := m.remainingBudgetMinutes(ctx)
	integrity, _ := m.store.IntegrityPolicy(ctx)
	base.RemainingBudgetMinutes = remaining
	base.Strictness = string(integrity.Strictness)
	base.ResumeRequired = true
	return base, nil
}

func (m *Manager) GetSessionHistory(ctx context.Context, limit int) ([]Session, error) {
	return m.store.SessionHistory(ctx, limit)
}

func (m *Manager) GetRules(ctx context.Context) ([]Rule, error) {
	return m.store.Rules(ctx)
}

func (m *Manager) GetRulesEnvelope(ctx context.Context) (map[string]any, error) {
	items, err := m.store.Rules(ctx)
	if err != nil {
		return nil, err
	}
	mode, err := m.store.BlockMode(ctx)
	if err != nil {
		return nil, err
	}
	exceptions, err := m.store.ActiveExceptionSet(ctx, time.Now().UTC())
	if err != nil {
		return nil, err
	}
	health := "ok"
	if mode == BlockModeWhitelist {
		health = "degraded_default_deny"
	}
	return map[string]any{
		"items":                   items,
		"mode":                    mode,
		"effective_mode":          mode,
		"active_exceptions_count": len(exceptions),
		"enforcement_health":      health,
	}, nil
}

func (m *Manager) UpsertRule(ctx context.Context, req UpsertRuleRequest) (Rule, error) {
	return m.store.UpsertRule(ctx, req)
}

func (m *Manager) DeleteRule(ctx context.Context, id int64) error {
	return m.store.DeleteRule(ctx, id)
}

func (m *Manager) GetMode(ctx context.Context) (BlockMode, error) {
	return m.store.BlockMode(ctx)
}

func (m *Manager) SetMode(ctx context.Context, req SetModeRequest) error {
	return m.store.SetBlockMode(ctx, req.Mode)
}

func (m *Manager) GetSchedules(ctx context.Context) ([]Schedule, error) {
	return m.store.Schedules(ctx)
}

func (m *Manager) UpsertSchedule(ctx context.Context, schedule Schedule) (Schedule, error) {
	return m.store.UpsertSchedule(ctx, schedule)
}

func (m *Manager) DeleteSchedule(ctx context.Context, id int64) error {
	return m.store.DeleteSchedule(ctx, id)
}

func (m *Manager) ToggleSchedule(ctx context.Context, id int64, enabled bool) error {
	return m.store.ToggleSchedule(ctx, id, enabled)
}

func (m *Manager) GetProtectionSettings(ctx context.Context) (ProtectionSettings, error) {
	return m.store.Protection(ctx)
}

func (m *Manager) UpdateProtectionSettings(ctx context.Context, settings ProtectionSettings) error {
	return m.store.SetProtection(ctx, settings)
}

func (m *Manager) SubmitTypingChallenge(ctx context.Context, input string) (bool, error) {
	settings, err := m.store.Protection(ctx)
	if err != nil {
		return false, err
	}
	return ValidateTypingChallenge(settings, input), nil
}

func (m *Manager) GetLimitRules(ctx context.Context) ([]LimitRule, error) {
	return m.store.LimitRules(ctx)
}

func (m *Manager) UpsertLimitRule(ctx context.Context, rule LimitRule) (LimitRule, error) {
	return m.store.UpsertLimitRule(ctx, rule)
}

func (m *Manager) DeleteLimitRule(ctx context.Context, id int64) error {
	return m.store.DeleteLimitRule(ctx, id)
}

func (m *Manager) GetTodayUsage(ctx context.Context) (TodayUsage, error) {
	return m.store.GetTodayUsage(ctx, todayKey())
}

func (m *Manager) GetExceptions(ctx context.Context) ([]ExceptionRule, error) {
	return m.store.ExceptionRules(ctx)
}

func (m *Manager) UpsertException(ctx context.Context, item ExceptionRule) (ExceptionRule, error) {
	return m.store.UpsertExceptionRule(ctx, item)
}

func (m *Manager) DeleteException(ctx context.Context, id int64) error {
	return m.store.DeleteExceptionRule(ctx, id)
}

func (m *Manager) GetDashboard(ctx context.Context, rangeDays int) (DashboardMetrics, error) {
	return m.store.Dashboard(ctx, rangeDays)
}

func (m *Manager) GetEvents(ctx context.Context, filter EventsFilter) ([]UsageEvent, error) {
	return m.store.UsageEvents(ctx, filter)
}

func (m *Manager) ExportEvents(ctx context.Context, format string, filter EventsFilter) (ExportResult, error) {
	return m.store.ExportEvents(ctx, format, filter)
}

func (m *Manager) GetIntegrityPolicy(ctx context.Context) (IntegrityPolicy, error) {
	return m.store.IntegrityPolicy(ctx)
}

func (m *Manager) UpdateIntegrityPolicy(ctx context.Context, policy IntegrityPolicy) error {
	return m.store.SetIntegrityPolicy(ctx, policy)
}

func (m *Manager) RequestEmergencyBreak(ctx context.Context, reason string) (map[string]any, error) {
	m.mu.Lock()
	defer m.mu.Unlock()
	if err := m.requestEmergencyBreakLocked(ctx, reason); err != nil {
		return nil, err
	}
	return map[string]any{"ok": true, "until": m.emergencyUntil}, nil
}

func (m *Manager) GetBreakPolicy(ctx context.Context) (BreakPolicy, error) {
	return m.store.BreakPolicy(ctx)
}

func (m *Manager) UpdateBreakPolicy(ctx context.Context, policy BreakPolicy) error {
	return m.store.SetBreakPolicy(ctx, policy)
}

func (m *Manager) ShouldCloseToTray(ctx context.Context) bool {
	active, err := m.GetActiveSession(ctx)
	if err != nil || active == nil || active.State != SessionStateRunning {
		return false
	}
	policy, err := m.store.IntegrityPolicy(ctx)
	if err != nil {
		return true
	}
	return policy.CloseToTrayWhenBusy
}

func (m *Manager) runSessionLoop(session Session) {
	if m.sessionCancel != nil {
		m.sessionCancel()
	}
	loopCtx, cancel := context.WithCancel(context.Background())
	m.sessionCancel = cancel
	go func() {
		tick := time.NewTicker(1 * time.Second)
		defer tick.Stop()
		enforceTick := time.NewTicker(2 * time.Second)
		defer enforceTick.Stop()
		usageTick := time.NewTicker(1 * time.Minute)
		defer usageTick.Stop()
		for {
			select {
			case <-loopCtx.Done():
				return
			case now := <-tick.C:
				remaining := RemainingSeconds(session, now.UTC())
				m.bus.Publish("session:tick", map[string]any{"session_id": session.ID, "remaining_seconds": remaining, "infinite": session.Infinite})
				if SessionCompleted(session, now.UTC()) {
					m.mu.Lock()
					_ = m.completeActiveSessionLocked(context.Background(), "completed")
					m.mu.Unlock()
					return
				}
			case <-usageTick.C:
				_ = m.store.IncrementDailyUsage(context.Background(), todayKey(), TargetTypeAny, "", 1, 0)
			case <-enforceTick.C:
				rules, err := m.store.Rules(context.Background())
				if err != nil {
					continue
				}
				mode, err := m.store.BlockMode(context.Background())
				if err != nil {
					continue
				}
				exceptions, err := m.store.ActiveExceptionSet(context.Background(), time.Now().UTC())
				if err != nil {
					continue
				}
				limitDenied, err := m.limitDeniedSet(context.Background())
				if err != nil {
					continue
				}
				m.blocker.EnforceApps(context.Background(), rules, mode, exceptions, limitDenied, m.bus)
			}
		}
	}()
}

func (m *Manager) completeActiveSessionLocked(ctx context.Context, reason string) error {
	if m.activeSession == nil {
		return nil
	}
	now := time.Now().UTC()
	current := *m.activeSession
	current.State = SessionStateCompleted
	current.EndsAt = &now
	if err := m.store.SaveSession(ctx, current); err != nil {
		return err
	}
	if m.sessionCancel != nil {
		m.sessionCancel()
		m.sessionCancel = nil
	}
	m.activeSession = nil
	if err := m.blocker.Clear(ctx); err != nil {
		m.bus.Publish("blocker:hit", map[string]any{"type": "warning", "value": err.Error(), "at": now})
	}
	meta := map[string]any{"reason": reason}
	payload, _ := json.Marshal(meta)
	_ = m.store.RecordUsageEvent(ctx, UsageEvent{TS: now, EventType: UsageEventSessionStop, SessionID: current.ID, Metadata: string(payload)})
	m.bus.Publish("session:state_changed", current)
	return nil
}

func (m *Manager) applyBlockers(ctx context.Context) error {
	active, err := m.store.ActiveSession(ctx)
	if err != nil {
		return err
	}
	if active == nil {
		return m.blocker.Clear(ctx)
	}
	if time.Now().UTC().Before(m.emergencyUntil) {
		return m.blocker.Clear(ctx)
	}
	rules, err := m.store.Rules(ctx)
	if err != nil {
		return err
	}
	mode, err := m.store.BlockMode(ctx)
	if err != nil {
		return err
	}
	exceptions, err := m.store.ActiveExceptionSet(ctx, time.Now().UTC())
	if err != nil {
		return err
	}
	limitDenied, err := m.limitDeniedSet(ctx)
	if err != nil {
		return err
	}
	return m.blocker.Apply(ctx, rules, mode, exceptions, limitDenied)
}

func (m *Manager) limitDeniedSet(ctx context.Context) (map[string]struct{}, error) {
	rules, err := m.store.LimitRules(ctx)
	if err != nil {
		return nil, err
	}
	dateKey := todayKey()
	denied := map[string]struct{}{}
	now := time.Now().UTC()
	for _, rule := range rules {
		if !rule.Enabled {
			continue
		}
		minutesUsed, launchesUsed, err := m.store.DailyUsage(ctx, dateKey, rule.TargetType, rule.Target)
		if err != nil {
			return nil, err
		}
		hit := false
		if rule.DailyMinutes > 0 && minutesUsed >= rule.DailyMinutes {
			hit = true
		}
		if rule.DailyLaunches > 0 && launchesUsed >= rule.DailyLaunches {
			hit = true
		}
		if !hit {
			continue
		}
		key := exceptionKey(rule.TargetType, rule.Target)
		denied[key] = struct{}{}
		if prev, ok := m.limitNotified[key]; !ok || now.Sub(prev) > 45*time.Second {
			m.limitNotified[key] = now
			meta := map[string]any{"target_type": rule.TargetType, "target": rule.Target}
			payload, _ := json.Marshal(meta)
			_ = m.store.RecordUsageEvent(ctx, UsageEvent{TS: now, EventType: UsageEventLimitHit, TargetType: rule.TargetType, Target: rule.Target, Metadata: string(payload)})
			m.bus.Publish("blocker:hit", map[string]any{"type": "limit", "value": key, "at": now})
		}
	}
	return denied, nil
}

func (m *Manager) remainingBudgetMinutes(ctx context.Context) (int, error) {
	rules, err := m.store.LimitRules(ctx)
	if err != nil {
		return 0, err
	}
	if len(rules) == 0 {
		return 0, nil
	}
	dateKey := todayKey()
	remaining := 0
	for _, rule := range rules {
		if !rule.Enabled || rule.TargetType != TargetTypeAny || rule.DailyMinutes <= 0 {
			continue
		}
		minutesUsed, _, err := m.store.DailyUsage(ctx, dateKey, TargetTypeAny, "")
		if err != nil {
			return 0, err
		}
		candidate := rule.DailyMinutes - minutesUsed
		if candidate < 0 {
			candidate = 0
		}
		if remaining == 0 || candidate < remaining {
			remaining = candidate
		}
	}
	return remaining, nil
}

func (m *Manager) runScheduleLoop(ctx context.Context) {
	ticker := time.NewTicker(30 * time.Second)
	defer ticker.Stop()
	for {
		select {
		case <-ctx.Done():
			return
		case now := <-ticker.C:
			schedules, err := m.store.Schedules(context.Background())
			if err != nil {
				continue
			}
			for _, sch := range schedules {
				if ShouldTriggerSchedule(sch, now, m.lastSchedule) {
					_, _ = m.StartSession(context.Background(), StartSessionRequest{
						Mode:            "scheduled",
						DurationMinutes: sch.DurationMinutes,
						Infinite:        sch.Infinite,
						Locked:          sch.Locked,
					})
					m.lastSchedule[sch.ID] = now
				}
			}
		}
	}
}

func (m *Manager) runEventPersistLoop(ctx context.Context) {
	if m.bus == nil {
		return
	}
	ch := m.bus.Subscribe()
	defer m.bus.Unsubscribe(ch)
	for {
		select {
		case <-ctx.Done():
			return
		case ev, ok := <-ch:
			if !ok {
				return
			}
			if ev.Name != "blocker:hit" && ev.Name != "protection:challenge_required" {
				continue
			}
			eventType := UsageEventBlockHit
			if ev.Name == "protection:challenge_required" {
				eventType = UsageEventChallengeFail
			}
			payload, _ := json.Marshal(ev.Payload)
			_ = m.store.RecordUsageEvent(context.Background(), UsageEvent{
				TS:         time.Now().UTC(),
				EventType:  eventType,
				TargetType: TargetTypeAny,
				Metadata:   string(payload),
			})
		}
	}
}

func todayKey() string {
	return time.Now().In(time.Local).Format("2006-01-02")
}

func IsWindowsPlatform() bool {
	return runtime.GOOS == "windows"
}

func CurrentPlatformInfo() PlatformInfo {
	dataRoot := DataRoot()
	info := PlatformInfo{
		OS:                         runtime.GOOS,
		Arch:                       runtime.GOARCH,
		DataRoot:                   dataRoot,
		HostsPath:                  platformHostsPath(dataRoot),
		WebBlockingSupported:       runtime.GOOS == "windows" || runtime.GOOS == "darwin" || runtime.GOOS == "linux",
		AppBlockingSupported:       runtime.GOOS == "windows" || runtime.GOOS == "darwin",
		RequiresWebBlockingConsent: runtime.GOOS == "darwin" || runtime.GOOS == "linux",
	}
	switch runtime.GOOS {
	case "windows":
		info.AppNameExamples = []string{"discord.exe", "chrome.exe", "steam.exe"}
	case "darwin":
		info.AppNameExamples = []string{"Discord", "Google Chrome", "Steam"}
	default:
		info.AppNameExamples = []string{"discord", "chrome", "steam"}
	}
	return info
}
