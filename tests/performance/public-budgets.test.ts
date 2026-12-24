import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "@jest/globals";

const root = process.cwd();
const file = (relativePath: string) => path.join(root, relativePath);
const read = (relativePath: string) =>
  fs.readFileSync(file(relativePath), "utf8");

describe("public performance budgets", () => {
  it("keeps each institutional hero below 300 KB", () => {
    for (const name of [
      "biblioteca",
      "blog",
      "estante",
      "formacoes",
      "fundadora",
      "galeria",
      "instituto",
      "recursos",
    ]) {
      expect(
        fs.statSync(file(`public/assets/fv/heroes/${name}.webp`)).size,
      ).toBeLessThan(300 * 1024);
    }
  });

  it("keeps lightweight fallback artwork inside fixed byte limits", () => {
    expect(
      fs.statSync(file("public/assets/fv/hero-tree-lite.svg")).size,
    ).toBeLessThan(80 * 1024);
    expect(
      fs.statSync(file("public/assets/fv/placeholders/gallery.webp")).size,
    ).toBeLessThan(100 * 1024);
  });

  it("keeps the detailed tree out of the homepage module graph", () => {
    expect(read("src/app/page.tsx")).not.toContain("RainbowTree");
    expect(read("src/components/HomeClient.tsx")).not.toContain("RainbowTree");
    expect(read("src/app/page.tsx")).not.toContain("hero-tree-scene");
    expect(read("src/components/HomeClient.tsx")).not.toContain(
      "hero-tree-scene",
    );
    expect(read("src/components/sections/HeroSection.tsx")).not.toContain(
      "hero-tree-scene",
    );
    expect(read("src/components/sections/HeroSection.tsx")).toContain(
      'dynamic(() => import("../visual/HeroTree3D"))',
    );
  });

  it("keeps the homepage tree poster as the static fallback", () => {
    const tree = read("src/components/visual/HeroTree3D.tsx");
    expect(tree).toContain("/assets/fv/hero-tree-poster.webp");
    expect(tree).toContain("shouldMountHeroTree");
    expect(
      fs.statSync(file("public/assets/fv/hero-tree-poster.webp")).size,
    ).toBeGreaterThan(0);
  });

  it("does not eagerly preload ambient audio", () => {
    expect(read("src/components/ui/FloatingControls.tsx")).toContain(
      'preload="none"',
    );
  });

  it("keeps private providers out of the global application shell", () => {
    const providers = read("src/app/providers.tsx");
    const rootLayout = read("src/app/layout.tsx");

    expect(providers).not.toContain("AuthProvider");
    expect(providers).not.toContain("GamificationProvider");
    expect(providers).not.toContain("AudioProvider");
    expect(rootLayout).not.toContain("PushNotificationManager");
    expect(rootLayout).not.toContain("FloatingAudioPlayer");
  });

  it("renders the homepage hero without a client data dependency", () => {
    const hero = read("src/components/sections/HeroSection.tsx");

    expect(hero).not.toContain('"use client"');
    expect(hero).not.toContain("useInstituteSettings");
    expect(hero).not.toContain("framer-motion");
  });

  it("keeps public chrome independent from remote settings bundles", () => {
    for (const relativePath of [
      "src/components/Footer.tsx",
      "src/components/ui/FloatingControls.tsx",
      "src/components/system/GoogleAnalytics.tsx",
    ]) {
      const source = read(relativePath);
      expect(source).not.toContain("useSiteSettings");
      expect(source).not.toContain("useInstituteSettings");
      expect(source).not.toContain("useConfigSettings");
    }
  });
});
