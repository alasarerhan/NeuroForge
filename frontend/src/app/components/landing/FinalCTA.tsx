import { useNavigate } from "react-router";

export default function FinalCTA() {
  const navigate = useNavigate();

  return (
    <section
      className="relative overflow-hidden"
      style={{ background: "#121216", padding: "120px 0" }}
    >
      {/* Radial backdrop glow */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            "radial-gradient(ellipse 70% 60% at 50% 50%, rgba(157,0,255,0.09) 0%, transparent 65%)",
        }}
      />

      <div
        style={{ maxWidth: 680, margin: "0 auto", padding: "0 48px", textAlign: "center", position: "relative" }}
      >
        {/* Badge */}
        <div
          className="inline-flex items-center gap-2 px-4 py-2 rounded-full mb-8"
          style={{
            background: "rgba(157,0,255,0.08)",
            border: "1px solid rgba(157,0,255,0.22)",
          }}
        >
          <div
            className="rounded-full"
            style={{ width: 6, height: 6, background: "#9D00FF", boxShadow: "0 0 6px #9D00FF" }}
          />
          <span style={{ color: "#9D00FF", fontSize: 11, fontWeight: 600, letterSpacing: "0.14em", textTransform: "uppercase" }}>
            Take Back Control
          </span>
        </div>

        <h2
          style={{
            color: "#F5F5F7",
            fontSize: "clamp(2rem, 4.5vw, 3.2rem)",
            fontWeight: 700,
            lineHeight: 1.12,
            marginBottom: 20,
            letterSpacing: "-0.025em",
          }}
        >
          Your Attention Is Your{" "}
          <span
            style={{
              background: "linear-gradient(135deg, #9D00FF, #cc44ff)",
              WebkitBackgroundClip: "text",
              WebkitTextFillColor: "transparent",
              backgroundClip: "text",
            }}
          >
            Most Valuable Asset
          </span>
        </h2>

        <p
          style={{
            color: "#9B9BA5",
            fontSize: 16,
            lineHeight: 1.7,
            marginBottom: 48,
          }}
        >
          Download NeuroForge and take back control of your mind. Every deep
          work session you protect is compounding your output, clarity, and
          mental health.
        </p>

        {/* CTA button */}
        <button
          onClick={() => navigate("/")}
          style={{
            background: "linear-gradient(135deg, #9D00FF 0%, #7800e0 100%)",
            color: "#fff",
            padding: "17px 48px",
            borderRadius: 10,
            fontSize: 16,
            fontWeight: 700,
            border: "none",
            cursor: "pointer",
            boxShadow:
              "0 0 32px rgba(157,0,255,0.55), 0 0 80px rgba(157,0,255,0.2)",
            transition: "box-shadow 0.18s ease, transform 0.15s ease",
            letterSpacing: "0.01em",
          }}
          onMouseEnter={(e) => {
            const btn = e.currentTarget as HTMLButtonElement;
            btn.style.boxShadow = "0 0 48px rgba(157,0,255,0.7), 0 0 100px rgba(157,0,255,0.28)";
            btn.style.transform = "translateY(-1px)";
          }}
          onMouseLeave={(e) => {
            const btn = e.currentTarget as HTMLButtonElement;
            btn.style.boxShadow = "0 0 32px rgba(157,0,255,0.55), 0 0 80px rgba(157,0,255,0.2)";
            btn.style.transform = "translateY(0)";
          }}
        >
          Start Reclaiming Your Focus →
        </button>

        <p style={{ color: "#5A5A66", fontSize: 13, marginTop: 16 }}>
          Free to download. No account required. Works on macOS & Windows.
        </p>

        {/* Divider */}
        <div
          style={{
            width: "100%",
            height: 1,
            background: "linear-gradient(90deg, transparent, rgba(157,0,255,0.2), transparent)",
            marginTop: 64,
          }}
        />
      </div>
    </section>
  );
}
