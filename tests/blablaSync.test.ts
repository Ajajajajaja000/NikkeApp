import { afterEach, describe, expect, it, vi } from "vitest";
import { createConnection, loadConnection, saveConnection, shouldAutoSync } from "../src/blablaConnection";
import { mergeImportedRecord, parseRosterPayload } from "../src/api/nikkeApi";
import type { NikkeRecord } from "../src/types";

afterEach(() => vi.unstubAllGlobals());

describe("BlablaLink詳細同期", () => {
  it("ドロシー3種を公開マスターの取り込み用コードで区別する", () => {
    const mapping = [
      { name_code: 5061, resource_id: 233 },
      { name_code: 5145, resource_id: 234 },
      { name_code: 5191, resource_id: 474 },
    ];
    const characters = mapping.map(({ name_code }) => ({ name_code }));
    const details = characters.map(({ name_code }, index) => ({ name_code, skill1_lv: index + 1, skill2_lv: 1, ulti_skill_lv: 1 }));
    const result = parseRosterPayload({ areas: [{ characters, details: details.reverse() }] }, {}, {}, {}, {}, mapping);
    expect(result.rows.map((row) => [row.resourceId, row.snapshot.skills?.[0]])).toEqual([[233, 1], [234, 2], [474, 3]]);
  });

  it("1週間後に自動同期し、失敗後6時間は再試行しない", () => {
    const base = createConnection("public-id");
    const now = Date.parse("2026-11-03T12:00:00Z");
    expect(shouldAutoSync({ ...base, lastSuccessAt: "2026-10-27T11:59:59Z" }, now)).toBe(true);
    expect(shouldAutoSync({ ...base, lastSuccessAt: "2026-10-27T12:00:01Z" }, now)).toBe(false);
    expect(shouldAutoSync({ ...base, lastAttemptAt: "2026-11-03T10:00:00Z", lastError: "502" }, now)).toBe(false);
  });

  it("接続IDはアプリデータとは別のキーで保存する", () => {
    const values = new Map<string, string>();
    vi.stubGlobal("localStorage", { getItem: (key: string) => values.get(key) ?? null, setItem: (key: string, value: string) => values.set(key, value), removeItem: (key: string) => values.delete(key) });
    saveConnection(createConnection("public-openid"));
    expect(loadConnection()?.openid).toBe("public-openid");
    expect(loadConnection()?.intervalHours).toBe(168);
  });

  it("旧版の3日設定を読み込んでも1週間へ更新する", () => {
    const values = new Map<string, string>([["nikke-compass:blabla-connection", JSON.stringify({ version: 1, openid: "old-openid", autoSync: true, intervalHours: 72 })]]);
    vi.stubGlobal("localStorage", { getItem: (key: string) => values.get(key) ?? null, setItem: (key: string, value: string) => values.set(key, value), removeItem: (key: string) => values.delete(key) });
    expect(loadConnection()?.intervalHours).toBe(168);
  });

  it("初回取り込み失敗だけが残った接続を入力前の状態へ戻す", () => {
    const values = new Map<string, string>();
    vi.stubGlobal("localStorage", { getItem: (key: string) => values.get(key) ?? null, setItem: (key: string, value: string) => values.set(key, value), removeItem: (key: string) => values.delete(key) });
    saveConnection({ ...createConnection("failed-openid"), lastAttemptAt: "2026-11-03T00:00:00Z", lastError: "取り込み失敗" });
    expect(loadConnection()).toBeNull();
    expect(values.size).toBe(0);
  });

  it("原始rosterをID付きの装備・オバロ・キューブ・コレクションへ変換する", () => {
    const roster = { areas: [{ area: 83, characters: [{ name_code: 5001, lv: 321, grade: 3, core: 2, combat: 123456 }], details: [{ name_code: 5001, skill1_lv: 10, skill2_lv: 9, ulti_skill_lv: 10, head_equip_tid: 3121001, head_equip_lv: 5, head_equip_option1_id: 7000501, cube_tid: 1000301, cube_lv: 7, favorite_item_tid: 100101, favorite_item_lv: 12 }], stateEffects: [{ id: 7000501, function_details: [{ function_type: "StatAtk", function_value: 1198 }] }] }] };
    const parsed = parseRosterPayload(roster, { equips: [{ id: 3121001, name: "企業バイザー", icon: "https://example.com/equip.webp", rare: "T10", corporation: "PILGRIM" }] }, { options: [{ id: 7000501, name: "有利コードダメージ増加", rank: 1 }] }, { cubes: [{ id: 1000301, name: "アサルトキューブ" }] }, { favorites: [{ id: 100101, name: "ぬいぐるみ", rare: "R" }] }, [{ name_code: 5001, resource_id: 102 }], new Date("2026-11-03T00:00:00Z"));
    const row = parsed.rows[0];
    expect(row.resourceId).toBe(102);
    expect(row.snapshot.skills).toEqual([10, 9, 10]);
    expect(row.snapshot.gear?.head).toMatchObject({ id: 3121001, name: "企業バイザー", icon: "https://example.com/equip.webp", corporation: "PILGRIM", level: 5, overload: true });
    expect(row.snapshot.gear?.head.options?.[0]).toMatchObject({ id: 7000501, rank: 1, value: 11.98, unit: "%" });
    expect(row.snapshot.cube).toMatchObject({ id: 1000301, name: "アサルトキューブ", level: 7 });
    expect(row.snapshot.collection).toMatchObject({ id: 100101, rarity: "R", level: 12, treasure: false });
  });

  it("詳細が欠けた応答を適用しない", () => {
    expect(() => parseRosterPayload({ areas: [{ characters: [{ name_code: 1 }], details: [], stateEffects: [] }] }, {}, {}, {}, {}, [])).toThrow(/詳細データが不足/);
  });

  it("5体中4体に詳細がある場合は詳細のないキャラを更新対象から外す", () => {
    const characters = [1, 2, 3, 4, 5].map((name_code) => ({ name_code }));
    const details = [1, 2, 3, 4].map((name_code) => ({ name_code, skill1_lv: 10, skill2_lv: 9, ulti_skill_lv: 8 }));
    const roster = parseRosterPayload({ areas: [{ characters, details }] }, {}, {}, {}, {}, []);

    expect(roster.skippedDetails).toBe(1);
    expect(roster.rows.map((row) => row.nameCode)).toEqual([1, 2, 3, 4]);
    expect(roster.rows[0].snapshot.skills).toEqual([10, 9, 8]);
  });

  it("重複・別キャラ・スキル欠落の詳細行で取得率を水増ししない", () => {
    const characters = [1, 2, 3, 4, 5].map((name_code) => ({ name_code }));
    const details = [1, 2, 2, 3, 99].map((name_code) => ({
      name_code, skill1_lv: name_code === 3 ? null : 10, skill2_lv: 9, ulti_skill_lv: 8,
    }));

    expect(() => parseRosterPayload({ areas: [{ characters, details }] }, {}, {}, {}, {}, [])).toThrow(/詳細データが不足/);
  });

  it("応答にない項目は保持し、明示された未装備で保存済み装備を更新する", () => {
    const gear = { tier: "OL", level: 5, overload: true };
    const current: NikkeRecord = { owned: true, favorite: true, imported: {
      fetchedAt: "2026-11-03T00:00:00Z", source: "fixture", combatPower: 123456,
      gear: { head: gear, chest: gear }, cube: { name: "キューブ", level: 7 },
      collection: { rarity: "SSR", level: 15, treasure: true },
    } };
    const roster = parseRosterPayload({ areas: [{
      characters: [{ name_code: 1, lv: 100 }],
      details: [{ name_code: 1, skill1_lv: 10, skill2_lv: 9, ulti_skill_lv: 8, head_equip_tid: 0, cube_tid: null, favorite_item_tid: 0 }],
    }] }, {}, {}, {}, {}, []);

    expect(mergeImportedRecord(current, roster.rows[0].snapshot)).toMatchObject({
      favorite: true, imported: {
        level: 100, combatPower: 123456, skills: [10, 9, 8],
        gear: { head: { tier: "未設定", level: 0, overload: false }, chest: gear },
        cube: current.imported?.cube, collection: { rarity: "なし", level: 0, treasure: false },
      },
    });
  });
});
