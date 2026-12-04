import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "../index.css";
import ClothingRailHeroDemo from "./product-rail-demo";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <ClothingRailHeroDemo />
  </StrictMode>,
);
