const problems = [
  {
    icon: (
      <svg width="32" height="32" viewBox="0 0 32 32" fill="none">
        <circle cx="16" cy="16" r="12" stroke="rgba(157,0,255,0.4)" strokeWidth="1.5" />
        <circle cx="16" cy="16" r="6" stroke="#9D00FF" strokeWidth="1.5" />
        <circle cx="16" cy="16" r="2" fill="#9D00FF" />
        <path d="M16 4 L16 8" stroke="#9D00FF" strokeWidth="1.5" strokeLinecap="round" />
        <path d="M16 24 L16 28" stroke="rgba(157,0,255,0.4)" strokeWidth="1.5" strokeLinecap="round" />
        <path d="M4 16 L8 16" stroke="rgba(157,0,255,0.4)" strokeWidth="1.5" strokeLinecap="round" />
        <path d="M24 16 L28 16" stroke="#9D00FF" strokeWidth="1.5" strokeLinecap="round" />
      </svg>
    ),
    title: "Dopamine Loops",
    body: "Apps are engineered to exploit your brain's reward systems, keeping you scrolling with precisely calculated variable reward intervals.",
  },
  {
    icon: (
      <svg width="32" height="32" viewBox="0 0 32 32" fill="none">
        <rect x="4" y="8" width="24" height="3" rx="1.5" fill="rgba(157,0,255,0.3)" />
        <rect x="4" y="15" width="16" height="3" rx="1.5" fill="#9D00FF" />
        <rect x="4" y="22" width="20" height="3" rx="1.5" fill="rgba(157,0,255,0.3)" />
        <path d="M25 15 L29 18 L25 21" stroke="#9D00FF" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    ),
    title: "Fragmented Attention",
    body: "Constant interruptions — notifications, pings, alerts — destroy your capacity for deep work, fragmenting every thought before it forms.",
  },
  {
    icon: (
      <svg width="32" height="32" viewBox="0 0 32 32" fill="none">
        <path d="M16 4 C10 4, 6 9, 7 15 C8 20, 12 24, 16 26 C20 24, 24 20, 25 15 C26 9, 22 4, 16 4Z" stroke="rgba(157,0,255,0.5)" strokeWidth="1.5" fill="none" />
        <path d="M16 10 L16 16 L19 19" stroke="#9D00FF" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
        <circle cx="16" cy="10" r="1.5" fill="rgba(157,0,255,0.4)" />
      </svg>
    ),
    title: "Mental Fatigue",
    body: "Endless consumption without creation leaves your brain depleted. Decision fatigue sets in. Deep thinking becomes impossible by afternoon.",
  },
];

export default function ProblemSection() {
  return (
    <section
      className="relative"
      style={{ background: "#121216", padding: "100px 0" }}
    >
      {/* Top divider */}
      <div
        className="absolute top-0 left-0 right-0"
        style={{ height: 1, background: "linear-gradient(90deg, transparent, #2A2A35, transparent)" }}
      />

      <div style={{ maxWidth: 1100, margin: "0 auto", padding: "0 48px" }}>
        {/* Label */}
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
          The Problem
        </p>

        {/* Headline */}
        <h2
          className="text-center"
          style={{
            color: "#F5F5F7",
            fontSize: "clamp(1.8rem, 3.5vw, 2.4rem)",
            fontWeight: 700,
            lineHeight: 1.2,
            marginBottom: 64,
            letterSpacing: "-0.02em",
          }}
        >
          Your Brain Wasn't Built For Infinite Scroll
        </h2>

        {/* Cards */}
        <div className="grid grid-cols-3 gap-6">
          {problems.map(({ icon, title, body }) => (
            <div
              key={title}
              className="rounded-xl p-7 flex flex-col gap-5 transition-all duration-200 group"
              style={{
                background: "#1A1A22",
                border: "1px solid #2A2A35",
                boxShadow: "0 4px 24px rgba(0,0,0,0.4)",
              }}
              onMouseEnter={(e) => {
                const el = e.currentTarget as HTMLDivElement;
                el.style.borderColor = "rgba(157,0,255,0.25)";
                el.style.boxShadow = "0 4px 32px rgba(157,0,255,0.1)";
              }}
              onMouseLeave={(e) => {
                const el = e.currentTarget as HTMLDivElement;
                el.style.borderColor = "#2A2A35";
                el.style.boxShadow = "0 4px 24px rgba(0,0,0,0.4)";
              }}
            >
              <div
                className="flex items-center justify-center rounded-xl"
                style={{
                  width: 56,
                  height: 56,
                  background: "rgba(157,0,255,0.08)",
                  border: "1px solid rgba(157,0,255,0.15)",
                }}
              >
                {icon}
              </div>
              <div>
                <h3
                  style={{
                    color: "#F5F5F7",
                    fontSize: 18,
                    fontWeight: 600,
                    marginBottom: 10,
                  }}
                >
                  {title}
                </h3>
                <p style={{ color: "#9B9BA5", fontSize: 14, lineHeight: 1.7 }}>{body}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
