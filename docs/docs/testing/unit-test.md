# ユニットテスト

## 概要

ユニットテストには [Vitest](https://vitest.dev/) を使用します。

## テスト対象

- `vite/_build/` 配下のビルドユーティリティ関数（例: `getHtmlInputsRecursively`）
- シミュレーションのロジック関数のうち、p5インスタンス（`p`）や実DOM要素に依存しない純粋な関数（例: `calculateVelocity(initial, angle)` のように入力から出力を計算するだけの関数）
- `state` オブジェクトの読み書きのみで完結する状態遷移関数（例: 入力値の上限・下限クランプ、リセット、開始/停止の切り替え）
- シミュレーションの描画と画面操作（p5とDOMをモックして、`index.html` とエントリーポイントを動かす）
- その他、シミュレーションから独立したロジック関数

!!! note
モックは、CSSによるレイアウト、実際の画素、音声などを再現しません。これらは [UIテスト](./ui-test.md)（Playwright）で検証してください。

## シミュレーションロジックをテスト可能にする

`vite/simulations/<slug>/ts/logic.ts` 等のロジックをユニットテスト対象にするには、`state` の読み書きや `p.` 呼び出しを関数内で直接行わず、次のように入出力が明確な純粋関数として切り出します。

```js title="logic.js の例"
// テストしやすい: 入力から出力を計算するだけ
export function calculateVelocity(initial, angle) {
    return initial * Math.cos(angle);
}

// テストしにくい: p や state に直接依存する
export function updateVelocity(p, state) {
    state.velocity = state.initial * p.cos(state.angle);
}
```

設計の考え方の詳細は [p5js-simulation-testing スキル](https://github.com/Bicpema/bicpema/blob/main/.claude/skills/p5js-simulation-testing/SKILL.md) を参照してください。

## 描画と画面操作のテスト

`test/helpers/simulation.js` の `openSimulation()` は、シミュレーションの `index.html` を読み込み、p5・DOM・Chart.jsをモックに差し替えてエントリーポイントを実行します。描画の呼び出しをフレームごとに記録するため、ブラウザーを使わずに操作の前後の描画を比べられます。

```js title="test/simulations/free-fall/page.test.js の例"
import { afterEach, beforeEach, expect, it } from "vitest";
import {
    closeSimulation,
    expectPlayback,
    openSimulation
} from "../../helpers/simulation.js";

/** @type {import("../../helpers/simulation.js").SimulationPage} */
let page;

beforeEach(async () => {
    page = await openSimulation("free-fall");
    page.settle();
});

afterEach(closeSimulation);

it("開始で動き、一時停止で止まり、リセットで戻る", () => {
    expectPlayback(page);
});

it("高さは範囲内へ補正する", () => {
    expect(page.fill("#heightInput", "999")).toBe("100");
});
```

| 操作・確認                                  | 内容                                                               |
| ------------------------------------------- | ------------------------------------------------------------------ |
| `page.click()`・`fill()`・`type()`          | 要素を押す、値を入力して確定する、確定せずに入力する               |
| `page.drag()`・`pressMouse()`・`pressKey()` | canvas上のマウス操作、キー操作                                     |
| `page.run(count)`・`settle()`               | 描画ループが動いている間だけフレームを進め、描画を表す文字列を返す |
| `page.texts()`・`argsOf(name)`              | 最後のフレームで描いた文字列、指定した描画関数の引数               |
| `page.resize(width, height)`                | 画面の大きさを変える                                               |
| `expectPlayback()`                          | 開始・一時停止・リセットの一連の動作を確認する                     |
| `expectModalToggles()`                      | 設定パネルの開閉を確認する                                         |
| `expectDrawingToChange()`                   | 操作の前後で描画が変わることを確認する                             |

描画関数に `NaN` を渡した場合は、テストが失敗します。開くたびにモジュールを読み込み直すため、`state` の初期化は不要です。

共通部品（`@bicpema/lib`）のテストは [bicpema-lib](https://github.com/Bicpema/bicpema-lib) で管理します。

## テストの実行

```bash
npm test
```

`vite.config.js` の `test` キーの設定に従い、`test/**/*.{test,spec}.{js,mjs}` のパターンに一致するファイルが実行されます。

実行を速くするために `isolate: false` を指定しており、同じworkerで実行されるテストファイルはモジュールを共有します。シミュレーションの `state` などの共有状態は、テストが使う値を `beforeEach` で初期化してください。実行順に依存しないかは、`npm test -- --sequence.shuffle --maxWorkers=1` で確認できます。

## カバレッジの計測

```bash
npm run test:coverage
```

単体テストを実行し、カバレッジをターミナルに表示します。行ごとの結果は、出力先の `coverage/` にある `index.html` をブラウザーで開いて確認します。E2Eテストで実行されたコードは含みません。

計測の対象と除外は、`vite.config.js` の `test.coverage` で指定します。

| 区分 | パターン            | 内容                                                             |
| ---- | ------------------- | ---------------------------------------------------------------- |
| 対象 | `vite/**/*.{ts,js}` | テストから読み込まれないファイルも、未実行として集計します       |
| 除外 | `vite/**/*.d.ts`    | 型定義ファイルは実行されるコードを持たないため、集計に含めません |

閾値は設定していないため、カバレッジの値によってCIが失敗することはありません。

## テストファイルの配置

テストファイルは `test/` ディレクトリ以下に配置します。シミュレーションのロジックをテストする場合は `test/simulations/<slug>/` 以下に置きます。

```text
test/
├── _build/
│   └── getHtmlInputsRecursively.test.js
└── simulations/
    └── free-fall/
        ├── ball.test.js
        └── element-function.test.js
```

## テストの書き方

Vitest は Jest 互換の API を提供しています。

```js title="test/_build/getHtmlInputsRecursively.test.js"
import { describe, it, expect } from "vitest";
import { getHtmlInputsRecursively } from "../../vite/_build/getHtmlInputsRecursively.js";

describe("getHtmlInputsRecursively", () => {
    it("指定ディレクトリ以下の index.html を収集する", () => {
        // テストコード
    });
});
```

## 型チェック

`vite/_build/` ・ `scripts/` ・ `test/`（`test/e2e/` を含む）などのJSDocコメントに対してTypeScriptによる型チェックを実行できます。

```bash
npm run typecheck
```

対象は `tsconfig.json` の `include` に列挙されたファイルです。シミュレーションのロジックに型チェックを追加する場合は、対象ディレクトリを `include` に追加してください。`strict: true` が有効化されているため、新規・既存を問わずすべての対象ファイルで厳格な型チェックが適用されます。

シミュレーションの実装は `vite/simulations/**/*.ts` として`.ts`化済みです。実装パターンの詳細は [シミュレーション実装方法](../simulation/index.md#実装パターン) を参照してください。

## CI での実行

`.github/workflows/` の `typecheck.yml`・`unit-test.yml` により、プルリクエスト作成時と `main` ブランチへのpush時に型チェック（`npm run typecheck`）・ユニットテスト（`npm test`）が自動実行されます。プルリクエストでのユニットテストは、変更されたシミュレーションのみが対象です（共通コード・設定の変更時は全体）。各ワークフローの一覧は[開発フローのGitHub Actions](../development-flow.md#github-actions)を参照してください。
