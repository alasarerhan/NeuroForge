const testimonials = [
  {
    quote:
      "NeuroForge helped me finally break my doom scrolling habit. I went from 6 hours of screen time to 90 focused minutes a day. The locked session feature is brutal in the best way.",
    name: "Alexis M.",
    role: "Senior Engineer",
    avatar: "AM",
    stars: 5,
  },
  {
    quote:
      "I've tried every productivity app out there. NeuroForge is the only one that actually enforces focus instead of just tracking it. That difference is everything.",
    name: "Jordan K.",
    role: "Product Designer",
    avatar: "JK",
    stars: 5,
  },
  {
    quote:
      "The quit protection typing challenge is annoyingly effective. I've quit quitting. My deep work output has doubled since using this.",
    name: "Sam R.",
    role: "Independent Writer",
    avatar: "SR",
    stars: 5,
  },
  {
    quote:
      "Finally a tool that understands the real problem is the environment, not the person. NeuroForge removes every excuse to get distracted.",
    name: "Taylor V.",
    role: "PhD Researcher",
    avatar: "TV",
    stars: 5,
  },
];

export default function Testimonials() {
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
          User Stories
        </p>
        <h2
          className="text-center"
          style={{ color: "#F5F5F7", fontSize: "clamp(1.8rem, 3.5vw, 2.4rem)", fontWeight: 700, lineHeight: 1.2, marginBottom: 64, letterSpacing: "-0.02em" }}
        >
          Real People. Real Focus.
        </h2>

        <div className="grid grid-cols-2 gap-5">
          {testimonials.map(({ quote, name, role, avatar, stars }) => (
            <div
              key={name}
              className="rounded-xl p-7 flex flex-col gap-5 transition-all duration-200"
              style={{
                background: "#1A1A22",
                border: "1px solid #2A2A35",
                boxShadow: "0 4px 24px rgba(0,0,0,0.4)",
              }}
              onMouseEnter={(e) => {
                const el = e.currentTarget as HTMLDivElement;
                el.style.borderColor = "rgba(157,0,255,0.2)";
                el.style.boxShadow = "0 4px 32px rgba(157,0,255,0.08)";
              }}
              onMouseLeave={(e) => {
                const el = e.currentTarget as HTMLDivElement;
                el.style.borderColor = "#2A2A35";
                el.style.boxShadow = "0 4px 24px rgba(0,0,0,0.4)";
              }}
            >
              {/* Stars */}
              <div className="flex gap-1">
                {Array.from({ length: stars }).map((_, i) => (
                  <svg key={i} width="13" height="13" viewBox="0 0 13 13" fill="none">
                    <path
                      d="M6.5 1 L7.9 4.6 L11.7 4.9 L8.9 7.3 L9.7 11 L6.5 9 L3.3 11 L4.1 7.3 L1.3 4.9 L5.1 4.6 Z"
                      fill="#9D00FF"
                    />
                  </svg>
                ))}
              </div>

              {/* Quote */}
              <p
                style={{
                  color: "#9B9BA5",
                  fontSize: 14,
                  lineHeight: 1.75,
                  flex: 1,
                  fontStyle: "italic",
                }}
              >
                "{quote}"
              </p>

              {/* Author */}
              <div className="flex items-center gap-3 pt-2" style={{ borderTop: "1px solid #2A2A35" }}>
                <div
                  className="flex items-center justify-center rounded-full shrink-0"
                  style={{
                    width: 36,
                    height: 36,
                    background: "rgba(157,0,255,0.12)",
                    border: "1px solid rgba(157,0,255,0.2)",
                    color: "#9D00FF",
                    fontSize: 12,
                    fontWeight: 700,
                  }}
                >
                  {avatar}
                </div>
                <div>
                  <p style={{ color: "#F5F5F7", fontSize: 13, fontWeight: 600 }}>{name}</p>
                  <p style={{ color: "#5A5A66", fontSize: 12 }}>{role}</p>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
