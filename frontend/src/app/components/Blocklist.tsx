import { useEffect, useMemo, useState } from "react";
import { Globe, Monitor, Plus, Shield, Trash2 } from "lucide-react";
import { T } from "./tokens";
import {
  deleteException,
  deleteRule,
  getExceptions,
  getPlatformInfo,
  getRules,
  listInstalledApps,
  setMode as setBackendMode,
  upsertException,
  upsertRule,
} from "@/app/lib/backend";
import type { ExceptionRule, InstalledApp, PlatformInfo, TargetType } from "@/types/backend";

type Item = { id: number; name: string; enabled: boolean };

const suggestedBlacklistSites = [
  { label: "YouTube", domain: "youtube.com" },
  { label: "Instagram", domain: "instagram.com" },
  { label: "TikTok", domain: "tiktok.com" },
  { label: "X / Twitter", domain: "x.com" },
  { label: "Facebook", domain: "facebook.com" },
  { label: "Reddit", domain: "reddit.com" },
  { label: "Twitch", domain: "twitch.tv" },
  { label: "Discord", domain: "discord.com" },
  { label: "LinkedIn", domain: "linkedin.com" },
  { label: "Netflix", domain: "netflix.com" },
  { label: "Prime Video", domain: "primevideo.com" },
  { label: "Pinterest", domain: "pinterest.com" },
  { label: "Snapchat", domain: "snapchat.com" },
  { label: "WhatsApp Web", domain: "web.whatsapp.com" },
  { label: "Telegram Web", domain: "web.telegram.org" },
];

function Toggle({ enabled, onToggle }: { enabled: boolean; onToggle: () => void }) {
  return (
    <button
      onClick={onToggle}
      className="relative rounded-full transition-all duration-200 shrink-0"
      style={{
        width: 36,
        height: 20,
        background: enabled ? T.primary : "rgba(255,255,255,0.1)",
        boxShadow: enabled ? T.glowSm : "none",
        border: "none",
        cursor: "pointer",
      }}
    >
      <div
        className="absolute top-1 rounded-full transition-all duration-200"
        style={{
          width: 16,
          height: 16,
          background: "#fff",
          left: enabled ? "calc(100% - 18px)" : "2px",
        }}
      />
    </button>
  );
}

function toIsoOrUndefined(minutes: number): string | undefined {
  if (minutes <= 0) return undefined;
  return new Date(Date.now() + minutes * 60 * 1000).toISOString();
}

function toLabel(rule: ExceptionRule): string {
  const start = rule.start_at ? new Date(rule.start_at).toLocaleString() : "now";
  const end = rule.end_at ? new Date(rule.end_at).toLocaleString() : "open-ended";
  return `${start} → ${end}`;
}

export default function Blocklist() {
  const [mode, setMode] = useState<"whitelist" | "blacklist">("blacklist");
  const [effectiveMode, setEffectiveMode] = useState("blacklist");
  const [enforcementHealth, setEnforcementHealth] = useState("ok");
  const [tab, setTab] = useState<"websites" | "apps">("websites");
  const [websites, setWebsites] = useState<Item[]>([]);
  const [apps, setApps] = useState<Item[]>([]);
  const [input, setInput] = useState("");
  const [exceptions, setExceptions] = useState<ExceptionRule[]>([]);
  const [exceptionTargetType, setExceptionTargetType] = useState<TargetType>("web");
  const [exceptionTarget, setExceptionTarget] = useState("");
  const [exceptionReason, setExceptionReason] = useState("temporary access");
  const [exceptionMinutes, setExceptionMinutes] = useState(30);
  const [activeExceptionsCount, setActiveExceptionsCount] = useState(0);
  const [platform, setPlatform] = useState<PlatformInfo | null>(null);
  const [installedApps, setInstalledApps] = useState<InstalledApp[]>([]);
  const [appSearch, setAppSearch] = useState("");
  const [status, setStatus] = useState("");

  const refresh = async () => {
    const [rulesEnvelope, exceptionList, platformInfo] = await Promise.all([getRules(), getExceptions(), getPlatformInfo()]);
    setMode(rulesEnvelope.mode);
    setEffectiveMode(rulesEnvelope.effective_mode || rulesEnvelope.mode);
    setEnforcementHealth(rulesEnvelope.enforcement_health || "ok");
    setActiveExceptionsCount(rulesEnvelope.active_exceptions_count || 0);
    setWebsites(
      rulesEnvelope.items
        .filter((x) => x.type === "web")
        .map((x) => ({ id: x.id, name: x.value, enabled: x.enabled })),
    );
    setApps(
      rulesEnvelope.items
        .filter((x) => x.type === "app")
        .map((x) => ({ id: x.id, name: x.value, enabled: x.enabled })),
    );
    setExceptions(exceptionList);
    setPlatform(platformInfo);
  };

  useEffect(() => {
    void refresh().catch((err) => setStatus((err as Error).message || "Failed to load blocker state"));
  }, []);

  useEffect(() => {
    if (tab !== "apps" || installedApps.length > 0) return;
    void listInstalledApps()
      .then(setInstalledApps)
      .catch((err) => setStatus((err as Error).message || "Failed to load installed applications"));
  }, [installedApps.length, tab]);

  const items = useMemo(() => (tab === "websites" ? websites : apps), [apps, tab, websites]);
  const setItems = tab === "websites" ? setWebsites : setApps;

  const addItem = async () => {
    const val = input.trim();
    if (!val) return;
    if (tab === "apps" && platform && !platform.app_blocking_supported) {
      setStatus(`App blocking is not supported on ${platform.os}.`);
      return;
    }
    const type = tab === "websites" ? "web" : "app";
    try {
      const saved = await upsertRule({ type, value: val, enabled: true });
      setItems((prev) => [...prev, { id: saved.id, name: saved.value, enabled: saved.enabled }]);
      setInput("");
      setStatus("");
    } catch (err) {
      setStatus((err as Error).message || "Failed to add rule");
    }
  };

  const toggleItem = async (id: number) => {
    const current = items.find((x) => x.id === id);
    if (!current) return;
    const type = tab === "websites" ? "web" : "app";
    try {
      const saved = await upsertRule({ id, type, value: current.name, enabled: !current.enabled });
      setItems((prev) => prev.map((i) => (i.id === id ? { ...i, enabled: saved.enabled } : i)));
    } catch (err) {
      setStatus((err as Error).message || "Failed to update rule");
    }
  };

  const addException = async () => {
    const target = exceptionTargetType === "any" ? "" : exceptionTarget.trim();
    if (exceptionTargetType !== "any" && !target) return;
    try {
      await upsertException({
        id: 0,
        target_type: exceptionTargetType,
        target,
        reason: exceptionReason.trim() || "temporary access",
        enabled: true,
        start_at: new Date().toISOString(),
        end_at: toIsoOrUndefined(exceptionMinutes),
      });
      setExceptionTarget("");
      await refresh();
      setStatus("");
    } catch (err) {
      setStatus((err as Error).message || "Failed to add exception");
    }
  };

  const healthColor = enforcementHealth === "ok" ? "#00e676" : "#ffb300";
  const appPlaceholder = platform?.app_name_examples?.[0] || "App Name";
  const actionModeLabel = mode === "whitelist" ? "whitelist" : "blocklist";
  const actionVerb = mode === "whitelist" ? "Enable" : "Block";
  const currentRulesLabel =
    mode === "whitelist"
      ? tab === "websites"
        ? "Allowed Websites"
        : "Allowed Applications"
      : tab === "websites"
        ? "Blocked Websites"
        : "Blocked Applications";
  const filteredInstalledApps = useMemo(() => {
    const query = appSearch.trim().toLowerCase();
    const source = query
      ? installedApps.filter((app) =>
          `${app.name} ${app.value} ${app.path}`.toLowerCase().includes(query),
        )
      : installedApps;
    return source.slice(0, 80);
  }, [appSearch, installedApps]);
  const suggestedSites = useMemo(
    () =>
      suggestedBlacklistSites.map((site) => ({
        ...site,
        rule: websites.find((item) => item.name.toLowerCase() === site.domain.toLowerCase()),
      })),
    [websites],
  );

  const addInstalledApp = async (app: InstalledApp) => {
    setInput(app.value);
    try {
      const saved = await upsertRule({ type: "app", value: app.value, enabled: true });
      setApps((prev) => {
        if (prev.some((item) => item.name.toLowerCase() === saved.value.toLowerCase())) return prev;
        return [...prev, { id: saved.id, name: saved.value, enabled: saved.enabled }];
      });
      setStatus(`Added ${app.name} to app ${actionModeLabel}. On macOS, blocked apps are closed immediately after launch.`);
    } catch (err) {
      setStatus((err as Error).message || "Failed to add application");
    }
  };

  const toggleSuggestedSite = async (domain: string, existing?: Item) => {
    try {
      if (existing) {
        await deleteRule(existing.id);
        setWebsites((prev) => prev.filter((item) => item.id !== existing.id));
        setStatus(`Removed ${domain} from website blocklist`);
        return;
      }
      const saved = await upsertRule({ type: "web", value: domain, enabled: true });
      setWebsites((prev) => {
        if (prev.some((item) => item.name.toLowerCase() === saved.value.toLowerCase())) return prev;
        return [...prev, { id: saved.id, name: saved.value, enabled: saved.enabled }];
      });
      setStatus(`Added ${domain} to website blocklist`);
    } catch (err) {
      setStatus((err as Error).message || "Failed to update suggested website");
    }
  };

  return (
    <div className="flex flex-col h-full" style={{ fontFamily: T.font, background: T.bg, padding: 32, gap: 20 }}>
      <div className="flex items-end justify-between">
        <div>
          <p style={{ color: T.primary, fontSize: 11, fontWeight: 600, letterSpacing: "0.16em", textTransform: "uppercase" }}>
            NeuroForge
          </p>
          <h1 style={{ color: T.textPrimary, fontSize: 32, fontWeight: 600, lineHeight: 1.2, margin: 0 }}>
            Blocklist Manager
          </h1>
        </div>
        <div className="rounded-lg px-3 py-2 flex items-center gap-2" style={{ background: T.surfaceElevated, border: `1px solid ${T.border}` }}>
          <Shield size={14} style={{ color: healthColor }} />
          <span style={{ color: healthColor, fontSize: 12, fontWeight: 700 }}>{enforcementHealth}</span>
        </div>
      </div>

      {status && (
        <div
          className="rounded-lg px-4 py-2"
          style={{ background: "rgba(157,0,255,0.1)", border: "1px solid rgba(157,0,255,0.25)", color: T.textPrimary, fontSize: 12 }}
        >
          {status}
        </div>
      )}

      <div className="flex gap-6 min-h-0 flex-1">
        <div className="flex-1 flex flex-col min-h-0">
          <div className="flex rounded-xl p-1 w-fit mb-4" style={{ background: T.surfaceElevated, border: `1px solid ${T.border}` }}>
            {(["whitelist", "blacklist"] as const).map((m) => (
              <button
                key={m}
                onClick={async () => {
                  setMode(m);
                  await setBackendMode(m);
                  await refresh();
                }}
                className="px-5 py-2 rounded-lg text-xs uppercase tracking-widest transition-all duration-200"
                style={{
                  fontWeight: 600,
                  letterSpacing: "0.1em",
                  background: mode === m ? T.primary : "transparent",
                  color: mode === m ? "#fff" : T.disabled,
                  boxShadow: mode === m ? T.glowSm : "none",
                  border: "none",
                  cursor: "pointer",
                  borderRadius: T.rButton,
                }}
              >
                {m === "whitelist" ? "Whitelist" : "Blacklist"}
              </button>
            ))}
          </div>

          <div className="mb-4" style={{ color: T.disabled, fontSize: 12 }}>
            Effective mode: <span style={{ color: T.textPrimary }}>{effectiveMode}</span> | Active exceptions:{" "}
            <span style={{ color: T.primary }}>{activeExceptionsCount}</span>
          </div>
          <div className="mb-4" style={{ color: T.textSecondary, fontSize: 12, lineHeight: 1.5 }}>
            {mode === "whitelist"
              ? "Whitelist mode allows only the enabled websites and applications in this list during an active focus session."
              : "Blacklist mode blocks the enabled websites and applications in this list during an active focus session."}
          </div>

          <div
            className="flex-1 flex flex-col overflow-hidden rounded-xl"
            style={{
              background: T.surface,
              border: `1px solid ${T.border}`,
              boxShadow: T.shadowCard,
              minHeight: 0,
            }}
          >
            <div style={{ borderBottom: `1px solid ${T.border}`, display: "flex" }}>
              {(["websites", "apps"] as const).map((t) => (
                <button
                  key={t}
                  onClick={() => setTab(t)}
                  className="relative flex items-center gap-2 px-6 py-3.5 transition-all duration-200"
                  style={{
                    fontSize: 13,
                    fontWeight: tab === t ? 600 : 400,
                    color: tab === t ? T.primary : T.textSecondary,
                    background: "transparent",
                    border: "none",
                    cursor: "pointer",
                  }}
                >
                  {t === "websites" ? <Globe size={14} /> : <Monitor size={14} />}
                  <span style={{ textTransform: "capitalize" }}>{t}</span>
                  {tab === t && (
                    <div
                      className="absolute bottom-0 left-0 right-0 rounded-t"
                      style={{ height: 2, background: T.primary, boxShadow: `0 0 8px ${T.primary}` }}
                    />
                  )}
                </button>
              ))}
            </div>

            <div className="flex gap-3 p-5" style={{ borderBottom: `1px solid ${T.border}` }}>
              <input
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && void addItem()}
                placeholder={tab === "websites" ? (mode === "whitelist" ? "docs.google.com" : "reddit.com") : appPlaceholder}
                className="flex-1 outline-none transition-all duration-200"
                style={{
                  background: T.surfaceElevated,
                  border: `1px solid ${T.border}`,
                  borderRadius: T.rInput,
                  color: T.textPrimary,
                  padding: "10px 14px",
                  fontSize: 13,
                  fontFamily: T.fontMono,
                }}
              />
              <button
                onClick={() => void addItem()}
                className="flex items-center gap-2 transition-all duration-200 active:scale-95"
                style={{
                  background: "linear-gradient(135deg, #9D00FF 0%, #7800e0 100%)",
                  color: "#fff",
                  padding: "10px 18px",
                  borderRadius: T.rButton,
                  fontSize: 13,
                  fontWeight: 600,
                  border: "none",
                  cursor: "pointer",
                  boxShadow: T.glowSm,
                }}
              >
                <Plus size={14} />
                {actionVerb}
              </button>
            </div>

            {tab === "websites" && mode === "blacklist" && (
              <div className="p-5" style={{ borderBottom: `1px solid ${T.border}` }}>
                <div className="flex items-center justify-between mb-3">
                  <p style={{ color: T.disabled, fontSize: 11, fontWeight: 600, letterSpacing: "0.1em", textTransform: "uppercase" }}>
                    Popular Distraction Sites
                  </p>
                  <span style={{ color: T.disabled, fontSize: 11 }}>
                    {suggestedSites.filter((site) => site.rule).length}/{suggestedSites.length} selected
                  </span>
                </div>
                <div className="flex flex-wrap gap-2">
                  {suggestedSites.map((site) => {
                    const selected = Boolean(site.rule);
                    return (
                      <button
                        key={site.domain}
                        type="button"
                        onClick={() => void toggleSuggestedSite(site.domain, site.rule)}
                        className="inline-flex items-center gap-2 rounded-lg transition-all duration-150"
                        style={{
                          background: selected ? "rgba(157,0,255,0.14)" : T.surfaceElevated,
                          border: `1px solid ${selected ? "rgba(157,0,255,0.38)" : T.border}`,
                          color: selected ? T.textPrimary : T.textSecondary,
                          padding: "8px 10px",
                          fontSize: 12,
                          cursor: "pointer",
                          boxShadow: selected ? T.glowSm : "none",
                        }}
                      >
                        {selected ? <Trash2 size={12} /> : <Plus size={12} />}
                        <span>{site.label}</span>
                        <span style={{ color: selected ? T.primary : T.disabled, fontFamily: T.fontMono, fontSize: 11 }}>
                          {selected ? "Enabled" : "Block"}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {tab === "apps" && (
              <div className="p-5" style={{ borderBottom: `1px solid ${T.border}` }}>
                <div
                  className="rounded-lg px-3 py-2 mb-3"
                  style={{
                    background: "rgba(255,179,0,0.08)",
                    border: "1px solid rgba(255,179,0,0.28)",
                    color: "#ffc24a",
                    fontSize: 12,
                    lineHeight: 1.5,
                  }}
                >
                  On macOS, app blocking terminates a blocked app as soon as it launches. The app may appear briefly before NeuroForge closes it.
                </div>
                <div className="flex items-center justify-between mb-3">
                  <p style={{ color: T.disabled, fontSize: 11, fontWeight: 600, letterSpacing: "0.1em", textTransform: "uppercase" }}>
                    Installed Applications
                  </p>
                  <span style={{ color: T.disabled, fontSize: 11 }}>
                    {installedApps.length} found · click to {mode === "whitelist" ? "allow" : "block"}
                  </span>
                </div>
                <input
                  value={appSearch}
                  onChange={(e) => setAppSearch(e.target.value)}
                  placeholder="Search installed apps"
                  className="w-full outline-none"
                  style={{
                    background: T.surfaceElevated,
                    border: `1px solid ${T.border}`,
                    borderRadius: T.rInput,
                    color: T.textPrimary,
                    padding: "9px 12px",
                    fontSize: 12,
                    marginBottom: 10,
                  }}
                />
                <div className="overflow-y-auto" style={{ maxHeight: 180 }}>
                  {filteredInstalledApps.length === 0 && (
                    <div style={{ color: T.disabled, fontSize: 12 }}>
                      No installed applications found. You can still enter an application process name manually.
                    </div>
                  )}
                  {filteredInstalledApps.map((app) => (
                    <button
                      key={`${app.value}-${app.path}`}
                      onClick={() => void addInstalledApp(app)}
                      className="w-full text-left rounded-lg px-3 py-2 mb-2 transition-all duration-150"
                      style={{
                        background: T.surfaceElevated,
                        border: `1px solid ${T.border}`,
                        color: T.textPrimary,
                        cursor: "pointer",
                      }}
                    >
                      <div className="flex items-center justify-between gap-3">
                        <span style={{ fontSize: 13, fontWeight: 600 }}>{app.name}</span>
                        <span style={{ color: T.primary, fontFamily: T.fontMono, fontSize: 11, textTransform: "uppercase" }}>
                          {mode === "whitelist" ? "Enable" : "Block"}
                        </span>
                      </div>
                      <div className="truncate" style={{ color: T.disabled, fontSize: 10, marginTop: 2 }}>
                        {app.path}
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div className="flex-1 overflow-y-auto">
              {items.length > 0 && (
                <div className="px-5 py-3" style={{ color: T.disabled, fontSize: 11, fontWeight: 600, letterSpacing: "0.1em", textTransform: "uppercase", borderBottom: `1px solid ${T.border}` }}>
                  {currentRulesLabel}
                </div>
              )}
              {items.length === 0 && (
                <div className="p-5" style={{ color: T.disabled, fontSize: 13 }}>
                  No {mode === "whitelist" ? "allowed" : "blocked"} {ruleNoun}s configured.
                </div>
              )}
              {items.map((item, index) => (
                <div
                  key={item.id}
                  className="flex items-center gap-4 px-5 py-3.5"
                  style={{ borderBottom: index < items.length - 1 ? `1px solid ${T.border}` : "none" }}
                >
                  <span className="flex-1" style={{ color: item.enabled ? T.textPrimary : T.disabled, fontFamily: T.fontMono }}>
                    {item.name}
                  </span>
                  <Toggle enabled={item.enabled} onToggle={() => void toggleItem(item.id)} />
                  <button
                    onClick={async () => {
                      try {
                        await deleteRule(item.id);
                        setItems((prev) => prev.filter((x) => x.id !== item.id));
                      } catch (err) {
                        setStatus((err as Error).message || "Failed to delete rule");
                      }
                    }}
                    className="flex items-center justify-center rounded-lg"
                    style={{ width: 28, height: 28, color: T.disabled, background: "transparent", border: "none", cursor: "pointer" }}
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div
          className="rounded-xl flex flex-col shrink-0"
          style={{ width: 330, background: T.surface, border: `1px solid ${T.border}`, boxShadow: T.shadowCard }}
        >
          <div className="px-5 py-4" style={{ borderBottom: `1px solid ${T.border}` }}>
            <p style={{ color: T.primary, fontSize: 11, fontWeight: 600, letterSpacing: "0.12em", textTransform: "uppercase" }}>
              Exceptions
            </p>
          </div>

          <div className="p-5 flex flex-col gap-3" style={{ borderBottom: `1px solid ${T.border}` }}>
            <select
              value={exceptionTargetType}
              onChange={(e) => setExceptionTargetType(e.target.value as TargetType)}
              style={{ background: T.surfaceElevated, border: `1px solid ${T.border}`, color: T.textPrimary, borderRadius: T.rInput, padding: "8px 10px" }}
            >
              <option value="web">Website</option>
              <option value="app">App</option>
              <option value="any">Global</option>
            </select>
            <input
              value={exceptionTarget}
              onChange={(e) => setExceptionTarget(e.target.value)}
              disabled={exceptionTargetType === "any"}
              placeholder={exceptionTargetType === "web" ? "youtube.com" : appPlaceholder}
              style={{ background: T.surfaceElevated, border: `1px solid ${T.border}`, color: T.textPrimary, borderRadius: T.rInput, padding: "8px 10px", fontFamily: T.fontMono }}
            />
            <input
              value={exceptionReason}
              onChange={(e) => setExceptionReason(e.target.value)}
              placeholder="Reason"
              style={{ background: T.surfaceElevated, border: `1px solid ${T.border}`, color: T.textPrimary, borderRadius: T.rInput, padding: "8px 10px" }}
            />
            <input
              type="number"
              min={0}
              value={exceptionMinutes}
              onChange={(e) => setExceptionMinutes(Number(e.target.value) || 0)}
              placeholder="Duration minutes (0 = no end)"
              style={{ background: T.surfaceElevated, border: `1px solid ${T.border}`, color: T.textPrimary, borderRadius: T.rInput, padding: "8px 10px" }}
            />
            <button
              onClick={() => void addException()}
              style={{
                background: "linear-gradient(135deg, #9D00FF 0%, #7800e0 100%)",
                color: "#fff",
                padding: "10px 12px",
                borderRadius: T.rButton,
                border: "none",
                fontWeight: 600,
                cursor: "pointer",
              }}
            >
              Add Exception
            </button>
          </div>

          <div className="flex-1 overflow-y-auto p-4">
            {exceptions.length === 0 && <p style={{ color: T.disabled, fontSize: 12 }}>No exceptions yet.</p>}
            {exceptions.map((x) => (
              <div
                key={x.id}
                className="rounded-lg p-3 mb-3"
                style={{ background: T.surfaceElevated, border: `1px solid ${x.enabled ? "rgba(157,0,255,0.3)" : T.border}` }}
              >
                <div className="flex items-center justify-between mb-1">
                  <span style={{ color: T.textPrimary, fontFamily: T.fontMono, fontSize: 12 }}>
                    {x.target_type === "any" ? "global" : x.target || "(any)"}
                  </span>
                  <button
                    onClick={async () => {
                      await deleteException(x.id);
                      await refresh();
                    }}
                    style={{ color: T.disabled, background: "none", border: "none", cursor: "pointer" }}
                  >
                    <Trash2 size={12} />
                  </button>
                </div>
                <div style={{ color: T.textSecondary, fontSize: 11, marginBottom: 2 }}>{x.reason}</div>
                <div style={{ color: T.disabled, fontSize: 10 }}>{toLabel(x)}</div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
