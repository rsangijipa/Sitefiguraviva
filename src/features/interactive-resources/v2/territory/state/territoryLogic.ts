import type {
  BoundaryStyle,
  CatalogItem,
  PathStyle,
  SavedComposition,
  TerritoryBoundary,
  TerritoryObject,
  TerritoryPath,
  TerritorySceneData,
  ThemePreset,
  WoodTone,
} from '../types/territory';

// Inner sand dimensions inside the wooden tray (in world units; 1 unit = 10 cm)
export const TRAY_HALF_W = 4.65;
export const TRAY_HALF_D = 3.25;
export const TRAY_MARGIN = 0.42;

export const LABEL_SUGGESTIONS = [
  'eu',
  'família',
  'amigos',
  'escola',
  'trabalho',
  'apoio',
  'distância',
  'aproximação',
  'silêncio',
  'casa',
] as const;

export const WOOD_TONE_HEX: Record<WoodTone, number> = {
  carvalho: 0xd9b88f,
  freijo: 0xb78456,
  nogueira: 0x764c31,
  ebano: 0x3b2c25,
};

export const WOOD_TONE_LABELS: Record<WoodTone, string> = {
  carvalho: 'Carvalho claro',
  freijo: 'Freijó dourado',
  nogueira: 'Nogueira quente',
  ebano: 'Ébano suave',
};

export const BOUNDARY_STYLE_LABELS: Record<BoundaryStyle, string> = {
  protecao: 'Área de proteção',
  limite: 'Círculo de limite',
  acolhimento: 'Zona de acolhimento',
};

export const PATH_STYLE_LABELS: Record<PathStyle, string> = {
  areia: 'Traço na areia',
  pedras: 'Caminho de pedras',
  fio: 'Conexão sutil',
};

export const THEME_PRESETS: Record<
  ThemePreset,
  {
    label: string;
    description: string;
    background: number;
    fogColor: number;
    keyColor: number;
    keyIntensity: number;
    hemiSky: number;
    hemiGround: number;
    hemiIntensity: number;
    sandTint: number;
  }
> = {
  entardecer: {
    label: 'Entardecer',
    description: 'Luz quente lateral de fim de tarde',
    background: 0x1e1915,
    fogColor: 0x1e1915,
    keyColor: 0xffd7a8,
    keyIntensity: 2.35,
    hemiSky: 0x9ab4cc,
    hemiGround: 0x5c422c,
    hemiIntensity: 0.72,
    sandTint: 0xe6dac5,
  },
  manha: {
    label: 'Manhã serena',
    description: 'Claridade suave e fresca do amanhecer',
    background: 0x222528,
    fogColor: 0x222528,
    keyColor: 0xfff3de,
    keyIntensity: 2.15,
    hemiSky: 0xc2d8ea,
    hemiGround: 0x6c6152,
    hemiIntensity: 0.9,
    sandTint: 0xebe3d3,
  },
  crepusculo: {
    label: 'Crepúsculo',
    description: 'Penumbra contemplativa e acolhedora',
    background: 0x14151a,
    fogColor: 0x14151a,
    keyColor: 0xffba82,
    keyIntensity: 1.8,
    hemiSky: 0x7388a8,
    hemiGround: 0x3b2d24,
    hemiIntensity: 0.58,
    sandTint: 0xd8cab6,
  },
  estudio: {
    label: 'Estúdio neutro',
    description: 'Iluminação equilibrada sem matiz dominante',
    background: 0x232220,
    fogColor: 0x232220,
    keyColor: 0xfff7ec,
    keyIntensity: 2.1,
    hemiSky: 0xd7dfe6,
    hemiGround: 0x6c655c,
    hemiIntensity: 0.85,
    sandTint: 0xe9e1d2,
  },
};

export const OBJECT_CATALOG: CatalogItem[] = [
  {
    kind: 'figure_medium',
    category: 'personagem',
    label: 'Figura média',
    description: 'Peça torneada equilibrada',
    defaultTone: 'freijo',
    defaultScale: 1,
  },
  {
    kind: 'figure_small',
    category: 'personagem',
    label: 'Figura pequena',
    description: 'Silhueta delicada e próxima',
    defaultTone: 'carvalho',
    defaultScale: 1,
  },
  {
    kind: 'figure_large',
    category: 'personagem',
    label: 'Figura maior',
    description: 'Presença firme e vertical',
    defaultTone: 'nogueira',
    defaultScale: 1,
  },
  {
    kind: 'figure_pair',
    category: 'personagem',
    label: 'Par em vínculo',
    description: 'Duas figuras lado a lado',
    defaultTone: 'carvalho',
    defaultScale: 1,
  },
  {
    kind: 'house_cozy',
    category: 'lugar',
    label: 'Casa acolhedora',
    description: 'Morada simbólica com telhado inclinado',
    defaultTone: 'carvalho',
    defaultScale: 1,
  },
  {
    kind: 'house_refuge',
    category: 'lugar',
    label: 'Casa refúgio',
    description: 'Abrigo alto de madeira e barro',
    defaultTone: 'freijo',
    defaultScale: 1,
  },
  {
    kind: 'tree_canopy',
    category: 'lugar',
    label: 'Árvore frondosa',
    description: 'Copa orgânica sobre musgo',
    defaultTone: 'nogueira',
    defaultScale: 1,
  },
  {
    kind: 'tree_pine',
    category: 'lugar',
    label: 'Árvore serena',
    description: 'Pinheiro em camadas verticais',
    defaultTone: 'nogueira',
    defaultScale: 1,
  },
  {
    kind: 'bench_wood',
    category: 'lugar',
    label: 'Banco de pausa',
    description: 'Lugar de descanso e escuta',
    defaultTone: 'freijo',
    defaultScale: 1,
  },
  {
    kind: 'stone_smooth',
    category: 'lugar',
    label: 'Pedra de rio',
    description: 'Seixo natural de superfície fosca',
    defaultTone: 'carvalho',
    defaultScale: 1,
  },
  {
    kind: 'stone_cairn',
    category: 'lugar',
    label: 'Pedras em equilíbrio',
    description: 'Marco contemplativo empilhado',
    defaultTone: 'nogueira',
    defaultScale: 1,
  },
  {
    kind: 'portal_stone',
    category: 'lugar',
    label: 'Portal de pedra',
    description: 'Passagem ou limiar simbólico',
    defaultTone: 'carvalho',
    defaultScale: 1,
  },
  {
    kind: 'portal_bronze',
    category: 'lugar',
    label: 'Portal de bronze',
    description: 'Arco metálico envelhecido',
    defaultTone: 'nogueira',
    defaultScale: 1,
  },
  {
    kind: 'bridge_arch',
    category: 'lugar',
    label: 'Ponte curva',
    description: 'Travessia artesanal sobre o leito',
    defaultTone: 'freijo',
    defaultScale: 1,
  },
  {
    kind: 'marker_glass',
    category: 'marcador',
    label: 'Marcador translúcido',
    description: 'Disco de resina fosca e latão',
    defaultTone: 'carvalho',
    defaultScale: 1,
  },
];

export function clampToTray(x: number, z: number): { x: number; z: number } {
  const maxX = TRAY_HALF_W - TRAY_MARGIN;
  const maxZ = TRAY_HALF_D - TRAY_MARGIN;
  return {
    x: Math.max(-maxX, Math.min(maxX, Number(x.toFixed(3)))),
    z: Math.max(-maxZ, Math.min(maxZ, Number(z.toFixed(3)))),
  };
}

/**
 * Computes subtle magnetic snap adjustment near boundary rings or soft grid
 * without feeling rigid. Returns adjusted coordinates if within gentle threshold.
 */
export function applyGentleSnap(
  x: number,
  z: number,
  boundaries: TerritoryBoundary[],
  enabled: boolean,
): { x: number; z: number } {
  const clamped = clampToTray(x, z);
  if (!enabled) return clamped;

  // Soft snap toward center of a boundary if very close to center
  for (const b of boundaries) {
    const dx = clamped.x - b.x;
    const dz = clamped.z - b.z;
    const dist = Math.hypot(dx, dz);
    if (dist < 0.16) {
      return { x: b.x, z: b.z };
    }
    // Gentle snap right onto boundary perimeter ring
    if (Math.abs(dist - b.radius) < 0.12 && dist > 0.01) {
      const ratio = b.radius / dist;
      return clampToTray(b.x + dx * ratio, b.z + dz * ratio);
    }
  }

  return clamped;
}

export function distanceBetween(
  a: { x: number; z: number },
  b: { x: number; z: number },
): number {
  return Math.hypot(a.x - b.x, a.z - b.z);
}

/**
 * Sand height relief at any (x, z) inside the tray.
 * Matches the visual stream channel and gentle dunes so every piece sits flush.
 */
export function sandHeightAt(x: number, z: number): number {
  // Diagonal gentle river channel from bottom-left (-3.8, 2.2) to right-mid (3.8, 0.35)
  const riverCenterZ = 1.25 - 0.24 * x + Math.sin(x * 0.65) * 0.35;
  const distToRiver = Math.abs(z - riverCenterZ);
  const riverDip = distToRiver < 0.78 ? -0.085 * Math.cos((distToRiver / 0.78) * (Math.PI / 2)) : 0;

  // Gentle organic mound near (-1.2, -1.0) and (+2.9, -1.2)
  const dMound1 = Math.hypot(x + 1.15, z + 0.95);
  const mound1 = dMound1 < 1.3 ? 0.08 * Math.cos((dMound1 / 1.3) * (Math.PI / 2)) : 0;

  const dMound2 = Math.hypot(x - 2.95, z + 1.15);
  const mound2 = dMound2 < 1.1 ? 0.06 * Math.cos((dMound2 / 1.1) * (Math.PI / 2)) : 0;

  const ripple = Math.sin(x * 1.4 + z * 0.9) * 0.008;
  return riverDip + mound1 + mound2 + ripple;
}

export function isPointInRiver(x: number, z: number): boolean {
  const riverCenterZ = 1.25 - 0.24 * x + Math.sin(x * 0.65) * 0.35;
  return Math.abs(z - riverCenterZ) < 0.56;
}

export function createId(prefix: string): string {
  return `${prefix}_${Math.random().toString(36).slice(2, 8)}_${Date.now().toString(36).slice(-4)}`;
}

export function createInitialSceneData(): TerritorySceneData {
  const objects: TerritoryObject[] = [
    {
      id: 'obj_eu',
      kind: 'figure_medium',
      category: 'personagem',
      name: 'Figura média',
      x: -0.35,
      z: 0.05,
      rotationY: 0.35,
      scale: 1,
      tone: 'freijo',
      label: 'eu',
    },
    {
      id: 'obj_apoio',
      kind: 'figure_large',
      category: 'personagem',
      name: 'Figura maior',
      x: 0.68,
      z: -0.22,
      rotationY: -0.65,
      scale: 1,
      tone: 'nogueira',
      label: 'apoio',
    },
    {
      id: 'obj_amigos',
      kind: 'figure_pair',
      category: 'personagem',
      name: 'Par em vínculo',
      x: 1.75,
      z: -0.55,
      rotationY: -0.9,
      scale: 1,
      tone: 'carvalho',
      label: 'amigos',
    },
    {
      id: 'obj_casa_familia',
      kind: 'house_cozy',
      category: 'lugar',
      name: 'Casa acolhedora',
      x: -3.25,
      z: -0.7,
      rotationY: 0.52,
      scale: 1,
      tone: 'carvalho',
      label: 'família',
    },
    {
      id: 'obj_casa_refugio',
      kind: 'house_refuge',
      category: 'lugar',
      name: 'Casa refúgio',
      x: 2.95,
      z: -1.45,
      rotationY: -0.45,
      scale: 1,
      tone: 'freijo',
      label: 'trabalho',
    },
    {
      id: 'obj_tree_center',
      kind: 'tree_canopy',
      category: 'lugar',
      name: 'Árvore frondosa',
      x: -1.15,
      z: -1.05,
      rotationY: 0.2,
      scale: 1.15,
      tone: 'nogueira',
    },
    {
      id: 'obj_tree_front',
      kind: 'tree_pine',
      category: 'lugar',
      name: 'Árvore serena',
      x: -2.65,
      z: 0.88,
      rotationY: 0.8,
      scale: 1.0,
      tone: 'nogueira',
    },
    {
      id: 'obj_bridge',
      kind: 'bridge_arch',
      category: 'lugar',
      name: 'Ponte curva',
      x: 0.95,
      z: 1.24,
      rotationY: -0.18,
      scale: 1.05,
      tone: 'freijo',
      label: 'aproximação',
    },
    {
      id: 'obj_cairn',
      kind: 'stone_cairn',
      category: 'lugar',
      name: 'Pedras em equilíbrio',
      x: 0.72,
      z: -1.95,
      rotationY: 0.1,
      scale: 1,
      tone: 'carvalho',
    },
    {
      id: 'obj_portal',
      kind: 'portal_stone',
      category: 'lugar',
      name: 'Portal de pedra',
      x: 2.85,
      z: 1.25,
      rotationY: -0.5,
      scale: 1,
      tone: 'carvalho',
    },
    {
      id: 'obj_bench',
      kind: 'bench_wood',
      category: 'lugar',
      name: 'Banco de pausa',
      x: -1.38,
      z: 0.45,
      rotationY: 0.9,
      scale: 1,
      tone: 'freijo',
    },
  ];

  const boundaries: TerritoryBoundary[] = [
    {
      id: 'bnd_protecao',
      x: -0.1,
      z: -0.05,
      radius: 1.35,
      style: 'acolhimento',
    },
  ];

  const paths: TerritoryPath[] = [
    {
      id: 'path_initial_stones',
      style: 'pedras',
      points: [
        { x: -2.65, z: -0.45 },
        { x: -2.1, z: -0.15 },
        { x: -1.4, z: -0.05 },
        { x: -0.75, z: 0.02 },
      ],
    },
    {
      id: 'path_initial_sand',
      style: 'areia',
      points: [
        { x: 0.92, z: 1.72 },
        { x: 1.12, z: 2.02 },
        { x: 1.48, z: 2.32 },
        { x: 1.92, z: 2.48 },
      ],
    },
  ];

  return {
    objects,
    boundaries,
    paths,
    standaloneLabels: [],
    reflection: '',
    theme: 'entardecer',
  };
}

export function createEmptySceneData(theme: ThemePreset = 'entardecer'): TerritorySceneData {
  return {
    objects: [],
    boundaries: [],
    paths: [],
    standaloneLabels: [],
    reflection: '',
    theme,
  };
}

export function cloneSceneData(data: TerritorySceneData): TerritorySceneData {
  return {
    objects: data.objects.map((o) => ({ ...o })),
    boundaries: data.boundaries.map((b) => ({ ...b })),
    paths: data.paths.map((p) => ({
      ...p,
      points: p.points.map((pt) => ({ ...pt })),
    })),
    standaloneLabels: data.standaloneLabels.map((l) => ({ ...l })),
    reflection: data.reflection,
    theme: data.theme,
  };
}

export function serializeCompositions(list: SavedComposition[]): string {
  return JSON.stringify(list);
}

export function parseCompositions(raw: string | null): SavedComposition[] {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is SavedComposition =>
        typeof item === 'object' &&
        item !== null &&
        typeof item.id === 'string' &&
        typeof item.name === 'string' &&
        typeof item.savedAt === 'string' &&
        typeof item.data === 'object' &&
        item.data !== null &&
        Array.isArray(item.data.objects),
    );
  } catch {
    return [];
  }
}

export function buildNewPath(points: Array<{ x: number; z: number }>, style: PathStyle): TerritoryPath {
  return {
    id: createId('path'),
    style,
    points: points.map((p) => clampToTray(p.x, p.z)),
  };
}

export function buildNewBoundary(
  x: number,
  z: number,
  style: BoundaryStyle,
  radius = 1.25,
): TerritoryBoundary {
  const clamped = clampToTray(x, z);
  return {
    id: createId('bnd'),
    x: clamped.x,
    z: clamped.z,
    radius: Math.max(0.65, Math.min(2.6, radius)),
    style,
  };
}
