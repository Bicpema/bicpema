import { describe, it, expect } from "vitest";
import {
  classifyChangedFiles,
  splitE2eFiles
} from "../../scripts/_lib/detectChangedTests.js";

const ALL = { scope: "all", simulations: [] };
const NONE = { scope: "none", simulations: [] };

describe("classifyChangedFiles", () => {
  it("シミュレーション配下の変更は、そのシミュレーションのみを対象にする", () => {
    const files = [
      "vite/simulations/doppler/main.js",
      "test/simulations/free-fall/physics.test.js",
      "test/e2e/spring.spec.js"
    ];
    expect(classifyChangedFiles(files, "unit")).toEqual({
      scope: "simulations",
      simulations: ["doppler", "free-fall"]
    });
    expect(classifyChangedFiles(files, "e2e")).toEqual({
      scope: "simulations",
      simulations: ["doppler", "spring"]
    });
  });

  it.each([
    "vite/ts/common.ts",
    "vite/css/common.css",
    "vite/_build/plugin.js",
    "package.json",
    "package-lock.json",
    "vite.config.js",
    "scripts/detect-changed-tests.js",
    "scripts/_lib/checkArticleSimulationLinks.js"
  ])("共通コード・設定の変更（%s）は全テストを対象にする", (file) => {
    const files = ["vite/simulations/doppler/main.js", file];
    expect(classifyChangedFiles(files, "unit")).toEqual(ALL);
    expect(classifyChangedFiles(files, "e2e")).toEqual(ALL);
  });

  it.each([
    "test/helpers/p5-recorder.js",
    "test/scripts/checkChangelog.test.js",
    "test/_build/resolveNavBackHref.test.js",
    "test/utils/load-assets.test.js",
    "scripts/check-changelog.js",
    ".github/workflows/unit-test.yml"
  ])("単体テストだけに関係する変更（%s）は、E2Eテストを実行しない", (file) => {
    expect(classifyChangedFiles([file], "unit")).toEqual(ALL);
    expect(classifyChangedFiles([file], "e2e")).toEqual(NONE);
  });

  it.each([
    "test/e2e/helpers/canvas.js",
    "playwright.config.js",
    ".github/workflows/e2e-test.yml"
  ])("E2Eテストだけに関係する変更（%s）は、単体テストを実行しない", (file) => {
    expect(classifyChangedFiles([file], "unit")).toEqual(NONE);
    expect(classifyChangedFiles([file], "e2e")).toEqual(ALL);
  });

  it.each([
    ["テストに関係しない変更", ["content/articles/doppler.md", "README.md"]],
    ["画像比較テストの変更", ["test/e2e/visual/layout.spec.js"]],
    ["変更なし", []]
  ])("%sの場合は実行不要と判定する", (_title, files) => {
    expect(classifyChangedFiles(files, "unit")).toEqual(NONE);
    expect(classifyChangedFiles(files, "e2e")).toEqual(NONE);
  });
});

describe("splitE2eFiles", () => {
  const createFiles = (/** @type {number} */ count) =>
    Array.from({ length: count }, (_, i) => `${String(i).padStart(2, "0")}.js`);

  it.each([
    [0, 0],
    [1, 1],
    [3, 1],
    [4, 2],
    [15, 5],
    [47, 5]
  ])("%i件のファイルを%i個のジョブに分ける", (fileCount, shardCount) => {
    const files = createFiles(fileCount);
    const shards = splitE2eFiles(files);
    expect(shards).toHaveLength(shardCount);
    expect(shards.flat().sort()).toEqual(files);
  });

  it("名前が連続するファイルを別のジョブに振り分ける", () => {
    expect(splitE2eFiles(["d.js", "b.js", "a.js", "c.js"])).toEqual([
      ["a.js", "c.js"],
      ["b.js", "d.js"]
    ]);
  });
});
