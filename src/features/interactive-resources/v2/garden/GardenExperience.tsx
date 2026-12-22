"use client";
import dynamic from "next/dynamic";
import "./garden-fill.css";
import type { ExperienceProps } from "../experience-types";

/** Three.js, R3F e o estado local só são baixados quando o recurso abre; sem renderização no servidor. */
const GardenApp = dynamic(() => import("./GardenApp"), {
  ssr: false,
  loading: () => <p className="fv-mode-status" role="status">Preparando o jardim…</p>,
});

/**
 * Jardim dos Ciclos: jardim 3D contemplativo sobre cuidado, crescimento e passagem do tempo.
 * O jardim e o diário ficam apenas neste navegador (localStorage); nada é enviado ao servidor.
 */
export function GardenExperience(_props: ExperienceProps) {
  return <div className="fv-garden" style={{ position: "relative", flex: "1 1 auto", minHeight: 0, height: "100%" }}><GardenApp /></div>;
}
