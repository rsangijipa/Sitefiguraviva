"use client";
import dynamic from "next/dynamic";
import "./territory-fill.css";
import type { ExperienceProps } from "../experience-types";

/** Three.js e o estado local só são baixados quando o recurso abre; sem renderização no servidor. */
const TerritoryApp = dynamic(() => import("./TerritoryApp"), {
  ssr: false,
  loading: () => <p className="fv-mode-status" role="status">Preparando o território…</p>,
});

/**
 * Território dos Vínculos: caixa de areia 3D para organizar proximidades, distâncias e apoios.
 * A composição fica apenas neste navegador (localStorage); nada é enviado ao servidor nem entra no histórico.
 */
export function TerritoryExperience(_props: ExperienceProps) {
  return <div className="fv-territory" style={{ position: "relative", flex: "1 1 auto", minHeight: 0, height: "100%" }}><TerritoryApp /></div>;
}
