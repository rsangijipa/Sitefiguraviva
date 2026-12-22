"use client";
import { useEffect, useRef, useState } from "react";
import { Boxes, ChevronLeft, ChevronRight, Compass, Download, Eye, PenLine, RotateCcw, SlidersHorizontal, Undo2, Volume2, VolumeX } from "lucide-react";
import type { ExperienceProps } from "../experience-types";
import { ImmersiveChrome } from "../territory/immersive/ImmersiveChrome";
import "../territory/immersive/imersivo.css";
import { RealisticScene, type RealisticApi } from "./RealisticScene";
import { detectQuality, type Quality } from "./core/engine";
import { SandCollectionPanel, SandObservations, SandSelectionBar, SandToolChip } from "./SandUI";
import type { CatalogEntry, RealisticState, SelectionInfo } from "./types";
import "./areia.css";
import "./areia-roteiro.css";
import "./areia-fill.css";

const TOOLS = ["Moldar areia", "Cavar", "Traçar", "Molhar", "Alisar"];
type QualityChoice = "auto" | Quality;
const QUALITY_LABEL: Record<QualityChoice, string> = { auto: "Automática", alta: "Alta", media: "Equilibrada", baixa: "Leve" };

/** Roteiro fenomenológico: convites para percorrer no ritmo de quem usa. Descrição, nunca interpretação. */
const STEPS = [
  { id: "chegar", label: "Chegar", title: "Chegar à caixa", text: "Antes de tocar na areia, perceba o corpo e a respiração. O que está presente em você agora? Não precisa mudar nada." },
  { id: "montar", label: "Montar", title: "Montar sem pensar muito", text: "Escolha as miniaturas que chamam sua atenção e coloque-as onde parecer certo. Molde, cave ou molhe a areia como quiser. Nenhuma peça tem um significado fixo." },
  { id: "observar", label: "Observar", title: "Descrever o que se vê", text: "Olhe a cena inteira. Descreva o que você vê: formas, distâncias, o que está perto e o que está longe, o que está de pé e o que está coberto. Fique com a descrição, sem explicar o porquê. O painel Observar mostra só o que é observável." },
  { id: "voz", label: "Dar voz", title: "Experimentar outros lugares", text: "Toque em uma miniatura. Use Ver do lugar dela para olhar a cena de dentro e Dar voz para escrever o que ela diria. É um experimento: você pode parar quando quiser." },
  { id: "fechar", label: "Fechar", title: "Fechar com cuidado", text: "Como está o seu corpo agora? O que você leva desta cena? Se quiser, exporte uma imagem. Depois, desfaça a caixa devagar, peça por peça, como um gesto de fechamento." },
];

/**
 * Caixa de Areia: caixa de areia com miniaturas, usada na Gestalt-terapia como espaço de
 * experimentação e descrição fenomenológica. A cena e o registro ficam só nesta tela; nada é guardado.
 */
export function CaixaAreiaExperience(_props: ExperienceProps) {
  const api = useRef<RealisticApi | null>(null);
  const [state, setState] = useState<RealisticState>({ pieces: [], flags: {} });
  const [tool, setTool] = useState("");
  const [notes, setNotes] = useState("");
  const [title, setTitle] = useState("");
  const [audio, setAudio] = useState(false);
  const [volume, setVolume] = useState(0.25);
  const [message, setMessage] = useState("");
  const [views, setViews] = useState<string[]>([]);
  const [catalog, setCatalog] = useState<CatalogEntry[]>([]);
  const [selection, setSelection] = useState<SelectionInfo | null>(null);
  const [figureView, setFigureView] = useState(false);
  const [openPanel, setOpenPanel] = useState<string | null>(null);
  const [step, setStep] = useState(0);
  const [auto, setAuto] = useState<Quality | null>(null);
  const [choice, setChoice] = useState<QualityChoice>("auto");
  useEffect(() => setAuto(detectQuality()), []);
  useEffect(() => { if (!message) return; const timer = setTimeout(() => setMessage(""), 3600); return () => clearTimeout(timer); }, [message]);
  const quality = choice === "auto" ? auto : choice;

  const action = (name: string) => {
    if (figureView) { api.current?.pieceAction(selection?.id ?? "", "sair"); setFigureView(false); }
    setTool(name);
    const result = api.current?.action(name);
    setMessage(result || (api.current ? "" : "A cena ainda está sendo preparada."));
  };
  const pieceAction = (act: string, value?: string) => {
    if (!selection) return;
    const result = api.current?.pieceAction(selection.id, act, value);
    if (result) setMessage(result);
    if (act === "olhar") setFigureView(true);
    if (act === "sair" || act === "retirar") setFigureView(false);
    if (act === "retirar") setSelection(null);
  };
  const pick = (kind: string) => { if (figureView) pieceAction("sair"); setTool(kind); const result = api.current?.action(kind); if (result) setMessage(result); };
  const restart = () => { setState({ pieces: [], flags: {} }); setNotes(""); setTitle(""); setSelection(null); setFigureView(false); setMessage("Caixa recomeçada."); };
  const current = STEPS[step];

  const panels = [
    { id: "roteiro", label: "Roteiro", icon: <Compass aria-hidden="true" />, side: "right" as const, width: 340, content: <div className="roteiro">
      <ol aria-label="Etapas do roteiro">{STEPS.map((item, index) => <li key={item.id}><button type="button" aria-current={index === step ? "step" : undefined} onClick={() => setStep(index)}>{index + 1}. {item.label}</button></li>)}</ol>
      <h3>{current.title}</h3><p>{current.text}</p>
      <div className="roteiro-nav"><button type="button" className="imv-btn" disabled={step === 0} onClick={() => setStep(step - 1)}><ChevronLeft aria-hidden="true" /><span className="imv-label">Anterior</span></button><button type="button" className="imv-btn is-active" disabled={step === STEPS.length - 1} onClick={() => setStep(step + 1)}><span className="imv-label">Próxima</span><ChevronRight aria-hidden="true" /></button></div>
      <p className="imv-note">Percorra no seu ritmo, na ordem que fizer sentido. Quem cria a cena é quem dá significado a ela.</p>
    </div> },
    { id: "registro", label: "Registro", icon: <PenLine aria-hidden="true" />, side: "right" as const, width: 340, content: <div className="imv-form">
      <label>Título da cena<input className="imv-input" value={title} maxLength={60} onChange={(event) => setTitle(event.target.value)} placeholder="Se esta cena tivesse um nome…" /></label>
      <label htmlFor="areia-notes">O que você percebe quando olha para a cena que criou?</label>
      <textarea id="areia-notes" value={notes} onChange={(event) => setNotes(event.target.value)} placeholder="Escreva ou deixe em branco." />
      <p className="imv-note">O registro fica somente nesta tela e some ao sair.</p>
      <div className="imv-row"><button type="button" className="imv-btn is-active" onClick={() => api.current?.exportImage()}><Download aria-hidden="true" /> Exportar imagem</button><button type="button" className="imv-btn" onClick={restart}><RotateCcw aria-hidden="true" /> Recomeçar</button></div>
    </div> },
    { id: "colecao", label: "Coleção", icon: <Boxes aria-hidden="true" />, side: "left" as const, width: 360, content: <SandCollectionPanel catalog={catalog} tool={tool} onPick={pick} /> },
    { id: "observar", label: "Observar", icon: <Eye aria-hidden="true" />, side: "left" as const, width: 340, content: <SandObservations state={state} catalog={catalog} /> },
    { id: "ajustes", label: "Ajustes", icon: <SlidersHorizontal aria-hidden="true" />, side: "right" as const, width: 320, content: <div className="imv-form">
      <p className="imv-note">Arraste para girar · role para aproximar · H recolhe os controles. Escolha uma miniatura e toque na areia, ou arraste uma miniatura para mudá-la de lugar.</p>
      <label>Volume<input type="range" min="0" max="0.7" step="0.05" value={volume} onChange={(event) => setVolume(Number(event.target.value))} /></label>
      <label>Qualidade gráfica<select value={choice} onChange={(event) => setChoice(event.target.value as QualityChoice)}>{(Object.keys(QUALITY_LABEL) as QualityChoice[]).map((key) => <option key={key} value={key}>{QUALITY_LABEL[key]}{key === "auto" && auto ? ` (${QUALITY_LABEL[auto]})` : ""}</option>)}</select></label>
    </div> },
  ];

  return <div className="fv-areia" data-imv-scope>
    {quality && <RealisticScene key={quality} id="areia" quality={quality} state={state} tool={tool} audioOn={audio} volume={volume} onState={setState} onMessage={setMessage} onViews={setViews} onCatalog={setCatalog} onSelect={(info) => { setSelection(info); if (!info) setFigureView(false); }} apiRef={api} />}
    {message && <div role="status" className="imv-status imv-glass">{message}</div>}
    {selection && <SandSelectionBar selection={selection} catalog={catalog} figureView={figureView} onAction={pieceAction} onClose={() => { if (figureView) pieceAction("sair"); setSelection(null); }} />}
    <ImmersiveChrome
      title="Caixa de Areia" subtitle="Molde, escolha e componha um mundo." accent="#c9a46c"
      actions={<>
        {views.length > 0 && <select className="imv-select" aria-label="Ponto de vista" defaultValue="" onChange={(event) => { const index = Number(event.target.value); if (!Number.isNaN(index)) api.current?.setView(index); event.target.value = ""; }}><option value="" disabled>Pontos de vista</option>{views.map((label, index) => <option key={label} value={index}>{label}</option>)}</select>}
        <button type="button" className={`imv-btn${audio ? " is-active" : ""}`} aria-pressed={audio} onClick={() => setAudio(value => !value)} title={audio ? "Desligar som" : "Ligar som"}>{audio ? <Volume2 aria-hidden="true" /> : <VolumeX aria-hidden="true" />}<span className="imv-label">{audio ? "Som" : "Sem som"}</span></button>
      </>}
      bottom={<>
        <SandToolChip catalog={catalog} tool={tool} onOpen={() => setOpenPanel(openPanel === "colecao" ? null : "colecao")} /><span className="imv-sep" />
        {TOOLS.map((name) => <button key={name} type="button" className={`imv-btn${tool === name ? " is-active" : ""}`} aria-pressed={tool === name} onClick={() => action(name)}>{name}</button>)}
        <span className="imv-sep" /><button type="button" className="imv-btn" onClick={() => setState(previous => ({ ...previous, pieces: previous.pieces.slice(0, -1) }))} title="Desfazer último elemento"><Undo2 aria-hidden="true" /><span className="imv-label">Desfazer</span></button>
      </>}
      panels={panels} openPanel={openPanel} onOpenPanel={setOpenPanel}
    />
  </div>;
}
