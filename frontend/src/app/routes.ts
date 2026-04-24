import { createHashRouter } from "react-router";
import Root from "./components/Root";
import Dashboard from "./components/Dashboard";
import Blocklist from "./components/Blocklist";
import Schedule from "./components/Schedule";
import LockedSession from "./components/LockedSession";
import Settings from "./components/Settings";

export const router = createHashRouter([
  {
    path: "/",
    Component: Root,
    children: [
      { index: true, Component: Dashboard },
      { path: "blocklist", Component: Blocklist },
      { path: "schedule", Component: Schedule },
      { path: "settings", Component: Settings },
    ],
  },
  {
    path: "/locked",
    Component: LockedSession,
  },
]);
