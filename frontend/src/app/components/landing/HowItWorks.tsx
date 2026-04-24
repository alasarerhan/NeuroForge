const steps = [
  {
    num: "01",
    icon: (
      <svg width="28" height="28" viewBox="0 0 28 28" fill="none">
        <circle cx="14" cy="14" r="10" stroke="#9D00FF" strokeWidth="1.5" />
        <path d="M11 14 L13 16 L17 12" stroke="#9D00FF" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    ),
    title: "Start a Session",
    body: "Choose your duration — or go infinite. Set your blocklist rules and hit Start to begin your deep work session.",
  },
  {
    num: "02",
    icon: (
      <svg width="28" height="28" viewBox="0 0 28 28" fill="none">
        <rect x="5" y="5" width="18" height="18" rx="3" stroke="#9D00FF" strokeWidth="1.5" />
        <path d="M5 11 H23" stroke="rgba(157,0,255,0.4)" strokeWidth="1" />
        <path d="M10 11 L10 23" stroke="rgba(157,0,255,0.4)" strokeWidth="1" />
        <path d="M14 8 L14 5" stroke="#9D00FF" strokeWidth="2" strokeLinecap="round" />
        <path d="M20 14 L23 14" stroke="rgba(157,0,255,0.5)" strokeWidth="1.5" strokeLinecap="round" strokeDasharray="2,2" />
      </svg>
    ),
    title: "NeuroForge Locks Distractions",
    body: "Websites are blocked. Apps are locked out. Your environment is sealed for focused work. No interruptions, no temptations.",
  },
  {
    num: "03",
    icon: (
      <svg width="28" height="28" viewBox="0 0 28 28" fill="none">
        <path d="M14 5 L14 10 M14 18 L14 23 M5 14 L10 14 M18 14 L23 14" stroke="rgba(157,0,255,0.4)" strokeWidth="1.5" strokeLinecap="round" />
        <circle cx="14" cy="14" r="6" fill="rgba(157,0,255,0.12)" stroke="#9D00FF" strokeWidth="1.5" />
        <circle cx="14" cy="14" r="2.5" fill="#9D00FF" />
      </svg>
    ),
    title: "Deep Work Begins",
    body: "With distractions eliminated and your environment locked in, your brain can finally enter sustained, high-quality focus.",
  },
];

export default function HowItWorks() {
  return (
    <section
      style={{ background: "#121216", padding: "100px 0", position: "relative" }}
    >
      <div
        className="absolute top-0 left-0 right-0"
        style={{ height: 1, background: "linear-gradient(90deg, transparent, #2A2A35, transparent)" }}
      />

      <div style={{ maxWidth: 1100, margin: "0 auto", padding: "0 48px" }}>
        <p
          className="text-center"
          style={{ color: "#9D00FF", fontSize: 11, fontWeight: 600, letterSpacing: "0.18em", textTransform: "uppercase", marginBottom: 16 }}
        >
          How It Works
        </p>
        <h2
          className="text-center"
          style={{ color: "#F5F5F7", fontSize: "clamp(1.8rem, 3.5vw, 2.4rem)", fontWeight: 700, lineHeight: 1.2, marginBottom: 72, letterSpacing: "-0.02em" }}
        >
          Three Steps to Deep Focus
        </h2>

        <div className="relative grid grid-cols-3 gap-8">
          {/* Connecting lines */}
          <div
            className="absolute top-10 left-[33.3%] right-[33.3%] hidden"
            style={{ height: 1, background: "linear-gradient(90deg, transparent, rgba(157,0,255,0.25), transparent)" }}
          />

          {steps.map(({ num, icon, title, body }, i) => (
            <div key={title} className="flex flex-col items-center text-center gap-5 relative">
              {/* Connector line */}
              {i < steps.length - 1 && (
                <div
                  className="absolute"
                  style={{
                    top: 26,
                    left: "calc(50% + 36px)",
                    width: "calc(100% - 8px)",
                    height: 1,
                    background: "linear-gradient(90deg, rgba(157,0,255,0.2), transparent)",
                    zIndex: 0,
                  }}
                />
              )}

              {/* Icon circle */}
              <div
                className="relative flex items-center justify-center rounded-2xl z-10"
                style={{
                  width: 60,
                  height: 60,
                  background: "#1A1A22",
                  border: "1px solid rgba(157,0,255,0.25)",
                  boxShadow: "0 0 24px rgba(157,0,255,0.1)",
                }}
              >
                {icon}
                <div
                  className="absolute -top-2 -right-2 flex items-center justify-center rounded-full"
                  style={{
                    width: 20,
                    height: 20,
                    background: "#9D00FF",
                    boxShadow: "0 0 8px rgba(157,0,255,0.5)",
                  }}
                >
                  <span style={{ color: "#fff", fontSize: 9, fontWeight: 700, fontFamily: "monospace" }}>
                    {i + 1}
                  </span>
                </div>
              </div>

              <div className="flex flex-col gap-2">
                <span
                  style={{
                    color: "rgba(157,0,255,0.4)",
                    fontSize: 11,
                    fontWeight: 700,
                    fontFamily: "'JetBrains Mono', monospace",
                    letterSpacing: "0.1em",
                  }}
                >
                  {num}
                </span>
                <h3 style={{ color: "#F5F5F7", fontSize: 18, fontWeight: 600 }}>{title}</h3>
                <p style={{ color: "#9B9BA5", fontSize: 14, lineHeight: 1.7 }}>{body}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
