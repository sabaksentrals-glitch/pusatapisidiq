import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { pasangMockApi } from "@/lib/mock-api";
import { App } from "./App";
import "./styles.css";

pasangMockApi();

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
