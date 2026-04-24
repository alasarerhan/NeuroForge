import { useState } from "react";
import { useNavigate } from "react-router";
import { Zap } from "lucide-react";

export default function Navbar() {
  const navigate = useNavigate();
  const [hovered, setHovered] = useState("");

  const links = ["Features", "How It Works", "Pricing", "Blog"];

  return (
    <nav
      className="fixed top-0 left-0 right-0 z-50 flex items-center justify-between px-10"
      style={{
        height: 64,
        background: "rgba(18,18,22,0.85)",
        backdropFilter: "blur(20px)",
        borderBottom: "1px solid rgba(42,42,53,0.6)",
      }}
    >
      {/* Logo */}
      <div className="flex items-center gap-2.5 cursor-pointer" onClick={() => navigate("/landing")}>
        <div
          className="flex items-center justify-center rounded-xl"
          style={{
            width: 32,
            height: 32,
            background: "linear-gradient(135deg, #9D00FF 0%, #6600cc 100%)",
            boxShadow: "0 0 16px rgba(157,0,255,0.5)",
          }}
        >
          <Zap size={15} color="#fff" />
        </div>
        <span
          style={{
            color: "#F5F5F7",
            fontSize: 17,
            fontWeight: 700,
            letterSpacing: "-0.01em",
          }}
        >
          NeuroForge
        </span>
      </div>

      {/* Links */}
      <div className="flex items-center gap-8">
        {links.map((l) => (
          <button
            key={l}
            onMouseEnter={() => setHovered(l)}
            onMouseLeave={() => setHovered("")}
            style={{
              color: hovered === l ? "#F5F5F7" : "#9B9BA5",
              fontSize: 14,
              fontWeight: 500,
              background: "none",
              border: "none",
              cursor: "pointer",
              transition: "color 0.15s ease",
            }}
          >
            {l}
          </button>
        ))}
      </div>

      {/* CTA */}
      <button
        onClick={() => navigate("/")}
        style={{
          background: "linear-gradient(135deg, #9D00FF 0%, #7800e0 100%)",
          color: "#fff",
          padding: "9px 22px",
          borderRadius: 10,
          fontSize: 13,
          fontWeight: 600,
          border: "none",
          cursor: "pointer",
          boxShadow: "0 0 16px rgba(157,0,255,0.4)",
          transition: "box-shadow 0.18s ease",
          letterSpacing: "0.01em",
        }}
        onMouseEnter={(e) => {
          (e.currentTarget as HTMLButtonElement).style.boxShadow =
            "0 0 28px rgba(157,0,255,0.65)";
        }}
        onMouseLeave={(e) => {
          (e.currentTarget as HTMLButtonElement).style.boxShadow =
            "0 0 16px rgba(157,0,255,0.4)";
        }}
      >
        Download Free
      </button>
    </nav>
  );
}
