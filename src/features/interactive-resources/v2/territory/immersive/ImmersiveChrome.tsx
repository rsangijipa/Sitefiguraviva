import { useEffect, useRef, useState, type ReactNode } from 'react';
import { ChevronLeft, ChevronUp, Eye, Maximize2, X } from 'lucide-react';
import './imersivo.css';

/**
 * Barra Imersiva (versão React) — mesmo padrão visual e de comportamento do kit
 * `ambientes-html/shared/imersivo.js`: cena em tela cheia, barra superior e inferior
 * compactas e semitransparentes, painéis sob demanda, recolher com botão ou tecla H.
 */

const KEY = 'ambientes:controles-recolhidos';
const readCollapsed = () => {
  try {
    return localStorage.getItem(KEY) === '1';
  } catch {
    return false;
  }
};

export interface ImmersivePanel {
  id: string;
  label: string;
  icon: ReactNode;
  side?: 'left' | 'right';
  width?: number;
  content: ReactNode;
}

interface Props {
  title: string;
  subtitle?: string;
  back?: { label: string; onClick?: () => void; href?: string };
  actions?: ReactNode;
  bottom?: ReactNode;
  panels?: ImmersivePanel[];
  accent?: string;
  theme?: 'dark' | 'light';
  onCollapsedChange?: (collapsed: boolean) => void;
  /** Controle externo do painel aberto (opcional). */
  openPanel?: string | null;
  onOpenPanel?: (id: string | null) => void;
}

export function ImmersiveChrome({ title, subtitle, back, actions, bottom, panels = [], accent, theme = 'dark', onCollapsedChange, openPanel, onOpenPanel }: Props) {
  const [collapsed, setCollapsed] = useState(readCollapsed);
  const [localOpen, setLocalOpen] = useState<string | null>(null);
  const topRef = useRef<HTMLDivElement>(null);
  /** Elemento que recebe as classes da barra: o escopo do recurso ou, sem ele, a página inteira. */
  const scope = () => topRef.current?.closest<HTMLElement>('[data-imv-scope]') ?? document.documentElement;
  const controlled = onOpenPanel !== undefined;
  const open = controlled ? (openPanel ?? null) : localOpen;
  const setOpen = (id: string | null) => (controlled ? onOpenPanel!(id) : setLocalOpen(id));
  const setOpenRef = useRef(setOpen);
  setOpenRef.current = setOpen;

  useEffect(() => {
    const r = scope();
    r.classList.add('imv-root');
    return () => {
      r.classList.remove('imv-root', 'imv-light', 'imv-collapsed');
      r.style.removeProperty('--imv-accent');
    };
  }, []);

  useEffect(() => {
    const r = scope();
    r.classList.toggle('imv-light', theme === 'light');
    if (accent) r.style.setProperty('--imv-accent', accent);
    else r.style.removeProperty('--imv-accent');
  }, [theme, accent]);

  useEffect(() => {
    const r = scope();
    r.classList.add('imv-root');
    r.classList.toggle('imv-collapsed', collapsed);
    try {
      localStorage.setItem(KEY, collapsed ? '1' : '0');
    } catch {
      /* armazenamento indisponível */
    }
    onCollapsedChange?.(collapsed);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [collapsed]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      const typing = t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT' || t.isContentEditable);
      if (typing || e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.key === 'h' || e.key === 'H') setCollapsed((c) => !c);
      else if (e.key === 'Escape') setOpenRef.current(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const fullscreen = () => {
    if (document.fullscreenElement) void document.exitFullscreen();
    else void scope().requestFullscreen?.().catch(() => undefined);
  };

  return (
    <>
      <div ref={topRef} className="imv-top imv-glass" role="toolbar" aria-label="Controles do ambiente">
        {back &&
          (back.href ? (
            <a className="imv-back" href={back.href} target="_top" title="Voltar">
              <ChevronLeft aria-hidden="true" />
              <span className="imv-label">{back.label}</span>
            </a>
          ) : (
            <button type="button" className="imv-back" onClick={back.onClick} title="Voltar">
              <ChevronLeft aria-hidden="true" />
              <span className="imv-label">{back.label}</span>
            </button>
          ))}
        <div className="imv-title">
          <strong>{title}</strong>
          {subtitle && <span>{subtitle}</span>}
        </div>
        <div className="imv-spacer" />
        {actions && <div className="imv-actions">{actions}</div>}
        <div className="imv-actions" style={{ overflow: 'visible' }}>
          {panels.map((p) => (
            <button
              key={p.id}
              type="button"
              className="imv-btn"
              aria-expanded={open === p.id}
              onClick={() => setOpen(open === p.id ? null : p.id)}
              title={p.label}
            >
              {p.icon}
              <span className="imv-label">{p.label}</span>
            </button>
          ))}
          <span className="imv-sep" />
          <button type="button" className="imv-btn imv-icon" onClick={fullscreen} title="Tela cheia" aria-label="Tela cheia">
            <Maximize2 aria-hidden="true" />
          </button>
          <button type="button" className="imv-btn" onClick={() => setCollapsed(true)} title="Recolher controles (H)">
            <ChevronUp aria-hidden="true" />
            <span className="imv-label">Recolher</span>
          </button>
        </div>
      </div>
      {bottom && (
        <div className="imv-bottom imv-glass" role="toolbar" aria-label="Gestos e ferramentas">
          {bottom}
        </div>
      )}
      {panels.map((p) => (
        <section
          key={p.id}
          className={`imv-panel imv-glass ${p.side === 'left' ? 'is-left' : 'is-right'}`}
          hidden={open !== p.id}
          aria-label={p.label}
          style={p.width ? { width: `min(${p.width}px, calc(100% - 20px))` } : undefined}
        >
          <div className="imv-panel-head">
            <span>{p.label}</span>
            <button type="button" className="imv-btn imv-icon" onClick={() => setOpen(null)} aria-label="Fechar painel">
              <X aria-hidden="true" />
            </button>
          </div>
          <div className="imv-panel-body">{p.content}</div>
        </section>
      ))}
      <button type="button" className="imv-reveal" onClick={() => setCollapsed(false)} title="Mostrar controles (H)">
        <Eye aria-hidden="true" />
        <span className="imv-label">Mostrar controles</span>
      </button>
    </>
  );
}
