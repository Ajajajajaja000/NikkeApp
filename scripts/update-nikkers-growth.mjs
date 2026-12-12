import { writeFile } from "node:fs/promises";

const endpoint = "https://nikkers.cc/nikkes?limit=500&include_sr=true";
const response = await fetch(endpoint, { headers: { Accept: "application/json" } });
if (!response.ok) throw new Error(`Nikkers API: HTTP ${response.status}`);
const payload = await response.json();
if (!payload.success || !Array.isArray(payload.data)) throw new Error("Nikkers APIの形式が変わりました。");

const targets = Object.fromEntries(payload.data
  .filter((item) => Number.isInteger(item?.resource_id) && item.resource_id > 0
    && [item.skill1_target, item.skill2_target, item.burst_target].every((level) => Number.isInteger(level) && level > 0))
  .map((item) => [item.resource_id, [item.skill1_target, item.skill2_target, item.burst_target]]));
const count = Object.keys(targets).length;
if (count === 0) throw new Error("Nikkers APIから有効な推奨スキル値を取得できなかったため、更新しませんでした。");

const checked = new Date().toISOString().slice(0, 10);
const entries = Object.entries(targets).map(([id, skills]) => `  ${id}: ${JSON.stringify(skills)},`).join("\n");
const output = `// pnpm run data:update-growth で更新するNikkers単一ソースのスナップショット。
export const nikkersChecked = "${checked}";
export const nikkersCheckedOverrides: Partial<Record<number, string>> = {};

export const nikkersSkillTargets: Record<number, [number, number, number]> = {
${entries}
};
`;
await writeFile(new URL("../src/data/nikkersSkillTargets.ts", import.meta.url), output, "utf8");
console.log(`${count}体の推奨スキル値を1リクエストで更新しました。`);
