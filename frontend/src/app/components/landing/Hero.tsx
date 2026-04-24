import { useNavigate } from "react-router";

const R = 120;
const CIRC = 2 * Math.PI * R;
const SPIN_R = 148;

export default function Hero() {
  const navigate = useNavigate();

  return (
    <section
      className="relative flex flex-col items-center justify-center overflow-hidden"
      style={{
        paddingTop: 160,
        paddingBottom: 120,
        background: "#121216",
      }}
    >
      {/* Background radial glow */}
      <div
        className="absolute pointer-events-none"
        style={{
          top: "50%",
          left: "50%",
          transform: "translate(-50%, -50%)",
          width: 900,
          height: 600,
          background:
            "radial-gradient(ellipse at center, rgba(157,0,255,0.12) 0%, transparent 65%)",
        }}
      />

      {/* Badge */}
      <div
        className="flex items-center gap-2 px-4 py-2 rounded-full mb-8"
        style={{
          background: "rgba(157,0,255,0.08)",
          border: "1px solid rgba(157,0,255,0.25)",
        }}
      >
        <div
          className="rounded-full"
          style={{
            width: 6,
            height: 6,
            background: "#9D00FF",
            boxShadow: "0 0 6px #9D00FF",
          }}
        />
        <span
          style={{
            color: "#9D00FF",
            fontSize: 12,
            fontWeight: 600,
            letterSpacing: "0.14em",
            textTransform: "uppercase",
          }}
        >
          Digital Discipline System
        </span>
      </div>

      {/* Headline */}
      <h1
        className="text-center"
        style={{
          color: "#F5F5F7",
          fontSize: "clamp(2.6rem, 5vw, 4rem)",
          fontWeight: 700,
          lineHeight: 1.12,
          maxWidth: 760,
          marginBottom: 24,
          letterSpacing: "-0.02em",
        }}
      >
        Reclaim Your Mind From{" "}
        <span
          style={{
            background: "linear-gradient(135deg, #9D00FF, #cc44ff)",
            WebkitBackgroundClip: "text",
            WebkitTextFillColor: "transparent",
            backgroundClip: "text",
          }}
        >
          Endless Scrolling
        </span>
      </h1>

      {/* Subheadline */}
      <p
        className="text-center"
        style={{
          color: "#9B9BA5",
          fontSize: 18,
          lineHeight: 1.65,
          maxWidth: 560,
          marginBottom: 48,
        }}
      >
        Modern apps are engineered to steal your attention. NeuroForge helps you
        take it back by blocking distractions and enforcing deep work.
      </p>

      {/* CTA Buttons */}
      <div className="flex items-center gap-4 mb-20">
        <button
          onClick={() => navigate("/")}
          style={{
            background: "linear-gradient(135deg, #9D00FF 0%, #7800e0 100%)",
            color: "#fff",
            padding: "15px 36px",
            borderRadius: 10,
            fontSize: 15,
            fontWeight: 600,
            border: "none",
            cursor: "pointer",
            boxShadow: "0 0 24px rgba(157,0,255,0.5), 0 0 60px rgba(157,0,255,0.15)",
            transition: "box-shadow 0.18s ease",
            letterSpacing: "0.01em",
          }}
          onMouseEnter={(e) => {
            (e.currentTarget as HTMLButtonElement).style.boxShadow =
              "0 0 36px rgba(157,0,255,0.7), 0 0 80px rgba(157,0,255,0.25)";
          }}
          onMouseLeave={(e) => {
            (e.currentTarget as HTMLButtonElement).style.boxShadow =
              "0 0 24px rgba(157,0,255,0.5), 0 0 60px rgba(157,0,255,0.15)";
          }}
        >
          Download NeuroForge
        </button>
        <button
          style={{
            background: "transparent",
            color: "#9B9BA5",
            padding: "15px 32px",
            borderRadius: 10,
            fontSize: 15,
            fontWeight: 500,
            border: "1px solid #2A2A35",
            cursor: "pointer",
            transition: "all 0.18s ease",
          }}
          onMouseEnter={(e) => {
            const btn = e.currentTarget as HTMLButtonElement;
            btn.style.color = "#F5F5F7";
            btn.style.borderColor = "rgba(157,0,255,0.3)";
          }}
          onMouseLeave={(e) => {
            const btn = e.currentTarget as HTMLButtonElement;
            btn.style.color = "#9B9BA5";
            btn.style.borderColor = "#2A2A35";
          }}
        >
          See How It Works →
        </button>
      </div>

      {/* Timer Visual */}
      <div
        className="relative flex items-center justify-center"
        style={{ width: 340, height: 340 }}
      >
        {/* Deep ambient glow */}
        <div
          className="absolute inset-0 rounded-full pointer-events-none"
          style={{
            background:
              "radial-gradient(circle, rgba(157,0,255,0.14) 0%, transparent 60%)",
            animation: "ambientPulse 4s ease-in-out infinite",
          }}
        />

        <svg
          width={340}
          height={340}
          style={{ position: "absolute", inset: 0, overflow: "visible" }}
        >
          {/* Spinning outer dashed rings */}
          <circle
            cx={170}
            cy={170}
            r={SPIN_R}
            fill="none"
            stroke="rgba(157,0,255,0.1)"
            strokeWidth={1}
            strokeDasharray="4 14"
            className="spin-outer"
            style={{ transformOrigin: "170px 170px" }}
          />
          <circle
            cx={170}
            cy={170}
            r={SPIN_R - 12}
            fill="none"
            stroke="rgba(157,0,255,0.06)"
            strokeWidth={1}
            strokeDasharray="8 20"
            style={{
              transformOrigin: "170px 170px",
              animation: "spinSlow 40s linear infinite reverse",
            }}
          />

          {/* Track */}
          <circle
            cx={170}
            cy={170}
            r={R}
            fill="none"
            stroke="#2A2A35"
            strokeWidth={10}
            style={{ transform: "rotate(-90deg)", transformOrigin: "170px 170px" }}
          />

          {/* Progress — 72% */}
          <circle
            cx={170}
            cy={170}
            r={R}
            fill="none"
            stroke="#9D00FF"
            strokeWidth={10}
            strokeLinecap="round"
            strokeDasharray={CIRC}
            strokeDashoffset={CIRC * 0.28}
            className="timer-arc"
            style={{
              transform: "rotate(-90deg)",
              transformOrigin: "170px 170px",
            }}
          />

          {/* Inner decorative ring */}
          <circle cx={170} cy={170} r={105} fill="none" stroke="rgba(157,0,255,0.06)" strokeWidth={1} />
        </svg>

        {/* Center text */}
        <div className="relative flex flex-col items-center gap-1.5">
          <span
            style={{
              color: "#5A5A66",
              fontSize: 11,
              fontWeight: 600,
              letterSpacing: "0.2em",
              textTransform: "uppercase",
            }}
          >
            Deep Focus
          </span>
          <span
            style={{
              fontFamily: "'JetBrains Mono', monospace",
              fontSize: "3rem",
              fontWeight: 700,
              color: "#F5F5F7",
              textShadow: "0 0 30px rgba(157,0,255,0.5)",
              lineHeight: 1,
              letterSpacing: "0.04em",
            }}
          >
            02:18:43
          </span>
          <div
            style={{
              width: 48,
              height: 1,
              background: "linear-gradient(90deg, transparent, #9D00FF, transparent)",
              marginTop: 4,
            }}
          />
          <span
            style={{
              color: "#9D00FF",
              fontSize: 11,
              letterSpacing: "0.16em",
              textTransform: "uppercase",
            }}
          >
            Session Active
          </span>
        </div>
      </div>

      {/* Social proof */}
      <div
        className="flex items-center gap-6 mt-14"
        style={{ opacity: 0.65 }}
      >
        {[
          { val: "50K+", label: "Downloads" },
          { val: "4.9★", label: "Rating" },
          { val: "2M+", label: "Focus hours" },
        ].map(({ val, label }) => (
          <div key={label} className="flex flex-col items-center gap-0.5">
            <span style={{ color: "#F5F5F7", fontSize: 18, fontWeight: 700 }}>{val}</span>
            <span style={{ color: "#9B9BA5", fontSize: 12 }}>{label}</span>
          </div>
        ))}
      </div>
    </section>
  );
}
