import { useEffect, useRef, useState } from "react";
import { Ambience } from "./core/audio";
import { Engine, type Quality } from "./core/engine";
import { REALISTIC_SCENES } from "./registry";
import type {
  CatalogEntry,
  RealisticId,
  RealisticState,
  SceneController,
  SceneHost,
  SelectionInfo,
} from "./types";

export interface RealisticApi {
  action(name: string): string | void;
  exportImage(): void;
  setView(index: number): void;
  setAudio(on: boolean): void;
  setVolume(v: number): void;
  pieceAction(id: string, action: string, value?: string): string | void;
}

interface Props {
  id: RealisticId;
  quality: Quality;
  state: RealisticState;
  tool: string;
  audioOn: boolean;
  volume: number;
  onState: (fn: (s: RealisticState) => RealisticState) => void;
  onMessage: (text: string) => void;
  onViews: (labels: string[]) => void;
  onCatalog?: (items: CatalogEntry[]) => void;
  onSelect?: (info: SelectionInfo | null) => void;
  apiRef: React.MutableRefObject<RealisticApi | null>;
}

/** Hospeda uma cena realista: cria o motor, carrega a cena sob demanda e trata os gestos do ponteiro. */
export function RealisticScene(props: Props) {
  const mount = useRef<HTMLDivElement>(null);
  const [loading, setLoading] = useState<{ p: number; label: string } | null>({
    p: 0,
    label: "Preparando o ambiente",
  });
  const [error, setError] = useState("");
  const latest = useRef(props);
  latest.current = props;
  const ctrlRef = useRef<SceneController | null>(null);
  const audioRef = useRef<Ambience | null>(null);

  useEffect(() => {
    const el = mount.current;
    if (!el) return;
    let disposed = false;
    let engine: Engine;
    try {
      engine = new Engine(el, {
        ...REALISTIC_SCENES[props.id].engine,
        quality: props.quality,
      });
    } catch {
      setError("Não foi possível iniciar a visualização 3D neste navegador.");
      return;
    }
    const audio = new Ambience();
    audioRef.current = audio;
    audio.setVolume(latest.current.volume);
    setLoading({ p: 0, label: "Preparando o ambiente" });
    const host: SceneHost = {
      engine,
      audio,
      getState: () => latest.current.state,
      setState: (fn) => latest.current.onState(fn),
      message: (m) => m && latest.current.onMessage(m),
      getTool: () => latest.current.tool,
      select: (info) => latest.current.onSelect?.(info),
      setLoading: (p, label) => {
        if (!disposed) setLoading(p >= 1 ? null : { p, label });
      },
    };

    (async () => {
      try {
        const build = await REALISTIC_SCENES[props.id].load();
        if (disposed) return;
        const ctrl = await build(host);
        if (disposed) {
          ctrl.dispose?.();
          return;
        }
        ctrlRef.current = ctrl;
        await engine.start();
        if (disposed) return;
        setLoading(null);
        try {
          sessionStorage.removeItem("laboratorio:recarregou");
        } catch {
          /* sem sessionStorage */
        }
        latest.current.onViews(ctrl.views.map((v) => v.label));
        latest.current.onCatalog?.(ctrl.catalog?.() ?? []);
        if (latest.current.audioOn) audio.setEnabled(true);
        latest.current.apiRef.current = {
          action: (name) => ctrl.action(name),
          exportImage: () => engine.exportImage(props.id),
          setView: (i) => ctrl.views[i] && engine.setView(ctrl.views[i]),
          setAudio: (on) => audio.setEnabled(on),
          setVolume: (v) => audio.setVolume(v),
          pieceAction: (id, action, value) =>
            ctrl.pieceAction?.(id, action, value),
        };
      } catch (err) {
        // após uma nova versão (build), os pacotes antigos deixam de existir: recarrega uma vez
        if (
          !disposed &&
          /dynamically imported module|Importing a module script failed/i.test(
            String(err),
          )
        ) {
          try {
            if (!sessionStorage.getItem("laboratorio:recarregou")) {
              sessionStorage.setItem("laboratorio:recarregou", "1");
              location.reload();
              return;
            }
          } catch {
            /* sem sessionStorage */
          }
        }
        if (!disposed) {
          console.error(err);
          setError(
            'Não foi possível montar esta cena neste dispositivo. Tente a qualidade "Leve".',
          );
        }
      }
    })();

    // gestos: clique, arraste da cena (ex.: moldar areia) e cursor sobre objetos interativos
    const canvas = engine.renderer.domElement;
    let downX = 0;
    let downY = 0;
    let dragging = false;
    let lastHover = 0;
    const onDown = (e: PointerEvent) => {
      downX = e.clientX;
      downY = e.clientY;
      const ctrl = ctrlRef.current;
      if (e.button === 0 && ctrl?.dragStart?.(e)) {
        dragging = true;
        engine.controls.enabled = false;
        canvas.setPointerCapture(e.pointerId);
      }
    };
    const onMove = (e: PointerEvent) => {
      const ctrl = ctrlRef.current;
      if (!ctrl) return;
      if (dragging) {
        ctrl.dragMove?.(e);
        return;
      }
      if (e.buttons) return;
      const now = performance.now();
      if (now - lastHover < 90) return;
      lastHover = now;
      canvas.style.cursor = ctrl.hover?.(e) ? "pointer" : "grab";
    };
    const onUp = (e: PointerEvent) => {
      const ctrl = ctrlRef.current;
      if (!ctrl) return;
      if (dragging) {
        dragging = false;
        engine.controls.enabled = true;
        if (canvas.hasPointerCapture(e.pointerId))
          canvas.releasePointerCapture(e.pointerId);
        ctrl.dragEnd?.(e);
        return;
      }
      if (Math.hypot(e.clientX - downX, e.clientY - downY) < 6) ctrl.click?.(e);
    };
    canvas.addEventListener("pointerdown", onDown);
    canvas.addEventListener("pointermove", onMove);
    canvas.addEventListener("pointerup", onUp);
    canvas.style.cursor = "grab";

    return () => {
      disposed = true;
      canvas.removeEventListener("pointerdown", onDown);
      canvas.removeEventListener("pointermove", onMove);
      canvas.removeEventListener("pointerup", onUp);
      ctrlRef.current?.dispose?.();
      ctrlRef.current = null;
      latest.current.apiRef.current = null;
      audio.dispose();
      audioRef.current = null;
      engine.dispose();
    };
  }, [props.id, props.quality]);

  // estado externo (desfazer / recomeçar) → cena
  useEffect(() => {
    ctrlRef.current?.sync?.(props.state);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [props.state.pieces, props.state.sand]);

  useEffect(() => {
    audioRef.current?.setEnabled(props.audioOn);
  }, [props.audioOn]);

  useEffect(() => {
    audioRef.current?.setVolume(props.volume);
  }, [props.volume]);

  return (
    <div className="realistic-host">
      <div
        ref={mount}
        className="collection-scene"
        aria-label="Cena tridimensional realista e interativa. Use os gestos ao lado ou clique nos objetos."
      />
      {loading && !error && (
        <div className="realistic-loading" role="status" aria-live="polite">
          <div className="realistic-loading-ring" />
          <span>{loading.label}…</span>
          <div className="realistic-loading-bar">
            <i style={{ width: `${Math.round(loading.p * 100)}%` }} />
          </div>
        </div>
      )}
      {error && (
        <div className="realistic-loading" role="alert">
          <span>{error}</span>
        </div>
      )}
    </div>
  );
}
