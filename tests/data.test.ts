import { afterEach, describe, expect, it, vi } from "vitest";
import { blablaErrorMessage, extractBlablaId, fetchCatalog, mergeImportedRecord, normalizeCharacter } from "../src/api/nikkeApi";
import { effectiveLevel, effectiveOwned, effectiveSkills } from "../src/rules/growth";
import { overloadRecommendation, overloadRecommendationCount, overloadTreasureRecommendationCount } from "../src/data/overloadRecommendations";
import { releaseOrderResourceIds } from "../src/data/releaseOrder";
import { growthRecommendation } from "../src/data/growthRecommendations";
import { cubeRecommendation } from "../src/data/cubeRecommendations";
import { fallbackCharacters } from "../src/data/fallback";
import { effectiveOverloadTargets } from "../src/rules/overload";

afterEach(() => vi.unstubAllGlobals());

describe("character identity and import", () => {
  it("レッドフードとラピ：レッドフードを別IDで保持する", () => {
    const redHood = normalizeCharacter({ id: 447001, name: "レッドフード", burst: ["III"], weapon: { type: "SR" } });
    const rapi = normalizeCharacter({ id: 201601, name: "ラピ：レッドフード", burst: ["III"], weapon: { type: "MG" } });
    expect(redHood.id).not.toBe(rapi.id);
    expect(redHood.name).not.toBe(rapi.name);
  });

  it("APIのAllバーストをI・II・IIIとして扱う", () => {
    const redHood = normalizeCharacter({ id: 447001, name: "レッドフード", burst: "All", weapon: { type: "SR" } });
    expect(redHood.bursts).toEqual(["I", "II", "III"]);
  });

  it.each([
    ["I", ["I"]],
    ["II", ["II"]],
    ["III", ["III"]],
    ["Burst 1", ["I"]],
    ["バーストⅡ", ["II"]],
    [["I", "III"], ["I", "III"]],
  ])("APIのバースト種類 %j を重複なく判定する", (burst, expected) => {
    expect(normalizeCharacter({ id: 1, name: "テスト", burst }).bursts).toEqual(expected);
  });

  it("Base64パディング付きBlablaLink URLと保存済みopenidを解析する", () => {
    const id = "sampleOpenid123==";
    expect(extractBlablaId(`https://www.blablalink.com/user?openid=${id}`)).toBe(id);
    expect(extractBlablaId(id)).toBe(id);
    expect(extractBlablaId(`[共有URL](https://www.blablalink.com/user?openid=${id})`)).toBe(id);
    expect(extractBlablaId(`\u200Bhttps://www.blablalink.com/user?openid=${id}。`)).toBe(id);
  });

  it("未エンコード・エンコード済み両方のBase64の+を空白に変換しない", () => {
    const id = "Example+Abc/42==";
    expect(extractBlablaId(`https://www.blablalink.com/user?openid=${id}&area=83`)).toBe(id);
    expect(extractBlablaId(`https://www.blablalink.com/user?blablaid=${encodeURIComponent(id)}`)).toBe(id);
  });

  it("マスターの手動更新ではキャッシュ応答を拒否し、通常読込では取得日時を維持する", async () => {
    const fetchedAt = "2026-11-03T00:00:00Z";
    const fetchMock = vi.fn(async (_url: string, _options: RequestInit) => new Response(JSON.stringify({ characters: [{ id: 1, name: "テスト" }] }), {
      headers: { "X-Nikke-Catalog-Fetched-At": fetchedAt, "X-Nikke-From-Cache": "1" },
    }));
    vi.stubGlobal("fetch", fetchMock);
    expect(await fetchCatalog()).toMatchObject({ fetchedAt, fromCache: true });
    await expect(fetchCatalog(true)).rejects.toThrow(/新しい応答を確認できません/);
    expect(fetchMock.mock.calls[1][1]).toMatchObject({ cache: "reload" });
  });

  it("不正な文字列ではブラウザー固有エラーをそのまま表示しない", () => {
    expect(() => extractBlablaId("openidのうしろ")).toThrow("BlablaLink共有URLを確認してください");
    expect(blablaErrorMessage(new TypeError("Failed to construct 'URL': Invalid URL"))).toMatch(/共有URLを読み取れません/);
    expect(blablaErrorMessage(new TypeError("Load failed"))).toMatch(/通信できません/);
  });

  it("取り込み時に手入力を上書きしない", () => {
    const merged = mergeImportedRecord({ owned: true, favorite: true, level: 320, skills: [10, 9, 10], cube: { name: "手入力キューブ", level: 9 }, notes: "手入力" }, { level: 300, combatPower: 123456, cube: { id: 1, name: "APIキューブ", level: 7 }, fetchedAt: "2026-11-03T00:00:00Z", source: "test" });
    expect(merged.level).toBe(320);
    expect(merged.skills).toEqual([10, 9, 10]);
    expect(merged.notes).toBe("手入力");
    expect(merged.cube?.name).toBe("手入力キューブ");
    expect(merged.imported?.cube?.name).toBe("APIキューブ");
    expect(merged.imported?.level).toBe(300);
  });

  it("再取り込みで所持の取込値を更新しても、手動の未所持を優先する", () => {
    const merged = mergeImportedRecord({ owned: false, ownedOverride: false, favorite: false }, {
      fetchedAt: "2026-11-03T00:00:00Z", source: "test",
    });
    expect(merged.owned).toBe(true);
    expect(effectiveOwned(merged)).toBe(false);
    expect(effectiveOwned({ ...merged, ownedOverride: undefined })).toBe(true);
  });

  it("表示上はBlablaLink取込値を旧手入力値より優先する", () => {
    const record = mergeImportedRecord({ owned: true, favorite: false, level: 320, skills: [10, 9, 10] }, { level: 300, skills: [7, 8, 9], fetchedAt: "2026-11-03T00:00:00Z", source: "test" });
    expect(effectiveLevel(record)).toBe(300);
    expect(effectiveSkills(record)).toEqual([7, 8, 9]);
  });

  it("ドロシー：ゴッデスの育成目標を他のドロシーと区別する", () => {
    expect(fallbackCharacters.find((item) => item.id === "447401")).toMatchObject({
      name: "ドロシー：ゴッデス", resourceId: 474, bursts: ["II"], element: "Water", weapon: "SMG", corporation: "PILGRIM",
    });
    expect(growthRecommendation(474)).toMatchObject({ skills: [10, 10, 10], agreement: "複数ソース一致" });
    expect(cubeRecommendation(474)?.cubes[0]).toContain("レリックベアー");
    const recommendation = overloadRecommendation(474, "ドロシー：ゴッデス");
    expect(effectiveOverloadTargets({ owned: true, favorite: false }, recommendation).map(({ effect, condition }) => [effect, condition]))
      .toEqual([["有利コードダメージ増加", { type: "lines", minimum: 4 }], ["攻撃力増加", { type: "lines", minimum: 4 }]]);
    expect(overloadRecommendation(233, "ドロシー")?.resourceId).toBe(233);
    expect(overloadRecommendation(234, "ドロシー：セレンディピティ")?.resourceId).toBe(234);
  });

  it("確認済み207体と宝もの状態のオバロ推奨を収録し、resourceIdで区別する", () => {
    expect(overloadRecommendationCount).toBe(207);
    expect(overloadTreasureRecommendationCount).toBe(21);
    expect(releaseOrderResourceIds.every((resourceId) => overloadRecommendation(resourceId, "") !== undefined)).toBe(true);
    expect(overloadRecommendation(470, "レッドフード")?.resourceId).toBe(470);
    expect(overloadRecommendation(16, "ラピ：レッドフード")?.resourceId).toBe(16);
    expect(overloadRecommendation(16, "ラピ：レッドフード")?.sources.map((source) => source.label)).toEqual(expect.arrayContaining(["Prydwen Character Builds", "Nikkers API", "NIKKE.GG Overload Gear Priority"]));
    expect(overloadRecommendation(16, "ラピ：レッドフード")?.priorities).toEqual(expect.arrayContaining([
      expect.objectContaining({ effect: "有利コードダメージ増加", target: "4枠", kind: "ideal" }),
      expect.objectContaining({ effect: "攻撃力増加", target: "4枠", kind: "ideal" }),
    ]));
    expect(overloadRecommendation(210, "エクシア", true)?.treasure).toBe(true);
    expect(overloadRecommendation(210, "エクシア", true)?.priorities).toEqual(expect.arrayContaining([
      expect.objectContaining({ effect: "最大装弾数増加", kind: "avoid" }),
    ]));
    expect(overloadRecommendation(472, "紅蓮：神殺")).toMatchObject({
      checked: "2026-11-05",
      reviewStatus: "confirmed",
      classification: "実装後・複数ソース照合",
      investmentPriority: "高い（実装直後）",
    });
    expect(overloadRecommendation(472, "紅蓮：神殺")?.priorities).toEqual(expect.arrayContaining([
      expect.objectContaining({ effect: "有利コードダメージ増加", target: "4枠", kind: "ideal" }),
      expect.objectContaining({ effect: "攻撃力増加", target: "4枠", kind: "ideal" }),
      expect.objectContaining({ effect: "クリティカルダメージ増加", target: "3〜4枠", kind: "filler" }),
    ]));
    expect(overloadRecommendation(undefined, "紅蓮：神殺")?.resourceId).toBe(472);
    expect(overloadRecommendation(872, "アイギス")).toMatchObject({ investmentPriority: "厳選不要", reviewStatus: "confirmed" });
  });

  it.each([522, 530, 34])("新キャラ %i の未確認オバロを厳選不要と区別する", (resourceId) => {
    expect(overloadRecommendation(resourceId, "")).toMatchObject({
      checked: "2026-12-08",
      reviewStatus: "unverified",
      priorities: [],
    });
  });
});
