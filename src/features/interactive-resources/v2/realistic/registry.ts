import type { EngineOptions } from './core/engine';
import type { RealisticId, SceneBuilder } from './types';

/** Cenas realistas (Casa da Árvore e Caixa de Areia): carregada sob demanda, em pacote próprio. */
export const REALISTIC_SCENES: Record<RealisticId, { load: () => Promise<SceneBuilder>; engine: Omit<EngineOptions, 'quality'> }> = {
  arvore: {
    load: () => import('./scenes/casaArvore').then((m) => m.buildCasaArvore),
    engine: { fov: 50, near: 0.1, far: 1200, exposure: 1, bloom: { strength: 0.5, radius: 0.7, threshold: 0.88 }, ao: { radius: 0.9, intensity: 0.85 } },
  },
  santuario: {
    load: () => import('./scenes/santuario').then((m) => m.buildSantuario),
    engine: { fov: 42, near: 0.02, far: 900, exposure: 1, bloom: { strength: 0.42, radius: 0.62, threshold: 0.92 }, ao: { radius: 0.32, intensity: 0.9 } },
  },
  areia: {
    load: () => import('./scenes/caixaAreia').then((m) => m.buildCaixaAreia),
    engine: { fov: 38, near: 0.01, far: 300, exposure: 1, bloom: { strength: 0.32, radius: 0.55, threshold: 0.94 }, ao: { radius: 0.06, intensity: 1 } },
  },
};
