export type RuleType = "web" | "app";
export type BlockMode = "whitelist" | "blacklist";
export type SessionState = "idle" | "running" | "completed";
export type TargetType = "any" | "web" | "app";
export type StrictnessPreset = "balanced" | "hard" | "soft";

export interface Session {
  id: string;
  mode: string;
  started_at: string;
  ends_at?: string;
  locked: boolean;
  state: SessionState;
  infinite: boolean;
  duration_minutes: number;
  remaining_budget_minutes?: number;
  strictness?: string;
  resume_required?: boolean;
}

export interface Rule {
  id: number;
  type: RuleType;
  value: string;
  enabled: boolean;
}

export interface Schedule {
  id: number;
  weekdays: number[];
  start_time: string;
  duration_minutes: number;
  infinite: boolean;
  enabled: boolean;
  locked: boolean;
  mode: string;
}

export interface ProtectionSettings {
  prevent_termination: boolean;
  require_typing_test: boolean;
  challenge_text: string;
}

export interface LimitRule {
  id: number;
  target_type: TargetType;
  target: string;
  daily_minutes: number;
  daily_launches: number;
  enabled: boolean;
}

export interface ExceptionRule {
  id: number;
  target_type: TargetType;
  target: string;
  start_at?: string;
  end_at?: string;
  reason: string;
  enabled: boolean;
}

export interface TodayUsage {
  date: string;
  focus_minutes: number;
  blocked_hits: number;
  limit_hits: number;
  launches_used: number;
  remaining_quota: number;
}

export interface TopTarget {
  target: string;
  count: number;
}

export interface DashboardMetrics {
  range_days: number;
  total_focus_minutes: number;
  current_streak_days: number;
  top_blocked_targets: TopTarget[];
  bypass_attempts: number;
  limit_hits: number;
  challenge_failures: number;
  session_stops: number;
}

export interface UsageEvent {
  id: number;
  ts: string;
  event_type: string;
  session_id: string;
  target_type: TargetType;
  target: string;
  metadata: string;
}

export interface EventsFilter {
  range_days: number;
  event_type: string;
  limit: number;
}

export interface ExportResult {
  path: string;
  format: string;
  count: number;
}

export interface PlatformInfo {
  os: string;
  arch: string;
  data_root: string;
  hosts_path: string;
  web_blocking_supported: boolean;
  app_blocking_supported: boolean;
  requires_web_blocking_consent: boolean;
  app_name_examples: string[];
}

export interface InstalledApp {
  name: string;
  value: string;
  path: string;
}

export interface IntegrityPolicy {
  strictness: StrictnessPreset;
  require_typing: boolean;
  cooldown_seconds: number;
  allow_emergency_break: boolean;
  close_to_tray_when_busy: boolean;
}

export interface BreakPolicy {
  enabled: boolean;
  daily_break_count: number;
  break_minutes: number;
  used_breaks_today: number;
  used_minutes_today: number;
}
