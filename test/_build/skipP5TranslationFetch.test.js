import { readFileSync, readdirSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { skipP5TranslationFetchPlugin } from "../../vite/_build/skipP5TranslationFetch.js";

const P5_DIST = resolve(import.meta.dirname, "../../node_modules/p5/dist");
/** @type {any} */
const plugin = skipP5TranslationFetchPlugin();

describe("skipP5TranslationFetchPlugin", () => {
  it("インストールしているp5.jsで、翻訳を取得済みとして扱わせる", () => {
    const results = readdirSync(P5_DIST)
      .filter((file) => file.endsWith(".js"))
      .map((file) => resolve(P5_DIST, file))
      .map((id) => plugin.transform(readFileSync(id, "utf-8"), id))
      .filter(Boolean);
    expect(results).toHaveLength(1);
    expect(results[0].code).toContain('const localTranslation = "{}";');
  });

  it("p5.js以外のモジュールは変更しない", () => {
    const code = 'fetch("/extracted.json")';
    expect(plugin.transform(code, "/src/index.ts")).toBeNull();
  });

  it("p5.jsの処理が変わっていた場合は、ビルドを失敗させる", () => {
    const code = 'fetch("/extracted.json")';
    expect(() =>
      plugin.transform(code, "/node_modules/p5/dist/fes.js")
    ).toThrow("p5.jsの翻訳を取得する処理が変わりました");
  });
});
