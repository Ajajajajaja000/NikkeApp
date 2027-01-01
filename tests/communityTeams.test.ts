import { describe, expect, it } from "vitest";
import { communityPurposes, communityTeams } from "../src/data/communityTeams";

import { teamsForCharacter, sortTeamsByOwnership } from "../src/rules/communityTeams";
import { fallbackCharacters } from "../src/data/fallback";

describe("communityTeams", () => {
  it("ニケ個別の例を除くすべての掲載用途をメニューから選べる", () => {
    const purposes = communityTeams.map((team) => team.purpose).filter((purpose) => purpose !== "character");
    expect(new Set(communityPurposes.map((item) => item.id))).toEqual(new Set(purposes));
  });

  it("すべての用途に出典付きの5人編成がある", () => {
    for (const purpose of communityPurposes) {
      const teams = communityTeams.filter((team) => team.purpose === purpose.id);
      expect(teams.length).toBeGreaterThanOrEqual(2);
      for (const team of teams) {
        expect(team.members).toHaveLength(5);
        expect(new Set(team.members.map((member) => member.resourceId)).size).toBe(5);
        expect(team.source.url).toMatch(/^https:\/\//);
        expect(team.source.checked).toMatch(/^\d{4}-\d{2}-\d{2}$/);
        expect(team.source.updated).toMatch(/^\d{4}-\d{2}-\d{2}$/);
        expect(team.verification.length).toBeGreaterThan(0);
      }
    }
  });

  it("最新のミラーコンテナとハーベスター編成を掲載形のまま保持する", () => {
    expect(communityTeams.find((item) => item.id === "mirror-electric")?.members.map((member) => member.resourceId))
      .toEqual([511, 17, 15, 330, 183]);
    expect(communityTeams.find((item) => item.id === "harvester-balanced")?.members.map((member) => member.resourceId))
      .toEqual([17, 330, 471, 234, 352]);
    expect(communityTeams.filter((item) => item.purpose === "harvester")).toHaveLength(2);
  });

  it("クラーケン掲載編成を独自に組み替えていない", () => {
    const team = communityTeams.find((item) => item.id === "kraken-nayuta");
    expect(team?.members.map((member) => member.resourceId)).toEqual([513, 223, 262, 225, 330]);
    expect(team?.substitutions.find((item) => item.memberIndex === 0)?.candidates.map((item) => item.resourceId)).toEqual([17, 281]);
    expect(team?.substitutions.find((item) => item.memberIndex === 3)?.candidates.map((item) => item.resourceId)).toEqual([835, 284]);
  });

  it("代替候補を掲載元の枠かバースト段階に対応付ける", () => {
    for (const team of communityTeams) {
      expect(new Set(team.substitutions.map((item) => item.burst ?? item.memberIndex)).size).toBe(team.substitutions.length);
      for (const substitution of team.substitutions) {
        if (substitution.burst) {
          expect(["Ⅰ", "Ⅱ", "Ⅲ"]).toContain(substitution.burst);
        } else {
          expect(substitution.memberIndex).toBeGreaterThanOrEqual(0);
          expect(substitution.memberIndex).toBeLessThan(team.members.length);
        }
        expect(substitution.candidates.length).toBeGreaterThan(0);
        expect(substitution.candidates.every((candidate) => candidate.name.length > 0)).toBe(true);
      }
    }
  });

  it("レッドフードとラピ：レッドフードを別キャラとして保持する", () => {
    const team = communityTeams.find((item) => item.id === "ultra-mast");
    expect(team?.members.map((member) => member.resourceId)).toContain(470);
    expect(team?.members.map((member) => member.resourceId)).toContain(16);
  });

  it("現在のキャンペーン掲載例にモダニアを混ぜていない", () => {
    const members = communityTeams.filter((item) => item.purpose === "campaign").flatMap((item) => item.members);
    expect(members.some((member) => member.name === "モダニア")).toBe(false);
  });

  it("キャンペーンは用途が明記された攻略例とステージ指定のクリア例に限る", () => {
    const campaign = communityTeams.filter((item) => item.purpose === "campaign");
    expect(campaign.map((team) => team.members.map((member) => member.resourceId))).toEqual([
      [17, 354, 16, 355, 471], [17, 330, 94, 16, 170], [330, 17, 450, 94, 16],
      [330, 17, 352, 94, 16], [330, 17, 19, 472, 352],
    ]);
    expect(campaign.filter((item) => item.playStyle === "フルオート候補").map((item) => item.id))
      .toEqual(["prydwen-story-team-95", "prydwen-story-team-35"]);
    for (const team of campaign) {
      expect(team.condition).toMatch(team.evidence === "攻略ガイド" ? /戦力差/ : /50-36/);
      expect(team.reference?.url).toMatch(/^https:/);
    }
    expect(campaign[1].members[4].treasure).toBe(true);
    expect(campaign[4].members[4].treasure).toBe(true);
  });

  it("ニケ別は別衣装や代替だけの参加を混ぜず、主役と参加メンバーを区別する", () => {
    expect(teamsForCharacter(474).map((team) => team.id)).toEqual(["gamewith-dorothy-goddess"]);
    for (const id of [233, 234, undefined]) {
      expect(teamsForCharacter(id).some((team) => team.id === "gamewith-dorothy-goddess")).toBe(false);
    }
    expect(teamsForCharacter(17).some((team) => team.purpose === "character" && team.focusId === 474)).toBe(true);
    expect(teamsForCharacter(undefined)).toHaveLength(0);
    for (const team of communityTeams) {
      if (team.purpose === "character") expect(team.members.map((member) => member.resourceId)).toContain(team.focusId);
    }
  });

  it("所持数で並べ替え、手動で未所持にしたメンバーと未照合のニケは数えない", () => {
    const campaign = communityTeams.filter((item) => item.purpose === "campaign");
    const result = sortTeamsByOwnership(campaign, fallbackCharacters, {
      "401901": { owned: true, favorite: false },
      "201601": { owned: true, favorite: false, ownedOverride: false },
    });
    expect(result[0].team.id).toBe("shiro-hard-50-36");
    expect(result.map((entry) => entry.ownedCount)).toEqual([1, 0, 0, 0, 0]);
  });

  it("ドロシー：ゴッデスを掲載順の2枠目に置く", () => {
    const team = communityTeams.find((item) => item.id === "gamewith-dorothy-goddess");
    expect(team).toMatchObject({ purpose: "character", focusId: 474, playStyle: "操作指定なし" });
    expect(team?.members.map((member) => member.resourceId)).toEqual([17, 474, 471, 472, 473]);
    expect(team?.substitutions.map((item) => [item.burst, item.candidates.length])).toEqual([["Ⅰ", 3], ["Ⅱ", 5], ["Ⅲ", 7]]);
    expect(team?.source.url).toBe("https://gamewith.jp/nikke/article/show/597132");
  });

  it("汎用編成の掲載順を保ち、バーストⅠの代用を更新する", () => {
    const team = communityTeams.find((item) => item.id === "gamewith-all-round");
    expect(team?.members.map((member) => member.resourceId)).toEqual([17, 223, 19, 471, 330]);
    expect(team?.purpose).toBe("general");
    expect(team?.substitutions.find((item) => item.burst === "Ⅰ")?.candidates.map((item) => item.resourceId))
      .toEqual([513, 281, 272, 43, 82]);
    expect(team?.source).toMatchObject({ updated: "2026-12-31", checked: "2027-01-01" });
  });

  it("企業別トライブタワー4編成を掲載形のまま収録する", () => {
    const tribeTeams = communityTeams.filter((item) => item.purpose === "tribe");
    expect(tribeTeams.map((item) => item.id)).toEqual([
      "tribe-elysion", "tribe-missilis", "tribe-tetra", "tribe-pilgrim",
    ]);
    expect(tribeTeams.find((item) => item.id === "tribe-missilis")?.members.map((member) => member.resourceId))
      .toEqual([451, 82, 450, 18, 162]);
    expect(tribeTeams.find((item) => item.id === "tribe-pilgrim")?.members.map((member) => member.resourceId))
      .toEqual([17, 330, 16, 471, 162]);
  });
});
