import { useState } from "react";

const TABS = ["Dashboard", "Blocklist", "Schedule", "Locked Screen"];

function DashboardMock() {
  const R = 62, CIRC = 2 * Math.PI * R;
  return (
    <div className="w-full h-full flex gap-4 p-4" style={{ background: "#121216" }}>
      {/* Sidebar mini */}
      <div className="flex flex-col gap-1.5 py-2" style={{ width: 36 }}>
        {["◧", "⬡", "⊞", "⚙"].map((ic, i) => (
          <div
            key={i}
            className="flex items-center justify-center rounded"
            style={{
              width: 28,
              height: 28,
              background: i === 0 ? "rgba(157,0,255,0.15)" : "transparent",
              color: i === 0 ? "#9D00FF" : "#5A5A66",
              fontSize: 13,
            }}
          >
            {ic}
          </div>
        ))}
      </div>

      {/* Main */}
      <div className="flex-1 flex flex-col gap-3">
        <div>
          <div style={{ color: "#9D00FF", fontSize: 8, fontWeight: 600, letterSpacing: "0.1em", marginBottom: 2 }}>FOCUS OS</div>
          <div style={{ color: "#F5F5F7", fontSize: 14, fontWeight: 700 }}>Dashboard</div>
        </div>

        <div className="flex gap-3 flex-1">
          {/* Timer */}
          <div className="flex items-center justify-center flex-1">
            <div className="relative flex items-center justify-center" style={{ width: 130, height: 130 }}>
              <div
                className="absolute inset-0 rounded-full"
                style={{ background: "radial-gradient(circle, rgba(157,0,255,0.1) 0%, transparent 70%)", animation: "ambientPulse 4s ease-in-out infinite" }}
              />
              <svg width={130} height={130} style={{ position: "absolute" }}>
                <circle cx={65} cy={65} r={R} fill="none" stroke="#2A2A35" strokeWidth={5}
                  style={{ transform: "rotate(-90deg)", transformOrigin: "65px 65px" }} />
                <circle cx={65} cy={65} r={R} fill="none" stroke="#9D00FF" strokeWidth={5} strokeLinecap="round"
                  strokeDasharray={CIRC} strokeDashoffset={CIRC * 0.28} className="timer-arc"
                  style={{ transform: "rotate(-90deg)", transformOrigin: "65px 65px" }} />
              </svg>
              <div className="relative flex flex-col items-center">
                <span style={{ color: "#F5F5F7", fontSize: 16, fontWeight: 700, fontFamily: "monospace", textShadow: "0 0 16px rgba(157,0,255,0.5)" }}>02:18</span>
                <span style={{ color: "#9D00FF", fontSize: 7, letterSpacing: "0.12em" }}>ACTIVE</span>
              </div>
            </div>
          </div>

          {/* Stats */}
          <div className="flex flex-col gap-2 justify-center" style={{ width: 90 }}>
            {[
              { label: "Streak", val: "12d" },
              { label: "Saved", val: "4h 32m" },
              { label: "Sessions", val: "3" },
            ].map(({ label, val }) => (
              <div key={label} className="rounded-lg p-2" style={{ background: "#20202A", border: "1px solid #2A2A35" }}>
                <div style={{ color: "#5A5A66", fontSize: 8 }}>{label}</div>
                <div style={{ color: "#F5F5F7", fontSize: 12, fontWeight: 700, fontFamily: "monospace" }}>{val}</div>
              </div>
            ))}
          </div>
        </div>

        {/* Buttons */}
        <div className="flex gap-2">
          <div className="flex-1 flex items-center justify-center rounded py-1.5"
            style={{ background: "#9D00FF", boxShadow: "0 0 12px rgba(157,0,255,0.4)", fontSize: 9, color: "#fff", fontWeight: 700 }}>
            START SESSION
          </div>
          <div className="flex items-center justify-center rounded py-1.5 px-2"
            style={{ background: "#1A1A22", border: "1px solid #2A2A35", fontSize: 9, color: "#9B9BA5" }}>
            🔒
          </div>
        </div>
      </div>
    </div>
  );
}

function BlocklistMock() {
  const items = ["reddit.com", "twitter.com", "instagram.com", "youtube.com", "tiktok.com"];
  return (
    <div className="w-full h-full p-4 flex flex-col gap-3" style={{ background: "#121216" }}>
      <div style={{ color: "#F5F5F7", fontSize: 14, fontWeight: 700 }}>Blocklist Manager</div>
      {/* Mode toggle */}
      <div className="flex rounded-lg overflow-hidden" style={{ background: "#20202A", border: "1px solid #2A2A35" }}>
        <div className="flex-1 flex items-center justify-center py-1.5 rounded-lg m-0.5"
          style={{ background: "#9D00FF", color: "#fff", fontSize: 9, fontWeight: 700, boxShadow: "0 0 8px rgba(157,0,255,0.4)" }}>
          WHITELIST
        </div>
        <div className="flex-1 flex items-center justify-center py-1.5" style={{ color: "#5A5A66", fontSize: 9, fontWeight: 700 }}>
          BLACKLIST
        </div>
      </div>
      {/* Add row */}
      <div className="flex gap-1.5">
        <div className="flex-1 rounded px-2 py-1.5" style={{ background: "#20202A", border: "1px solid #2A2A35", color: "#5A5A66", fontSize: 9 }}>
          Enter domain…
        </div>
        <div className="flex items-center justify-center rounded px-2.5"
          style={{ background: "#9D00FF", color: "#fff", fontSize: 11, fontWeight: 700 }}>
          +
        </div>
      </div>
      {/* Items */}
      {items.map((site) => (
        <div key={site} className="flex items-center gap-2 px-3 py-2 rounded-lg"
          style={{ background: "#1A1A22", border: "1px solid #2A2A35" }}>
          <div className="rounded" style={{ width: 16, height: 16, background: "rgba(157,0,255,0.1)", display: "flex", alignItems: "center", justifyContent: "center" }}>
            <span style={{ fontSize: 8, color: "#9D00FF" }}>🌐</span>
          </div>
          <span style={{ color: "#9B9BA5", fontSize: 9, flex: 1, fontFamily: "monospace" }}>{site}</span>
          <div className="rounded-full" style={{ width: 20, height: 11, background: "#9D00FF", boxShadow: "0 0 6px rgba(157,0,255,0.4)", position: "relative" }}>
            <div style={{ width: 9, height: 9, background: "#fff", borderRadius: "50%", position: "absolute", top: 1, right: 1 }} />
          </div>
        </div>
      ))}
    </div>
  );
}

function ScheduleMock() {
  const days = ["M", "T", "W", "T", "F", "S", "S"];
  const hours = [8, 9, 10, 11, 12, 13, 14];
  const blocks: [number, number, number][] = [
    [0, 9, 12], [1, 10, 13], [2, 9, 11], [3, 8, 12], [4, 9, 13],
  ];
  const ROW_H = 20;
  return (
    <div className="w-full h-full p-4 flex flex-col gap-3" style={{ background: "#121216" }}>
      <div style={{ color: "#F5F5F7", fontSize: 14, fontWeight: 700 }}>Schedule & Timer</div>
      <div className="flex-1 rounded-xl overflow-hidden" style={{ border: "1px solid #2A2A35" }}>
        <div className="flex" style={{ height: "100%", position: "relative" }}>
          {/* Hours */}
          <div style={{ width: 24, background: "#1A1A22" }}>
            <div style={{ height: 18 }} />
            {hours.map(h => (
              <div key={h} style={{ height: ROW_H, color: "#5A5A66", fontSize: 7, paddingLeft: 2, paddingTop: 2, fontFamily: "monospace" }}>
                {h}
              </div>
            ))}
          </div>
          {/* Day cols */}
          {days.map((d, di) => (
            <div key={d + di} style={{ flex: 1, position: "relative", background: di === 5 || di === 6 ? "rgba(0,0,0,0.2)" : "#121216" }}>
              <div style={{ height: 18, color: "#9B9BA5", fontSize: 8, fontWeight: 600, textAlign: "center", paddingTop: 4 }}>{d}</div>
              {hours.map((h, hi) => (
                <div key={h} style={{ height: ROW_H, borderBottom: "1px solid rgba(42,42,53,0.4)", borderLeft: "1px solid rgba(42,42,53,0.4)" }} />
              ))}
              {blocks.filter(([bd]) => bd === di).map(([, s, e], bi) => (
                <div
                  key={bi}
                  style={{
                    position: "absolute",
                    top: (s - 8) * ROW_H + 18,
                    height: (e - s) * ROW_H - 2,
                    left: 1, right: 1,
                    background: "linear-gradient(180deg, rgba(157,0,255,0.35) 0%, rgba(157,0,255,0.18) 100%)",
                    border: "1px solid rgba(157,0,255,0.35)",
                    borderRadius: 3,
                  }}
                />
              ))}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function LockedMock() {
  const R = 72, CIRC = 2 * Math.PI * R;
  return (
    <div className="w-full h-full flex flex-col items-center justify-center gap-3" style={{ background: "#0c0c10" }}>
      <div
        className="absolute inset-0"
        style={{ background: "radial-gradient(ellipse 60% 50% at 50% 50%, rgba(157,0,255,0.1) 0%, transparent 70%)" }}
      />
      <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-full relative"
        style={{ background: "rgba(157,0,255,0.1)", border: "1px solid rgba(157,0,255,0.25)" }}>
        <span style={{ fontSize: 9 }}>🔒</span>
        <span style={{ color: "#9D00FF", fontSize: 8, fontWeight: 700, letterSpacing: "0.1em" }}>LOCKED MODE</span>
      </div>
      <div className="relative flex items-center justify-center" style={{ width: 170, height: 170 }}>
        <div className="absolute inset-0 rounded-full" style={{ background: "radial-gradient(circle, rgba(157,0,255,0.12) 0%, transparent 60%)", animation: "ambientPulse 4s ease-in-out infinite" }} />
        <svg width={170} height={170} style={{ position: "absolute" }}>
          <circle cx={85} cy={85} r={R} fill="none" stroke="#2A2A35" strokeWidth={6}
            style={{ transform: "rotate(-90deg)", transformOrigin: "85px 85px" }} />
          <circle cx={85} cy={85} r={R} fill="none" stroke="#9D00FF" strokeWidth={6} strokeLinecap="round"
            strokeDasharray={CIRC} strokeDashoffset={CIRC * 0.32} className="timer-arc"
            style={{ transform: "rotate(-90deg)", transformOrigin: "85px 85px" }} />
          <circle cx={85} cy={85} r={56} fill="none" stroke="rgba(157,0,255,0.06)" strokeWidth={1} />
        </svg>
        <div className="relative flex flex-col items-center">
          <span style={{ color: "#F5F5F7", fontSize: 22, fontWeight: 800, fontFamily: "monospace", textShadow: "0 0 20px rgba(157,0,255,0.5)" }}>07:31</span>
          <div style={{ width: 28, height: 1, background: "linear-gradient(90deg, transparent, #9D00FF, transparent)", margin: "4px 0" }} />
          <span style={{ color: "#9D00FF", fontSize: 7, letterSpacing: "0.15em" }}>DEEP WORK</span>
        </div>
      </div>
      <div className="relative rounded-lg px-6 py-2"
        style={{ background: "#1A1A22", border: "1px solid #2A2A35", color: "#5A5A66", fontSize: 9, letterSpacing: "0.08em" }}>
        STOP SESSION (LOCKED)
      </div>
    </div>
  );
}

const screens: { label: string; content: React.ReactNode }[] = [
  { label: "Dashboard", content: <DashboardMock /> },
  { label: "Blocklist", content: <BlocklistMock /> },
  { label: "Schedule", content: <ScheduleMock /> },
  { label: "Locked Screen", content: <LockedMock /> },
];

export default function UIShowcase() {
  const [active, setActive] = useState(0);

  return (
    <section
      style={{ background: "#0e0e12", padding: "100px 0", position: "relative" }}
    >
      <div
        className="absolute top-0 left-0 right-0"
        style={{ height: 1, background: "linear-gradient(90deg, transparent, #2A2A35, transparent)" }}
      />
      <div
        className="absolute bottom-0 left-0 right-0"
        style={{ height: 1, background: "linear-gradient(90deg, transparent, #2A2A35, transparent)" }}
      />

      <div style={{ maxWidth: 1100, margin: "0 auto", padding: "0 48px" }}>
        <p
          className="text-center"
          style={{ color: "#9D00FF", fontSize: 11, fontWeight: 600, letterSpacing: "0.18em", textTransform: "uppercase", marginBottom: 16 }}
        >
          Product Interface
        </p>
        <h2
          className="text-center"
          style={{ color: "#F5F5F7", fontSize: "clamp(1.8rem, 3.5vw, 2.4rem)", fontWeight: 700, lineHeight: 1.2, marginBottom: 48, letterSpacing: "-0.02em" }}
        >
          Every Screen Built For Deep Focus
        </h2>

        {/* Tab switcher */}
        <div className="flex justify-center mb-8">
          <div
            className="flex rounded-xl p-1 gap-0.5"
            style={{ background: "#1A1A22", border: "1px solid #2A2A35" }}
          >
            {TABS.map((tab, i) => (
              <button
                key={tab}
                onClick={() => setActive(i)}
                style={{
                  background: active === i ? "#9D00FF" : "transparent",
                  color: active === i ? "#fff" : "#9B9BA5",
                  boxShadow: active === i ? "0 0 14px rgba(157,0,255,0.4)" : "none",
                  padding: "8px 20px",
                  borderRadius: 10,
                  fontSize: 13,
                  fontWeight: 600,
                  border: "none",
                  cursor: "pointer",
                  transition: "all 0.18s ease",
                }}
              >
                {tab}
              </button>
            ))}
          </div>
        </div>

        {/* Screen frame */}
        <div
          className="relative mx-auto overflow-hidden rounded-2xl"
          style={{
            maxWidth: 760,
            background: "#121216",
            border: "1px solid rgba(157,0,255,0.2)",
            boxShadow: "0 0 80px rgba(157,0,255,0.12), 0 40px 80px rgba(0,0,0,0.6)",
          }}
        >
          {/* Fake window bar */}
          <div
            className="flex items-center gap-1.5 px-4 py-3"
            style={{ background: "#1A1A22", borderBottom: "1px solid #2A2A35" }}
          >
            {["#ff5f57", "#febc2e", "#28c840"].map((c) => (
              <div key={c} className="rounded-full" style={{ width: 10, height: 10, background: c }} />
            ))}
            <div
              className="flex-1 rounded mx-8 py-1"
              style={{ background: "#121216", border: "1px solid #2A2A35", textAlign: "center" }}
            >
              <span style={{ color: "#5A5A66", fontSize: 10, fontFamily: "monospace" }}>
                neuroforge://app/{screens[active].label.toLowerCase().replace(" ", "-")}
              </span>
            </div>
          </div>

          {/* Screen content */}
          <div style={{ height: 420, position: "relative" }}>
            {screens[active].content}
          </div>
        </div>
      </div>
    </section>
  );
}
