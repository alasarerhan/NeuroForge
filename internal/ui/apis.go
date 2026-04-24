package ui

import (
	"context"

	"neuroforge/internal/core"
)

type SessionAPI struct {
	mgr *core.Manager
}

func (api *SessionAPI) StartSession(req core.StartSessionRequest) (*core.Session, error) {
	return api.mgr.StartSession(context.Background(), req)
}

func (api *SessionAPI) StopSessionRequest(req core.StopSessionRequest) error {
	return api.mgr.StopSessionRequest(context.Background(), req)
}

func (api *SessionAPI) GetActiveSession() (*core.Session, error) {
	return api.mgr.GetActiveSession(context.Background())
}

func (api *SessionAPI) GetSessionHistory(limit int) ([]core.Session, error) {
	return api.mgr.GetSessionHistory(context.Background(), limit)
}

type RulesAPI struct {
	mgr *core.Manager
}

func (api *RulesAPI) GetRules() (map[string]any, error) {
	return api.mgr.GetRulesEnvelope(context.Background())
}

func (api *RulesAPI) UpsertRule(req core.UpsertRuleRequest) (core.Rule, error) {
	return api.mgr.UpsertRule(context.Background(), req)
}

func (api *RulesAPI) DeleteRule(id int64) error {
	return api.mgr.DeleteRule(context.Background(), id)
}

func (api *RulesAPI) SetMode(req core.SetModeRequest) error {
	return api.mgr.SetMode(context.Background(), req)
}

type ScheduleAPI struct {
	mgr *core.Manager
}

func (api *ScheduleAPI) GetSchedules() ([]core.Schedule, error) {
	return api.mgr.GetSchedules(context.Background())
}

func (api *ScheduleAPI) UpsertSchedule(schedule core.Schedule) (core.Schedule, error) {
	return api.mgr.UpsertSchedule(context.Background(), schedule)
}

func (api *ScheduleAPI) DeleteSchedule(id int64) error {
	return api.mgr.DeleteSchedule(context.Background(), id)
}

func (api *ScheduleAPI) ToggleSchedule(id int64, enabled bool) error {
	return api.mgr.ToggleSchedule(context.Background(), id, enabled)
}

type ProtectionAPI struct {
	mgr *core.Manager
}

func (api *ProtectionAPI) GetProtectionSettings() (core.ProtectionSettings, error) {
	return api.mgr.GetProtectionSettings(context.Background())
}

func (api *ProtectionAPI) UpdateProtectionSettings(settings core.ProtectionSettings) error {
	return api.mgr.UpdateProtectionSettings(context.Background(), settings)
}

func (api *ProtectionAPI) SubmitTypingChallenge(input string) (bool, error) {
	return api.mgr.SubmitTypingChallenge(context.Background(), input)
}

type LimitsAPI struct {
	mgr *core.Manager
}

func (api *LimitsAPI) GetLimitRules() ([]core.LimitRule, error) {
	return api.mgr.GetLimitRules(context.Background())
}

func (api *LimitsAPI) UpsertLimitRule(rule core.LimitRule) (core.LimitRule, error) {
	return api.mgr.UpsertLimitRule(context.Background(), rule)
}

func (api *LimitsAPI) DeleteLimitRule(id int64) error {
	return api.mgr.DeleteLimitRule(context.Background(), id)
}

func (api *LimitsAPI) GetTodayUsage() (core.TodayUsage, error) {
	return api.mgr.GetTodayUsage(context.Background())
}

type ExceptionsAPI struct {
	mgr *core.Manager
}

func (api *ExceptionsAPI) GetExceptions() ([]core.ExceptionRule, error) {
	return api.mgr.GetExceptions(context.Background())
}

func (api *ExceptionsAPI) UpsertException(rule core.ExceptionRule) (core.ExceptionRule, error) {
	return api.mgr.UpsertException(context.Background(), rule)
}

func (api *ExceptionsAPI) DeleteException(id int64) error {
	return api.mgr.DeleteException(context.Background(), id)
}

type AnalyticsAPI struct {
	mgr *core.Manager
}

func (api *AnalyticsAPI) GetDashboard(rangeDays int) (core.DashboardMetrics, error) {
	return api.mgr.GetDashboard(context.Background(), rangeDays)
}

func (api *AnalyticsAPI) GetEvents(filter core.EventsFilter) ([]core.UsageEvent, error) {
	return api.mgr.GetEvents(context.Background(), filter)
}

func (api *AnalyticsAPI) ExportEvents(format string, filter core.EventsFilter) (core.ExportResult, error) {
	return api.mgr.ExportEvents(context.Background(), format, filter)
}

type IntegrityAPI struct {
	mgr *core.Manager
}

func (api *IntegrityAPI) GetIntegrityPolicy() (core.IntegrityPolicy, error) {
	return api.mgr.GetIntegrityPolicy(context.Background())
}

func (api *IntegrityAPI) UpdateIntegrityPolicy(policy core.IntegrityPolicy) error {
	return api.mgr.UpdateIntegrityPolicy(context.Background(), policy)
}

func (api *IntegrityAPI) RequestEmergencyBreak(reason string) (map[string]any, error) {
	return api.mgr.RequestEmergencyBreak(context.Background(), reason)
}

func (api *IntegrityAPI) GetBreakPolicy() (core.BreakPolicy, error) {
	return api.mgr.GetBreakPolicy(context.Background())
}

func (api *IntegrityAPI) UpdateBreakPolicy(policy core.BreakPolicy) error {
	return api.mgr.UpdateBreakPolicy(context.Background(), policy)
}

type SystemAPI struct{}

func (api *SystemAPI) GetPlatformInfo() core.PlatformInfo {
	return core.CurrentPlatformInfo()
}

func (api *SystemAPI) ListInstalledApps() []core.InstalledApp {
	return core.InstalledApps()
}
