import { execFileSync } from "node:child_process";
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { pathToFileURL } from "node:url";
import { expect, it } from "vitest";

it("Nikkersの更新で複数ソースの推奨ファイルを上書きしない", () => {
  const root = mkdtempSync(join(tmpdir(), "nikke-growth-"));
  try {
    const script = join(root, "scripts", "update-nikkers-growth.mjs");
    const dataDir = join(root, "src", "data");
    const curated = join(dataDir, "growthRecommendations.ts");
    mkdirSync(dirname(script));
    mkdirSync(dataDir, { recursive: true });
    copyFileSync("scripts/update-nikkers-growth.mjs", script);
    const existing = readFileSync("src/data/growthRecommendations.ts", "utf8");
    writeFileSync(curated, existing, "utf8");
    const mock = { success: true, data: [{ resource_id: 191, skill1_target: 10, skill2_target: 7, burst_target: 10 }] };
    execFileSync(process.execPath, ["--input-type=module", "-e",
      `globalThis.fetch = async () => ({ ok: true, json: async () => (${JSON.stringify(mock)}) }); await import(${JSON.stringify(pathToFileURL(script).href)});`,
    ]);

    expect(readFileSync(curated, "utf8")).toBe(existing);
    expect(readFileSync(join(dataDir, "nikkersSkillTargets.ts"), "utf8")).toContain("191: [10,7,10]");
  } finally {
    const temporaryPath = realpathSync(root);
    if (dirname(temporaryPath) === realpathSync(tmpdir())) rmSync(temporaryPath, { recursive: true, force: true });
  }
});
