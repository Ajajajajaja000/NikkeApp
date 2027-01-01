import { nikkersChecked, nikkersCheckedOverrides, nikkersSkillTargets } from "./nikkersSkillTargets";
import { dorothyGoddessSources } from "./sources";

export interface GrowthRecommendation {
  skills: [number, number, number];
  checked: string;
  sources: Array<{ label: string; url: string }>;
  agreement: "複数ソース一致" | "単一ソース参考";
  note?: string;
}

const checked = "2026-11-04";
const nikkersSource = { label: "Nikkers API", url: "https://nikkers.cc/api" };
const prydwenSource = { label: "Prydwen Character Builds", url: "https://www.prydwen.gg/nikke/builds" };
const nikkeGgSource = { label: "NIKKE.GG Skill Priority", url: "https://nikke.gg/skill-priority-guide/" };
const goddeathNikkeGgSource = { label: "NIKKE.GG Scarlet: Goddeath Early Analysis", url: "https://nikke.gg/scarlet-goddeath-early-analysis/" };
const goddeathTlndSource = { label: "TL&D 紅蓮：神殺ガイド", url: "https://tlnd.cc/blog/ja/nikke/scarlet-goddeath" };

// 2つ以上の公開攻略で同じ最終目標を確認できたキャラだけを優先採用する。
// 攻略元で段階目標が異なる場合は、同じ値が複数回現れた方を採用し、差異を注記する。
const consensusTargets: Record<number, Omit<GrowthRecommendation, "checked"> & { checked?: string }> = {
  16: { skills: [10,10,10], agreement: "複数ソース一致", sources: [nikkersSource, prydwenSource] },
  17: { skills: [10,10,10], agreement: "複数ソース一致", sources: [nikkersSource, nikkeGgSource], note: "Prydwenはバースト7を実用到達点として掲載しています。" },
  19: { skills: [10,10,10], agreement: "複数ソース一致", sources: [nikkersSource, prydwenSource] },
  183: { skills: [7,10,10], agreement: "複数ソース一致", sources: [nikkersSource, prydwenSource] },
  191: { skills: [10,4,10], agreement: "複数ソース一致", sources: [prydwenSource, nikkeGgSource], note: "Nikkersの値はスキル2を7とするため、2ソースで一致した4を採用しています。" },
  330: { skills: [10,10,10], agreement: "複数ソース一致", sources: [nikkersSource, prydwenSource] },
  451: { skills: [10,4,4], agreement: "複数ソース一致", sources: [nikkersSource, prydwenSource] },
  470: { skills: [10,10,10], agreement: "複数ソース一致", sources: [nikkersSource, prydwenSource] },
  601: { skills: [7,7,7], agreement: "複数ソース一致", sources: [nikkersSource, prydwenSource] },
  472: { skills: [10,10,10], checked: "2026-11-05", agreement: "複数ソース一致", sources: [goddeathNikkeGgSource, goddeathTlndSource], note: "実装直後の確認値です。バースト、スキル1、スキル2の順で育成し、最終目標は10/10/10です。" },
  474: {
    skills: [10, 10, 10], checked: "2027-01-01", agreement: "複数ソース一致",
    sources: [dorothyGoddessSources.tlnd, dorothyGoddessSources.nikkeGg],
    note: "実装直後の目安です。味方の火力を伸ばすスキル1とバーストを先に上げ、次に回復と遮蔽物の復旧を担うスキル2を育てます。",
  },
};

export function growthRecommendation(resourceId: number | undefined): GrowthRecommendation | undefined {
  if (resourceId === undefined) return undefined;
  const consensus = consensusTargets[resourceId];
  if (consensus) return { checked, ...consensus };
  const skills = nikkersSkillTargets[resourceId];
  return skills ? {
    skills,
    checked: nikkersCheckedOverrides[resourceId] ?? nikkersChecked,
    sources: [nikkersSource],
    agreement: "単一ソース参考",
    note: "複数攻略で同じ目標値を確認できていないため、参考値として表示しています。",
  } : undefined;
}

export const growthRecommendationCount = new Set([...Object.keys(nikkersSkillTargets), ...Object.keys(consensusTargets)]).size;
