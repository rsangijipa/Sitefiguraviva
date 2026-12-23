"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ArrowLeft, Expand, ExternalLink } from "lucide-react";
import type { StandaloneEnvironment } from "./catalog";
import "./ambientes-html.css";

/** Os ambientes trazem um botão próprio de voltar ao launcher; aqui a barra do site já faz isso. */
const HIDE_OWN_BACK = ".imv-back,#btn-launcher-back{display:none!important}";

export function StandaloneEnvironmentViewer({
  item,
  src,
  returnTo,
}: {
  item: StandaloneEnvironment;
  src: string;
  returnTo: string;
}) {
  const frame = useRef<HTMLIFrameElement>(null);
  const [loaded, setLoaded] = useState(false);
  const onLoad = () => {
    setLoaded(true);
    try {
      const doc = frame.current?.contentDocument;
      if (doc && !doc.getElementById("fv-envhtml-host")) {
        const style = doc.createElement("style");
        style.id = "fv-envhtml-host";
        style.textContent = HIDE_OWN_BACK;
        doc.head.appendChild(style);
      }
    } catch {
      /* outro domínio: segue sem ajuste */
    }
  };
  useEffect(() => {
    // O iframe renderizado no servidor pode terminar de carregar antes da hidratação, e o onLoad se perde.
    try {
      const doc = frame.current?.contentDocument;
      if (doc && doc.readyState === "complete" && doc.URL !== "about:blank")
        onLoad();
    } catch {
      /* outro domínio */
    }
  }, []);
  const fullscreen = () => {
    frame.current?.requestFullscreen?.().catch(() => {});
  };
  return (
    <div className="fv-envhtml-viewer">
      <header className="fv-envhtml-bar">
        <Link
          className="fv-envhtml-back"
          href={returnTo}
          aria-label="Ambientes Imersivos"
        >
          <ArrowLeft size={18} aria-hidden="true" />
          <span>Ambientes Imersivos</span>
        </Link>
        <h1>{item.title}</h1>
        <div className="fv-envhtml-tools">
          <button
            type="button"
            onClick={fullscreen}
            aria-label="Tela cheia"
            title="Tela cheia"
          >
            <Expand size={18} aria-hidden="true" />
          </button>
          <a
            href={src}
            target="_blank"
            rel="noopener"
            aria-label="Abrir em nova aba"
            title="Abrir em nova aba"
          >
            <ExternalLink size={18} aria-hidden="true" />
          </a>
        </div>
      </header>
      <div className="fv-envhtml-stage">
        {!loaded && (
          <p className="fv-envhtml-loading" role="status">
            Preparando o ambiente…
          </p>
        )}
        <iframe
          ref={frame}
          src={src}
          title={item.title}
          onLoad={onLoad}
          allow="fullscreen; autoplay; microphone; accelerometer; gyroscope"
          allowFullScreen
        />
      </div>
    </div>
  );
}
