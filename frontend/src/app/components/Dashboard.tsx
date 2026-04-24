import { type ReactNode, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router";
import { Clock, Flame, Lock, ShieldAlert, ShieldCheck } from "lucide-react";
import { T } from "./tokens";
import {
  getActiveSession,
  getDashboard,
  getIntegrityPolicy,
  getProtectionSettings,
  getTodayUsage,
  onBackendEvent,
  startSession,
  stopSessionRequest,
} from "@/app/lib/backend";
import type { DashboardMetrics, IntegrityPolicy, ProtectionSettings, Session, TodayUsage } from "@/types/backend";

const RADIUS = 118;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;
const SPIN_R = 138;
const MIN_SESSION_MINUTES = 1;
const MAX_SESSION_MINUTES = 12 * 60;

const emptyUsage: TodayUsage = {
  date: "",
  focus_minutes: 0,
  blocked_hits: 0,
  limit_hits: 0,
  launches_used: 0,
  remaining_quota: 0,
};

const emptyMetrics: DashboardMetrics = {
  range_days: 7,
  total_focus_minutes: 0,
  current_streak_days: 0,
  top_blocked_targets: [],
  bypass_attempts: 0,
  limit_hits: 0,
  challenge_failures: 0,
  session_stops: 0,
};

const emptyIntegrity: IntegrityPolicy = {
  strictness: "balanced",
  require_typing: true,
  cooldown_seconds: 15,
  allow_emergency_break: true,
  close_to_tray_when_busy: true,
};

const emptyProtection: ProtectionSettings = {
  prevent_termination: true,
  require_typing_test: true,
  challenge_text: "",
};

function clampSessionMinutes(value: number): number {
  if (!Number.isFinite(value)) return 60;
  return Math.max(MIN_SESSION_MINUTES, Math.min(MAX_SESSION_MINUTES, Math.round(value)));
}

function CircularTimer({ seconds, totalSeconds }: { seconds: number; totalSeconds: number }) {
  const progress = Math.max(0, Math.min(1, seconds / Math.max(totalSeconds, 1)));
  const dashOffset = CIRCUMFERENCE * (1 - progress);

  const hrs = Math.floor(seconds / 3600);
  const mins = Math.floor((seconds % 3600) / 60);
  const secs = seconds % 60;
  const timeStr = [hrs, mins, secs].map((v) => String(v).padStart(2, "0")).join(":");

  return (
    <div className="relative flex items-center justify-center" style={{ width: 320, height: 320 }}>
      <div
        className="absolute rounded-full ambient-pulse pointer-events-none"
        style={{
          inset: -24,
          background: "radial-gradient(circle, rgba(157,0,255,0.12) 0%, transparent 70%)",
        }}
      />
      <svg width={320} height={320} className="absolute inset-0" style={{ overflow: "visible" }}>
        <circle
          cx={160}
          cy={160}
          r={SPIN_R}
          fill="none"
          stroke="rgba(157,0,255,0.1)"
          strokeWidth={1}
          strokeDasharray="4 10"
          className="spin-outer"
          style={{ transformOrigin: "160px 160px" }}
        />
        <circle
          cx={160}
          cy={160}
          r={RADIUS}
          fill="none"
          stroke={T.border}
          strokeWidth={10}
          style={{ transform: "rotate(-90deg)", transformOrigin: "160px 160px" }}
        />
        <circle
          cx={160}
          cy={160}
          r={RADIUS}
          fill="none"
          stroke={T.primary}
          strokeWidth={10}
          strokeLinecap="round"
          strokeDasharray={CIRCUMFERENCE}
          strokeDashoffset={dashOffset}
          style={{
            transform: "rotate(-90deg)",
            transformOrigin: "160px 160px",
            transition: "stroke-dashoffset 0.6s ease-out",
          }}
        />
      </svg>
      <div className="relative flex flex-col items-center gap-1.5">
        <span
          style={{
            color: T.disabled,
            fontSize: 11,
            fontWeight: 600,
            letterSpacing: "0.18em",
            textTransform: "uppercase",
            fontFamily: T.font,
          }}
        >
          Time Remaining
        </span>
        <span
          style={{
            fontFamily: T.fontMono,
            fontSize: "2.75rem",
            fontWeight: 700,
            color: T.textPrimary,
            textShadow: "0 0 24px rgba(157,0,255,0.45)",
            letterSpacing: "0.04em",
            lineHeight: 1,
          }}
        >
          {timeStr}
        </span>
      </div>
    </div>
  );
}

export default function Dashboard() {
  const navigate = useNavigate();
  const [seconds, setSeconds] = useState(60 * 60);
  const [totalSeconds, setTotalSeconds] = useState(60 * 60);
  const [durationMinutes, setDurationMinutes] = useState(60);
  const [running, setRunning] = useState(false);
  const [locked, setLocked] = useState(true);
  const [today, setToday] = useState<TodayUsage>(emptyUsage);
  const [metrics, setMetrics] = useState<DashboardMetrics>(emptyMetrics);
  const [integrity, setIntegrity] = useState<IntegrityPolicy>(emptyIntegrity);
  const [protection, setProtection] = useState<ProtectionSettings>(emptyProtection);
  const [activeSession, setActiveSession] = useState<Session | null>(null);
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);
  const [showStopChallenge, setShowStopChallenge] = useState(false);
  const [typingInput, setTypingInput] = useState("");

  useEffect(() => {
    let mounted = true;

    const sync = async () => {
      try {
        const [active, usage, dashboard, policy, protectionSettings] = await Promise.all([
          getActiveSession(),
          getTodayUsage(),
          getDashboard(7),
          getIntegrityPolicy(),
          getProtectionSettings(),
        ]);
        if (!mounted) return;
        setToday(usage);
        setMetrics(dashboard);
        setIntegrity(policy);
        setProtection(protectionSettings);
        setActiveSession(active);
        if (active) {
          setLocked(active.locked);
          setRunning(active.state === "running");
          if (!active.infinite && active.ends_at) {
            const remaining = Math.max(
              0,
              Math.floor((new Date(active.ends_at).getTime() - Date.now()) / 1000),
            );
            setSeconds(remaining);
            setTotalSeconds(Math.max(remaining, active.duration_minutes * 60));
            setDurationMinutes(Math.max(1, active.duration_minutes));
          }
        } else {
          setRunning(false);
        }
      } catch (err) {
        if (!mounted) return;
        setStatus((err as Error).message || "Failed to sync dashboard");
      }
    };

    void sync();
    const interval = setInterval(() => void sync(), 30000);
    const offTick = onBackendEvent("session:tick", (payload) => {
      if (!mounted) return;
      if (typeof payload?.remaining_seconds === "number") {
        setSeconds(payload.remaining_seconds);
      }
    });
    const offState = onBackendEvent("session:state_changed", () => {
      void sync();
    });
    const offBlocker = onBackendEvent("blocker:hit", (payload) => {
      if (!mounted) return;
      const value = payload?.value ? String(payload.value) : "rule";
      const kind = payload?.type ? String(payload.type) : "block";
      setStatus(`${kind.toUpperCase()}: ${value}`);
      void sync();
    });

    return () => {
      mounted = false;
      clearInterval(interval);
      offTick();
      offState();
      offBlocker();
    };
  }, []);

  useEffect(() => {
    if (!running) return;
    const id = setInterval(() => setSeconds((s) => Math.max(0, s - 1)), 1000);
    return () => clearInterval(id);
  }, [running]);

  useEffect(() => {
    if (running) return;
    const total = durationMinutes * 60;
    setSeconds(total);
    setTotalSeconds(total);
  }, [durationMinutes, running]);

  const quotaTarget = today.focus_minutes + Math.max(0, today.remaining_quota);
  const quotaPercent = quotaTarget > 0 ? Math.min(100, Math.round((today.focus_minutes / quotaTarget) * 100)) : 0;
  const remainingBudget = activeSession?.remaining_budget_minutes ?? today.remaining_quota;
  const integrityStatus = integrity.strictness.toUpperCase();
  const setPlannedDuration = (value: number) => {
    if (running) return;
    setDurationMinutes(clampSessionMinutes(value));
  };

  const topBlockedLabel = useMemo(() => {
    if (metrics.top_blocked_targets.length === 0) return "No recent block hits";
    const top = metrics.top_blocked_targets[0];
    return `${top.target} (${top.count})`;
  }, [metrics.top_blocked_targets]);

  const handleStartStop = async () => {
    setBusy(true);
    setStatus("");
    try {
      if (running) {
        const requiresChallenge = protection.require_typing_test && integrity.require_typing;
        if (requiresChallenge && !showStopChallenge) {
          setShowStopChallenge(true);
          setStatus("Complete the typing challenge to stop this session.");
          return;
        }
        await stopSessionRequest({ typing_input: typingInput, reason: "dashboard_stop" });
        setRunning(false);
        setActiveSession(null);
        setShowStopChallenge(false);
        setTypingInput("");
        return;
      }
      const session = await startSession({
        mode: "manual",
        duration_minutes: clampSessionMinutes(durationMinutes),
        infinite: false,
        locked,
      });
      setRunning(true);
      setActiveSession(session);
      setShowStopChallenge(false);
      setTypingInput("");
      if (locked) navigate("/locked");
    } catch (err) {
      setStatus((err as Error).message || "Action failed");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex flex-col h-full" style={{ fontFamily: T.font, background: T.bg, padding: 32 }}>
      <div className="mb-6">
        <p style={{ color: T.primary, fontSize: 11, fontWeight: 600, letterSpacing: "0.16em", textTransform: "uppercase" }}>
          Focus OS
        </p>
        <h1 style={{ color: T.textPrimary, fontSize: 32, fontWeight: 600, lineHeight: 1.2, margin: 0 }}>
          Dashboard
        </h1>
      </div>

      {status && (
        <div
          className="mb-4 rounded-lg px-4 py-2"
          style={{
            background: "rgba(157,0,255,0.1)",
            border: "1px solid rgba(157,0,255,0.25)",
            color: T.textPrimary,
            fontSize: 12,
          }}
        >
          {status}
        </div>
      )}

      <div className="grid gap-4 mb-6" style={{ gridTemplateColumns: "repeat(4, minmax(0, 1fr))" }}>
        <StatCard
          icon={<Clock size={16} style={{ color: T.primary }} />}
          label="Today Quota"
          value={`${today.focus_minutes}m / ${quotaTarget || "∞"}`}
          sub={`${quotaPercent}% complete`}
        />
        <StatCard
          icon={<Flame size={16} style={{ color: "#FF6B35" }} />}
          label="Remaining Budget"
          value={remainingBudget > 0 ? `${remainingBudget}m` : "No cap"}
          sub={`${today.limit_hits} limit hit today`}
        />
        <StatCard
          icon={<Lock size={16} style={{ color: T.primary }} />}
          label="Streak"
          value={`${metrics.current_streak_days} day`}
          sub={`${metrics.total_focus_minutes} focused min (7d)`}
        />
        <StatCard
          icon={
            integrity.require_typing ? (
              <ShieldCheck size={16} style={{ color: "#00e676" }} />
            ) : (
              <ShieldAlert size={16} style={{ color: "#ffb300" }} />
            )
          }
          label="Integrity Status"
          value={integrityStatus}
          sub={integrity.allow_emergency_break ? "Emergency break enabled" : "Emergency break disabled"}
        />
      </div>

      <div className="flex flex-1 gap-8 items-start min-h-0">
        <div className="flex-1 flex flex-col items-center gap-8 pt-2">
          <CircularTimer seconds={seconds} totalSeconds={totalSeconds} />
          <div className="flex flex-col gap-3 w-full" style={{ maxWidth: 320 }}>
            {!running && (
              <div
                className="rounded-xl p-4"
                style={{ background: T.surfaceElevated, border: `1px solid ${T.border}` }}
              >
                <div className="flex items-center justify-between mb-3">
                  <p style={{ color: T.disabled, fontSize: 11, fontWeight: 600, letterSpacing: "0.1em", textTransform: "uppercase" }}>
                    Session Duration
                  </p>
                  <span style={{ color: T.textPrimary, fontFamily: T.fontMono, fontSize: 12 }}>
                    {durationMinutes < 60 ? `${durationMinutes}m` : `${Math.floor(durationMinutes / 60)}h ${durationMinutes % 60}m`}
                  </span>
                </div>
                <div className="flex items-center gap-2 mb-3">
                  <button
                    onClick={() => setPlannedDuration(durationMinutes - 1)}
                    className="transition-all duration-150 active:scale-95"
                    style={{ width: 36, height: 34, background: T.surface, border: `1px solid ${T.border}`, color: T.textPrimary, borderRadius: T.rButton, cursor: "pointer", fontSize: 18 }}
                  >
                    −
                  </button>
                  <input
                    type="number"
                    min={MIN_SESSION_MINUTES}
                    max={MAX_SESSION_MINUTES}
                    value={durationMinutes}
                    step={1}
                    onChange={(e) => setPlannedDuration(Number(e.target.value))}
                    className="flex-1 outline-none"
                    style={{ height: 34, background: T.surface, border: `1px solid ${T.border}`, color: T.textPrimary, borderRadius: T.rInput, padding: "0 10px", fontFamily: T.fontMono, fontSize: 13, textAlign: "center" }}
                  />
                  <button
                    onClick={() => setPlannedDuration(durationMinutes + 1)}
                    className="transition-all duration-150 active:scale-95"
                    style={{ width: 36, height: 34, background: T.surface, border: `1px solid ${T.border}`, color: T.textPrimary, borderRadius: T.rButton, cursor: "pointer", fontSize: 18 }}
                  >
                    +
                  </button>
                </div>
                <input
                  type="range"
                  min={MIN_SESSION_MINUTES}
                  max={MAX_SESSION_MINUTES}
                  step={1}
                  value={durationMinutes}
                  onChange={(e) => setPlannedDuration(Number(e.target.value))}
                  className="w-full"
                  style={{ accentColor: T.primary }}
                />
                <div className="grid grid-cols-4 gap-2 mt-3">
                  {[25, 50, 90, 180].map((minutes) => (
                    <button
                      key={minutes}
                      onClick={() => setPlannedDuration(minutes)}
                      style={{
                        height: 30,
                        background: durationMinutes === minutes ? "rgba(157,0,255,0.18)" : T.surface,
                        border: `1px solid ${durationMinutes === minutes ? "rgba(157,0,255,0.35)" : T.border}`,
                        color: durationMinutes === minutes ? T.primary : T.textSecondary,
                        borderRadius: T.rButton,
                        cursor: "pointer",
                        fontSize: 11,
                        fontFamily: T.fontMono,
                      }}
                    >
                      {minutes}m
                    </button>
                  ))}
                </div>
              </div>
            )}
            {showStopChallenge && (
              <div
                className="rounded-xl p-4"
                style={{ background: T.surfaceElevated, border: `1px solid ${T.border}` }}
              >
                <p style={{ color: T.disabled, fontSize: 11, fontWeight: 600, letterSpacing: "0.1em", textTransform: "uppercase", marginBottom: 8 }}>
                  Stop Challenge
                </p>
                <div
                  onCopy={(e) => e.preventDefault()}
                  onCut={(e) => e.preventDefault()}
                  onContextMenu={(e) => e.preventDefault()}
                  style={{
                    color: T.textSecondary,
                    fontSize: 12,
                    lineHeight: 1.6,
                    marginBottom: 10,
                    userSelect: "none",
                    WebkitUserSelect: "none",
                  }}
                >
                  {protection.challenge_text}
                </div>
                <textarea
                  value={typingInput}
                  onChange={(e) => setTypingInput(e.target.value)}
                  rows={4}
                  className="w-full outline-none resize-none"
                  style={{
                    background: T.surface,
                    border: `1px solid ${T.border}`,
                    borderRadius: T.rInput,
                    color: T.textPrimary,
                    padding: "10px 12px",
                    fontSize: 12,
                    fontFamily: T.fontMono,
                    lineHeight: 1.6,
                  }}
                />
              </div>
            )}
            <button
              disabled={busy}
              onClick={() => void handleStartStop()}
              className="w-full transition-all duration-200 active:scale-[0.97] disabled:opacity-60"
              style={{
                background: running
                  ? "rgba(157,0,255,0.14)"
                  : "linear-gradient(135deg, #9D00FF 0%, #7800e0 100%)",
                border: running ? "1px solid rgba(157,0,255,0.4)" : "none",
                color: "#fff",
                padding: "14px 24px",
                borderRadius: T.rButton,
                fontFamily: T.font,
                fontSize: 13,
                fontWeight: 600,
                letterSpacing: "0.14em",
                textTransform: "uppercase",
                boxShadow: running ? "none" : T.glowMd,
                cursor: "pointer",
              }}
            >
              {busy ? "Working..." : running ? "Stop Session" : "Start New Session"}
            </button>

            <button
              onClick={() => setLocked((x) => !x)}
              className="w-full flex items-center justify-between px-4 transition-all duration-200"
              style={{
                background: locked ? "rgba(157,0,255,0.08)" : T.surfaceElevated,
                border: `1px solid ${locked ? "rgba(157,0,255,0.28)" : T.border}`,
                color: locked ? T.primary : T.disabled,
                padding: "11px 16px",
                borderRadius: T.rButton,
                cursor: "pointer",
              }}
            >
              <span
                style={{
                  fontSize: 12,
                  fontWeight: 600,
                  letterSpacing: "0.12em",
                  textTransform: "uppercase",
                  fontFamily: T.font,
                }}
              >
                Locked Mode: {locked ? "Enabled" : "Disabled"}
              </span>
              <div
                className="relative rounded-full transition-all duration-200"
                style={{
                  width: 36,
                  height: 20,
                  background: locked ? T.primary : "rgba(255,255,255,0.1)",
                  boxShadow: locked ? T.glowSm : "none",
                }}
              >
                <div
                  className="absolute top-1 rounded-full transition-all duration-200"
                  style={{
                    width: 16,
                    height: 16,
                    background: "#fff",
                    left: locked ? "calc(100% - 18px)" : "2px",
                  }}
                />
              </div>
            </button>
          </div>
        </div>

        <div className="flex flex-col gap-4" style={{ width: 260 }}>
          <div
            className="rounded-xl p-5"
            style={{
              background: T.surfaceElevated,
              border: `1px solid ${T.border}`,
              boxShadow: T.shadowCard,
            }}
          >
            <p
              style={{
                color: T.disabled,
                fontSize: 11,
                fontWeight: 600,
                letterSpacing: "0.1em",
                textTransform: "uppercase",
                marginBottom: 12,
              }}
            >
              Today's Overview
            </p>
            {[
              { label: "Block Hits", val: `${today.blocked_hits}` },
              { label: "Limit Hits", val: `${today.limit_hits}` },
              { label: "Launches Used", val: `${today.launches_used}` },
              { label: "Top Blocked", val: topBlockedLabel },
            ].map(({ label, val }) => (
              <div key={label} className="flex justify-between items-center mb-2 last:mb-0">
                <span style={{ color: T.textSecondary, fontSize: 13 }}>{label}</span>
                <span style={{ color: T.textPrimary, fontSize: 13, fontFamily: T.fontMono }}>{val}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

function StatCard({
  icon,
  label,
  value,
  sub,
}: {
  icon: ReactNode;
  label: string;
  value: string;
  sub: string;
}) {
  return (
    <div
      className="rounded-xl p-4"
      style={{
        background: T.surfaceElevated,
        border: `1px solid ${T.border}`,
        boxShadow: T.shadowCard,
        fontFamily: T.font,
      }}
    >
      <div className="flex items-center justify-between mb-3">
        <div className="rounded-lg flex items-center justify-center" style={{ width: 32, height: 32, background: "rgba(157,0,255,0.12)" }}>
          {icon}
        </div>
      </div>
      <div style={{ fontSize: "1.2rem", fontWeight: 700, color: T.textPrimary, fontFamily: T.fontMono, lineHeight: 1.1 }}>
        {value}
      </div>
      <div style={{ color: T.textSecondary, fontSize: 12, marginTop: 4 }}>{label}</div>
      <div style={{ color: T.disabled, fontSize: 11, marginTop: 2 }}>{sub}</div>
    </div>
  );
}
