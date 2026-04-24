import { useEffect, useMemo, useState } from "react";
import { CheckCircle, Download, Shield, Siren } from "lucide-react";
import { T } from "./tokens";
import {
  exportEvents,
  getIntegrityPolicy,
  getProtectionSettings,
  requestEmergencyBreak,
  submitTypingChallenge,
  updateIntegrityPolicy,
  updateProtectionSettings,
} from "@/app/lib/backend";
import type { IntegrityPolicy, ProtectionSettings, StrictnessPreset } from "@/types/backend";

const MOTIVATIONAL_TEXT =
  "Every moment of discipline is an investment in your future self. The resistance you feel is the signal.";

const defaultIntegrity: IntegrityPolicy = {
  strictness: "balanced",
  require_typing: true,
  cooldown_seconds: 15,
  allow_emergency_break: true,
  close_to_tray_when_busy: true,
};

const defaultProtection: ProtectionSettings = {
  prevent_termination: true,
  require_typing_test: true,
  challenge_text: MOTIVATIONAL_TEXT,
};

function Toggle({ enabled, onToggle }: { enabled: boolean; onToggle: () => void }) {
  return (
    <button
      onClick={onToggle}
      className="relative rounded-full transition-all duration-200 shrink-0"
      style={{
        width: 40,
        height: 22,
        background: enabled ? T.primary : "rgba(255,255,255,0.1)",
        boxShadow: enabled ? T.glowSm : "none",
        border: "none",
        cursor: "pointer",
      }}
    >
      <div
        className="absolute top-1 rounded-full transition-all duration-200"
        style={{
          width: 18,
          height: 18,
          background: "#fff",
          left: enabled ? "calc(100% - 20px)" : "2px",
        }}
      />
    </button>
  );
}

export default function Settings() {
  const [protection, setProtection] = useState<ProtectionSettings>(defaultProtection);
  const [integrity, setIntegrity] = useState<IntegrityPolicy>(defaultIntegrity);
  const [typed, setTyped] = useState("");
  const [typingVerified, setTypingVerified] = useState(false);
  const [status, setStatus] = useState("");
  const [emergencyReason, setEmergencyReason] = useState("urgent work exception");

  useEffect(() => {
    let cancelled = false;
    Promise.all([getProtectionSettings(), getIntegrityPolicy()])
      .then(([p, i]) => {
        if (cancelled) return;
        setProtection(p);
        setIntegrity(i);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  const syncProtection = async (next: ProtectionSettings) => {
    setProtection(next);
    try {
      await updateProtectionSettings(next);
      setStatus("Protection settings updated");
    } catch (err) {
      setStatus((err as Error).message || "Failed to update protection");
    }
  };

  const syncIntegrity = async (next: IntegrityPolicy) => {
    setIntegrity(next);
    try {
      await updateIntegrityPolicy(next);
      setStatus("Integrity policy updated");
    } catch (err) {
      setStatus((err as Error).message || "Failed to update integrity policy");
    }
  };

  const challengeText = protection.challenge_text || MOTIVATIONAL_TEXT;
  const isCorrect = typingVerified || typed.trim() === challengeText.trim();
  const similarity = Math.min(1, typed.length / Math.max(1, challengeText.length));
  const shieldCount =
    (protection.prevent_termination ? 1 : 0) +
    (protection.require_typing_test ? 1 : 0) +
    (integrity.close_to_tray_when_busy ? 1 : 0);

  const strictnessLabel = useMemo(() => integrity.strictness.toUpperCase(), [integrity.strictness]);

  return (
    <div className="flex flex-col h-full" style={{ fontFamily: T.font, background: T.bg, padding: 32, gap: 24 }}>
      <div>
        <p style={{ color: T.primary, fontSize: 11, fontWeight: 600, letterSpacing: "0.16em", textTransform: "uppercase" }}>
          NeuroForge
        </p>
        <h1 style={{ color: T.textPrimary, fontSize: 32, fontWeight: 600, lineHeight: 1.2, margin: 0 }}>
          Integrity & Protection
        </h1>
      </div>

      {status && (
        <div
          className="rounded-lg px-4 py-2"
          style={{ background: "rgba(157,0,255,0.1)", border: "1px solid rgba(157,0,255,0.25)", color: T.textPrimary, fontSize: 12 }}
        >
          {status}
        </div>
      )}

      <div className="flex gap-6 flex-1 min-h-0">
        <div className="flex flex-col gap-4 shrink-0" style={{ width: 320 }}>
          <div
            className="rounded-xl p-4 flex items-center gap-3"
            style={{ background: "rgba(157,0,255,0.08)", border: "1px solid rgba(157,0,255,0.2)" }}
          >
            <div className="flex items-center justify-center rounded-xl shrink-0" style={{ width: 40, height: 40, background: "rgba(157,0,255,0.15)", boxShadow: T.glowSm }}>
              <Shield size={20} style={{ color: T.primary }} />
            </div>
            <div>
              <p style={{ color: T.textPrimary, fontSize: 14, fontWeight: 600 }}>
                Strictness: {strictnessLabel}
              </p>
              <p style={{ color: T.primary, fontSize: 12 }}>{shieldCount} shields active</p>
            </div>
          </div>

          <SettingRow
            title="Prevent process termination"
            description="Blocks attempts to force-close during active session."
            enabled={protection.prevent_termination}
            onToggle={() => void syncProtection({ ...protection, prevent_termination: !protection.prevent_termination })}
          />
          <SettingRow
            title="Require typing challenge"
            description="Typing challenge required before normal early stop."
            enabled={protection.require_typing_test}
            onToggle={() => {
              const next = !protection.require_typing_test;
              void syncProtection({ ...protection, require_typing_test: next });
              void syncIntegrity({ ...integrity, require_typing: next });
            }}
          />
          <SettingRow
            title="Protect active session on quit"
            description="Quit attempts hide the window while enforcement keeps running."
            enabled={integrity.close_to_tray_when_busy}
            onToggle={() => void syncIntegrity({ ...integrity, close_to_tray_when_busy: !integrity.close_to_tray_when_busy })}
          />

          <div className="rounded-xl p-4" style={{ background: T.surfaceElevated, border: `1px solid ${T.border}` }}>
            <p style={{ color: T.disabled, fontSize: 11, fontWeight: 600, letterSpacing: "0.1em", textTransform: "uppercase", marginBottom: 8 }}>
              Strictness Preset
            </p>
            <select
              value={integrity.strictness}
              onChange={(e) => void syncIntegrity({ ...integrity, strictness: e.target.value as StrictnessPreset })}
              style={{ width: "100%", background: T.surface, border: `1px solid ${T.border}`, color: T.textPrimary, borderRadius: T.rInput, padding: "8px 10px" }}
            >
              <option value="soft">Soft</option>
              <option value="balanced">Balanced</option>
              <option value="hard">Hard</option>
            </select>
            <label style={{ display: "block", color: T.textSecondary, fontSize: 12, marginTop: 10, marginBottom: 4 }}>
              Cooldown seconds
            </label>
            <input
              type="number"
              min={5}
              value={integrity.cooldown_seconds}
              onChange={(e) => void syncIntegrity({ ...integrity, cooldown_seconds: Number(e.target.value) || 5 })}
              style={{ width: "100%", background: T.surface, border: `1px solid ${T.border}`, color: T.textPrimary, borderRadius: T.rInput, padding: "8px 10px" }}
            />
            <button
              onClick={() => void syncIntegrity({ ...integrity, allow_emergency_break: !integrity.allow_emergency_break })}
              style={{ marginTop: 10, width: "100%", background: integrity.allow_emergency_break ? "rgba(157,0,255,0.12)" : T.surface, border: `1px solid ${integrity.allow_emergency_break ? "rgba(157,0,255,0.3)" : T.border}`, color: T.textPrimary, borderRadius: T.rButton, padding: "8px 10px", cursor: "pointer" }}
            >
              {integrity.allow_emergency_break ? "Emergency Break Enabled" : "Emergency Break Disabled"}
            </button>
          </div>

          <div className="rounded-xl p-4" style={{ background: T.surfaceElevated, border: `1px solid ${T.border}` }}>
            <p style={{ color: T.disabled, fontSize: 11, fontWeight: 600, letterSpacing: "0.1em", textTransform: "uppercase", marginBottom: 8 }}>
              Emergency Override
            </p>
            <input
              value={emergencyReason}
              onChange={(e) => setEmergencyReason(e.target.value)}
              placeholder="Reason"
              style={{ width: "100%", marginBottom: 8, background: T.surface, border: `1px solid ${T.border}`, color: T.textPrimary, borderRadius: T.rInput, padding: "8px 10px" }}
            />
            <button
              disabled={!integrity.allow_emergency_break}
              onClick={async () => {
                try {
                  const res = await requestEmergencyBreak(emergencyReason);
                  setStatus(`Emergency break granted until ${new Date(res.until).toLocaleTimeString()}`);
                } catch (err) {
                  setStatus((err as Error).message || "Emergency break denied");
                }
              }}
              style={{ width: "100%", background: "linear-gradient(135deg, #ff6b35 0%, #d43d00 100%)", color: "#fff", border: "none", borderRadius: T.rButton, padding: "9px 10px", cursor: "pointer", opacity: integrity.allow_emergency_break ? 1 : 0.45 }}
            >
              <span className="inline-flex items-center gap-2">
                <Siren size={14} />
                Request Emergency Break
              </span>
            </button>
          </div>

          <div className="rounded-xl p-4" style={{ background: T.surfaceElevated, border: `1px solid ${T.border}` }}>
            <p style={{ color: T.disabled, fontSize: 11, fontWeight: 600, letterSpacing: "0.1em", textTransform: "uppercase", marginBottom: 8 }}>
              Analytics Export
            </p>
            <div className="flex gap-2">
              <button
                onClick={async () => {
                  const res = await exportEvents("json", { range_days: 30, event_type: "", limit: 5000 });
                  setStatus(`Exported JSON (${res.count}) to ${res.path}`);
                }}
                style={{ flex: 1, background: T.surface, color: T.textPrimary, border: `1px solid ${T.border}`, borderRadius: T.rButton, padding: "8px 10px", cursor: "pointer" }}
              >
                <span className="inline-flex items-center gap-2">
                  <Download size={13} />
                  JSON
                </span>
              </button>
              <button
                onClick={async () => {
                  const res = await exportEvents("csv", { range_days: 30, event_type: "", limit: 5000 });
                  setStatus(`Exported CSV (${res.count}) to ${res.path}`);
                }}
                style={{ flex: 1, background: T.surface, color: T.textPrimary, border: `1px solid ${T.border}`, borderRadius: T.rButton, padding: "8px 10px", cursor: "pointer" }}
              >
                <span className="inline-flex items-center gap-2">
                  <Download size={13} />
                  CSV
                </span>
              </button>
            </div>
          </div>
        </div>

        <div
          className="flex-1 rounded-xl flex flex-col overflow-hidden min-h-0"
          style={{ background: T.surface, border: `1px solid ${T.border}`, boxShadow: T.shadowCard }}
        >
          <div className="px-5 py-4 flex items-center gap-3" style={{ borderBottom: `1px solid ${T.border}` }}>
            <div className="flex items-center justify-center rounded-lg" style={{ width: 28, height: 28, background: "rgba(157,0,255,0.12)" }}>
              <span style={{ fontSize: "0.9rem" }}>⌨</span>
            </div>
            <div className="flex-1">
              <p style={{ color: T.textPrimary, fontSize: 14, fontWeight: 600 }}>Typing Challenge</p>
              <p style={{ color: T.disabled, fontSize: 12 }}>Required for controlled early exit.</p>
            </div>
            {typed.length > 0 && (
              <>
                {isCorrect ? (
                  <span className="inline-flex items-center gap-2" style={{ color: "#00e676", fontSize: 12 }}>
                    <CheckCircle size={14} />
                    Verified
                  </span>
                ) : (
                  <span
                    className="px-2.5 py-0.5 rounded-full text-xs font-semibold"
                    style={{ background: "rgba(157,0,255,0.1)", border: "1px solid rgba(157,0,255,0.2)", color: T.primary }}
                  >
                    {Math.round(similarity * 100)}%
                  </span>
                )}
              </>
            )}
          </div>

          <div className="flex-1 flex flex-col gap-5 p-5 overflow-y-auto">
            <div
              className="rounded-xl p-4"
              style={{ background: T.surfaceElevated, border: "1px solid rgba(157,0,255,0.1)", color: T.textSecondary, fontSize: 13, lineHeight: 1.7 }}
            >
              {challengeText}
            </div>

            <textarea
              value={typed}
              onChange={(e) => {
                const value = e.target.value;
                setTyped(value);
                if (value.trim().length >= challengeText.trim().length) {
                  void submitTypingChallenge(value).then(setTypingVerified).catch(() => setTypingVerified(false));
                } else {
                  setTypingVerified(false);
                }
              }}
              placeholder="Type the paragraph exactly..."
              rows={7}
              className="w-full outline-none resize-none"
              style={{
                background: T.surfaceElevated,
                border: `1px solid ${isCorrect ? "rgba(0,230,118,0.4)" : typed.length ? "rgba(157,0,255,0.35)" : T.border}`,
                borderRadius: T.rInput,
                color: T.textPrimary,
                padding: "12px 14px",
                fontSize: 13,
                fontFamily: T.fontMono,
                lineHeight: 1.8,
              }}
            />

            <button
              disabled={!isCorrect}
              style={{
                background: isCorrect ? "linear-gradient(135deg, #00c853 0%, #00e676 100%)" : T.surfaceElevated,
                border: isCorrect ? "none" : `1px solid ${T.border}`,
                color: isCorrect ? "#fff" : T.disabled,
                padding: "13px",
                borderRadius: T.rButton,
                fontSize: 12,
                fontWeight: 600,
                letterSpacing: "0.12em",
                textTransform: "uppercase",
                cursor: isCorrect ? "pointer" : "not-allowed",
              }}
            >
              {isCorrect ? "Typing Verified" : "Complete Challenge"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function SettingRow({
  title,
  description,
  enabled,
  onToggle,
}: {
  title: string;
  description: string;
  enabled: boolean;
  onToggle: () => void;
}) {
  return (
    <div
      className="rounded-xl p-4"
      style={{
        background: enabled ? "rgba(157,0,255,0.06)" : T.surfaceElevated,
        border: `1px solid ${enabled ? "rgba(157,0,255,0.22)" : T.border}`,
      }}
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <p style={{ color: enabled ? T.textPrimary : T.textSecondary, fontSize: 14, fontWeight: 600 }}>{title}</p>
          <p style={{ color: T.disabled, fontSize: 12, marginTop: 3 }}>{description}</p>
        </div>
        <Toggle enabled={enabled} onToggle={onToggle} />
      </div>
    </div>
  );
}
