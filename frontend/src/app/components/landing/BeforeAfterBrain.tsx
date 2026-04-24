function ChaosBrain() {
  // Chaotic red/orange node network
  const nodes = [
    { x: 90, y: 50, r: 5, c: "#ff4444" },
    { x: 200, y: 30, r: 7, c: "#ff6600" },
    { x: 290, y: 60, r: 4, c: "#ff4444" },
    { x: 50, y: 130, r: 6, c: "#ff6600" },
    { x: 150, y: 120, r: 8, c: "#ff4444" },
    { x: 260, y: 100, r: 5, c: "#ff8800" },
    { x: 330, y: 140, r: 4, c: "#ff4444" },
    { x: 80, y: 210, r: 5, c: "#ff6600" },
    { x: 190, y: 190, r: 7, c: "#ff4444" },
    { x: 300, y: 200, r: 5, c: "#ff8800" },
    { x: 120, y: 280, r: 4, c: "#ff4444" },
    { x: 230, y: 270, r: 6, c: "#ff6600" },
    { x: 340, y: 260, r: 4, c: "#ff4444" },
    { x: 60, y: 320, r: 5, c: "#ff8800" },
    { x: 170, y: 340, r: 4, c: "#ff4444" },
  ];

  const edges = [
    [0, 1], [1, 2], [0, 3], [1, 4], [2, 5], [2, 6],
    [3, 4], [4, 5], [5, 6], [3, 7], [4, 8], [5, 9], [6, 9],
    [7, 8], [8, 9], [7, 10], [8, 11], [9, 12], [10, 11], [11, 12],
    [10, 13], [11, 14], [13, 14], [1, 8], [4, 9], [0, 8], [2, 9],
  ];

  // Scatter notifications
  const notifs = [
    { x: 40, y: 40, label: "🔔" },
    { x: 310, y: 30, label: "❤️" },
    { x: 350, y: 150, label: "💬" },
    { x: 20, y: 200, label: "📱" },
    { x: 355, y: 290, label: "🔴" },
    { x: 30, y: 310, label: "▶" },
  ];

  return (
    <svg width="380" height="380" viewBox="0 0 380 380" style={{ overflow: "visible" }}>
      <defs>
        <radialGradient id="chaos-bg" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="rgba(255,68,0,0.08)" />
          <stop offset="100%" stopColor="rgba(255,68,0,0)" />
        </radialGradient>
        <filter id="chaos-glow">
          <feGaussianBlur stdDeviation="2.5" result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>

      <ellipse cx="190" cy="190" rx="185" ry="180" fill="url(#chaos-bg)" />

      {/* Chaotic edges */}
      {edges.map(([a, b], i) => (
        <line
          key={i}
          x1={nodes[a].x} y1={nodes[a].y}
          x2={nodes[b].x} y2={nodes[b].y}
          stroke="rgba(255,80,0,0.22)"
          strokeWidth={i % 4 === 0 ? "1.5" : "1"}
          strokeDasharray={i % 3 === 0 ? "none" : "3,5"}
        />
      ))}

      {/* Wild arrow lines */}
      {[
        "M 90 50 C 130 10, 250 70, 200 30",
        "M 150 120 C 200 80, 310 100, 260 100",
        "M 190 190 C 250 160, 320 200, 300 200",
        "M 80 210 C 110 170, 180 210, 150 120",
      ].map((d, i) => (
        <path
          key={i}
          d={d}
          stroke={`rgba(255,${80 + i * 30},0,0.35)`}
          strokeWidth="1.5"
          fill="none"
          strokeDasharray="4,4"
        />
      ))}

      {/* Nodes */}
      {nodes.map((n, i) => (
        <g key={i} filter="url(#chaos-glow)">
          <circle cx={n.x} cy={n.y} r={n.r + 4} fill={`${n.c}18`} />
          <circle cx={n.x} cy={n.y} r={n.r} fill={n.c} opacity={0.8} />
        </g>
      ))}

      {/* Notification badges */}
      {notifs.map(({ x, y, label }, i) => (
        <text
          key={i}
          x={x}
          y={y}
          fontSize="14"
          textAnchor="middle"
          style={{ opacity: 0.65 }}
        >
          {label}
        </text>
      ))}
    </svg>
  );
}

function CalmBrain() {
  // Calm organized purple node network
  const nodes = [
    { x: 190, y: 30, r: 8, glow: true },
    { x: 100, y: 90, r: 6, glow: false },
    { x: 280, y: 90, r: 6, glow: true },
    { x: 60, y: 180, r: 5, glow: false },
    { x: 190, y: 160, r: 9, glow: true },
    { x: 320, y: 180, r: 5, glow: false },
    { x: 100, y: 270, r: 6, glow: true },
    { x: 280, y: 270, r: 6, glow: false },
    { x: 190, y: 340, r: 7, glow: true },
  ];

  const edges = [
    [0, 1], [0, 2], [1, 3], [2, 5], [1, 4], [2, 4],
    [3, 4], [4, 5], [3, 6], [4, 6], [4, 7], [5, 7],
    [6, 8], [7, 8],
  ];

  return (
    <svg width="380" height="380" viewBox="0 0 380 380" style={{ overflow: "visible" }}>
      <defs>
        <radialGradient id="calm-bg" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="rgba(157,0,255,0.1)" />
          <stop offset="100%" stopColor="rgba(157,0,255,0)" />
        </radialGradient>
        <filter id="calm-glow">
          <feGaussianBlur stdDeviation="3" result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>

      <ellipse cx="190" cy="190" rx="185" ry="185" fill="url(#calm-bg)" />

      {/* Clean edges */}
      {edges.map(([a, b], i) => (
        <line
          key={i}
          x1={nodes[a].x} y1={nodes[a].y}
          x2={nodes[b].x} y2={nodes[b].y}
          stroke="rgba(157,0,255,0.2)"
          strokeWidth="1.5"
        />
      ))}

      {/* Nodes */}
      {nodes.map((n, i) => (
        <g key={i}>
          {n.glow && (
            <circle cx={n.x} cy={n.y} r={n.r + 8} fill="rgba(157,0,255,0.1)" filter="url(#calm-glow)" />
          )}
          <circle cx={n.x} cy={n.y} r={n.r} fill="#9D00FF" opacity={n.glow ? 1 : 0.5} />
        </g>
      ))}

      {/* A single elegant circular ring around center node */}
      <circle
        cx={190} cy={160} r={44}
        fill="none"
        stroke="rgba(157,0,255,0.15)"
        strokeWidth="1"
        strokeDasharray="6,8"
      />
    </svg>
  );
}

const chaosTraits = [
  "Fragmented attention",
  "Constant dopamine spikes",
  "Mental fatigue",
  "Endless content consumption",
  "No deep thinking",
];

const focusTraits = [
  "Sustained attention",
  "Stable dopamine balance",
  "Clear thinking",
  "Deep work capability",
  "Mental recovery",
];

export default function BeforeAfterBrain() {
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
          style={{
            color: "#9D00FF",
            fontSize: 11,
            fontWeight: 600,
            letterSpacing: "0.18em",
            textTransform: "uppercase",
            marginBottom: 16,
          }}
        >
          Neural Comparison
        </p>
        <h2
          className="text-center"
          style={{
            color: "#F5F5F7",
            fontSize: "clamp(1.8rem, 3.5vw, 2.4rem)",
            fontWeight: 700,
            lineHeight: 1.2,
            marginBottom: 12,
            letterSpacing: "-0.02em",
          }}
        >
          Scrolling Brain vs Focused Brain
        </h2>
        <p
          className="text-center"
          style={{
            color: "#9B9BA5",
            fontSize: 15,
            marginBottom: 64,
            maxWidth: 560,
            margin: "0 auto 64px",
            lineHeight: 1.6,
          }}
        >
          Constant stimulation rewires how your brain processes attention.
        </p>

        {/* Two panels + arrow */}
        <div className="flex items-center gap-0">
          {/* Left: Chaos */}
          <div
            className="flex-1 rounded-xl overflow-hidden"
            style={{
              background: "#15100e",
              border: "1px solid rgba(255,80,0,0.2)",
              boxShadow: "0 0 48px rgba(255,68,0,0.05)",
            }}
          >
            <div
              className="px-7 py-5"
              style={{ borderBottom: "1px solid rgba(255,80,0,0.15)" }}
            >
              <div className="flex items-center gap-2">
                <div
                  className="rounded-full"
                  style={{ width: 8, height: 8, background: "#ff4444", boxShadow: "0 0 8px #ff4444" }}
                />
                <span style={{ color: "#ff6644", fontSize: 14, fontWeight: 600 }}>
                  Doom Scrolling Mode
                </span>
              </div>
            </div>
            <div className="flex justify-center px-6 py-4">
              <ChaosBrain />
            </div>
            <div className="px-7 pb-7 flex flex-col gap-2">
              {chaosTraits.map((t) => (
                <div key={t} className="flex items-center gap-2.5">
                  <div
                    style={{
                      width: 14,
                      height: 14,
                      borderRadius: 4,
                      background: "rgba(255,68,0,0.15)",
                      border: "1px solid rgba(255,68,0,0.3)",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      flexShrink: 0,
                    }}
                  >
                    <svg width="8" height="8" viewBox="0 0 8 8" fill="none">
                      <path d="M1.5 1.5 L6.5 6.5 M6.5 1.5 L1.5 6.5" stroke="#ff4444" strokeWidth="1.5" strokeLinecap="round" />
                    </svg>
                  </div>
                  <span style={{ color: "#9B9BA5", fontSize: 13 }}>{t}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Center arrow */}
          <div className="flex flex-col items-center gap-2 px-6 shrink-0">
            <div
              className="rounded-full flex items-center justify-center"
              style={{
                width: 44,
                height: 44,
                background: "rgba(157,0,255,0.1)",
                border: "1px solid rgba(157,0,255,0.25)",
                boxShadow: "0 0 16px rgba(157,0,255,0.2)",
              }}
            >
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                <path
                  d="M3 8 L13 8 M9 4 L13 8 L9 12"
                  stroke="#9D00FF"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </div>
            <span
              style={{
                color: "rgba(157,0,255,0.5)",
                fontSize: 10,
                fontWeight: 600,
                letterSpacing: "0.1em",
                textTransform: "uppercase",
                textAlign: "center",
                lineHeight: 1.4,
              }}
            >
              Transform
            </span>
          </div>

          {/* Right: Focus */}
          <div
            className="flex-1 rounded-xl overflow-hidden"
            style={{
              background: "#0f0c14",
              border: "1px solid rgba(157,0,255,0.2)",
              boxShadow: "0 0 48px rgba(157,0,255,0.06)",
            }}
          >
            <div
              className="px-7 py-5"
              style={{ borderBottom: "1px solid rgba(157,0,255,0.12)" }}
            >
              <div className="flex items-center gap-2">
                <div
                  className="rounded-full"
                  style={{ width: 8, height: 8, background: "#9D00FF", boxShadow: "0 0 8px #9D00FF" }}
                />
                <span style={{ color: "#9D00FF", fontSize: 14, fontWeight: 600 }}>
                  Deep Focus Mode
                </span>
              </div>
            </div>
            <div className="flex justify-center px-6 py-4">
              <CalmBrain />
            </div>
            <div className="px-7 pb-7 flex flex-col gap-2">
              {focusTraits.map((t) => (
                <div key={t} className="flex items-center gap-2.5">
                  <div
                    style={{
                      width: 14,
                      height: 14,
                      borderRadius: 4,
                      background: "rgba(157,0,255,0.1)",
                      border: "1px solid rgba(157,0,255,0.25)",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      flexShrink: 0,
                    }}
                  >
                    <svg width="8" height="8" viewBox="0 0 8 8" fill="none">
                      <path d="M1 4 L3.2 6.2 L7 2" stroke="#9D00FF" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  </div>
                  <span style={{ color: "#9B9BA5", fontSize: 13 }}>{t}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Bottom text */}
        <p
          className="text-center mt-10"
          style={{ color: "#9B9BA5", fontSize: 14, lineHeight: 1.7 }}
        >
          NeuroForge helps you move from{" "}
          <span style={{ color: "#ff6644", fontWeight: 600 }}>distraction loops</span> to{" "}
          <span
            style={{
              color: "#9D00FF",
              fontWeight: 600,
              textShadow: "0 0 12px rgba(157,0,255,0.4)",
            }}
          >
            focused thinking
          </span>
          .
        </p>
      </div>
    </section>
  );
}
