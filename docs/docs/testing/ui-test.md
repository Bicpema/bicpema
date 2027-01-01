# UIテスト

## 概要

UIテストには [Playwright](https://playwright.dev/) を使用します。  
シミュレーションの表示・操作が正しく動作することを確認します。

## テスト対象

1シミュレーションにつき1本の通しテストで、次の操作を最初から最後まで続けて行います。該当する操作がないシミュレーションでは、ある操作だけを通します。

1. ページを開き、キャンバスが表示されること
1. 設定パネルを開いて設定を変えると描画が変わり、パネルを閉じられること
1. 開始、一時停止、再開、リセットの操作のとおりに描画が変わること
1. 画面サイズを変えても表示されること

入力値の補正や操作の細かい組み合わせは、[ユニットテスト](./unit-test.md#描画と画面操作のテスト)で検証します。画面幅ごとのレイアウトなど、ブラウザーでしか確認できない項目は通しテストに含めます。

テスト設定は [playwright.config.js](../../../playwright.config.js)、テストコードは `test/e2e/` 配下に配置します。

## 事前準備

Playwright（ブラウザー本体）をインストールします。

```bash
npx playwright install --with-deps chromium
```

## テストの実行

```bash
npm run test:e2e
```

`test:e2e` は実行前に `npm run build` で `static/vite/` を最新化し、[playwright.config.js](../../../playwright.config.js) の `webServer` 設定により `vite preview` を自動起動してテストします。Hugo サーバーの起動は不要です（`scripts/verify-simulation-runtime.js` と同様の方式）。

ブラウザ UI を表示しながら実行する場合:

```bash
npx playwright test --headed
```

特定のシミュレーションのみテストする場合:

```bash
npx playwright test test/e2e/doppler.spec.js
```

## 画面サイズ

[playwright.config.js](../../../playwright.config.js) の `projects` で、次の3つの画面サイズを実行します。いずれもChromiumを使います。

| project    | 端末の定義       |
| ---------- | ---------------- |
| `chromium` | `Desktop Chrome` |
| `mobile`   | `Pixel 7`        |
| `tablet`   | `iPad (gen 7)`   |

特定の画面サイズだけを実行する場合:

```bash
npx playwright test --project=mobile
```

表示の不具合で失敗するテストは、Issue番号を理由に書いた `test.fixme` で対象のprojectだけを除外し、不具合の修正時に外します。

## テストの書き方

[test/e2e/helpers/flow.js](../../../test/e2e/helpers/flow.js) の `test` と `openSimulation()` を使います。`test` は、操作中にページで例外が発生した場合にも失敗します。

```js title="test/e2e/vertical-throw-up.spec.js の例"
import { openSimulation, test } from "./helpers/flow.js";

test("初速度の設定から、開始・一時停止・再開・リセットまで操作できる", async ({
    page
}) => {
    const sim = await openSimulation(page, "vertical-throw-up");

    await sim.openPanel();
    await sim.expectChange(() => page.locator("#velocityInput").fill("50"));
    await sim.closePanel();

    await sim.expectPlayback({ labels: ["開始", "一時停止", "再開"] });

    await sim.expectResizable();
});
```

| 操作・確認                    | 内容                                                         |
| ----------------------------- | ------------------------------------------------------------ |
| `openPanel()`・`closePanel()` | 設定パネルを開閉する                                         |
| `expectChange(operate)`       | 描画が止まっている状態で操作し、描画が変わることを確認する   |
| `expectMoving()`              | 描画が動き続けていることを確認する                           |
| `expectPlayback()`            | 開始、一時停止、再開、リセットを続けて操作する               |
| `drag(from, to)`              | キャンバス上でドラッグする                                   |
| `expectResizable()`           | 画面サイズを変えるとキャンバスの大きさが変わることを確認する |

シミュレーションのキャンバス要素は、[test/e2e/helpers/canvas.js](../../../test/e2e/helpers/canvas.js) の `CANVAS` で指定します。`CANVAS` は `#p5Canvas` の直下にある表示中のcanvasを指すため、グラフ描画用の別canvasと区別できます。p5.js が自動生成する連番のid（`#defaultCanvas0` など）は、p5.js v2でずれることがあるため使いません。

## 画像比較テスト（レイアウト崩れの検出）

`toHaveScreenshot` で初期表示を基準画像と比較し、表示の重なりや崩れを検出します。テストは `test/e2e/visual/`、設定は [playwright.visual.config.js](../../../playwright.visual.config.js) にあり、[.github/workflows/visual-test.yml](../../../.github/workflows/visual-test.yml) がPull Requestごとに実行します。

対象は、読み込み直後は停止している `free-fall`・`spring`・`lens` の3件（デスクトップ幅とモバイル幅）です。操作した後にだけ起きる重なりは検出できません。

描画はOSやフォントで変わるため、CIと同じPlaywrightのDockerイメージ（Linux）で実行します。Linux以外ではテストをスキップします。

### 基準画像の更新手順

見た目を意図して変更した場合や、Playwrightのバージョンを上げた場合は、基準画像を作り直します。Playwrightを上げる場合は、ワークフローの `container.image` も同じバージョンに変更します。

1. 変更をpushしたブランチで、ワークフローを手動実行します。

    ```bash
    gh workflow run visual-test.yml --ref <ブランチ名>
    ```

1. 実行が終わったら、基準画像をダウンロードします。

    ```bash
    gh run download <実行ID> --name visual-snapshots --dir test/e2e/visual/__screenshots__
    ```

1. 画像を目で確認し、意図した差分だけであることを確かめてコミットします。

差分の内容は、失敗した実行のアーティファクト `visual-test-report` で確認できます。

### 全シミュレーションへの展開の判断

現時点では広げず、3件で運用します。基準画像がリポジトリに増えることと、意図した見た目の変更のたびに更新が必要になるためです。誤検出の頻度と検出できた不具合を見て、対象の追加を判断します。

## CI での実行

[.github/workflows/e2e-test.yml](../../../.github/workflows/e2e-test.yml) により、Pull Request では変更されたシミュレーションのテストのみ（共通コード・設定の変更時は全テスト）、タグの push 時には全シミュレーションのテストが自動実行されます。デプロイのワークフローでは実行しません。詳細は[テストの実行範囲](../development-flow.md#テストの実行範囲)を参照してください。
