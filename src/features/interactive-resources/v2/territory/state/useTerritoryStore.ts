import { create } from 'zustand';
import type {
  BoundaryStyle,
  CatalogItem,
  PathDrawMode,
  PathStyle,
  SavedComposition,
  ScreenAnchor,
  TerritoryBoundary,
  TerritoryObject,
  TerritoryPath,
  TerritorySceneData,
  TerritoryStandaloneLabel,
  ThemePreset,
  ToolTab,
  WoodTone,
} from '../types/territory';
import {
  applyGentleSnap,
  buildNewBoundary,
  buildNewPath,
  clampToTray,
  cloneSceneData,
  createEmptySceneData,
  createId,
  createInitialSceneData,
  OBJECT_CATALOG,
  parseCompositions,
  serializeCompositions,
} from './territoryLogic';

const STORAGE_KEY_COMPOSITIONS = 'territorio_vinculos_composicoes_v1';
const STORAGE_KEY_ACTIVE = 'territorio_vinculos_ativo_v1';

const MAX_HISTORY = 35;

export type SelectionTarget =
  | { type: 'object'; id: string }
  | { type: 'boundary'; id: string }
  | { type: 'path'; id: string }
  | { type: 'label'; id: string }
  | null;

interface TerritoryStore {
  scene: TerritorySceneData;
  past: TerritorySceneData[];
  future: TerritorySceneData[];

  selection: SelectionTarget;
  groupSelectionIds: string[];
  activeTab: ToolTab;
  pathDrawMode: PathDrawMode;
  activePathPoints: Array<{ x: number; z: number }>;

  dockCollapsed: boolean;
  showLabels: boolean;
  snapEnabled: boolean;
  highContrast: boolean;
  audioEnabled: boolean;
  reflectionOpen: boolean;
  placingLabelMode: boolean;

  screenAnchors: ScreenAnchor[];
  savedCompositions: SavedComposition[];
  statusMessage: string;
  exportTrigger: number;
  resetCameraTrigger: number;

  // Actions
  setActiveTab: (tab: ToolTab) => void;
  setDockCollapsed: (collapsed: boolean) => void;
  setShowLabels: (show: boolean) => void;
  setSnapEnabled: (enabled: boolean) => void;
  setHighContrast: (enabled: boolean) => void;
  setAudioEnabled: (enabled: boolean) => void;
  setReflectionOpen: (open: boolean) => void;
  setPlacingLabelMode: (active: boolean) => void;
  setScreenAnchors: (anchors: ScreenAnchor[]) => void;
  setStatusMessage: (msg: string) => void;

  setSelection: (target: SelectionTarget) => void;
  toggleGroupObject: (id: string) => void;
  clearGroupSelection: () => void;

  // History helpers
  commitSnapshot: () => void;
  undo: () => void;
  redo: () => void;

  // Scene mutations
  addObject: (item: CatalogItem, x?: number, z?: number) => TerritoryObject;
  updateObjectPosition: (id: string, x: number, z: number, snap?: boolean) => void;
  moveGroupDelta: (ids: string[], dx: number, dz: number) => void;
  updateObjectProps: (
    id: string,
    patch: Partial<Pick<TerritoryObject, 'rotationY' | 'scale' | 'tone' | 'label' | 'groupId'>>,
    recordHistory?: boolean,
  ) => void;
  removeObject: (id: string) => void;

  addBoundary: (style: BoundaryStyle, x?: number, z?: number) => TerritoryBoundary;
  updateBoundary: (
    id: string,
    patch: Partial<Pick<TerritoryBoundary, 'x' | 'z' | 'radius' | 'style' | 'label'>>,
    recordHistory?: boolean,
  ) => void;
  removeBoundary: (id: string) => void;

  setPathDrawMode: (mode: PathDrawMode) => void;
  setActivePathPoints: (pts: Array<{ x: number; z: number }>) => void;
  finishDrawingPath: (points: Array<{ x: number; z: number }>, style: PathStyle) => void;
  connectSelectedObjects: (idA: string, idB: string, style: PathStyle) => void;
  removePath: (id: string) => void;

  addStandaloneLabel: (text: string, x?: number, z?: number) => TerritoryStandaloneLabel;
  updateStandaloneLabel: (id: string, patch: Partial<TerritoryStandaloneLabel>) => void;
  removeStandaloneLabel: (id: string) => void;

  setReflection: (text: string) => void;
  setTheme: (theme: ThemePreset) => void;
  clearTable: () => void;
  restorePresetTable: () => void;

  saveComposition: (name: string) => SavedComposition;
  loadComposition: (id: string) => void;
  deleteComposition: (id: string) => void;

  triggerExportImage: () => void;
  triggerResetCamera: () => void;
}

function loadInitialActiveScene(): TerritorySceneData {
  if (typeof window === 'undefined') return createInitialSceneData();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY_ACTIVE);
    if (raw) {
      const parsed = JSON.parse(raw) as TerritorySceneData;
      if (parsed && Array.isArray(parsed.objects) && Array.isArray(parsed.boundaries)) {
        return parsed;
      }
    }
  } catch {
    // ignore storage errors
  }
  return createInitialSceneData();
}

function loadSavedCompositions(): SavedComposition[] {
  if (typeof window === 'undefined') return [];
  try {
    const existing = parseCompositions(window.localStorage.getItem(STORAGE_KEY_COMPOSITIONS));
    if (existing.length > 0) return existing;
    const starter: SavedComposition = {
      id: 'comp_preset_sereno',
      name: 'Território inicial (exemplo)',
      savedAt: new Date().toISOString(),
      data: createInitialSceneData(),
    };
    window.localStorage.setItem(STORAGE_KEY_COMPOSITIONS, serializeCompositions([starter]));
    return [starter];
  } catch {
    return [];
  }
}

function persistActive(scene: TerritorySceneData) {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY_ACTIVE, JSON.stringify(scene));
  } catch {
    // ignore quota errors
  }
}

function persistSaved(list: SavedComposition[]) {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY_COMPOSITIONS, serializeCompositions(list));
  } catch {
    // ignore quota errors
  }
}

export const useTerritoryStore = create<TerritoryStore>((set, get) => ({
  scene: loadInitialActiveScene(),
  past: [],
  future: [],

  selection: null,
  groupSelectionIds: [],
  activeTab: 'personagens',
  pathDrawMode: 'none',
  activePathPoints: [],

  dockCollapsed: false,
  showLabels: true,
  snapEnabled: true,
  highContrast: false,
  audioEnabled: false,
  reflectionOpen: false,
  placingLabelMode: false,

  screenAnchors: [],
  savedCompositions: loadSavedCompositions(),
  statusMessage: '',
  exportTrigger: 0,
  resetCameraTrigger: 0,

  setActiveTab: (tab) =>
    set((state) => ({
      activeTab: tab,
      dockCollapsed: false,
      pathDrawMode: tab === 'caminhos' ? state.pathDrawMode : 'none',
      placingLabelMode: tab === 'etiquetas' ? state.placingLabelMode : false,
    })),

  setDockCollapsed: (dockCollapsed) => set({ dockCollapsed }),
  setShowLabels: (showLabels) => set({ showLabels }),
  setSnapEnabled: (snapEnabled) => set({ snapEnabled }),
  setHighContrast: (highContrast) => set({ highContrast }),
  setAudioEnabled: (audioEnabled) => set({ audioEnabled }),
  setReflectionOpen: (reflectionOpen) => set({ reflectionOpen }),
  setPlacingLabelMode: (placingLabelMode) => set({ placingLabelMode, pathDrawMode: 'none' }),
  setScreenAnchors: (screenAnchors) => set({ screenAnchors }),
  setStatusMessage: (statusMessage) => set({ statusMessage }),

  setSelection: (selection) => set({ selection }),

  toggleGroupObject: (id) =>
    set((state) => {
      const exists = state.groupSelectionIds.includes(id);
      const next = exists
        ? state.groupSelectionIds.filter((x) => x !== id)
        : [...state.groupSelectionIds, id];
      return {
        groupSelectionIds: next,
        selection: { type: 'object', id },
      };
    }),

  clearGroupSelection: () => set({ groupSelectionIds: [] }),

  commitSnapshot: () =>
    set((state) => {
      const snap = cloneSceneData(state.scene);
      const past = [...state.past, snap].slice(-MAX_HISTORY);
      return { past, future: [] };
    }),

  undo: () =>
    set((state) => {
      if (state.past.length === 0) return state;
      const previous = state.past[state.past.length - 1];
      const nextPast = state.past.slice(0, -1);
      const nextFuture = [cloneSceneData(state.scene), ...state.future].slice(0, MAX_HISTORY);
      persistActive(previous);
      return {
        scene: previous,
        past: nextPast,
        future: nextFuture,
        selection: null,
        groupSelectionIds: [],
        statusMessage: 'Ação desfeita',
      };
    }),

  redo: () =>
    set((state) => {
      if (state.future.length === 0) return state;
      const next = state.future[0];
      const nextFuture = state.future.slice(1);
      const nextPast = [...state.past, cloneSceneData(state.scene)].slice(-MAX_HISTORY);
      persistActive(next);
      return {
        scene: next,
        past: nextPast,
        future: nextFuture,
        selection: null,
        groupSelectionIds: [],
        statusMessage: 'Ação refeita',
      };
    }),

  addObject: (item, x, z) => {
    const state = get();
    const count = state.scene.objects.length;
    const angle = (count * 1.15) % (Math.PI * 2);
    const radius = 0.45 + (count % 4) * 0.32;
    const rawX = x ?? Math.cos(angle) * radius;
    const rawZ = z ?? Math.sin(angle) * radius * 0.7;
    const pos = clampToTray(rawX, rawZ);

    const newObj: TerritoryObject = {
      id: createId('obj'),
      kind: item.kind,
      category: item.category,
      name: item.label,
      x: pos.x,
      z: pos.z,
      rotationY: 0,
      scale: item.defaultScale,
      tone: item.defaultTone,
    };

    const snapshot = cloneSceneData(state.scene);
    const nextScene: TerritorySceneData = {
      ...state.scene,
      objects: [...state.scene.objects, newObj],
    };
    persistActive(nextScene);

    set({
      scene: nextScene,
      past: [...state.past, snapshot].slice(-MAX_HISTORY),
      future: [],
      selection: { type: 'object', id: newObj.id },
      pathDrawMode: 'none',
      placingLabelMode: false,
      statusMessage: `${item.label} adicionado ao território`,
    });

    return newObj;
  },

  updateObjectPosition: (id, x, z, snap = false) =>
    set((state) => {
      const pos = snap
        ? applyGentleSnap(x, z, state.scene.boundaries, state.snapEnabled)
        : clampToTray(x, z);
      const nextObjects = state.scene.objects.map((o) =>
        o.id === id ? { ...o, x: pos.x, z: pos.z } : o,
      );
      const nextScene = { ...state.scene, objects: nextObjects };
      persistActive(nextScene);
      return { scene: nextScene };
    }),

  moveGroupDelta: (ids, dx, dz) =>
    set((state) => {
      const idSet = new Set(ids);
      const nextObjects = state.scene.objects.map((o) => {
        if (!idSet.has(o.id)) return o;
        const pos = clampToTray(o.x + dx, o.z + dz);
        return { ...o, x: pos.x, z: pos.z };
      });
      const nextScene = { ...state.scene, objects: nextObjects };
      persistActive(nextScene);
      return { scene: nextScene };
    }),

  updateObjectProps: (id, patch, recordHistory = true) =>
    set((state) => {
      const past = recordHistory
        ? [...state.past, cloneSceneData(state.scene)].slice(-MAX_HISTORY)
        : state.past;
      const nextObjects = state.scene.objects.map((o) => (o.id === id ? { ...o, ...patch } : o));
      const nextScene = { ...state.scene, objects: nextObjects };
      persistActive(nextScene);
      return {
        scene: nextScene,
        past,
        future: recordHistory ? [] : state.future,
      };
    }),

  removeObject: (id) =>
    set((state) => {
      const snapshot = cloneSceneData(state.scene);
      const nextScene: TerritorySceneData = {
        ...state.scene,
        objects: state.scene.objects.filter((o) => o.id !== id),
      };
      persistActive(nextScene);
      return {
        scene: nextScene,
        past: [...state.past, snapshot].slice(-MAX_HISTORY),
        future: [],
        selection: state.selection?.id === id ? null : state.selection,
        groupSelectionIds: state.groupSelectionIds.filter((g) => g !== id),
        statusMessage: 'Peça removida',
      };
    }),

  addBoundary: (style, x = 0, z = 0) => {
    const state = get();
    const offset = state.scene.boundaries.length * 0.35;
    const boundary = buildNewBoundary(x + offset, z - offset * 0.4, style, 1.3);
    const snapshot = cloneSceneData(state.scene);
    const nextScene = {
      ...state.scene,
      boundaries: [...state.scene.boundaries, boundary],
    };
    persistActive(nextScene);
    set({
      scene: nextScene,
      past: [...state.past, snapshot].slice(-MAX_HISTORY),
      future: [],
      selection: { type: 'boundary', id: boundary.id },
      pathDrawMode: 'none',
      statusMessage: 'Círculo de limite adicionado',
    });
    return boundary;
  },

  updateBoundary: (id, patch, recordHistory = false) =>
    set((state) => {
      const past = recordHistory
        ? [...state.past, cloneSceneData(state.scene)].slice(-MAX_HISTORY)
        : state.past;
      const nextBoundaries = state.scene.boundaries.map((b) => {
        if (b.id !== id) return b;
        const pos =
          patch.x !== undefined && patch.z !== undefined
            ? clampToTray(patch.x, patch.z)
            : { x: b.x, z: b.z };
        const radius =
          patch.radius !== undefined ? Math.max(0.65, Math.min(2.6, patch.radius)) : b.radius;
        return { ...b, ...patch, x: pos.x, z: pos.z, radius };
      });
      const nextScene = { ...state.scene, boundaries: nextBoundaries };
      persistActive(nextScene);
      return {
        scene: nextScene,
        past,
        future: recordHistory ? [] : state.future,
      };
    }),

  removeBoundary: (id) =>
    set((state) => {
      const snapshot = cloneSceneData(state.scene);
      const nextScene = {
        ...state.scene,
        boundaries: state.scene.boundaries.filter((b) => b.id !== id),
      };
      persistActive(nextScene);
      return {
        scene: nextScene,
        past: [...state.past, snapshot].slice(-MAX_HISTORY),
        future: [],
        selection: state.selection?.id === id ? null : state.selection,
        statusMessage: 'Limite removido',
      };
    }),

  setPathDrawMode: (pathDrawMode) =>
    set({
      pathDrawMode,
      placingLabelMode: false,
      activePathPoints: [],
    }),

  setActivePathPoints: (activePathPoints) => set({ activePathPoints }),

  finishDrawingPath: (points, style) => {
    if (points.length < 2) {
      set({ activePathPoints: [] });
      return;
    }
    const state = get();
    const newPath = buildNewPath(points, style);
    const snapshot = cloneSceneData(state.scene);
    const nextScene = {
      ...state.scene,
      paths: [...state.scene.paths, newPath],
    };
    persistActive(nextScene);
    set({
      scene: nextScene,
      past: [...state.past, snapshot].slice(-MAX_HISTORY),
      future: [],
      activePathPoints: [],
      selection: { type: 'path', id: newPath.id },
      statusMessage: 'Caminho traçado na areia',
    });
  },

  connectSelectedObjects: (idA, idB, style) => {
    const state = get();
    const objA = state.scene.objects.find((o) => o.id === idA);
    const objB = state.scene.objects.find((o) => o.id === idB);
    if (!objA || !objB || idA === idB) return;
    const midX = (objA.x + objB.x) / 2;
    const midZ = (objA.z + objB.z) / 2 + 0.18;
    const newPath: TerritoryPath = buildNewPath(
      [
        { x: objA.x, z: objA.z },
        { x: midX, z: midZ },
        { x: objB.x, z: objB.z },
      ],
      style,
    );
    const snapshot = cloneSceneData(state.scene);
    const nextScene = {
      ...state.scene,
      paths: [...state.scene.paths, newPath],
    };
    persistActive(nextScene);
    set({
      scene: nextScene,
      past: [...state.past, snapshot].slice(-MAX_HISTORY),
      future: [],
      selection: { type: 'path', id: newPath.id },
      statusMessage: 'Conexão criada entre os elementos',
    });
  },

  removePath: (id) =>
    set((state) => {
      const snapshot = cloneSceneData(state.scene);
      const nextScene = {
        ...state.scene,
        paths: state.scene.paths.filter((p) => p.id !== id),
      };
      persistActive(nextScene);
      return {
        scene: nextScene,
        past: [...state.past, snapshot].slice(-MAX_HISTORY),
        future: [],
        selection: state.selection?.id === id ? null : state.selection,
        statusMessage: 'Caminho removido',
      };
    }),

  addStandaloneLabel: (text, x = 0, z = 0) => {
    const state = get();
    const pos = clampToTray(x, z);
    const newLabel: TerritoryStandaloneLabel = {
      id: createId('lbl'),
      x: pos.x,
      z: pos.z,
      text: text.trim() || 'etiqueta',
    };
    const snapshot = cloneSceneData(state.scene);
    const nextScene = {
      ...state.scene,
      standaloneLabels: [...state.scene.standaloneLabels, newLabel],
    };
    persistActive(nextScene);
    set({
      scene: nextScene,
      past: [...state.past, snapshot].slice(-MAX_HISTORY),
      future: [],
      selection: { type: 'label', id: newLabel.id },
      placingLabelMode: false,
      statusMessage: `Etiqueta "${newLabel.text}" adicionada`,
    });
    return newLabel;
  },

  updateStandaloneLabel: (id, patch) =>
    set((state) => {
      const nextLabels = state.scene.standaloneLabels.map((l) =>
        l.id === id ? { ...l, ...patch } : l,
      );
      const nextScene = { ...state.scene, standaloneLabels: nextLabels };
      persistActive(nextScene);
      return { scene: nextScene };
    }),

  removeStandaloneLabel: (id) =>
    set((state) => {
      const snapshot = cloneSceneData(state.scene);
      const nextScene = {
        ...state.scene,
        standaloneLabels: state.scene.standaloneLabels.filter((l) => l.id !== id),
      };
      persistActive(nextScene);
      return {
        scene: nextScene,
        past: [...state.past, snapshot].slice(-MAX_HISTORY),
        future: [],
        selection: state.selection?.id === id ? null : state.selection,
        statusMessage: 'Etiqueta removida',
      };
    }),

  setReflection: (reflection) =>
    set((state) => {
      const nextScene = { ...state.scene, reflection };
      persistActive(nextScene);
      return { scene: nextScene };
    }),

  setTheme: (theme) =>
    set((state) => {
      const nextScene = { ...state.scene, theme };
      persistActive(nextScene);
      return { scene: nextScene };
    }),

  clearTable: () =>
    set((state) => {
      const snapshot = cloneSceneData(state.scene);
      const empty = createEmptySceneData(state.scene.theme);
      persistActive(empty);
      return {
        scene: empty,
        past: [...state.past, snapshot].slice(-MAX_HISTORY),
        future: [],
        selection: null,
        groupSelectionIds: [],
        pathDrawMode: 'none',
        statusMessage: 'Mesa limpa e pronta para nova composição',
      };
    }),

  restorePresetTable: () =>
    set((state) => {
      const snapshot = cloneSceneData(state.scene);
      const preset = createInitialSceneData();
      preset.theme = state.scene.theme;
      persistActive(preset);
      return {
        scene: preset,
        past: [...state.past, snapshot].slice(-MAX_HISTORY),
        future: [],
        selection: null,
        groupSelectionIds: [],
        statusMessage: 'Cenário contemplativo restaurado',
      };
    }),

  saveComposition: (name) => {
    const state = get();
    const trimmed = name.trim() || `Composição ${state.savedCompositions.length + 1}`;
    const entry: SavedComposition = {
      id: createId('comp'),
      name: trimmed,
      savedAt: new Date().toISOString(),
      data: cloneSceneData(state.scene),
    };
    const nextList = [entry, ...state.savedCompositions];
    persistSaved(nextList);
    set({
      savedCompositions: nextList,
      statusMessage: `Composição "${trimmed}" salva`,
    });
    return entry;
  },

  loadComposition: (id) =>
    set((state) => {
      const found = state.savedCompositions.find((c) => c.id === id);
      if (!found) return state;
      const snapshot = cloneSceneData(state.scene);
      const restored = cloneSceneData(found.data);
      persistActive(restored);
      return {
        scene: restored,
        past: [...state.past, snapshot].slice(-MAX_HISTORY),
        future: [],
        selection: null,
        groupSelectionIds: [],
        statusMessage: `Composição "${found.name}" carregada`,
      };
    }),

  deleteComposition: (id) =>
    set((state) => {
      const nextList = state.savedCompositions.filter((c) => c.id !== id);
      persistSaved(nextList);
      return {
        savedCompositions: nextList,
        statusMessage: 'Composição excluída',
      };
    }),

  triggerExportImage: () => set((state) => ({ exportTrigger: state.exportTrigger + 1 })),
  triggerResetCamera: () => set((state) => ({ resetCameraTrigger: state.resetCameraTrigger + 1 })),
}));

export function getCatalogItem(kind: TerritoryObject['kind']): CatalogItem {
  return OBJECT_CATALOG.find((item) => item.kind === kind) ?? OBJECT_CATALOG[0];
}

export function getToneName(tone: WoodTone): string {
  return tone;
}
