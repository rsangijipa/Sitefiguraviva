export type HeroTreeEnvironment = {
  reducedMotion: boolean;
  saveData: boolean;
  narrowViewport: boolean;
  webgl: boolean;
};

export function shouldMountHeroTree(environment: HeroTreeEnvironment): boolean {
  return (
    environment.webgl &&
    !environment.reducedMotion &&
    !environment.saveData &&
    !environment.narrowViewport
  );
}

export function readHeroTreeEnvironment(
  view: Pick<Window, "matchMedia"> & {
    navigator: Navigator & { connection?: { saveData?: boolean } };
  },
  canvas?: HTMLCanvasElement | null,
): HeroTreeEnvironment {
  const connection = view.navigator.connection;
  let webgl = false;
  if (canvas) {
    webgl = Boolean(canvas.getContext("webgl2") || canvas.getContext("webgl"));
  }

  return {
    reducedMotion: view.matchMedia("(prefers-reduced-motion: reduce)").matches,
    saveData: Boolean(connection?.saveData),
    narrowViewport: view.matchMedia("(max-width: 768px)").matches,
    webgl,
  };
}
