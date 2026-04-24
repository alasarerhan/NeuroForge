import { Outlet } from "react-router";
import { useEffect, useState } from "react";
import { Sidebar } from "./Sidebar";
import { onBackendEvent } from "@/app/lib/backend";
import { T } from "./tokens";

export default function Root() {
  const [blockNotice, setBlockNotice] = useState("");

  useEffect(() => {
    let timer: number | undefined;
    const offBlocker = onBackendEvent("blocker:hit", (payload) => {
      if (payload?.type !== "app") return;
      const value = payload?.value ? String(payload.value) : "application";
      setBlockNotice(`${value} was closed because it is blocked. macOS may open the app briefly before NeuroForge terminates it.`);
      if (timer) window.clearTimeout(timer);
      timer = window.setTimeout(() => setBlockNotice(""), 7000);
    });
    return () => {
      if (timer) window.clearTimeout(timer);
      offBlocker();
    };
  }, []);

  return (
    <div
      className="flex h-screen w-screen overflow-hidden"
      style={{ background: "#121216" }}
    >
      <Sidebar />
      <main className="flex-1 overflow-y-auto overflow-x-hidden relative">
        <Outlet />
      </main>
      {blockNotice && (
        <div
          role="alert"
          className="fixed right-5 bottom-5 rounded-lg px-4 py-3"
          style={{
            width: 360,
            maxWidth: "calc(100vw - 40px)",
            background: T.surfaceElevated,
            border: "1px solid rgba(255,179,0,0.35)",
            boxShadow: T.shadowCard,
            color: T.textPrimary,
            fontFamily: T.font,
            fontSize: 12,
            lineHeight: 1.5,
            zIndex: 1000,
          }}
        >
          <div style={{ color: "#ffc24a", fontWeight: 700, marginBottom: 4 }}>
            Blocked application launch
          </div>
          {blockNotice}
        </div>
      )}
    </div>
  );
}
