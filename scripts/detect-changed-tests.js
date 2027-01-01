// PRで実行するテストの範囲を、変更されたファイルから判定する。
// 判定結果はGitHub Actionsのステップ出力（GITHUB_OUTPUT）に書き出す。
// 依存パッケージのインストール前に実行するため、Node.jsの標準モジュールだけを使う。
//
// - unit-scope: ユニットテストの範囲。all（全テスト）/ simulations（対象のみ）/ none（実行不要）
// - unit-targets: 実行するユニットテストのディレクトリ（空白区切り）
// - e2e-shards: 並列に実行するジョブごとのE2Eテストのファイル（空白区切りの文字列のJSON配列。実行不要の場合は[]）
//
// 使い方:
//   node scripts/detect-changed-tests.js <base> [head]
//   node scripts/detect-changed-tests.js --all  # 変更ファイルによらず全テストを対象にする

import { execFileSync } from "node:child_process";
import { appendFileSync, existsSync, readdirSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import {
  classifyChangedFiles,
  splitE2eFiles
} from "./_lib/detectChangedTests.js";

const rootDir = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const [base, head = "HEAD"] = process.argv.slice(2);

if (!base) {
  console.error(
    "使い方: node scripts/detect-changed-tests.js <base> [head] または --all"
  );
  process.exit(1);
}

const changedFiles =
  base === "--all"
    ? []
    : execFileSync("git", ["diff", "--name-only", base, head], {
        cwd: rootDir,
        encoding: "utf-8"
      })
        .split("\n")
        .filter(Boolean);

/** @param {"unit" | "e2e"} type テストの種類 */
const detect = (type) =>
  base === "--all"
    ? { scope: "all", simulations: [] }
    : classifyChangedFiles(changedFiles, type);

const unit = detect("unit");
const e2e = detect("e2e");

// テストが存在するシミュレーションのみ対象にする（テスト0件でVitest・Playwrightが失敗するのを避ける）
const unitTargets = unit.simulations
  .map((name) => `test/simulations/${name}/`)
  .filter((target) => existsSync(resolve(rootDir, target)));
const e2eFiles =
  e2e.scope === "all"
    ? readdirSync(resolve(rootDir, "test/e2e"))
        .filter((file) => file.endsWith(".spec.js"))
        .map((file) => `test/e2e/${file}`)
    : e2e.simulations
        .map((name) => `test/e2e/${name}.spec.js`)
        .filter((target) => existsSync(resolve(rootDir, target)));

const outputs = {
  "unit-scope": unit.scope,
  "unit-targets": unitTargets.join(" "),
  "e2e-shards": JSON.stringify(
    splitE2eFiles(e2eFiles).map((files) => files.join(" "))
  )
};

for (const [key, value] of Object.entries(outputs)) {
  console.log(`${key}=${value}`);
  if (process.env.GITHUB_OUTPUT) {
    appendFileSync(process.env.GITHUB_OUTPUT, `${key}=${value}\n`);
  }
}
