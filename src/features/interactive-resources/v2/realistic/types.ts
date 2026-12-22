import type { Ambience } from './core/audio';
import type { Engine, View } from './core/engine';

export type RealisticId = 'arvore' | 'areia' | 'santuario';

export interface ScenePiece {
  id: string;
  kind: string;
  x: number;
  z: number;
  rot?: number;
  /** altura da base (para peças cobertas pela areia) */
  y?: number;
  /** fala registrada no experimento "dar voz" */
  voice?: string;
  /** fração da peça coberta pela areia (0..1), medida observável */
  buried?: number;
}

export interface CatalogEntry {
  kind: string;
  label: string;
  cat: string;
  h: number;
  thumb?: string;
}

export interface SelectionInfo {
  id: string;
  kind: string;
  label: string;
  voice?: string;
}

/** Estado persistido (localStorage) que a cena realista lê e escreve. */
export interface RealisticState {
  pieces: ScenePiece[];
  flags: Record<string, number>;
  sand?: string;
}

export interface SceneHost {
  engine: Engine;
  audio: Ambience;
  getState(): RealisticState;
  setState(fn: (s: RealisticState) => RealisticState): void;
  message(text: string): void;
  getTool(): string;
  setLoading(progress: number, label: string): void;
  /** Peça selecionada na cena (ou nenhuma). */
  select?(info: SelectionInfo | null): void;
}

export interface SceneController {
  views: View[];
  /** Executa um gesto do painel lateral; devolve a mensagem de status. */
  action(name: string): string | void;
  /** Clique simples (sem arrastar) na cena. */
  click?(e: PointerEvent): void;
  /** Início de arraste: devolve true se a cena assumiu o gesto (desliga a órbita). */
  dragStart?(e: PointerEvent): boolean;
  dragMove?(e: PointerEvent): void;
  dragEnd?(e: PointerEvent): void;
  hover?(e: PointerEvent): boolean;
  /** Reaplica o estado (ex.: após "Desfazer" ou "Recomeçar"). */
  sync?(s: RealisticState): void;
  /** Coleção de peças disponíveis (com imagens), quando a cena tiver uma. */
  catalog?(): CatalogEntry[];
  /** Ações sobre uma peça selecionada (girar, retirar, voz, olhar, sair). */
  pieceAction?(id: string, action: string, value?: string): string | void;
  dispose?(): void;
}

export type SceneBuilder = (host: SceneHost) => Promise<SceneController>;
