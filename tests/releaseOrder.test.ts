import { describe, expect, it } from "vitest";
import { compareByReleaseOrder, releaseOrderResourceIds } from "../src/data/releaseOrder";

describe("releaseOrder", () => {
  it("確認済み208体のresourceIdを重複なく保持する", () => {
    expect(releaseOrderResourceIds).toHaveLength(208);
    expect(new Set(releaseOrderResourceIds).size).toBe(releaseOrderResourceIds.length);
  });

  it("冬ブレッディ、スカイの順に並べ、実装予定の冬キリを確定順に入れない", () => {
    expect(releaseOrderResourceIds.slice(0, 3)).toEqual([522, 530, 472]);
    expect(Array.from<number>(releaseOrderResourceIds)).not.toContain(34);
  });

  it("未登録の新キャラを確認済みキャラより先にする", () => {
    expect(compareByReleaseOrder(999999, releaseOrderResourceIds[0])).toBeLessThan(0);
  });
});
