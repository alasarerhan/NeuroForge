// Neural network SVG for the attention economy section
function NeuralNetworkViz() {
  const nodes = [
    { x: 80, y: 60, r: 6, color: "#9D00FF", glow: true },
    { x: 200, y: 40, r: 5, color: "#9D00FF", glow: true },
    { x: 310, y: 80, r: 8, color: "#cc44ff", glow: true },
    { x: 100, y: 160, r: 5, color: "#9D00FF", glow: false },
    { x: 220, y: 140, r: 7, color: "#9D00FF", glow: true },
    { x: 340, y: 180, r: 5, color: "#7800e0", glow: false },
    { x: 60, y: 250, r: 6, color: "#9D00FF", glow: true },
    { x: 180, y: 240, r: 5, color: "#7800e0", glow: false },
    { x: 290, y: 260, r: 7, color: "#9D00FF", glow: true },
    { x: 160, y: 320, r: 5, color: "#9D00FF", glow: false },
    { x: 270, y: 340, r: 6, color: "#cc44ff", glow: true },
    { x: 80, y: 360, r: 4, color: "#7800e0", glow: false },
    { x: 350, y: 310, r: 5, color: "#9D00FF", glow: false },
  ];

  const edges = [
    [0, 1], [1, 2], [0, 3], [1, 4], [2, 5],
    [3, 4], [4, 5], [3, 6], [4, 7], [5, 8],
    [6, 7], [7, 8], [6, 9], [7, 10], [8, 12],
    [9, 10], [10, 11], [1, 7], [4, 8], [2, 8],
  ];

  // Curved arrows for the "dopamine loop" indicator
  return (
    <svg
      width="420"
      height="420"
      viewBox="0 0 420 420"
      style={{ overflow: "visible" }}
    >
      <defs>
        <filter id="glow-purple">
          <feGaussianBlur stdDeviation="3" result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
        <radialGradient id="neural-bg" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="rgba(157,0,255,0.08)" />
          <stop offset="100%" stopColor="rgba(157,0,255,0)" />
        </radialGradient>
        <marker id="arrow" markerWidth="6" markerHeight="6" refX="3" refY="3" orient="auto">
          <path d="M 0 0 L 6 3 L 0 6 Z" fill="rgba(157,0,255,0.5)" />
        </marker>
      </defs>

      {/* Background ambient */}
      <ellipse cx="210" cy="200" rx="200" ry="190" fill="url(#neural-bg)" />

      {/* Edges */}
      {edges.map(([a, b], i) => (
        <line
          key={i}
          x1={nodes[a].x}
          y1={nodes[a].y}
          x2={nodes[b].x}
          y2={nodes[b].y}
          stroke="rgba(157,0,255,0.18)"
          strokeWidth="1"
          strokeDasharray={i % 3 === 0 ? "none" : "4,6"}
        />
      ))}

      {/* Dopamine loop arrows */}
      <path
        d="M 200 40 C 270 20, 340 50, 310 80"
        stroke="rgba(157,0,255,0.5)"
        strokeWidth="1.5"
        fill="none"
        strokeDasharray="5,4"
        markerEnd="url(#arrow)"
      />
      <path
        d="M 220 140 C 280 110, 360 140, 340 180"
        stroke="rgba(157,0,255,0.4)"
        strokeWidth="1.5"
        fill="none"
        strokeDasharray="5,4"
        markerEnd="url(#arrow)"
      />
      <path
        d="M 180 240 C 240 210, 310 230, 290 260"
        stroke="rgba(157,0,255,0.4)"
        strokeWidth="1.5"
        fill="none"
        strokeDasharray="5,4"
        markerEnd="url(#arrow)"
      />

      {/* Nodes */}
      {nodes.map((n, i) => (
        <g key={i}>
          {n.glow && (
            <circle
              cx={n.x}
              cy={n.y}
              r={n.r + 6}
              fill={`rgba(157,0,255,0.12)`}
              filter="url(#glow-purple)"
            />
          )}
          <circle cx={n.x} cy={n.y} r={n.r} fill={n.color} opacity={n.glow ? 1 : 0.55} />
        </g>
      ))}

      {/* Scrolling phone icon at bottom right */}
      <g transform="translate(340, 340)">
        <rect x="0" y="0" width="40" height="64" rx="5" fill="#1A1A22" stroke="rgba(157,0,255,0.35)" strokeWidth="1.5" />
        <line x1="10" y1="16" x2="30" y2="16" stroke="rgba(157,0,255,0.5)" strokeWidth="2" strokeLinecap="round" />
        <line x1="10" y1="24" x2="30" y2="24" stroke="rgba(157,0,255,0.35)" strokeWidth="2" strokeLinecap="round" />
        <line x1="10" y1="32" x2="22" y2="32" stroke="rgba(157,0,255,0.25)" strokeWidth="2" strokeLinecap="round" />
        <path
          d="M 20 32 L 20 50 L 12 42"
          stroke="rgba(157,0,255,0.5)"
          strokeWidth="1.5"
          fill="none"
          markerEnd="url(#arrow)"
          strokeLinecap="round"
        />
      </g>
    </svg>
  );
}

const stats = [
  { value: "7+ hrs", label: "Average daily screen time", sub: "per person globally" },
  { value: "150+", label: "Average phone pickups per day", sub: "mostly habitual" },
  { value: "−40%", label: "Deep focus capacity decline", sub: "over the past decade" },
];

export default function AttentionEconomy() {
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

      <div
        style={{ maxWidth: 1100, margin: "0 auto", padding: "0 48px" }}
        className="grid grid-cols-2 gap-16 items-center"
      >
        {/* Left: Text */}
        <div>
          <p
            style={{
              color: "#9D00FF",
              fontSize: 11,
              fontWeight: 600,
              letterSpacing: "0.18em",
              textTransform: "uppercase",
              marginBottom: 14,
            }}
          >
            Attention Economy
          </p>
          <h2
            style={{
              color: "#F5F5F7",
              fontSize: "clamp(1.6rem, 3vw, 2.2rem)",
              fontWeight: 700,
              lineHeight: 1.2,
              marginBottom: 20,
              letterSpacing: "-0.02em",
            }}
          >
            The Internet Is Designed To Hijack Your Attention
          </h2>
          <p
            style={{
              color: "#9B9BA5",
              fontSize: 14,
              lineHeight: 1.75,
              marginBottom: 14,
            }}
          >
            Modern platforms are engineered to maximize engagement, not your
            wellbeing. Social media, short-form video, and infinite scrolling
            feeds are intentionally designed to trigger dopamine reward loops.
          </p>
          <p
            style={{
              color: "#9B9BA5",
              fontSize: 14,
              lineHeight: 1.75,
              marginBottom: 14,
            }}
          >
            Every swipe, like, and notification keeps your brain chasing the
            next hit of stimulation. Over time, this constant stimulation rewires
            attention and makes sustained focus harder.
          </p>
          <p style={{ color: "#9B9BA5", fontSize: 14, lineHeight: 1.75, marginBottom: 40 }}>
            Over time, this constant stimulation rewires how your brain processes
            attention and makes deep, sustained work feel nearly impossible.
          </p>

          {/* Stat cards */}
          <div className="flex flex-col gap-3">
            {stats.map(({ value, label, sub }) => (
              <div
                key={label}
                className="flex items-center gap-5 rounded-xl px-5 py-4"
                style={{
                  background: "#1A1A22",
                  border: "1px solid #2A2A35",
                }}
              >
                <span
                  style={{
                    color: "#9D00FF",
                    fontSize: "1.6rem",
                    fontWeight: 700,
                    fontFamily: "'JetBrains Mono', monospace",
                    minWidth: 72,
                    textShadow: "0 0 16px rgba(157,0,255,0.4)",
                  }}
                >
                  {value}
                </span>
                <div>
                  <p style={{ color: "#F5F5F7", fontSize: 13, fontWeight: 600 }}>{label}</p>
                  <p style={{ color: "#5A5A66", fontSize: 12, marginTop: 2 }}>{sub}</p>
                </div>
              </div>
            ))}
          </div>

          {/* Transition line */}
          <div
            className="mt-10 flex items-center gap-3"
            style={{
              borderTop: "1px solid #2A2A35",
              paddingTop: 24,
            }}
          >
            <div
              style={{
                width: 28,
                height: 2,
                background: "#9D00FF",
                boxShadow: "0 0 8px rgba(157,0,255,0.5)",
                borderRadius: 2,
              }}
            />
            <p
              style={{
                color: "#9D00FF",
                fontSize: 13,
                fontWeight: 600,
                letterSpacing: "0.06em",
              }}
            >
              NeuroForge helps you take your attention back.
            </p>
          </div>
        </div>

        {/* Right: Neural viz */}
        <div className="flex justify-center">
          <NeuralNetworkViz />
        </div>
      </div>
    </section>
  );
}
