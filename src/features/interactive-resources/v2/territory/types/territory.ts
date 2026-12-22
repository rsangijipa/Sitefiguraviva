export type ObjectCategory = 'personagem' | 'lugar' | 'marcador';

export type ObjectKind =
  | 'figure_small'
  | 'figure_medium'
  | 'figure_large'
  | 'figure_pair'
  | 'house_cozy'
  | 'house_refuge'
  | 'tree_canopy'
  | 'tree_pine'
  | 'bench_wood'
  | 'stone_smooth'
  | 'stone_cairn'
  | 'portal_stone'
  | 'portal_bronze'
  | 'bridge_arch'
  | 'marker_glass';

export type WoodTone = 'carvalho' | 'freijo' | 'nogueira' | 'ebano';

export type BoundaryStyle = 'protecao' | 'limite' | 'acolhimento';

export type PathStyle = 'areia' | 'pedras' | 'fio';

export type ThemePreset = 'entardecer' | 'manha' | 'crepusculo' | 'estudio';

export type ToolTab =
  | 'personagens'
  | 'lugares'
  | 'limites'
  | 'caminhos'
  | 'etiquetas'
  | 'composicoes';

export type PathDrawMode = 'none' | 'areia' | 'pedras' | 'fio';

export interface TerritoryObject {
  id: string;
  kind: ObjectKind;
  category: ObjectCategory;
  name: string;
  x: number;
  z: number;
  rotationY: number;
  scale: number;
  tone: WoodTone;
  label?: string;
  groupId?: string;
}

export interface TerritoryBoundary {
  id: string;
  x: number;
  z: number;
  radius: number;
  style: BoundaryStyle;
  label?: string;
}

export interface TerritoryPath {
  id: string;
  points: Array<{ x: number; z: number }>;
  style: PathStyle;
  label?: string;
}

export interface TerritoryStandaloneLabel {
  id: string;
  x: number;
  z: number;
  text: string;
}

export interface TerritorySceneData {
  objects: TerritoryObject[];
  boundaries: TerritoryBoundary[];
  paths: TerritoryPath[];
  standaloneLabels: TerritoryStandaloneLabel[];
  reflection: string;
  theme: ThemePreset;
}

export interface SavedComposition {
  id: string;
  name: string;
  savedAt: string;
  data: TerritorySceneData;
}

export interface ScreenAnchor {
  id: string;
  kind: 'object' | 'boundary' | 'label';
  text: string;
  x: number;
  y: number;
  visible: boolean;
  selected: boolean;
  subtitle?: string;
}

export interface CatalogItem {
  kind: ObjectKind;
  category: ObjectCategory;
  label: string;
  description: string;
  defaultTone: WoodTone;
  defaultScale: number;
}
