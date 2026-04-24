import { Zap } from "lucide-react";

const footerLinks = {
  Product: ["Features", "How It Works", "Pricing", "Changelog"],
  Company: ["About", "Blog", "Careers", "Press"],
  Legal: ["Privacy Policy", "Terms of Service", "Security", "Contact"],
};

export default function Footer() {
  return (
    <footer
      style={{
        background: "#0e0e12",
        borderTop: "1px solid #2A2A35",
        padding: "64px 0 40px",
      }}
    >
      <div style={{ maxWidth: 1100, margin: "0 auto", padding: "0 48px" }}>
        <div className="grid grid-cols-4 gap-12 mb-16">
          {/* Brand col */}
          <div className="flex flex-col gap-4">
            <div className="flex items-center gap-2">
              <div
                className="flex items-center justify-center rounded-xl"
                style={{
                  width: 30,
                  height: 30,
                  background: "linear-gradient(135deg, #9D00FF 0%, #6600cc 100%)",
                  boxShadow: "0 0 14px rgba(157,0,255,0.45)",
                }}
              >
                <Zap size={13} color="#fff" />
              </div>
              <span style={{ color: "#F5F5F7", fontSize: 16, fontWeight: 700 }}>NeuroForge</span>
            </div>
            <p style={{ color: "#9B9BA5", fontSize: 13, lineHeight: 1.7 }}>
              A digital discipline system designed to protect attention in a world engineered for distraction.
            </p>
            {/* Social */}
            <div className="flex items-center gap-3 mt-1">
              {["X", "in", "gh"].map((s) => (
                <div
                  key={s}
                  className="flex items-center justify-center rounded-lg transition-all duration-150 cursor-pointer"
                  style={{
                    width: 32,
                    height: 32,
                    background: "#1A1A22",
                    border: "1px solid #2A2A35",
                    color: "#9B9BA5",
                    fontSize: 11,
                    fontWeight: 700,
                  }}
                  onMouseEnter={(e) => {
                    const el = e.currentTarget as HTMLDivElement;
                    el.style.borderColor = "rgba(157,0,255,0.3)";
                    el.style.color = "#9D00FF";
                  }}
                  onMouseLeave={(e) => {
                    const el = e.currentTarget as HTMLDivElement;
                    el.style.borderColor = "#2A2A35";
                    el.style.color = "#9B9BA5";
                  }}
                >
                  {s}
                </div>
              ))}
            </div>
          </div>

          {/* Link columns */}
          {Object.entries(footerLinks).map(([group, links]) => (
            <div key={group} className="flex flex-col gap-3">
              <p
                style={{
                  color: "#9D00FF",
                  fontSize: 11,
                  fontWeight: 600,
                  letterSpacing: "0.12em",
                  textTransform: "uppercase",
                  marginBottom: 4,
                }}
              >
                {group}
              </p>
              {links.map((link) => (
                <a
                  key={link}
                  href="#"
                  style={{
                    color: "#9B9BA5",
                    fontSize: 13,
                    textDecoration: "none",
                    transition: "color 0.15s ease",
                  }}
                  onMouseEnter={(e) => {
                    (e.currentTarget as HTMLAnchorElement).style.color = "#F5F5F7";
                  }}
                  onMouseLeave={(e) => {
                    (e.currentTarget as HTMLAnchorElement).style.color = "#9B9BA5";
                  }}
                >
                  {link}
                </a>
              ))}
            </div>
          ))}
        </div>

        {/* Bottom bar */}
        <div
          className="flex items-center justify-between pt-6"
          style={{ borderTop: "1px solid #2A2A35" }}
        >
          <p style={{ color: "#5A5A66", fontSize: 12 }}>
            © 2026 NeuroForge Inc. All rights reserved.
          </p>
          <div className="flex items-center gap-2">
            <div
              className="rounded-full"
              style={{ width: 6, height: 6, background: "#00e676", boxShadow: "0 0 6px rgba(0,230,118,0.6)" }}
            />
            <span style={{ color: "#9B9BA5", fontSize: 12 }}>All systems operational</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
