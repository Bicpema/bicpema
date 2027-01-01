// 変更されたファイルの一覧から、PRで実行すべきテストの範囲を判定する。

const SIMULATION_SOURCE = /^vite\/simulations\/([^/]+)\//;

// 変更されると単体テスト・E2Eテストの両方で全シミュレーションに影響しうるファイル
const SHARED_PATTERNS = [
  /^vite\//,
  /^vite\.config\.js$/,
  /^package(-lock)?\.json$/,
  /^\.nvmrc$/,
  // テストの範囲の判定方法
  /^scripts\/detect-changed-tests\.js$/,
  /^scripts\/_lib\/detectChangedTests\.js$/
];

/**
 * テストの種類ごとの判定ルール
 * - simulation: シミュレーション固有のファイル（1つ目のグループがシミュレーション名）
 * - common: 変更されると全テストの実行が必要なファイル
 */
const RULES = {
  unit: {
    simulation: [SIMULATION_SOURCE, /^test\/simulations\/([^/]+)\//],
    common: [
      ...SHARED_PATTERNS,
      /^test\/_build\//,
      /^test\/scripts\//,
      /^test\/utils\//,
      /^test\/helpers\//,
      /^scripts\//,
      /^\.github\/workflows\/unit-test\.yml$/
    ]
  },
  e2e: {
    simulation: [SIMULATION_SOURCE, /^test\/e2e\/([^/]+)\.spec\.js$/],
    common: [
      ...SHARED_PATTERNS,
      // 画像比較テスト（visual/）はvisual-test.ymlで実行する
      /^test\/e2e\/(?!visual\/)/,
      // vite/_build/ が読み込むため、ビルド結果に影響する
      /^scripts\/_lib\/checkArticleSimulationLinks\.js$/,
      /^playwright\.config\.js$/,
      /^\.github\/workflows\/e2e-test\.yml$/
    ]
  }
};

/** E2Eテストを並列に実行するジョブの最大数 */
const MAX_E2E_SHARDS = 5;
/** E2Eテストのジョブを1つ増やす目安のファイル数 */
const E2E_FILES_PER_SHARD = 3;

/**
 * @param {string[]} files 変更されたファイルのリポジトリルートからの相対パス
 * @param {keyof typeof RULES} type テストの種類
 * @returns {{ scope: "all" | "simulations" | "none", simulations: string[] }}
 *   - all: 共通コード・設定の変更があるため全テストを実行する
 *   - simulations: simulationsに挙げたシミュレーションのテストのみ実行する
 *   - none: テストに関係する変更がない
 */
export function classifyChangedFiles(files, type) {
  const { simulation, common } = RULES[type];
  /** @type {Set<string>} */
  const simulations = new Set();
  for (const file of files) {
    const name = simulation
      .map((pattern) => file.match(pattern)?.[1])
      .find(Boolean);
    if (name) {
      simulations.add(name);
    } else if (common.some((pattern) => pattern.test(file))) {
      return { scope: "all", simulations: [] };
    }
  }
  return {
    scope: simulations.size > 0 ? "simulations" : "none",
    simulations: [...simulations].sort()
  };
}

/**
 * E2Eテストのファイルを、並列に実行するジョブへ振り分ける。
 * 実行時間の長いテスト（cellophane系・3d-strata系）はファイル名が連続するため、
 * 先頭から区切らず1件ずつ順番に振り分けて、同じジョブに偏らないようにする。
 * @param {string[]} files 実行するE2Eテストのファイル
 * @returns {string[][]} ジョブごとのファイル（実行するファイルがない場合は空の配列）
 */
export function splitE2eFiles(files) {
  const count = Math.min(
    MAX_E2E_SHARDS,
    Math.ceil(files.length / E2E_FILES_PER_SHARD)
  );
  const sorted = [...files].sort();
  return Array.from({ length: count }, (_, shard) =>
    sorted.filter((_file, index) => index % count === shard)
  );
}
