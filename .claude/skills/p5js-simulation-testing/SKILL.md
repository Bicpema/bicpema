---
name: p5js-simulation-testing
description: "vite/simulations/ 配下のシミュレーションの単体テスト（Vitest）と E2E テスト（Playwright）を追加・更新するワークフロースキルです。使用例: 物理計算のテスト追加、操作フローのE2Eテスト追加、テストのないシミュレーションの整備。シミュレーション本体の作成・改修には p5js-simulation を使います。"
argument-hint: "対象のフォルダー名と、確認したい内容"
---

# p5.js シミュレーションのテストスキル

## 前提

- テストの対象と配置は[テスト方針](../../../docs/docs/testing/index.md)に従います。書き方は[ユニットテスト](../../../docs/docs/testing/unit-test.md)と [UIテスト](../../../docs/docs/testing/ui-test.md)を参照します。
- テストのためのライブラリは追加せず、Vitest と Playwright を使います。

| 確認する内容                                                           | 種別       | 配置                                           |
| ---------------------------------------------------------------------- | ---------- | ---------------------------------------------- |
| 物理計算などの純粋な関数                                               | 単体テスト | `test/simulations/<フォルダー名>/*.test.js`    |
| `state` の読み書きで完結する状態遷移（クランプ、リセット、開始・停止） | 単体テスト | 同上                                           |
| 描画とDOMの操作（p5とDOMをモックする）                                 | 単体テスト | `test/simulations/<フォルダー名>/page.test.js` |
| 操作を最初から最後まで通した動作、画面のレイアウト                     | E2Eテスト  | `test/e2e/<フォルダー名>.spec.js`              |

## 手順

### 1. 対象を読む

`vite/simulations/<フォルダー名>/` の `index.html` と `ts/`、既存のテストを読み、確認する振る舞いを列挙します。正常値に加えて、入力の上限・下限、0、`NaN` などの境界値を含めます。

期待値は実装の出力を写さず、物理の式や仕様から求めます。実装と食い違う場合は、テストを実装に合わせず、ユーザーに報告します。

### 2. テストできる形にする

計算が `p` や実DOMに依存していてテストできない場合は、入力から出力を返す関数に切り出します。切り出しでは振る舞いを変えません。

```ts
// テストしにくい: p と state に直接依存する
export function updateVelocity(p: p5) {
    state.velocity = state.initial * p.cos(state.angle);
}

// テストしやすい: 入力から出力を計算するだけ
export function calculateVelocity(initial: number, angle: number): number {
    return initial * Math.cos(angle);
}
```

### 3. 単体テストを書く

- テストファイルは `.js` で書き、対象は `../../../vite/simulations/<フォルダー名>/ts/<ファイル名>.js` の形で import します。
- 描画と画面の操作は、`test/helpers/simulation.js` の `openSimulation()` で `index.html` ごと動かして確認します（例: `test/simulations/free-fall/page.test.js`）。使い方は[ユニットテスト](../../../docs/docs/testing/unit-test.md#描画と画面操作のテスト)を参照します。
- 関数を個別に確認するために `p5.Element` が必要な場合は、使うメソッドだけを持つモックを作ります（例: `test/simulations/free-fall/element-function.test.js`）。
- 共有の `state` は `beforeEach` で初期化し、テストの順序に依存させません。
- `@bicpema/lib` の部品のテストは書きません（bicpema-lib で管理します）。

### 4. E2Eテストを書く

1シミュレーションにつき1本の通しテストにします。設定の変更、開始、一時停止、再開、リセットを、最初から最後まで続けて操作します。入力値の補正などの個別の確認は、E2Eテストを増やさず単体テストに書きます。

- `test/e2e/helpers/flow.js` の `test` と `openSimulation()` を使います。
- メインのキャンバスは、`test/e2e/helpers/canvas.js` の `CANVAS` で指定します。
- ボタンや入力欄の id はシミュレーションごとに異なるため、`index.html` で確認します。
- 画面幅ごとのレイアウトなど、ブラウザーでしか確認できない項目は通しテストに含めます。

書き方の例は `test/e2e/free-fall.spec.js` を参照します。

## 完了条件

- [ ] `npm test` が通る
- [ ] `npm run typecheck` が通る
- [ ] `npm run lint` と `npm run format:check` が通る
- [ ] E2Eテストを追加・変更した場合は `npm run test:e2e -- test/e2e/<フォルダー名>.spec.js` が通る
- [ ] 追加したテストが、対象の振る舞いを壊すと失敗することを確認した
- [ ] 実行できなかった項目は、その理由を報告した
