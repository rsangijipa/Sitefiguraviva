/** @jest-environment node */
import {
  applyGentleSnap,
  buildNewBoundary,
  buildNewPath,
  clampToTray,
  cloneSceneData,
  createEmptySceneData,
  createInitialSceneData,
  distanceBetween,
  isPointInRiver,
  parseCompositions,
  sandHeightAt,
  serializeCompositions,
  TRAY_HALF_D,
  TRAY_HALF_W,
  TRAY_MARGIN,
} from './territoryLogic';

it('clampToTray keeps coordinates strictly inside wooden frame margin', () => {
  const maxX = TRAY_HALF_W - TRAY_MARGIN;
  const maxZ = TRAY_HALF_D - TRAY_MARGIN;

  const far = clampToTray(12.5, -9.8);
  expect(far.x).toBe(Number(maxX.toFixed(3)));
  expect(far.z).toBe(Number((-maxZ).toFixed(3)));

  const inside = clampToTray(1.2346, -0.8766);
  expect(inside.x).toBe(1.235);
  expect(inside.z).toBe(-0.877);
});

it('applyGentleSnap snaps softly to boundary center or perimeter ring when enabled', () => {
  const boundary = buildNewBoundary(1.0, 0.5, 'protecao', 1.2);

  // Near center -> snaps to center
  const nearCenter = applyGentleSnap(1.05, 0.54, [boundary], true);
  expect(nearCenter.x).toBe(1.0);
  expect(nearCenter.z).toBe(0.5);

  // Near perimeter ring (distance 1.25 vs radius 1.2) -> snaps onto ring
  const nearRing = applyGentleSnap(2.25, 0.5, [boundary], true);
  expect(Math.abs(distanceBetween(nearRing, boundary) - 1.2) < 0.01).toBeTruthy();

  // Disabled snap leaves coordinate unadjusted (still clamped)
  const noSnap = applyGentleSnap(1.05, 0.54, [boundary], false);
  expect(noSnap.x).toBe(1.05);
  expect(noSnap.z).toBe(0.54);
});

it('sandHeightAt reflects river dip and gentle mound elevation', () => {
  // River runs through x=0.95 around z~1.24
  const riverY = sandHeightAt(0.95, 1.24);
  const moundY = sandHeightAt(-1.15, -0.95);
  expect(riverY).toBeLessThan(0);
  expect(moundY).toBeGreaterThan(0.04);
  expect(isPointInRiver(0.95, 1.24)).toBe(true);
  expect(isPointInRiver(-1.15, -0.95)).toBe(false);
});

it('initial preset scene includes diverse symbolic elements and paths', () => {
  const initial = createInitialSceneData();
  expect(initial.objects.length >= 10).toBeTruthy();
  expect(initial.boundaries.length >= 1).toBeTruthy();
  expect(initial.paths.length >= 2).toBeTruthy();
  expect(initial.theme).toBe('entardecer');
  expect(initial.objects.some((o) => o.label === 'eu')).toBeTruthy();
  expect(initial.objects.some((o) => o.label === 'família')).toBeTruthy();
});

it('cloneSceneData produces independent deep copy', () => {
  const original = createInitialSceneData();
  const copy = cloneSceneData(original);
  copy.objects[0].x = 3.5;
  copy.paths[0].points[0].x = 0;

  expect(original.objects[0].x).not.toBe(3.5);
  expect(original.paths[0].points[0].x).not.toBe(0);
});

it('serializeCompositions and parseCompositions round-trip safely', () => {
  const empty = createEmptySceneData('manha');
  const saved = [
    {
      id: 'comp_1',
      name: 'Sessão inicial',
      savedAt: '2026-11-17T10:00:00.000Z',
      data: empty,
    },
  ];
  const raw = serializeCompositions(saved);
  const restored = parseCompositions(raw);
  expect(restored.length).toBe(1);
  expect(restored[0].name).toBe('Sessão inicial');
  expect(restored[0].data.theme).toBe('manha');

  expect(parseCompositions('not-json')).toEqual([]);
  expect(parseCompositions('{"not":"array"}')).toEqual([]);
});

it('buildNewPath clamps all points within tray bounds', () => {
  const path = buildNewPath(
    [
      { x: -10, z: 0 },
      { x: 0, z: 10 },
    ],
    'pedras',
  );
  expect(path.style).toBe('pedras');
  expect(path.points.length).toBe(2);
  expect(path.points[0].x >= -(TRAY_HALF_W - TRAY_MARGIN)).toBeTruthy();
  expect(path.points[1].z <= TRAY_HALF_D - TRAY_MARGIN).toBeTruthy();
});
