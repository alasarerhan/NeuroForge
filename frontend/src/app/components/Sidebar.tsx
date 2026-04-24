import { NavLink } from "react-router";
import {
  LayoutDashboard,
  Shield,
  CalendarDays,
  Settings,
  Zap,
} from "lucide-react";
import { T } from "./tokens";

const navItems = [
  { to: "/", icon: LayoutDashboard, label: "Dashboard" },
  { to: "/blocklist", icon: Shield, label: "Blocklists" },
  { to: "/schedule", icon: CalendarDays, label: "Schedule" },
  { to: "/settings", icon: Settings, label: "Settings" },
];

export function Sidebar() {
  return (
    <aside
      className="flex flex-col h-screen shrink-0"
      style={{
        width: 240,
        background: T.surface,
        borderRight: `1px solid ${T.border}`,
        fontFamily: T.font,
      }}
    >
      {/* Logo / Brand */}
      <div
        className="flex items-center gap-3 px-6"
        style={{ height: 64, borderBottom: `1px solid ${T.border}` }}
      >
        <div
          className="flex items-center justify-center rounded-xl shrink-0"
          style={{
            width: 36,
            height: 36,
            background: "linear-gradient(135deg, #9D00FF 0%, #6600cc 100%)",
            boxShadow: T.glowMd,
          }}
        >
          <Zap size={16} color="#fff" />
        </div>
        <div>
          <p
            style={{
              color: T.textPrimary,
              fontSize: 15,
              fontWeight: 600,
              lineHeight: 1.2,
            }}
          >
            NeuroForge
          </p>
        </div>
      </div>

      {/* Nav label */}
      <p
        className="px-6 pt-6 pb-2"
        style={{ color: T.disabled, fontSize: 11, fontWeight: 600, letterSpacing: "0.1em", textTransform: "uppercase" }}
      >
        Navigation
      </p>

      {/* Nav items */}
      <nav className="flex flex-col px-3 gap-0.5 flex-1">
        {navItems.map(({ to, icon: Icon, label }) => (
          <NavLink
            key={to}
            to={to}
            end={to === "/"}
            className="relative flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all duration-200 group"
            style={({ isActive }) => ({
              background: isActive ? "rgba(157,0,255,0.12)" : "transparent",
              transition: T.transition,
            })}
          >
            {({ isActive }) => (
              <>
                {/* Active indicator bar */}
                {isActive && (
                  <div
                    className="absolute left-0 top-1/2 -translate-y-1/2 rounded-r-full"
                    style={{
                      width: 3,
                      height: 22,
                      background: T.primary,
                      boxShadow: `0 0 10px ${T.primary}`,
                    }}
                  />
                )}

                {/* Icon */}
                <div
                  className="flex items-center justify-center rounded-lg shrink-0"
                  style={{
                    width: 32,
                    height: 32,
                    background: isActive ? "rgba(157,0,255,0.15)" : "transparent",
                    transition: T.transition,
                  }}
                >
                  <Icon
                    size={17}
                    style={{
                      color: isActive ? T.primary : T.disabled,
                      filter: isActive ? `drop-shadow(0 0 6px ${T.primary})` : "none",
                      transition: T.transition,
                    }}
                  />
                </div>

                {/* Label */}
                <span
                  style={{
                    color: isActive ? T.textPrimary : T.textSecondary,
                    fontSize: 14,
                    fontWeight: isActive ? 600 : 400,
                    transition: T.transition,
                  }}
                >
                  {label}
                </span>
              </>
            )}
          </NavLink>
        ))}
      </nav>

    </aside>
  );
}
