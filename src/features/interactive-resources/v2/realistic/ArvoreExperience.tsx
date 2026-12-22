"use client";
import { useEffect, useRef, useState } from "react";
import { Volume2, VolumeX } from "lucide-react";
import type { ExperienceProps } from "../experience-types";
import { ImmersiveChrome } from "../territory/immersive/ImmersiveChrome";
import "../territory/immersive/imersivo.css";
import { RealisticScene, type RealisticApi } from "./RealisticScene";
import { detectQuality, type Quality } from "./core/engine";
import type { RealisticState } from "./types";
import "./arvore.css";
import "./arvore-fill.css";

const TOOLS = ["Alegria", "Tristeza", "Medo", "Raiva", "Surpresa", "Lanternas"];

/**
 * Casa da Árvore das Emoções: cada sentir muda a luz, o vento e o céu da clareira.
 * O clima escolhido fica só nesta tela; nada é guardado.
 */
export function ArvoreExperience(_props: ExperienceProps) {
  const api = useRef<RealisticApi | null>(null);
  const [state, setState] = useState<RealisticState>({ pieces: [], flags: {} });
  const [tool, setTool] = useState("Alegria");
  const [audio, setAudio] = useState(false);
  const [views, setViews] = useState<string[]>([]);
  const [message, setMessage] = useState("");
  const [quality, setQuality] = useState<Quality | null>(null);
  useEffect(() => setQuality(detectQuality()), []);
  useEffect(() => { if (!message) return; const timer = setTimeout(() => setMessage(""), 3600); return () => clearTimeout(timer); }, [message]);
  const act = (name: string) => {
    setTool(name);
    const result = api.current?.action(name);
    setMessage(result || (api.current ? "" : "A cena ainda está sendo preparada."));
  };
  return <div className="fv-arvore" data-imv-scope>
    {quality && <RealisticScene id="arvore" quality={quality} state={state} tool={tool} audioOn={audio} volume={0.25} onState={setState} onMessage={setMessage} onViews={(labels) => setViews(labels)} apiRef={api} />}
    {message && <div role="status" className="arvore-status imv-glass">{message}</div>}
    <ImmersiveChrome
      title="Casa da Árvore das Emoções" subtitle="Cada sentir muda o clima da clareira." accent="#6f9a78"
      actions={<>
        {views.length > 0 && <select className="imv-select" aria-label="Ponto de vista" defaultValue="" onChange={(event) => { const index = Number(event.target.value); if (!Number.isNaN(index)) api.current?.setView(index); event.target.value = ""; }}><option value="" disabled>Pontos de vista</option>{views.map((label, index) => <option key={label} value={index}>{label}</option>)}</select>}
        <button type="button" className={`imv-btn${audio ? " is-active" : ""}`} aria-pressed={audio} onClick={() => setAudio(value => !value)} title={audio ? "Desligar som" : "Ligar som"}>{audio ? <Volume2 aria-hidden="true" /> : <VolumeX aria-hidden="true" />}<span className="imv-label">{audio ? "Som" : "Sem som"}</span></button>
      </>}
      bottom={TOOLS.map((name) => <button key={name} type="button" className={`imv-btn${tool === name ? " is-active" : ""}`} aria-pressed={tool === name} onClick={() => act(name)}>{name}</button>)}
    />
  </div>;
}
