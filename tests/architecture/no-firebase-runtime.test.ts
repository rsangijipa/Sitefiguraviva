import { execFileSync } from "node:child_process";
import path from "node:path";
import { describe, expect, it } from "@jest/globals";

type AuditResult = { violations: string[] };

function runNoFirebaseAudit(): AuditResult {
  const root = process.cwd();
  const output = execFileSync(
    process.execPath,
    [
      "--input-type=module",
      "--eval",
      'import { runNoFirebaseAudit } from "./scripts/check-no-firebase.mjs"; console.log(JSON.stringify(runNoFirebaseAudit()));',
    ],
    { cwd: root, encoding: "utf8" },
  );

  return JSON.parse(output) as AuditResult;
}

describe("Firebase runtime architecture", () => {
  it("keeps src free of Firebase runtime imports and configuration", () => {
    const result = runNoFirebaseAudit();
    const runtime = result.violations.filter((entry) =>
      entry.startsWith("src/"),
    );

    expect(runtime).toEqual([]);
    expect(result.violations).toEqual(
      expect.arrayContaining([expect.stringContaining("package.json")]),
    );
  });
});
