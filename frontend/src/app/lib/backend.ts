import type {
  BlockMode,
  BreakPolicy,
  DashboardMetrics,
  EventsFilter,
  ExceptionRule,
  ExportResult,
  InstalledApp,
  IntegrityPolicy,
  LimitRule,
  PlatformInfo,
  ProtectionSettings,
  Rule,
  RuleType,
  Schedule,
  Session,
  TodayUsage,
  UsageEvent,
} from "@/types/backend";

type StartSessionInput = {
  mode: string;
  duration_minutes: number;
  infinite: boolean;
  locked: boolean;
};

type StopSessionInput = {
  typing_input: string;
  reason?: string;
  emergency_break?: boolean;
};

type RulesEnvelope = {
  items: Rule[];
  mode: BlockMode;
  effective_mode?: BlockMode;
  active_exceptions_count?: number;
  enforcement_health?: string;
};

type WailsGo = {
  SessionAPI?: {
    StartSession: (req: StartSessionInput) => Promise<Session>;
    StopSessionRequest: (req: StopSessionInput) => Promise<void>;
    GetActiveSession: () => Promise<Session | null>;
    GetSessionHistory: (limit: number) => Promise<Session[]>;
  };
  RulesAPI?: {
    GetRules: () => Promise<RulesEnvelope>;
    UpsertRule: (req: { id?: number; type: RuleType; value: string; enabled: boolean }) => Promise<Rule>;
    DeleteRule: (id: number) => Promise<void>;
    SetMode: (req: { mode: BlockMode }) => Promise<void>;
  };
  ScheduleAPI?: {
    GetSchedules: () => Promise<Schedule[]>;
    UpsertSchedule: (schedule: Schedule) => Promise<Schedule>;
    DeleteSchedule: (id: number) => Promise<void>;
    ToggleSchedule: (id: number, enabled: boolean) => Promise<void>;
  };
  ProtectionAPI?: {
    GetProtectionSettings: () => Promise<ProtectionSettings>;
    UpdateProtectionSettings: (settings: ProtectionSettings) => Promise<void>;
    SubmitTypingChallenge: (input: string) => Promise<boolean>;
  };
  LimitsAPI?: {
    GetLimitRules: () => Promise<LimitRule[]>;
    UpsertLimitRule: (rule: LimitRule) => Promise<LimitRule>;
    DeleteLimitRule: (id: number) => Promise<void>;
    GetTodayUsage: () => Promise<TodayUsage>;
  };
  ExceptionsAPI?: {
    GetExceptions: () => Promise<ExceptionRule[]>;
    UpsertException: (rule: ExceptionRule) => Promise<ExceptionRule>;
    DeleteException: (id: number) => Promise<void>;
  };
  AnalyticsAPI?: {
    GetDashboard: (rangeDays: number) => Promise<DashboardMetrics>;
    GetEvents: (filter: EventsFilter) => Promise<UsageEvent[]>;
    ExportEvents: (format: string, filter: EventsFilter) => Promise<ExportResult>;
  };
  IntegrityAPI?: {
    GetIntegrityPolicy: () => Promise<IntegrityPolicy>;
    UpdateIntegrityPolicy: (policy: IntegrityPolicy) => Promise<void>;
    RequestEmergencyBreak: (reason: string) => Promise<{ ok: boolean; until: string }>;
    GetBreakPolicy: () => Promise<BreakPolicy>;
    UpdateBreakPolicy: (policy: BreakPolicy) => Promise<void>;
  };
  SystemAPI?: {
    GetPlatformInfo: () => Promise<PlatformInfo> | PlatformInfo;
    ListInstalledApps: () => Promise<InstalledApp[]> | InstalledApp[];
  };
};

type RuntimeBridge = {
  EventsOn?: (name: string, cb: (payload: any) => void) => (() => void) | void;
  EventsOff?: (name: string) => void;
};

declare global {
  interface Window {
    go?: {
      ui?: WailsGo;
    };
    runtime?: RuntimeBridge;
  }
}

function wails(): WailsGo {
  const bridge = window.go?.ui;
  if (!bridge) {
    throw new Error("NeuroForge desktop backend is unavailable. Run the packaged Wails app, not the browser shell.");
  }
  return bridge;
}

function runtime(): RuntimeBridge | undefined {
  return window.runtime;
}

function requireApi<K extends keyof WailsGo>(name: K): NonNullable<WailsGo[K]> {
  const api = wails()[name];
  if (!api) {
    throw new Error(`${String(name)} is not available from the desktop backend.`);
  }
  return api as NonNullable<WailsGo[K]>;
}

export async function startSession(input: StartSessionInput): Promise<Session> {
  return requireApi("SessionAPI").StartSession(input);
}

export async function stopSessionRequest(input: StopSessionInput): Promise<void> {
  return requireApi("SessionAPI").StopSessionRequest(input);
}

export async function getActiveSession(): Promise<Session | null> {
  return requireApi("SessionAPI").GetActiveSession();
}

export async function getSessionHistory(limit = 50): Promise<Session[]> {
  return requireApi("SessionAPI").GetSessionHistory(limit);
}

export async function getRules(): Promise<RulesEnvelope> {
  return requireApi("RulesAPI").GetRules();
}

export async function upsertRule(req: { id?: number; type: RuleType; value: string; enabled: boolean }): Promise<Rule> {
  return requireApi("RulesAPI").UpsertRule(req);
}

export async function deleteRule(id: number): Promise<void> {
  return requireApi("RulesAPI").DeleteRule(id);
}

export async function setMode(mode: BlockMode): Promise<void> {
  return requireApi("RulesAPI").SetMode({ mode });
}

export async function getSchedules(): Promise<Schedule[]> {
  return requireApi("ScheduleAPI").GetSchedules();
}

export async function upsertSchedule(schedule: Schedule): Promise<Schedule> {
  return requireApi("ScheduleAPI").UpsertSchedule(schedule);
}

export async function deleteSchedule(id: number): Promise<void> {
  return requireApi("ScheduleAPI").DeleteSchedule(id);
}

export async function toggleSchedule(id: number, enabled: boolean): Promise<void> {
  return requireApi("ScheduleAPI").ToggleSchedule(id, enabled);
}

export async function getProtectionSettings(): Promise<ProtectionSettings> {
  return requireApi("ProtectionAPI").GetProtectionSettings();
}

export async function updateProtectionSettings(settings: ProtectionSettings): Promise<void> {
  return requireApi("ProtectionAPI").UpdateProtectionSettings(settings);
}

export async function submitTypingChallenge(input: string): Promise<boolean> {
  return requireApi("ProtectionAPI").SubmitTypingChallenge(input);
}

export async function getLimitRules(): Promise<LimitRule[]> {
  return requireApi("LimitsAPI").GetLimitRules();
}

export async function upsertLimitRule(rule: LimitRule): Promise<LimitRule> {
  return requireApi("LimitsAPI").UpsertLimitRule(rule);
}

export async function deleteLimitRule(id: number): Promise<void> {
  return requireApi("LimitsAPI").DeleteLimitRule(id);
}

export async function getTodayUsage(): Promise<TodayUsage> {
  return requireApi("LimitsAPI").GetTodayUsage();
}

export async function getExceptions(): Promise<ExceptionRule[]> {
  return requireApi("ExceptionsAPI").GetExceptions();
}

export async function upsertException(rule: ExceptionRule): Promise<ExceptionRule> {
  return requireApi("ExceptionsAPI").UpsertException(rule);
}

export async function deleteException(id: number): Promise<void> {
  return requireApi("ExceptionsAPI").DeleteException(id);
}

export async function getDashboard(rangeDays = 7): Promise<DashboardMetrics> {
  return requireApi("AnalyticsAPI").GetDashboard(rangeDays);
}

export async function getEvents(filter: EventsFilter): Promise<UsageEvent[]> {
  return requireApi("AnalyticsAPI").GetEvents(filter);
}

export async function exportEvents(format: string, filter: EventsFilter): Promise<ExportResult> {
  return requireApi("AnalyticsAPI").ExportEvents(format, filter);
}

export async function getIntegrityPolicy(): Promise<IntegrityPolicy> {
  return requireApi("IntegrityAPI").GetIntegrityPolicy();
}

export async function updateIntegrityPolicy(policy: IntegrityPolicy): Promise<void> {
  return requireApi("IntegrityAPI").UpdateIntegrityPolicy(policy);
}

export async function requestEmergencyBreak(reason: string): Promise<{ ok: boolean; until: string }> {
  return requireApi("IntegrityAPI").RequestEmergencyBreak(reason);
}

export async function getBreakPolicy(): Promise<BreakPolicy> {
  return requireApi("IntegrityAPI").GetBreakPolicy();
}

export async function updateBreakPolicy(policy: BreakPolicy): Promise<void> {
  return requireApi("IntegrityAPI").UpdateBreakPolicy(policy);
}

export async function getPlatformInfo(): Promise<PlatformInfo> {
  return requireApi("SystemAPI").GetPlatformInfo();
}

export async function listInstalledApps(): Promise<InstalledApp[]> {
  return requireApi("SystemAPI").ListInstalledApps();
}

export function onBackendEvent(
  name: string,
  handler: (payload: any) => void,
): () => void {
  const rt = runtime();
  if (!rt?.EventsOn) return () => {};
  const off = rt.EventsOn(name, handler);
  if (typeof off === "function") return off;
  return () => {
    rt.EventsOff?.(name);
  };
}
