"use client";
import { useEffect, useRef, useState } from "react";
import type { ExperienceProps } from "../experience-types";
import { webglSupported } from "../universe/webgl-support";
import { CORREIO_MARKUP } from "./correio-markup";
import "./correio.css";
import "./correio-fill.css";

/**
 * Correio das Palavras Não Ditas: agência postal em 3D para escrever, desenhar ou gravar uma carta e
 * decidir o que fazer com ela: deixar flutuando, guardar num nicho ou guardar sem enviar. As cartas ficam
 * apenas neste navegador (localStorage); nada é enviado ao servidor.
 */
export function CorreioExperience(_props: ExperienceProps) {
  const root = useRef<HTMLDivElement>(null);
  const [status, setStatus] = useState<"loading" | "ready" | "off">("loading");
  useEffect(() => {
    const element = root.current;
    if (!element) return;
    if (!webglSupported()) { setStatus("off"); return; }
    // marcação inserida aqui (e não pelo React) para o React nunca reescrevê-la depois da cena montada
    element.innerHTML = CORREIO_MARKUP;
    const shell = element.parentElement as HTMLElement;
    let cancelled = false;
    let cleanup: (() => void) | null = null;
    import("./correio-scene").then(({ mount }) => {
      if (cancelled) return;
      try { cleanup = mount(element); setStatus("ready"); } catch (error) { console.error(error); setStatus("off"); }
    }).catch(() => { if (!cancelled) setStatus("off"); });
    const observer = typeof ResizeObserver !== "undefined" ? new ResizeObserver(() => window.dispatchEvent(new Event("resize"))) : null;
    observer?.observe(element);
    return () => {
      cancelled = true; observer?.disconnect(); cleanup?.(); element.innerHTML = "";
      shell.classList.remove("contemplation", "high-contrast");
    };
  }, []);
  return <div className="fv-correio" data-state={status}>
    <div ref={root} className="fv-correio-root" />
    {status !== "ready" && <p className="fv-correio-fallback" role="status">{status === "loading" ? "Preparando o correio…" : "O 3D não está disponível neste dispositivo."}</p>}
  </div>;
}
