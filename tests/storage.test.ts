import { afterEach, describe, expect, it, vi } from "vitest";
import { createDefaultData, loadAppData, saveAppData, validateImport } from "../src/storage";

function useMemoryStorage() {
  const values = new Map<string, string>();
  vi.stubGlobal("localStorage", {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => values.set(key, value),
    removeItem: (key: string) => values.delete(key),
    clear: () => values.clear(),
  });
}

afterEach(() => vi.unstubAllGlobals());

describe("backup schema", () => {
  it("エクスポート相当JSONを再検証できる", () => {
    const data = createDefaultData();
    data.profile.records["447001"] = { owned: true, favorite: true, displayName: "レッドフード" };
    const restored = validateImport(JSON.parse(JSON.stringify(data)));
    expect(restored.profile.records["447001"].owned).toBe(true);
  });

  it("不正なバージョンを拒否する", () => {
    expect(() => validateImport({ version: 99, profile: {} })).toThrow(/バージョン2〜5/);
  });

  it("バージョン2を5へ移行する", () => {
    const old = { ...createDefaultData(), version: 2 };
    old.profile.records.x = { owned: true, favorite: false, skills: [1, 1, 1], cube: { name: "なし", level: 0 } };
    const migrated = validateImport(JSON.parse(JSON.stringify(old)));
    expect(migrated.version).toBe(5);
    expect(migrated.profile.records.x.skills).toBeUndefined();
    expect(migrated.profile.records.x.cube).toBeUndefined();
  });

  it("バージョン4を5へ移行し既存の育成対象を中優先度として扱える", () => {
    const old = JSON.parse(JSON.stringify(createDefaultData()));
    old.version = 4;
    old.profile.records.x = { owned: true, favorite: true };
    const migrated = validateImport(old);
    expect(migrated.version).toBe(5);
    expect(migrated.profile.records.x.growthPriority).toBeUndefined();
  });

  it("バージョン3のオバロ目標を型付き条件へ移行し編成保存を削除する", () => {
    const old = JSON.parse(JSON.stringify(createDefaultData()));
    old.version = 3;
    old.profile.savedTeams = [{ id: "old" }];
    old.profile.records.x = { owned: true, favorite: true, target: { overloadGoals: [{ effect: "チャージ速度増加", target: "合計約5.1%以上" }, { effect: "最大装弾数増加", target: "避ける" }] } };
    const migrated = validateImport(old);
    expect(migrated.profile).not.toHaveProperty("savedTeams");
    expect(migrated.profile.records.x.target?.overloadGoals).toEqual([
      { effect: "チャージ速度増加", condition: { type: "percent", minimum: 5.1 }, priority: "required" },
      { effect: "最大装弾数増加", condition: { type: "absent" }, priority: "required" },
    ]);
  });

  it.each([
    [5, null],
    [5, { owned: true, favorite: false, imported: { source: "fixture", fetchedAt: "2026-11-03", skills: {} } }],
    [4, { owned: true, favorite: false, gear: { head: { tier: "OL", level: 5, overload: true, options: [null] } } }],
    [3, { owned: true, favorite: false, target: { overloadGoals: [{ effect: "攻撃力増加", priority: "required" }] } }],
    [2, { owned: true, favorite: false, target: { overloadGoals: [null] } }],
  ])("バージョン%iの壊れた育成記録を復元前に拒否する", (version, record) => {
    const data = createDefaultData();
    const backup = { ...data, version, profile: { ...data.profile, records: { "447001": record } } };
    expect(() => validateImport(backup)).toThrow(/447001.*形式が正しくありません/);
  });

  it("再読み込み相当でも所持・手入力記録を復元する", () => {
    useMemoryStorage();
    const data = createDefaultData();
    data.profile.records["447001"] = {
      owned: true, favorite: true, displayName: "レッドフード", level: 321, notes: "API停止時も保持",
      imported: { fetchedAt: "2026-11-03T00:00:00Z", source: "fixture", skills: [9, 10, 7] },
      target: { overloadGoals: [{ effect: "攻撃力増加", condition: { type: "lines", minimum: 3 }, priority: "required" }] },
    };
    saveAppData(data);
    const restored = loadAppData();
    expect(restored).toEqual(data);
  });
});
