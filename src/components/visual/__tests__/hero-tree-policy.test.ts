import { shouldMountHeroTree } from "../hero-tree-policy";

describe("shouldMountHeroTree", () => {
  const allowed = {
    reducedMotion: false,
    saveData: false,
    narrowViewport: false,
    webgl: true,
  };

  it("mounts the scene only on a capable desktop viewport", () => {
    expect(shouldMountHeroTree(allowed)).toBe(true);
  });

  it.each([
    ["reduced motion", { reducedMotion: true }],
    ["save data", { saveData: true }],
    ["narrow viewport", { narrowViewport: true }],
    ["missing webgl", { webgl: false }],
  ])("keeps the poster when %s", (_label, override) => {
    expect(shouldMountHeroTree({ ...allowed, ...override })).toBe(false);
  });
});
