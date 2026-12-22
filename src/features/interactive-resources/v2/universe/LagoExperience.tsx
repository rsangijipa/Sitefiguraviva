"use client";
import "./worlds.css";
import "./lago-fill.css";
import { LagoScene } from "./LegacyScenes";
import type { ExperienceProps } from "../experience-types";

/**
 * Lago 3D: reflexos, peixes e afirmações de autoestima. A cena ocupa a janela do recurso;
 * as afirmações favoritas não são guardadas em servidor.
 */
export function LagoExperience(_props: ExperienceProps) {
  return <div className="fv-lago-stage"><LagoScene /></div>;
}
