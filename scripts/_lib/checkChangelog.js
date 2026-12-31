const RELEASE_URL = "https://github.com/Bicpema/bicpema/releases/tag/";

/**
 * アバウトページの「変更履歴」に、指定したバージョンの項目があるかを検査する。
 *
 * @param {string} markdown content/about.md の内容
 * @param {string} tag 正式リリースのタグ名（例: v1.2.0）
 * @returns {string[]} 問題点の一覧。問題がなければ空配列
 */
export function checkChangelog(markdown, tag) {
  const lines = markdown.split(/\r?\n/);
  const start = lines.indexOf("## 変更履歴");
  if (start === -1) {
    return ["「## 変更履歴」の見出しがありません。"];
  }

  const rest = lines.slice(start + 1);
  const end = rest.findIndex((line) => line.startsWith("## "));
  const section = end === -1 ? rest : rest.slice(0, end);

  const datePrefix = /^- \d{4}-\d{2}-\d{2}: /;
  const entry = section.find(
    (line) =>
      datePrefix.test(line) &&
      line.replace(datePrefix, "").startsWith(`${tag} 公開（`)
  );
  if (!entry) {
    return [`${tag} の項目がありません。`];
  }
  if (!entry.includes(`[詳細](${RELEASE_URL}${tag})`)) {
    return [`${tag} の項目に、リリースノートへのリンクがありません。`];
  }
  return [];
}
