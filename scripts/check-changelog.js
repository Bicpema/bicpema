// リリースするバージョンが、アバウトページ（content/about.md）の「変更履歴」に
// 記載されているかを検査する。Beta版は記載の対象外。
//
// 使い方:
//   npm run check:changelog -- v1.2.0

import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { checkChangelog } from "./_lib/checkChangelog.js";

const rootDir = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const [tag] = process.argv.slice(2);

if (!/^v\d+\.\d+\.\d+(-Beta\d+)?$/.test(tag ?? "")) {
  console.error("使い方: node scripts/check-changelog.js <vX.Y.Z>");
  process.exit(1);
}

if (tag.includes("-Beta")) {
  console.log(`${tag} はBeta版のため、変更履歴の検査を省略します。`);
  process.exit(0);
}

const errors = checkChangelog(
  readFileSync(resolve(rootDir, "content", "about.md"), "utf-8"),
  tag
);

if (errors.length > 0) {
  console.error("content/about.md の変更履歴に不備があります:");
  for (const error of errors) {
    console.error(`  ${error}`);
  }
  process.exit(1);
}

console.log(`content/about.md の変更履歴に ${tag} が記載されています。`);
