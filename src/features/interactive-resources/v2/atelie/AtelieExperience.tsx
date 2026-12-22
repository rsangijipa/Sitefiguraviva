"use client";
import { useEffect, useRef, useState } from "react";
import type { ExperienceProps } from "../experience-types";
import { webglSupported } from "../universe/webgl-support";
import { ATELIE_MARKUP } from "./atelie-markup";
import "./atelie.css";
import "./atelie-fill.css";

/**
 * Ateliê do Gesto Lento: torno de cerâmica em 3D para modelar, alisar e marcar um vaso, sem nota nem
 * modelo certo. Os vasos guardados ficam apenas neste navegador (localStorage); nada é enviado ao servidor.
 */
export function AtelieExperience(_props: ExperienceProps) {
  const root = useRef<HTMLDivElement>(null);
  const [status, setStatus] = useState<"loading" | "ready" | "off">("loading");
  useEffect(() => {
    const element = root.current;
    if (!element) return;
    if (!webglSupported()) { setStatus("off"); return; }
    // marcação inserida aqui (e não pelo React) para o React nunca reescrevê-la depois da cena montada
    element.innerHTML = ATELIE_MARKUP;
    const shell = element.parentElement as HTMLElement;
    const setPanel = (panel: "left" | "right" | "") => {
      shell.dataset.panel = panel;
      element.querySelector("#btn-panel-left")?.setAttribute("aria-expanded", String(panel === "left"));
      element.querySelector("#btn-panel-right")?.setAttribute("aria-expanded", String(panel === "right"));
    };
    const onClick = (event: Event) => {
      const target = event.target as HTMLElement;
      if (target.closest("#btn-panel-left")) setPanel(shell.dataset.panel === "left" ? "" : "left");
      else if (target.closest("#btn-panel-right")) setPanel(shell.dataset.panel === "right" ? "" : "right");
      else if (target.closest("#btn-resource-2")) setPanel("right");
      else if (target.closest("#btn-resource-1")) setPanel("");
    };
    const onKey = (event: KeyboardEvent) => { if (event.key === "Escape" && shell.dataset.panel) setPanel(""); };
    element.addEventListener("click", onClick);
    window.addEventListener("keydown", onKey);
    let cancelled = false;
    let cleanup: (() => void) | null = null;
    import("./atelie-scene").then(({ mount }) => {
      if (cancelled) return;
      try { cleanup = mount(element); setStatus("ready"); } catch (error) { console.error(error); setStatus("off"); }
    }).catch(() => { if (!cancelled) setStatus("off"); });
    const observer = typeof ResizeObserver !== "undefined" ? new ResizeObserver(() => window.dispatchEvent(new Event("resize"))) : null;
    observer?.observe(element);
    return () => { cancelled = true; observer?.disconnect(); element.removeEventListener("click", onClick); window.removeEventListener("keydown", onKey); cleanup?.(); element.innerHTML = ""; };
  }, []);
  return <div className="fv-atelie" data-state={status}>
    <div ref={root} className="fv-atelie-root" style={{ position: "absolute", inset: 0 }} />
    {status !== "ready" && <p className="atelie-fallback" role="status">{status === "loading" ? "Preparando o ateliê…" : "O 3D não está disponível neste dispositivo."}</p>}
  </div>;
}
