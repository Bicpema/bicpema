import { describe, it, expect } from "vitest";
import { checkChangelog } from "../../scripts/_lib/checkChangelog.js";

const url = "https://github.com/Bicpema/bicpema/releases/tag/";
const page = (/** @type {string} */ history) =>
  `## Bicpema とは\n\n## 変更履歴\n\n${history}\n\n## 運営\n`;
const entry = (/** @type {string} */ tag, link = tag) =>
  `- 2026-01-01: ${tag} 公開（軽微な改善：[詳細](${url}${link})）`;

describe("checkChangelog", () => {
  it("項目とリンクがあれば問題なし", () => {
    expect(checkChangelog(page(entry("v1.2.0")), "v1.2.0")).toEqual([]);
  });

  it("項目がなければ問題を返す", () => {
    expect(checkChangelog(page(entry("v1.2.0")), "v1.2.1")).toEqual([
      "v1.2.1 の項目がありません。"
    ]);
  });

  it("「変更履歴」の外にある記載は数えない", () => {
    expect(checkChangelog(`${page("")}\n${entry("v1.2.0")}`, "v1.2.0")).toEqual(
      ["v1.2.0 の項目がありません。"]
    );
  });

  it("リンク先のバージョンが異なれば問題を返す", () => {
    expect(checkChangelog(page(entry("v1.2.0", "v1.1.0")), "v1.2.0")).toEqual([
      "v1.2.0 の項目に、リリースノートへのリンクがありません。"
    ]);
  });

  it("見出しがなければ問題を返す", () => {
    expect(checkChangelog("## 運営\n", "v1.2.0")).toEqual([
      "「## 変更履歴」の見出しがありません。"
    ]);
  });
});
