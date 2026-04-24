import { useState, useEffect } from "react";
import { useNavigate } from "react-router";
import { Lock } from "lucide-react";
import { T } from "./tokens";
import { getActiveSession, onBackendEvent, requestEmergencyBreak } from "@/app/lib/backend";

const RADIUS = 158;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;
const SPIN_R = 184;

export default function LockedSession() {
  const [seconds, setSeconds] = useState(0);
  const [totalSeconds, setTotalSeconds] = useState(1);
  const [infinite, setInfinite] = useState(false);
  const [status, setStatus] = useState("Loading active session...");
  const navigate = useNavigate();

  useEffect(() => {
    let cancelled = false;
    getActiveSession()
      .then((active) => {
        if (cancelled) return;
        if (!active) {
          navigate("/");
          return;
        }
        setInfinite(active.infinite);
        setStatus("");
        if (!active.infinite && active.ends_at) {
          const remaining = Math.max(
            0,
            Math.floor((new Date(active.ends_at).getTime() - Date.now()) / 1000),
          );
          setSeconds(remaining);
          setTotalSeconds(Math.max(remaining, active.duration_minutes * 60));
        } else {
          setSeconds(0);
          setTotalSeconds(1);
        }
      })
      .catch((err) => setStatus((err as Error).message || "Failed to load active session"));
    const id = setInterval(() => {
      if (!infinite) setSeconds((s) => Math.max(0, s - 1));
    }, 1000);
    const offTick = onBackendEvent("session:tick", (payload) => {
      if (typeof payload?.remaining_seconds === "number") {
        setSeconds(payload.remaining_seconds);
      }
      if (typeof payload?.infinite === "boolean") {
        setInfinite(payload.infinite);
      }
    });
    const offState = onBackendEvent("session:state_changed", () => {
      void getActiveSession().then((active) => {
        if (!active) navigate("/");
      });
    });
    return () => {
      cancelled = true;
      clearInterval(id);
      offTick();
      offState();
    };
  }, [infinite, navigate]);

  const progress = infinite ? 1 : seconds / Math.max(1, totalSeconds);
  const dashOffset = CIRCUMFERENCE * (1 - progress);

  const hrs = Math.floor(seconds / 3600);
  const mins = Math.floor((seconds % 3600) / 60);
  const secs = seconds % 60;
  const timeStr = infinite ? "∞" : [hrs, mins, secs].map((v) => String(v).padStart(2, "0")).join(":");

  return (
    <div
      className="fixed inset-0 flex flex-col items-center justify-center select-none"
      style={{ background: "#0c0c10", fontFamily: T.font }}
    >
      {/* Ambient radial */}
      <div
        className="absolute inset-0 pointer-events-none ambient-pulse"
        style={{
          background:
            "radial-gradient(ellipse 55% 45% at 50% 50%, rgba(157,0,255,0.08) 0%, transparent 70%)",
        }}
      />

      {/* Lock status */}
      <div className="absolute top-8 flex items-center">
        <div
          className="flex items-center gap-2 px-4 py-2 rounded-full"
          style={{
            background: "rgba(157,0,255,0.1)",
            border: `1px solid rgba(157,0,255,0.25)`,
          }}
        >
          <Lock size={11} style={{ color: T.primary }} />
          <span
            style={{
              color: T.primary,
              fontSize: 11,
              fontWeight: 600,
              letterSpacing: "0.18em",
              textTransform: "uppercase",
              fontFamily: T.font,
            }}
          >
            Locked Mode Active
          </span>
        </div>
      </div>

      {/* Timer ring */}
      <div
        className="relative flex items-center justify-center"
        style={{ width: 420, height: 420 }}
      >
        {/* Outer ambient */}
        <div
          className="absolute inset-0 rounded-full pointer-events-none"
          style={{
            boxShadow:
              "0 0 90px rgba(157,0,255,0.15), 0 0 180px rgba(157,0,255,0.08)",
          }}
        />

        <svg
          width={420}
          height={420}
          className="absolute inset-0"
          style={{ overflow: "visible" }}
        >
          {/* Spinning dashed outer ring */}
          <circle
            cx={210}
            cy={210}
            r={SPIN_R}
            fill="none"
            stroke="rgba(157,0,255,0.08)"
            strokeWidth={1}
            strokeDasharray={`3 12`}
            className="spin-outer"
            style={{ transformOrigin: "210px 210px" }}
          />
          {/* Second spinner opposite direction */}
          <circle
            cx={210}
            cy={210}
            r={SPIN_R - 10}
            fill="none"
            stroke="rgba(157,0,255,0.05)"
            strokeWidth={1}
            strokeDasharray={`6 18`}
            style={{
              transformOrigin: "210px 210px",
              animation: "spinSlow 40s linear infinite reverse",
            }}
          />

          {/* Track */}
          <circle
            cx={210}
            cy={210}
            r={RADIUS}
            fill="none"
            stroke={T.border}
            strokeWidth={12}
            style={{ transform: "rotate(-90deg)", transformOrigin: "210px 210px" }}
          />

          {/* Progress arc */}
          <circle
            cx={210}
            cy={210}
            r={RADIUS}
            fill="none"
            stroke={T.primary}
            strokeWidth={12}
            strokeLinecap="round"
            strokeDasharray={CIRCUMFERENCE}
            strokeDashoffset={dashOffset}
            className="timer-arc"
            style={{
              transform: "rotate(-90deg)",
              transformOrigin: "210px 210px",
              transition: "stroke-dashoffset 0.8s ease-out",
            }}
          />

          {/* Inner ring */}
          <circle
            cx={210}
            cy={210}
            r={140}
            fill="none"
            stroke="rgba(157,0,255,0.05)"
            strokeWidth={1}
          />
        </svg>

        {/* Center */}
        <div className="relative flex flex-col items-center gap-2">
          <span
            style={{
              fontFamily: T.fontMono,
              fontSize: infinite ? "6.2rem" : "4.8rem",
              fontWeight: 700,
              color: T.textPrimary,
              textShadow: "0 0 32px rgba(157,0,255,0.5)",
              letterSpacing: "0.04em",
              lineHeight: 1,
            }}
          >
            {timeStr}
          </span>
          <div
            style={{
              width: 60,
              height: 1,
              background: `linear-gradient(90deg, transparent, ${T.primary}, transparent)`,
              marginTop: 6,
            }}
          />
        </div>
      </div>

      {/* Status text */}
      <div className="flex flex-col items-center gap-2" style={{ marginTop: -8 }}>
        <p
          style={{
            color: T.textSecondary,
            fontSize: 13,
            fontWeight: 600,
            letterSpacing: "0.22em",
            textTransform: "uppercase",
            fontFamily: T.font,
          }}
        >
          {status || "Deep Work in Progress"}
        </p>
        <p
          style={{
            color: "rgba(157,0,255,0.6)",
            fontSize: 11,
            letterSpacing: "0.18em",
            textTransform: "uppercase",
            fontFamily: T.font,
          }}
        >
          Locked Mode is Active
        </p>
      </div>

      {/* Progress bar */}
      <div
        className="rounded-full overflow-hidden"
        style={{
          width: 320,
          height: 3,
          background: T.border,
          marginTop: 36,
        }}
      >
        <div
          className="h-full rounded-full"
          style={{
            width: `${progress * 100}%`,
            background: `linear-gradient(90deg, #6600cc, ${T.primary})`,
            boxShadow: `0 0 8px ${T.primary}`,
            transition: "width 0.8s ease",
          }}
        />
      </div>
      <p
        style={{
          color: T.disabled,
          fontSize: 11,
          fontFamily: T.fontMono,
          marginTop: 8,
        }}
      >
        {infinite ? "Infinite session" : `${Math.round(progress * 100)}% remaining`}
      </p>

      {/* Disabled stop button */}
      <div className="flex flex-col items-center gap-1.5" style={{ marginTop: 40 }}>
        <button
          disabled
          style={{
            background: T.surface,
            border: `1px solid ${T.border}`,
            color: T.disabled,
            padding: "14px 48px",
            borderRadius: T.rButton,
            fontSize: 12,
            fontWeight: 600,
            letterSpacing: "0.14em",
            textTransform: "uppercase",
            fontFamily: T.font,
            cursor: "not-allowed",
          }}
        >
          Stop Session
        </button>
        <p style={{ color: T.disabled, fontSize: 11, fontFamily: T.font }}>
          Locked mode prevents early exit
        </p>
      </div>

      {/* Emergency override */}
      <button
        onClick={async () => {
          try {
            await requestEmergencyBreak("locked_screen_override");
            setStatus("Emergency break granted");
          } catch {
            setStatus("Emergency break denied");
            return;
          }
          navigate("/");
        }}
        className="absolute bottom-6 transition-opacity duration-200"
        style={{
          color: T.disabled,
          fontSize: 11,
          fontFamily: T.font,
          background: "none",
          border: "none",
          cursor: "pointer",
          opacity: 0.3,
        }}
        onMouseEnter={(e) => { (e.currentTarget as HTMLButtonElement).style.opacity = "0.7"; }}
        onMouseLeave={(e) => { (e.currentTarget as HTMLButtonElement).style.opacity = "0.3"; }}
      >
        Emergency Override →
      </button>
    </div>
  );
}
