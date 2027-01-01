import { afterEach, describe, expect, it, vi } from "vitest";
import { loadCsvTable, loadImageSafely } from "../../vite/utils/load-assets.js";

/**
 * @param {Record<string, unknown>} members - 使用する関数のモック
 * @returns {any}
 */
const createP5 = (members) => members;

afterEach(() => vi.restoreAllMocks());

describe("loadImageSafely", () => {
  it("読み込んだ画像を返す", async () => {
    const image = {};
    const p = createP5({ loadImage: vi.fn(async () => image) });
    expect(await loadImageSafely(p, "a.png")).toBe(image);
    expect(p.loadImage).toHaveBeenCalledWith("a.png");
  });

  it("失敗した場合は、警告を出力して1×1の画像を返す", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
    const empty = {};
    const p = createP5({
      loadImage: vi.fn().mockRejectedValue(new Error("404")),
      createImage: vi.fn(() => empty)
    });
    expect(await loadImageSafely(p, "a.png")).toBe(empty);
    expect(p.createImage).toHaveBeenCalledWith(1, 1);
    expect(warn).toHaveBeenCalledOnce();
  });
});

describe("loadCsvTable", () => {
  it("カンマ区切りとして読み込み、列名の指定を渡す", async () => {
    const table = {};
    const p = createP5({ loadTable: vi.fn(async () => table) });
    expect(await loadCsvTable(p, "a.csv", "header")).toBe(table);
    expect(p.loadTable).toHaveBeenCalledWith("a.csv", ",", "header");
  });

  it("失敗した場合は、例外をそのまま伝える", async () => {
    const p = createP5({
      loadTable: vi.fn().mockRejectedValue(new Error("404"))
    });
    await expect(loadCsvTable(p, "a.csv")).rejects.toThrow("404");
  });
});
