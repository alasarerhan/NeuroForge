import { createRoot } from "react-dom/client";
import LandingPage from "./app/components/landing/LandingPage";
import "./styles/index.css";

createRoot(document.getElementById("root")!).render(<LandingPage />);
