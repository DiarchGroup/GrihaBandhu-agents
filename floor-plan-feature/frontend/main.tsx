import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { FloorPlanPage } from "./FloorPlanPage.tsx";
import "./FloorPlanPage.css";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <FloorPlanPage />
  </StrictMode>,
);
