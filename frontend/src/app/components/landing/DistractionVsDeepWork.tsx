const distraction = [
  { icon: "∞", text: "Infinite scrolling feeds" },
  { icon: "🔔", text: "Constant notifications" },
  { icon: "⚙️", text: "Algorithm-driven content" },
  { icon: "⧉", text: "Multitasking overload" },
  { icon: "⚡", text: "Dopamine spikes" },
];

const deepWork = [
  { icon: "🛡", text: "Blocked distractions" },
  { icon: "🔒", text: "Locked focus sessions" },
  { icon: "⚙", text: "Controlled digital environment" },
  { icon: "◎", text: "Single-task deep work" },
  { icon: "🧠", text: "Mental discipline" },
];

export default function DistractionVsDeepWork() {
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
          style={{
            color: "#9D00FF",
            fontSize: 11,
            fontWeight: 600,
            letterSpacing: "0.18em",
            textTransform: "uppercase",
            marginBottom: 16,
          }}
        >
          Environment Design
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
          Two Ways To Use The Internet
        </h2>
        <p
          className="text-center"
          style={{
            color: "#9B9BA5",
            fontSize: 15,
            marginBottom: 64,
            maxWidth: 520,
            margin: "0 auto 64px",
            lineHeight: 1.65,
          }}
        >
          Focus is a designed environment, not just willpower.
        </p>

        <div className="grid grid-cols-2 gap-6">
          {/* Distraction col */}
          <div
            className="rounded-xl overflow-hidden"
            style={{
              background: "#141010",
              border: "1px solid rgba(255,68,68,0.18)",
            }}
          >
            <div
              className="px-6 py-4 flex items-center gap-3"
              style={{ borderBottom: "1px solid rgba(255,68,68,0.12)" }}
            >
              <div
                className="rounded-full"
                style={{ width: 8, height: 8, background: "#ff4444", boxShadow: "0 0 6px #ff4444" }}
              />
              <span style={{ color: "#ff6644", fontSize: 15, fontWeight: 700 }}>
                Distraction Environment
              </span>
            </div>
            <div className="flex flex-col p-6 gap-3">
              {distraction.map(({ icon, text }) => (
                <div
                  key={text}
                  className="flex items-center gap-4 rounded-xl px-4 py-3.5"
                  style={{
                    background: "rgba(255,68,0,0.05)",
                    border: "1px solid rgba(255,68,0,0.12)",
                  }}
                >
                  <span style={{ fontSize: "1.05rem", minWidth: 22, textAlign: "center" }}>{icon}</span>
                  <span style={{ color: "#9B9BA5", fontSize: 13 }}>{text}</span>
                  <div
                    className="ml-auto rounded-full"
                    style={{
                      width: 6,
                      height: 6,
                      background: "rgba(255,68,0,0.5)",
                    }}
                  />
                </div>
              ))}
            </div>
          </div>

          {/* Deep work col */}
          <div
            className="rounded-xl overflow-hidden"
            style={{
              background: "#0f0c14",
              border: "1px solid rgba(157,0,255,0.2)",
              boxShadow: "0 0 32px rgba(157,0,255,0.05)",
            }}
          >
            <div
              className="px-6 py-4 flex items-center gap-3"
              style={{ borderBottom: "1px solid rgba(157,0,255,0.12)" }}
            >
              <div
                className="rounded-full"
                style={{ width: 8, height: 8, background: "#9D00FF", boxShadow: "0 0 6px #9D00FF" }}
              />
              <span style={{ color: "#9D00FF", fontSize: 15, fontWeight: 700 }}>
                NeuroForge Environment
              </span>
            </div>
            <div className="flex flex-col p-6 gap-3">
              {deepWork.map(({ icon, text }) => (
                <div
                  key={text}
                  className="flex items-center gap-4 rounded-xl px-4 py-3.5"
                  style={{
                    background: "rgba(157,0,255,0.06)",
                    border: "1px solid rgba(157,0,255,0.14)",
                  }}
                >
                  <span style={{ fontSize: "1.05rem", minWidth: 22, textAlign: "center" }}>{icon}</span>
                  <span style={{ color: "#F5F5F7", fontSize: 13 }}>{text}</span>
                  <div
                    className="ml-auto rounded-full"
                    style={{
                      width: 6,
                      height: 6,
                      background: "#9D00FF",
                      boxShadow: "0 0 6px rgba(157,0,255,0.6)",
                    }}
                  />
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Closing line */}
        <div
          className="mt-14 flex flex-col items-center gap-2"
        >
          <div
            style={{
              width: 56,
              height: 1,
              background: "linear-gradient(90deg, transparent, #9D00FF, transparent)",
              marginBottom: 16,
            }}
          />
          <p
            className="text-center"
            style={{
              color: "#9B9BA5",
              fontSize: 15,
              lineHeight: 1.7,
              maxWidth: 420,
            }}
          >
            <span style={{ color: "#ff6644", fontWeight: 600 }}>Distraction is engineered.</span>
            <br />
            <span
              style={{
                color: "#9D00FF",
                fontWeight: 600,
                textShadow: "0 0 12px rgba(157,0,255,0.35)",
              }}
            >
              Your focus should be too.
            </span>
          </p>
        </div>
      </div>
    </section>
  );
}
