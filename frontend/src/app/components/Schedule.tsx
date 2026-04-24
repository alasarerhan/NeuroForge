import { useEffect, useState } from "react";
import { ChevronLeft, ChevronRight, Trash2 } from "lucide-react";
import { T } from "./tokens";
import {
  deleteLimitRule,
  deleteSchedule,
  getBreakPolicy,
  getLimitRules,
  getPlatformInfo,
  getSchedules,
  getTodayUsage,
  toggleSchedule,
  updateBreakPolicy,
  upsertLimitRule,
  upsertSchedule,
} from "@/app/lib/backend";
import type { BreakPolicy, LimitRule, PlatformInfo, Schedule as FocusSchedule, TargetType } from "@/types/backend";

const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const HOURS = Array.from({ length: 14 }, (_, i) => i + 7);

const defaultBreak: BreakPolicy = {
  enabled: true,
  daily_break_count: 2,
  break_minutes: 5,
  used_breaks_today: 0,
  used_minutes_today: 0,
};

function parseStartHour(startTime: string): number {
  const [hours] = startTime.split(":");
  const parsed = Number(hours);
  return Number.isFinite(parsed) ? parsed : 9;
}

function scheduleEndHour(schedule: FocusSchedule): number {
  if (schedule.infinite) return Math.min(21, parseStartHour(schedule.start_time) + 8);
  return parseStartHour(schedule.start_time) + Math.max(1, Math.ceil(schedule.duration_minutes / 60));
}

function weekLabel(offset: number): string {
  const base = new Date();
  base.setDate(base.getDate() + offset * 7);
  return base.toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });
}

export default function Schedule() {
  const [hours, setHours] = useState(2);
  const [infinite, setInfinite] = useState(false);
  const [week, setWeek] = useState(0);
  const [startTime, setStartTime] = useState("09:00");
  const [activeDays, setActiveDays] = useState([true, true, true, true, true, false, false]);
  const [isSaving, setIsSaving] = useState(false);
  const [schedules, setSchedules] = useState<FocusSchedule[]>([]);
  const [limitRules, setLimitRules] = useState<LimitRule[]>([]);
  const [todayFocus, setTodayFocus] = useState(0);
  const [todayLaunches, setTodayLaunches] = useState(0);
  const [breakPolicy, setBreakPolicy] = useState<BreakPolicy>(defaultBreak);
  const [limitTargetType, setLimitTargetType] = useState<TargetType>("any");
  const [limitTarget, setLimitTarget] = useState("");
  const [limitMinutes, setLimitMinutes] = useState(120);
  const [limitLaunches, setLimitLaunches] = useState(0);
  const [status, setStatus] = useState("");
  const [platform, setPlatform] = useState<PlatformInfo | null>(null);

  const refresh = async () => {
    const [items, limits, usage, policy, platformInfo] = await Promise.all([
      getSchedules(),
      getLimitRules(),
      getTodayUsage(),
      getBreakPolicy(),
      getPlatformInfo(),
    ]);
    setSchedules(items);
    setLimitRules(limits);
    setTodayFocus(usage.focus_minutes);
    setTodayLaunches(usage.launches_used);
    setBreakPolicy(policy);
    setPlatform(platformInfo);
  };

  useEffect(() => {
    void refresh().catch((err) => setStatus((err as Error).message || "Failed to load schedules"));
  }, []);

  const saveBreakPolicy = async (next: BreakPolicy) => {
    setBreakPolicy(next);
    try {
      await updateBreakPolicy(next);
      setStatus("Break policy updated");
    } catch (err) {
      setStatus((err as Error).message || "Failed to update break policy");
    }
  };

  const addLimitRule = async () => {
    const target = limitTargetType === "any" ? "" : limitTarget.trim();
    if (limitTargetType !== "any" && !target) return;
    try {
      await upsertLimitRule({
        id: 0,
        target_type: limitTargetType,
        target,
        daily_minutes: Math.max(0, limitMinutes),
        daily_launches: Math.max(0, limitLaunches),
        enabled: true,
      });
      setLimitTarget("");
      await refresh();
      setStatus("Limit rule saved");
    } catch (err) {
      setStatus((err as Error).message || "Failed to save limit rule");
    }
  };

  const setActiveSchedule = async (id: number) => {
    try {
      await Promise.all(schedules.map((schedule) => toggleSchedule(schedule.id, schedule.id === id)));
      await refresh();
      setStatus("Active schedule selected");
    } catch (err) {
      setStatus((err as Error).message || "Failed to update schedules");
    }
  };

  const disableAllSchedules = async () => {
    try {
      await Promise.all(schedules.map((schedule) => toggleSchedule(schedule.id, false)));
      await refresh();
      setStatus("All schedules paused");
    } catch (err) {
      setStatus((err as Error).message || "Failed to pause schedules");
    }
  };

  const toggleOneSchedule = async (schedule: FocusSchedule) => {
    try {
      await toggleSchedule(schedule.id, !schedule.enabled);
      await refresh();
      setStatus(!schedule.enabled ? "Schedule enabled" : "Schedule paused");
    } catch (err) {
      setStatus((err as Error).message || "Failed to update schedule");
    }
  };

  return (
    <div className="flex flex-col h-full" style={{ fontFamily: T.font, background: T.bg, padding: 32, gap: 20 }}>
      <div>
        <p style={{ color: T.primary, fontSize: 11, fontWeight: 600, letterSpacing: "0.16em", textTransform: "uppercase" }}>
          Focus OS
        </p>
        <h1 style={{ color: T.textPrimary, fontSize: 32, fontWeight: 600, lineHeight: 1.2, margin: 0 }}>
          Schedule & Limits
        </h1>
      </div>

      {status && (
        <div
          className="rounded-lg px-4 py-2"
          style={{ background: "rgba(157,0,255,0.1)", border: "1px solid rgba(157,0,255,0.25)", color: T.textPrimary, fontSize: 12 }}
        >
          {status}
        </div>
      )}

      <div className="flex flex-1 gap-6 min-h-0">
        <div
          className="flex-1 rounded-xl flex flex-col overflow-hidden min-h-0"
          style={{ background: T.surface, border: `1px solid ${T.border}`, boxShadow: T.shadowCard }}
        >
          <div className="flex items-center justify-between px-5 py-3.5 shrink-0" style={{ borderBottom: `1px solid ${T.border}` }}>
            <button
              onClick={() => setWeek((w) => w - 1)}
              style={{ width: 28, height: 28, color: T.textSecondary, background: "transparent", border: "none", cursor: "pointer" }}
            >
              <ChevronLeft size={16} />
            </button>

            <div className="flex items-center gap-3">
              <span style={{ color: T.textPrimary, fontSize: 14, fontWeight: 600 }}>Week of {weekLabel(week)}</span>
            </div>

            <button
              onClick={() => setWeek((w) => w + 1)}
              style={{ width: 28, height: 28, color: T.textSecondary, background: "transparent", border: "none", cursor: "pointer" }}
            >
              <ChevronRight size={16} />
            </button>
          </div>

          <div className="flex-1 overflow-auto">
            <div className="flex" style={{ minWidth: 500 }}>
              <div style={{ width: 52, flexShrink: 0 }}>
                <div style={{ height: 36 }} />
                {HOURS.map((h) => (
                  <div
                    key={h}
                    className="flex items-start justify-end pr-2 pt-1"
                    style={{ height: 44, color: T.disabled, fontSize: 10, fontFamily: T.fontMono }}
                  >
                    {String(h).padStart(2, "0")}:00
                  </div>
                ))}
              </div>

              {DAYS.map((day, dayIdx) => (
                <div key={day} className="flex-1 relative">
                  <div
                    className="flex items-center justify-center"
                    style={{
                      height: 36,
                      color: dayIdx < 5 ? T.textSecondary : T.disabled,
                      fontSize: 12,
                      fontWeight: 600,
                      borderBottom: `1px solid ${T.border}`,
                    }}
                  >
                    {day}
                  </div>
                  {HOURS.map((h) => (
                    <div
                      key={h}
                      style={{
                        height: 44,
                        borderBottom: "1px solid rgba(42,42,53,0.6)",
                        borderRight: dayIdx < DAYS.length - 1 ? "1px solid rgba(42,42,53,0.6)" : "none",
                      }}
                    />
                  ))}
                  {schedules
                    .filter((schedule) => schedule.enabled && schedule.weekdays.includes(dayIdx + 1))
                    .map((schedule) => {
                      const start = parseStartHour(schedule.start_time);
                      const end = scheduleEndHour(schedule);
                      if (end <= HOURS[0] || start >= HOURS[HOURS.length - 1] + 1) return null;
                      const visibleStart = Math.max(start, HOURS[0]);
                      const visibleEnd = Math.min(end, HOURS[HOURS.length - 1] + 1);
                      const topOffset = (visibleStart - 7) * 44 + 36;
                      const height = (visibleEnd - visibleStart) * 44;
                      return (
                        <div
                          key={`${schedule.id}-${dayIdx}`}
                          className="absolute rounded-lg flex items-center justify-center"
                          style={{
                            top: topOffset + 2,
                            height: height - 4,
                            left: 2,
                            right: 2,
                            background: "linear-gradient(180deg, rgba(157,0,255,0.3) 0%, rgba(157,0,255,0.15) 100%)",
                            border: "1px solid rgba(157,0,255,0.35)",
                          }}
                        >
                          <span style={{ color: "rgba(200,140,255,0.9)", fontSize: 10, fontWeight: 600 }}>
                            {schedule.infinite ? "Infinite Focus" : `${schedule.duration_minutes}m Focus`}
                          </span>
                        </div>
                      );
                    })}
                </div>
              ))}
            </div>
          </div>
        </div>

        <div
          className="rounded-xl flex flex-col overflow-y-auto shrink-0"
          style={{ width: 330, background: T.surface, border: `1px solid ${T.border}`, boxShadow: T.shadowCard }}
        >
          <div className="p-5" style={{ borderBottom: `1px solid ${T.border}` }}>
            <p style={{ color: T.primary, fontSize: 11, fontWeight: 600, letterSpacing: "0.12em", textTransform: "uppercase", marginBottom: 8 }}>
              New Schedule
            </p>
            <div className="flex items-center gap-2 mb-2">
              <input
                type="time"
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
                style={{ width: 96, height: 32, background: T.surfaceElevated, border: `1px solid ${T.border}`, color: T.textPrimary, borderRadius: T.rInput, padding: "0 8px" }}
              />
              <button
                onClick={() => setHours((h) => Math.max(1, h - 1))}
                disabled={infinite}
                style={{ width: 32, height: 32, background: T.surfaceElevated, border: `1px solid ${T.border}`, color: T.textPrimary, borderRadius: T.rButton, cursor: "pointer" }}
              >
                −
              </button>
              <div className="flex-1 text-center" style={{ color: T.textPrimary, fontFamily: T.fontMono }}>
                {infinite ? "∞" : `${hours} h`}
              </div>
              <button
                onClick={() => setHours((h) => Math.min(24, h + 1))}
                disabled={infinite}
                style={{ width: 32, height: 32, background: T.surfaceElevated, border: `1px solid ${T.border}`, color: T.textPrimary, borderRadius: T.rButton, cursor: "pointer" }}
              >
                +
              </button>
            </div>
            <button
              onClick={() => setInfinite((x) => !x)}
              style={{ width: "100%", background: infinite ? "rgba(157,0,255,0.12)" : T.surfaceElevated, border: `1px solid ${infinite ? "rgba(157,0,255,0.3)" : T.border}`, color: T.textPrimary, borderRadius: T.rButton, padding: "8px 10px", cursor: "pointer", textAlign: "left" }}
            >
              Infinite session mode
            </button>
            <div className="grid grid-cols-7 gap-1 mt-3">
              {DAYS.map((d, i) => (
                <button
                  key={d}
                  onClick={() => setActiveDays((prev) => prev.map((v, idx) => (idx === i ? !v : v)))}
                  style={{
                    height: 28,
                    background: activeDays[i] ? "rgba(157,0,255,0.15)" : T.surfaceElevated,
                    border: `1px solid ${activeDays[i] ? "rgba(157,0,255,0.3)" : T.border}`,
                    color: activeDays[i] ? T.primary : T.disabled,
                    borderRadius: 6,
                    fontSize: 10,
                    cursor: "pointer",
                  }}
                >
                  {d[0]}
                </button>
              ))}
            </div>
            <button
              disabled={isSaving}
              onClick={async () => {
                setIsSaving(true);
                try {
                  const weekdays = activeDays.map((enabled, i) => ({ enabled, day: i + 1 })).filter((x) => x.enabled).map((x) => x.day);
                  const saved = await upsertSchedule({
                    id: 0,
                    weekdays: weekdays.length > 0 ? weekdays : [1, 2, 3, 4, 5],
                    start_time: startTime,
                    duration_minutes: infinite ? 0 : Math.max(1, hours) * 60,
                    infinite,
                    enabled: true,
                    locked: true,
                    mode: "scheduled",
                  });
                  await Promise.all(schedules.filter((schedule) => schedule.id !== saved.id).map((schedule) => toggleSchedule(schedule.id, false)));
                  await refresh();
                  setStatus("Schedule saved and activated");
                } catch (err) {
                  setStatus((err as Error).message || "Failed to save schedule");
                } finally {
                  setIsSaving(false);
                }
              }}
              style={{ width: "100%", marginTop: 10, background: "linear-gradient(135deg, #9D00FF 0%, #7800e0 100%)", color: "#fff", border: "none", borderRadius: T.rButton, padding: "10px 12px", cursor: "pointer", fontWeight: 600 }}
            >
              {isSaving ? "Saving..." : "Save Schedule"}
            </button>
          </div>

          <div className="p-5" style={{ borderBottom: `1px solid ${T.border}` }}>
            <div className="flex items-center justify-between gap-3" style={{ marginBottom: 8 }}>
              <p style={{ color: T.primary, fontSize: 11, fontWeight: 600, letterSpacing: "0.12em", textTransform: "uppercase" }}>
                Saved Schedules
              </p>
              <button
                disabled={schedules.length === 0}
                onClick={() => void disableAllSchedules()}
                style={{
                  background: T.surfaceElevated,
                  border: `1px solid ${T.border}`,
                  color: schedules.length === 0 ? T.disabled : T.textSecondary,
                  borderRadius: T.rButton,
                  padding: "6px 8px",
                  cursor: schedules.length === 0 ? "not-allowed" : "pointer",
                  fontSize: 10,
                  fontWeight: 600,
                }}
              >
                Pause All
              </button>
            </div>
            {schedules.length === 0 && <div style={{ color: T.disabled, fontSize: 12 }}>No saved focus blocks.</div>}
            {schedules.map((schedule) => (
              <div
                key={schedule.id}
                className="rounded-lg p-3 mb-2"
                style={{
                  background: T.surfaceElevated,
                  border: `1px solid ${schedule.enabled ? "rgba(157,0,255,0.36)" : T.border}`,
                }}
              >
                <div className="flex items-center justify-between mb-1">
                  <div className="flex items-center gap-2">
                    <span style={{ color: T.textPrimary, fontFamily: T.fontMono, fontSize: 12 }}>{schedule.start_time}</span>
                    <span
                      style={{
                        color: schedule.enabled ? T.primary : T.disabled,
                        background: schedule.enabled ? "rgba(157,0,255,0.12)" : "rgba(255,255,255,0.04)",
                        border: `1px solid ${schedule.enabled ? "rgba(157,0,255,0.28)" : T.border}`,
                        borderRadius: 999,
                        padding: "2px 7px",
                        fontSize: 9,
                        fontWeight: 700,
                        letterSpacing: "0.08em",
                        textTransform: "uppercase",
                      }}
                    >
                      {schedule.enabled ? "Active" : "Paused"}
                    </span>
                  </div>
                  <div className="flex items-center gap-1">
                    {schedule.enabled && (
                      <button
                        onClick={() => void toggleOneSchedule(schedule)}
                        style={{ background: "none", border: "none", color: T.primary, cursor: "pointer", fontSize: 10, fontWeight: 600 }}
                      >
                        Pause
                      </button>
                    )}
                    <button
                      onClick={async () => {
                        try {
                          await deleteSchedule(schedule.id);
                          await refresh();
                          setStatus("Schedule deleted");
                        } catch (err) {
                          setStatus((err as Error).message || "Failed to delete schedule");
                        }
                      }}
                      style={{ background: "none", border: "none", color: T.disabled, cursor: "pointer" }}
                    >
                      <Trash2 size={12} />
                    </button>
                  </div>
                </div>
                <div style={{ color: T.textSecondary, fontSize: 11 }}>
                  {schedule.weekdays.map((d) => DAYS[d - 1]).join(", ")} · {schedule.infinite ? "Infinite" : `${schedule.duration_minutes} min`}
                </div>
                {!schedule.enabled && (
                  <button
                    onClick={() => void setActiveSchedule(schedule.id)}
                    style={{
                      width: "100%",
                      marginTop: 8,
                      background: "rgba(157,0,255,0.12)",
                      border: "1px solid rgba(157,0,255,0.3)",
                      color: T.primary,
                      borderRadius: T.rButton,
                      padding: "7px 10px",
                      cursor: "pointer",
                      fontSize: 11,
                      fontWeight: 700,
                    }}
                  >
                    Set As Active Schedule
                  </button>
                )}
              </div>
            ))}
          </div>

          <div className="p-5" style={{ borderBottom: `1px solid ${T.border}` }}>
            <p style={{ color: T.primary, fontSize: 11, fontWeight: 600, letterSpacing: "0.12em", textTransform: "uppercase", marginBottom: 8 }}>
              Break Policy
            </p>
            <div style={{ color: T.disabled, fontSize: 11, marginBottom: 8 }}>
              Used today: {breakPolicy.used_breaks_today} breaks / {breakPolicy.used_minutes_today} min
            </div>
            <label style={{ display: "block", color: T.textSecondary, fontSize: 12, marginBottom: 4 }}>
              Daily break count
            </label>
            <input
              type="number"
              min={0}
              value={breakPolicy.daily_break_count}
              onChange={(e) => void saveBreakPolicy({ ...breakPolicy, daily_break_count: Number(e.target.value) || 0 })}
              style={{ width: "100%", marginBottom: 8, background: T.surfaceElevated, border: `1px solid ${T.border}`, color: T.textPrimary, borderRadius: T.rInput, padding: "8px 10px" }}
            />
            <label style={{ display: "block", color: T.textSecondary, fontSize: 12, marginBottom: 4 }}>
              Break minutes
            </label>
            <input
              type="number"
              min={1}
              value={breakPolicy.break_minutes}
              onChange={(e) => void saveBreakPolicy({ ...breakPolicy, break_minutes: Number(e.target.value) || 1 })}
              style={{ width: "100%", marginBottom: 8, background: T.surfaceElevated, border: `1px solid ${T.border}`, color: T.textPrimary, borderRadius: T.rInput, padding: "8px 10px" }}
            />
            <button
              onClick={() => void saveBreakPolicy({ ...breakPolicy, enabled: !breakPolicy.enabled })}
              style={{ width: "100%", background: breakPolicy.enabled ? "rgba(157,0,255,0.12)" : T.surfaceElevated, border: `1px solid ${breakPolicy.enabled ? "rgba(157,0,255,0.3)" : T.border}`, color: T.textPrimary, borderRadius: T.rButton, padding: "8px 10px", cursor: "pointer" }}
            >
              {breakPolicy.enabled ? "Breaks Enabled" : "Breaks Disabled"}
            </button>
          </div>

          <div className="p-5">
            <p style={{ color: T.primary, fontSize: 11, fontWeight: 600, letterSpacing: "0.12em", textTransform: "uppercase", marginBottom: 8 }}>
              Daily Limits
            </p>
            <div style={{ color: T.disabled, fontSize: 11, marginBottom: 8 }}>
              Today: {todayFocus} min focus, {todayLaunches} launches
            </div>
            <select
              value={limitTargetType}
              onChange={(e) => setLimitTargetType(e.target.value as TargetType)}
              style={{ width: "100%", marginBottom: 8, background: T.surfaceElevated, border: `1px solid ${T.border}`, color: T.textPrimary, borderRadius: T.rInput, padding: "8px 10px" }}
            >
              <option value="any">Global</option>
              <option value="web">Website</option>
              <option value="app">App</option>
            </select>
            <input
              value={limitTarget}
              onChange={(e) => setLimitTarget(e.target.value)}
              disabled={limitTargetType === "any"}
              placeholder={limitTargetType === "web" ? "youtube.com" : platform?.app_name_examples?.[0] || "App Name"}
              style={{ width: "100%", marginBottom: 8, background: T.surfaceElevated, border: `1px solid ${T.border}`, color: T.textPrimary, borderRadius: T.rInput, padding: "8px 10px", fontFamily: T.fontMono }}
            />
            <input
              type="number"
              min={0}
              value={limitMinutes}
              onChange={(e) => setLimitMinutes(Number(e.target.value) || 0)}
              placeholder="Daily minutes"
              style={{ width: "100%", marginBottom: 8, background: T.surfaceElevated, border: `1px solid ${T.border}`, color: T.textPrimary, borderRadius: T.rInput, padding: "8px 10px" }}
            />
            <input
              type="number"
              min={0}
              value={limitLaunches}
              onChange={(e) => setLimitLaunches(Number(e.target.value) || 0)}
              placeholder="Daily launches"
              style={{ width: "100%", marginBottom: 8, background: T.surfaceElevated, border: `1px solid ${T.border}`, color: T.textPrimary, borderRadius: T.rInput, padding: "8px 10px" }}
            />
            <button
              onClick={() => void addLimitRule()}
              style={{ width: "100%", marginBottom: 10, background: "linear-gradient(135deg, #9D00FF 0%, #7800e0 100%)", color: "#fff", border: "none", borderRadius: T.rButton, padding: "10px 12px", cursor: "pointer", fontWeight: 600 }}
            >
              Add Limit Rule
            </button>

            {limitRules.map((rule) => (
              <div key={rule.id} className="rounded-lg p-3 mb-2" style={{ background: T.surfaceElevated, border: `1px solid ${T.border}` }}>
                <div className="flex items-center justify-between mb-1">
                  <span style={{ color: T.textPrimary, fontFamily: T.fontMono, fontSize: 12 }}>
                    {rule.target_type === "any" ? "global" : rule.target || "(any)"}
                  </span>
                  <button
                    onClick={async () => {
                      await deleteLimitRule(rule.id);
                      await refresh();
                    }}
                    style={{ background: "none", border: "none", color: T.disabled, cursor: "pointer" }}
                  >
                    <Trash2 size={12} />
                  </button>
                </div>
                <div style={{ color: T.textSecondary, fontSize: 11 }}>
                  {rule.daily_minutes} min / {rule.daily_launches} launches
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
