import type { CollectionRecord, CoreDustState, CubeRecord, GearRecord, GearSlot, GrowthPriority, NikkeRecord } from "../types";
import type { OverloadRecommendation } from "../data/overloadRecommendations";
import { assessOverload, effectiveOverloadTargets } from "./overload";

const growthPriorityOrder: Record<GrowthPriority, number> = { high: 2, medium: 1, low: 0 };

export function effectiveOwned(record: NikkeRecord | undefined): boolean {
  return record?.ownedOverride ?? record?.owned ?? false;
}

export function effectiveGrowthPriority(record: NikkeRecord | undefined): GrowthPriority {
  return record?.growthPriority === "high" || record?.growthPriority === "low" ? record.growthPriority : "medium";
}

export function compareGrowthPriority(a: NikkeRecord | undefined, b: NikkeRecord | undefined): number {
  return growthPriorityOrder[effectiveGrowthPriority(b)] - growthPriorityOrder[effectiveGrowthPriority(a)];
}

export function effectiveLevel(record: NikkeRecord | undefined): number {
  return record?.imported?.level ?? record?.level ?? 1;
}

export function effectiveCombatPower(record: NikkeRecord | undefined): number | undefined {
  return record?.imported?.combatPower ?? record?.combatPower;
}

export function effectiveLimitBreak(record: NikkeRecord | undefined): number {
  return record?.imported?.limitBreak ?? record?.limitBreak ?? 0;
}

export function effectiveSkills(record: NikkeRecord | undefined): [number, number, number] {
  return record?.imported?.skills ?? record?.skills ?? [1, 1, 1];
}

export function effectiveGear(record: NikkeRecord | undefined, slot: GearSlot): GearRecord {
  return record?.imported?.gear?.[slot] ?? record?.gear?.[slot] ?? { tier: "未設定", level: 0, overload: false };
}

export function effectiveCube(record: NikkeRecord | undefined): CubeRecord {
  return record?.imported?.cube ?? record?.cube ?? { name: "なし", level: 0 };
}

export function effectiveCollection(record: NikkeRecord | undefined): CollectionRecord {
  return record?.imported?.collection ?? record?.collection ?? { rarity: "なし", level: 0, treasure: false };
}

export function coreDustForLevel(targetLevel: number): number {
  if (targetLevel < 201) return 0;
  if (targetLevel <= 350) return 10_000;
  if (targetLevel <= 400) return 11_000;
  if (targetLevel <= 450) return 12_000;
  if (targetLevel <= 500) return 13_000;
  if (targetLevel <= 550) return 14_000;
  if (targetLevel <= 600) return 15_000;
  if (targetLevel <= 650) return 16_000;
  if (targetLevel <= 700) return 17_000;
  if (targetLevel <= 750) return 18_000;
  if (targetLevel <= 800) return 19_000;
  return 20_000;
}

export function calculateCoreDust(state: CoreDustState) {
  let required = 0;
  for (let level = Math.max(201, state.currentLevel + 1); level <= state.targetLevel; level += 1) required += coreDustForLevel(level);
  const caseHours = state.cases.h1 + state.cases.h2 * 2 + state.cases.h8 * 8 + state.cases.h12 * 12 + state.cases.h24 * 24;
  const available = state.currentDust + Math.floor(caseHours * state.hourlyRate);
  const shortage = Math.max(0, required - available);
  const days = state.hourlyRate > 0 ? shortage / state.hourlyRate / 24 : null;
  return { required, caseHours, available, shortage, days };
}

export function growthShortages(record: NikkeRecord, recommendedSkills?: [number, number, number]): string[] {
  const targetSkills = recommendedSkills ?? record.target?.skills;
  if (!targetSkills) return [];
  const shortages: string[] = [];
  const skills = effectiveSkills(record);
  const skillGap = targetSkills.map((value, index) => Math.max(0, value - skills[index]));
  if (skillGap.some(Boolean)) shortages.push(`スキル不足 ${skillGap.join(" / ")}`);
  return shortages;
}

export function growthStatus(record: NikkeRecord, recommendedSkills: [number, number, number] | undefined, overloadRecommendation: OverloadRecommendation | undefined) {
  const shortages = growthShortages(record, recommendedSkills);
  const targets = effectiveOverloadTargets(record, overloadRecommendation);
  if (!targets.length) {
    if (!overloadRecommendation || overloadRecommendation.reviewStatus === "unverified") shortages.push("オバロ目標未設定");
  }
  else {
    const result = assessOverload(record, targets);
    const required = result.goals.filter((goal) => goal.kind !== "optional");
    const unknown = required.filter((goal) => goal.unknown);
    const missing = required.filter((goal) => !goal.met && !goal.unknown);
    if (unknown.length) shortages.push(`オバロ数値を確認 ${unknown.length}項目`);
    if (missing.length) shortages.push(`オバロ不足 ${missing.filter((goal) => goal.kind !== "avoid").length}項目${missing.some((goal) => goal.kind === "avoid") ? "・非推奨効果あり" : ""}`);
  }
  return shortages;
}
