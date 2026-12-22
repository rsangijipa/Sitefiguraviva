import { useEffect, useState } from 'react';
import { Eye, MessageCircle, RotateCw, Trash2, Undo2, X } from 'lucide-react';
import type { CatalogEntry, SelectionInfo } from './types';
import type { RealisticState as WorldState } from './types';

/**
 * Interface da Sala da Caixa de Areia.
 * - Coleção: vocabulário amplo de miniaturas, escolhido livremente.
 * - Seleção: experimentos fenomenológicos (Gestalt) — ver a cena do lugar de uma figura, dar voz a ela.
 * - Observar: só o que é observável (contagens, distâncias, limites, o que está sob a areia),
 *   seguido de perguntas abertas. Nenhuma interpretação, nenhum diagnóstico.
 */

const PEOPLE = ['Pessoa', 'Criança', 'Bebê'];
const LIVING = [...PEOPLE, 'Animal', 'Cavalo', 'Leão', 'Dragão'];
const BARRIER_HALF: Record<string, number> = { Cerca: 0.046, Portão: 0.034 };
const label = (catalog: CatalogEntry[], kind: string) => catalog.find((c) => c.kind === kind)?.label ?? kind;

export function SandCollectionPanel({ catalog, tool, onPick }: { catalog: CatalogEntry[]; tool: string; onPick: (kind: string) => void }) {
  if (!catalog.length) return <p className="imv-note">A coleção está sendo preparada…</p>;
  const cats = Array.from(new Set(catalog.map((c) => c.cat)));
  return (
    <div className="sand-collection">
      <p className="imv-note">Escolha uma miniatura e toque na areia para colocá-la. Nenhuma peça tem um significado fixo.</p>
      {cats.map((cat) => (
        <section key={cat}>
          <span className="imv-eyebrow">{cat.toUpperCase()}</span>
          <div className="sand-grid">
            {catalog
              .filter((c) => c.cat === cat)
              .map((c) => (
                <button key={c.kind} type="button" className={`sand-item${tool === c.kind ? ' is-active' : ''}`} onClick={() => onPick(c.kind)} aria-pressed={tool === c.kind}>
                  {c.thumb ? <img src={c.thumb} alt="" /> : <span className="sand-thumb-fallback" />}
                  <span>{c.label}</span>
                </button>
              ))}
          </div>
        </section>
      ))}
    </div>
  );
}

export function SandToolChip({ catalog, tool, onOpen }: { catalog: CatalogEntry[]; tool: string; onOpen: () => void }) {
  const item = catalog.find((c) => c.kind === tool);
  return (
    <button type="button" className={`imv-btn sand-chip${item ? ' is-active' : ''}`} onClick={onOpen} title="Abrir a coleção de miniaturas">
      {item?.thumb ? <img src={item.thumb} alt="" /> : null}
      <span>{item ? item.label : 'Coleção'}</span>
    </button>
  );
}

export function SandSelectionBar({
  selection,
  catalog,
  figureView,
  onAction,
  onClose,
}: {
  selection: SelectionInfo;
  catalog: CatalogEntry[];
  figureView: boolean;
  onAction: (action: string, value?: string) => void;
  onClose: () => void;
}) {
  const [voice, setVoice] = useState(selection.voice ?? '');
  const [editing, setEditing] = useState(false);
  useEffect(() => {
    setVoice(selection.voice ?? '');
    setEditing(false);
  }, [selection.id, selection.voice]);
  const thumb = catalog.find((c) => c.kind === selection.kind)?.thumb;
  if (figureView) {
    return (
      <div className="sand-selection imv-glass" role="toolbar" aria-label="Vista da figura">
        <span className="sand-sel-label">Do lugar de: {selection.label}</span>
        <button type="button" className="imv-btn is-active" onClick={() => onAction('sair')}>
          <Undo2 aria-hidden="true" />
          Voltar à mesa
        </button>
      </div>
    );
  }
  return (
    <div className="sand-selection imv-glass" role="toolbar" aria-label={`Miniatura selecionada: ${selection.label}`}>
      {thumb && <img src={thumb} alt="" />}
      <span className="sand-sel-label">{selection.label}</span>
      {editing ? (
        <form
          className="sand-voice"
          onSubmit={(e) => {
            e.preventDefault();
            onAction('voz', voice);
            setEditing(false);
          }}
        >
          <input autoFocus value={voice} maxLength={60} onChange={(e) => setVoice(e.target.value)} placeholder="Se esta figura pudesse falar, o que diria?" aria-label="Fala da figura" />
          <button type="submit" className="imv-btn is-active">
            Guardar
          </button>
        </form>
      ) : (
        <>
          <button type="button" className="imv-btn" onClick={() => onAction('girar')} title="Girar 45°">
            <RotateCw aria-hidden="true" />
            <span className="imv-label">Girar</span>
          </button>
          <button type="button" className="imv-btn" onClick={() => onAction('olhar')} title="Ver a cena do lugar desta figura">
            <Eye aria-hidden="true" />
            <span className="imv-label">Ver do lugar dela</span>
          </button>
          <button type="button" className={`imv-btn${selection.voice ? ' is-active' : ''}`} onClick={() => setEditing(true)} title="Dar voz a esta figura">
            <MessageCircle aria-hidden="true" />
            <span className="imv-label">Dar voz</span>
          </button>
          <button type="button" className="imv-btn" onClick={() => onAction('retirar')} title="Devolver à estante">
            <Trash2 aria-hidden="true" />
            <span className="imv-label">Retirar</span>
          </button>
        </>
      )}
      <button type="button" className="imv-btn imv-icon" onClick={onClose} aria-label="Fechar seleção">
        <X aria-hidden="true" />
      </button>
    </div>
  );
}

const GENERAL_QUESTIONS = [
  'O que você percebe quando olha para a cena?',
  'Para onde seus olhos vão primeiro?',
  'Que título você daria para esta cena?',
  'Há algo faltando que você gostaria de acrescentar?',
  'O que muda quando você move uma peça?',
  'Como é olhar para isso agora, no seu corpo?',
];

type Pair = { a: string; b: string; d: number };
function segmentsCross(ax: number, az: number, bx: number, bz: number, cx: number, cz: number, dx: number, dz: number) {
  const o = (px: number, pz: number, qx: number, qz: number, rx: number, rz: number) => Math.sign((qx - px) * (rz - pz) - (qz - pz) * (rx - px));
  return o(ax, az, bx, bz, cx, cz) !== o(ax, az, bx, bz, dx, dz) && o(cx, cz, dx, dz, ax, az) !== o(cx, cz, dx, dz, bx, bz);
}

export function SandObservations({ state, catalog }: { state: WorldState; catalog: CatalogEntry[] }) {
  const [q, setQ] = useState(0);
  const pieces = state.pieces;
  const flags = state.flags ?? {};
  const name = (k: string) => label(catalog, k);
  const counts = pieces.reduce<Record<string, number>>((acc, p) => {
    acc[p.kind] = (acc[p.kind] || 0) + 1;
    return acc;
  }, {});
  const order = pieces.slice(0, 8).map((p) => name(p.kind).toLowerCase()).join(' → ');

  // distâncias (medida geométrica, em centímetros reais da caixa)
  const pairs: Pair[] = [];
  for (let i = 0; i < pieces.length; i++)
    for (let j = i + 1; j < pieces.length; j++) {
      const d = Math.hypot(pieces[i].x - pieces[j].x, pieces[i].z - pieces[j].z) * 100;
      pairs.push({ a: pieces[i].kind, b: pieces[j].kind, d });
    }
  const sorted = [...pairs].sort((x, y) => x.d - y.d);
  const nearest = sorted.slice(0, 3);
  const farthest = sorted[sorted.length - 1];
  // limites: cerca/portão atravessando a linha entre dois seres
  const barriers: string[] = [];
  const living = pieces.filter((p) => LIVING.includes(p.kind));
  for (const bar of pieces.filter((p) => BARRIER_HALF[p.kind])) {
    const h = BARRIER_HALF[bar.kind];
    const r = bar.rot ?? 0;
    const cx = bar.x - Math.cos(r) * h;
    const cz = bar.z + Math.sin(r) * h;
    const ex = bar.x + Math.cos(r) * h;
    const ez = bar.z - Math.sin(r) * h;
    for (let i = 0; i < living.length; i++)
      for (let j = i + 1; j < living.length; j++) {
        const A = living[i];
        const B = living[j];
        if (segmentsCross(A.x, A.z, B.x, B.z, cx, cz, ex, ez)) barriers.push(`${name(bar.kind)} entre ${name(A.kind).toLowerCase()} e ${name(B.kind).toLowerCase()}`);
      }
  }
  const buried = pieces.filter((p) => (p.buried ?? 0) >= 0.3);
  const voices = pieces.filter((p) => p.voice);
  const peopleFar = pairs.some((p) => PEOPLE.includes(p.a) && PEOPLE.includes(p.b) && p.d > 25);
  const many = Object.entries(counts).find(([, n]) => n >= 4);
  const water = (flags.azul ?? 0) > 0.01 || (flags.molhado ?? 0) > 0.03;

  const contextual: string[] = [];
  if (barriers.length) contextual.push('O que essa cerca faz aqui? O que existe de cada lado?', 'Quem pode atravessar?');
  if (buried.length) contextual.push('O que está debaixo da areia sabe que está lá?');
  if (counts['Ponte']) contextual.push('Quem usa a ponte?');
  if (water) contextual.push('Como é essa água? É possível atravessar?');
  if (peopleFar) contextual.push('Essas figuras conseguem se ver daí? Gostariam de estar mais perto ou mais longe?');
  if (many) contextual.push(`O que você percebe olhando tantas peças iguais (${name(many[0]).toLowerCase()}) juntas?`);
  if (pieces.length > 0 && pieces.length <= 2) contextual.push('A cena está completa assim?');
  if (voices.length) contextual.push('O que a figura que ganhou voz diria para outra figura da cena?');
  const questions = [...contextual, ...GENERAL_QUESTIONS];
  const question = questions[q % questions.length];
  const pct = (v?: number) => `${Math.round((v ?? 0) * 100)}%`;

  return (
    <div className="imv-form sand-observations">
      <span className="imv-eyebrow">O QUE SE OBSERVA</span>
      {pieces.length ? (
        <ul>
          {Object.entries(counts).map(([k, n]) => (
            <li key={k}>
              <span>{name(k)}</span>
              <b>{n}</b>
            </li>
          ))}
        </ul>
      ) : (
        <p className="imv-note">Nenhuma miniatura na caixa ainda.</p>
      )}
      {pieces.length > 0 && <p className="imv-note">Ordem de colocação: {order}{pieces.length > 8 ? ' …' : ''}</p>}

      {pieces.length > 1 && (
        <>
          <span className="imv-eyebrow">DISTÂNCIAS</span>
          <ul>
            {nearest.map((p, i) => (
              <li key={i}>
                <span>
                  {name(p.a)} ↔ {name(p.b)}
                </span>
                <b>{Math.round(p.d)} cm</b>
              </li>
            ))}
            {farthest && sorted.length > 3 && (
              <li>
                <span>
                  Mais afastadas: {name(farthest.a)} ↔ {name(farthest.b)}
                </span>
                <b>{Math.round(farthest.d)} cm</b>
              </li>
            )}
          </ul>
        </>
      )}
      {(barriers.length > 0 || buried.length > 0 || voices.length > 0) && <span className="imv-eyebrow">NA CENA</span>}
      {barriers.length > 0 && (
        <ul>
          {barriers.slice(0, 4).map((b, i) => (
            <li key={i}>
              <span>{b}</span>
            </li>
          ))}
        </ul>
      )}
      {buried.length > 0 && (
        <ul>
          {buried.map((p) => (
            <li key={p.id}>
              <span>{name(p.kind)}</span>
              <b>{(p.buried ?? 0) >= 0.9 ? 'coberta pela areia' : 'parte sob a areia'}</b>
            </li>
          ))}
        </ul>
      )}
      {voices.length > 0 && (
        <ul>
          {voices.map((p) => (
            <li key={p.id}>
              <span>
                {name(p.kind)}: <em>“{p.voice}”</em>
              </span>
            </li>
          ))}
        </ul>
      )}
      <span className="imv-eyebrow">A AREIA</span>
      <ul>
        <li>
          <span>Área moldada</span>
          <b>{pct(flags.moldado)}</b>
        </li>
        <li>
          <span>Área molhada</span>
          <b>{pct(flags.molhado)}</b>
        </li>
        <li>
          <span>Fundo azul à mostra</span>
          <b>{pct(flags.azul)}</b>
        </li>
      </ul>
      <p className="imv-note">
        <em>Apenas descrição. Nenhuma configuração indica diagnóstico; o significado da cena é de quem a cria.</em>
      </p>
      <button type="button" className="question-card" onClick={() => setQ(q + 1)}>
        <small>{q % questions.length < contextual.length ? 'UMA PERGUNTA SOBRE ESTA CENA' : 'UMA PERGUNTA ABERTA'}</small>
        {question}
        <em>outra pergunta →</em>
      </button>
    </div>
  );
}
