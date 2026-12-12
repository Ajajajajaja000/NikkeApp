import { afterEach, describe, expect, it, vi } from "vitest";
import { createDefaultData, loadAppData, mergeRecord, saveAppData, updateStoredAppData, validateImport } from "../src/storage";
import { effectiveOwned } from "../src/rules/growth";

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
    expect(() => validateImport({ version: 99, profile: {} })).toThrow(/バージョン2〜6/);
  });

  it("バージョン2を6へ移行する", () => {
    const old = { ...createDefaultData(), version: 2 };
    old.profile.records.x = { owned: true, favorite: false, skills: [1, 1, 1], cube: { name: "なし", level: 0 } };
    const migrated = validateImport(JSON.parse(JSON.stringify(old)));
    expect(migrated.version).toBe(6);
    expect(migrated.profile.records.x.skills).toBeUndefined();
    expect(migrated.profile.records.x.cube).toBeUndefined();
  });

  it("バージョン4を6へ移行し既存の育成対象を中優先度として扱える", () => {
    const old = JSON.parse(JSON.stringify(createDefaultData()));
    old.version = 4;
    old.profile.records.x = { owned: true, favorite: true };
    const migrated = validateImport(old);
    expect(migrated.version).toBe(6);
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
    [6, { owned: true, favorite: false, ownedOverride: "未所持" }],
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

  it("旧版の取込済み・手動未所持と、育成だけを指定した未所持を区別する", () => {
    const old = { ...createDefaultData(), version: 5 };
    old.profile.records.imported = {
      owned: false, favorite: true, imported: { fetchedAt: "2026-11-03", source: "fixture" },
    };
    old.profile.records.favoriteOnly = { owned: false, favorite: true };
    const { records } = validateImport(old).profile;
    expect(records.imported).toMatchObject({ owned: true, ownedOverride: false });
    expect(effectiveOwned(records.imported)).toBe(false);
    expect(effectiveOwned({ ...records.imported, ownedOverride: undefined })).toBe(true);
    expect(records.favoriteOnly.ownedOverride).toBeUndefined();
  });

  it("重なる保存で最新の値へ変更を適用し、完了時に両方がlocalStorageにある", async () => {
    useMemoryStorage();
    const change = (id: string, patch: Parameters<typeof mergeRecord>[1]) => updateStoredAppData((current) => ({
      ...current,
      profile: { ...current.profile, records: { ...current.profile.records, [id]: mergeRecord(current.profile.records[id], patch) } },
    }));
    await Promise.all([
      change("447001", { favorite: true }),
      change("201601", { ownedOverride: true }),
      change("447001", { growthPriority: "high" }),
    ]);
    expect(loadAppData().profile.records).toMatchObject({
      "447001": { favorite: true, growthPriority: "high" },
      "201601": { ownedOverride: true },
    });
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
