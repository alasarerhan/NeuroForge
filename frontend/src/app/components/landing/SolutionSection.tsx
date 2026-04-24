const features = [
  {
    num: "01",
    icon: (
      <svg width="28" height="28" viewBox="0 0 28 28" fill="none">
        <circle cx="14" cy="14" r="10" stroke="#9D00FF" strokeWidth="1.5" />
        <circle cx="14" cy="14" r="5" stroke="rgba(157,0,255,0.5)" strokeWidth="1.5" />
        <circle cx="14" cy="14" r="2" fill="#9D00FF" />
        <path d="M14 4 L14 8" stroke="#9D00FF" strokeWidth="2" strokeLinecap="round" />
        <path d="M22.5 7.5 L19.7 10.3" stroke="rgba(157,0,255,0.5)" strokeWidth="2" strokeLinecap="round" />
      </svg>
    ),
    title: "Focus Sessions",
    body: "A large countdown timer locks your entire environment into distraction-free work. Choose your duration and let NeuroForge do the rest.",
    accent: "#9D00FF",
  },
  {
    num: "02",
    icon: (
      <svg width="28" height="28" viewBox="0 0 28 28" fill="none">
        <rect x="3" y="3" width="22" height="22" rx="4" stroke="#9D00FF" strokeWidth="1.5" />
        <path d="M8 14 L12 18 L20 10" stroke="#9D00FF" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    ),
    title: "Website & App Blocking",
    body: "Block any distracting website or application instantly. Whitelist mode lets only approved tools through during a session.",
    accent: "#9D00FF",
  },
  {
    num: "03",
    icon: (
      <svg width="28" height="28" viewBox="0 0 28 28" fill="none">
        <rect x="7" y="12" width="14" height="12" rx="2" stroke="#9D00FF" strokeWidth="1.5" />
        <path d="M10 12 V9 C10 6.8 12.7 5 14 5 C15.3 5 18 6.8 18 9 V12" stroke="#9D00FF" strokeWidth="1.5" strokeLinecap="round" />
        <circle cx="14" cy="18" r="2" fill="#9D00FF" />
      </svg>
    ),
    title: "Locked Mode",
    body: "Prevent yourself from quitting sessions impulsively. Once locked, the session runs until completion. No easy exits.",
    accent: "#9D00FF",
  },
  {
    num: "04",
    icon: (
      <svg width="28" height="28" viewBox="0 0 28 28" fill="none">
        <path d="M6 8 H22 V18 C22 20 20 22 14 22 C8 22 6 20 6 18 Z" stroke="#9D00FF" strokeWidth="1.5" />
        <path d="M10 14 L12 16 L18 11" stroke="#9D00FF" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M6 8 H22" stroke="rgba(157,0,255,0.4)" strokeWidth="1.5" />
      </svg>
    ),
    title: "Quit Protection",
    body: "A full typing challenge is required to break a session early. This extra friction prevents impulsive quitting when it matters most.",
    accent: "#9D00FF",
  },
];

export default function SolutionSection() {
  return (
    <section
      style={{ background: "#121216", padding: "100px 0", position: "relative" }}
    >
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
          The Solution
        </p>

        <h2
          className="text-center"
          style={{
            color: "#F5F5F7",
            fontSize: "clamp(1.8rem, 3.5vw, 2.4rem)",
            fontWeight: 700,
            lineHeight: 1.2,
            marginBottom: 72,
            letterSpacing: "-0.02em",
          }}
        >
          Rebuild Your Focus With NeuroForge
        </h2>

        {/* Feature grid */}
        <div className="grid grid-cols-2 gap-6">
          {features.map(({ num, icon, title, body }) => (
            <div
              key={title}
              className="rounded-xl p-7 flex gap-6 transition-all duration-200 group"
              style={{
                background: "#1A1A22",
                border: "1px solid #2A2A35",
                boxShadow: "0 4px 24px rgba(0,0,0,0.4)",
              }}
              onMouseEnter={(e) => {
                const el = e.currentTarget as HTMLDivElement;
                el.style.borderColor = "rgba(157,0,255,0.22)";
                el.style.boxShadow = "0 0 0 1px rgba(157,0,255,0.08), 0 4px 32px rgba(157,0,255,0.1)";
              }}
              onMouseLeave={(e) => {
                const el = e.currentTarget as HTMLDivElement;
                el.style.borderColor = "#2A2A35";
                el.style.boxShadow = "0 4px 24px rgba(0,0,0,0.4)";
              }}
            >
              {/* Icon column */}
              <div className="flex flex-col items-start gap-3 shrink-0">
                <div
                  className="flex items-center justify-center rounded-xl"
                  style={{
                    width: 52,
                    height: 52,
                    background: "rgba(157,0,255,0.08)",
                    border: "1px solid rgba(157,0,255,0.15)",
                  }}
                >
                  {icon}
                </div>
                <span
                  style={{
                    color: "rgba(157,0,255,0.3)",
                    fontSize: 11,
                    fontWeight: 700,
                    fontFamily: "'JetBrains Mono', monospace",
                    letterSpacing: "0.1em",
                  }}
                >
                  {num}
                </span>
              </div>

              {/* Text column */}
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
