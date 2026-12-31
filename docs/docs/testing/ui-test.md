# UIテスト

## 概要

UIテストには [Playwright](https://playwright.dev/) を使用します。  
シミュレーションの表示・操作が正しく動作することを確認します。

## テスト対象

- シミュレーションページが正常に表示されること
- 再生・停止ボタンが機能すること
- 設定パネル（スライダー・トグル等）が正しく動作すること
- キャンバスのリサイズが正常に行われること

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

シミュレーションのキャンバス要素は、[test/e2e/helpers/canvas.js](../../../test/e2e/helpers/canvas.js) の `CANVAS` で指定します。`CANVAS` は `#p5Canvas` の直下にある表示中のcanvasを指すため、グラフ描画用の別canvasと区別できます。p5.js が自動生成する連番のid（`#defaultCanvas0` など）は、p5.js v2でずれることがあるため使いません。

```js title="test/e2e/doppler.spec.js の例（抜粋）"
import { test, expect } from "@playwright/test";
import { CANVAS } from "./helpers/canvas.js";

test.beforeEach(async ({ page }) => {
    await page.goto("/vite/simulations/doppler/");
    await expect(page.locator("#loadingSpinner")).toBeHidden();
});

test("シミュレーションページが正常に表示される", async ({ page }) => {
    await expect(page.locator(CANVAS)).toBeVisible();
});

test("開始ボタンの操作でシミュレーションが動き出す", async ({ page }) => {
    const canvas = page.locator(CANVAS);

    await page.locator("#startButton").click();
    const before = await canvas.screenshot();
    await page.waitForTimeout(300);
    const after = await canvas.screenshot();

    // ボタン操作前後でキャンバスの描画内容（スクリーンショット）が変化していることを確認する
    expect(before.equals(after)).toBe(false);
});
```

再生/一時停止をボタン1つでトグルするシミュレーション（例: `free-fall` の `#playPauseButton`）では、ボタンの表示テキストの変化（`▶ 開始` → `一時停止` → `再開`）で状態切り替えを検証できます。詳細は [test/e2e/free-fall.spec.js](../../../test/e2e/free-fall.spec.js)・[test/e2e/doppler.spec.js](../../../test/e2e/doppler.spec.js)・[test/e2e/spring.spec.js](../../../test/e2e/spring.spec.js) を参照してください。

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
