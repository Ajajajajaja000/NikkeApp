import { describe, expect, it } from "vitest";
import { compareByReleaseOrder, releaseOrderResourceIds } from "../src/data/releaseOrder";

describe("releaseOrder", () => {
  it("確認済み210体のresourceIdを重複なく保持する", () => {
    expect(releaseOrderResourceIds).toHaveLength(210);
    expect(new Set(releaseOrderResourceIds).size).toBe(releaseOrderResourceIds.length);
  });

  it("ドロシー：ゴッデス、冬キリ、冬ブレッディ、スカイの順に並べる", () => {
    expect(releaseOrderResourceIds.slice(0, 5)).toEqual([474, 34, 522, 530, 472]);
  });

  it("未登録の新キャラを確認済みキャラより先にする", () => {
    expect(compareByReleaseOrder(999999, releaseOrderResourceIds[0])).toBeLessThan(0);
  });
});
