import { readFileSync } from "node:fs";
import { join } from "node:path";

const root = process.cwd();

const readSource = (path: string) => readFileSync(join(root, path), "utf8");

describe("universal resource shell boundary", () => {
  it("keeps the catalog separate from the protected common experience shell", () => {
    const source = readSource("src/components/ResourcesSection.jsx");

    expect(source).toContain("/v2/ResourceCatalog");
    expect(source).not.toContain("apps/");
    expect(source).not.toContain("ResourceModalShell");
  });
});
