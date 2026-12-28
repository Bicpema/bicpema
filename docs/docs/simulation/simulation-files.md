# ファイル構成（シミュレーション）

`vite/` ディレクトリの構成と、各ファイルの役割を説明します。

## `vite/` のディレクトリ構成

```text
vite/
├── _build/
│   ├── getHtmlInputsRecursively.js  # ビルド用ユーティリティ
│   └── resolveNavBackHref.js        # 戻るボタンの遷移先の決定
├── css/
│   └── tailwind.css                 # @bicpema/lib の共通スタイルを読み込む
├── types/
│   └── assets.d.ts                  # アセット読み込み用の型定義
└── simulations/
    ├── {simulation-name}/           # 各シミュレーション（例: doppler）
    │   ├── index.html
    │   └── ts/
    │       ├── index.ts
    │       ├── init.ts
    │       ├── state.ts
    │       ├── logic.ts
    │       ├── element-function.ts
    │       ├── class.ts
    │       └── graph.ts
    └── ...
```

使わないファイルは削除するため、構成はシミュレーションによって異なります。

## 共通ファイルの説明

共通の描画部品・UI部品・物理計算・Viteプラグインは、[bicpema-lib](https://github.com/Bicpema/bicpema-lib)（パッケージ名 `@bicpema/lib`）で管理しています。

### `vite/_build/getHtmlInputsRecursively.js`

`vite/simulations/` 以下の `index.html` を再帰的に収集し、Vite の `rollupOptions.input` に渡すユーティリティ関数です。

### `vite/_build/resolveNavBackHref.js`

シミュレーションへリンクしている解説記事から、ナビバーの戻るボタンの遷移先を決める関数です。`@bicpema/lib` のViteプラグインに渡します。

## シミュレーション内のファイル説明

### `index.html`

シミュレーションのエントリーポイントとなる HTML ファイルです。

- `./ts/index.ts` を `<script type="module">` で読み込む
- ナビバー・ローディングスピナー・設定ボタン・設定モーダルは `<bicpema-*>` タグで記述する
- 見た目は [TailwindCSS](https://tailwindcss.com/) のユーティリティクラスで指定する
- スクロールを禁止するため、`body` に `h-full overflow-hidden` を指定する

### `ts/index.ts`

シミュレーションのメインエントリーポイントです。

- `p5` を ES モジュールとしてインポート
- `../../../css/tailwind.css` をインポートしてスタイルを読み込む
- `const sketch = (p: p5) => { p.setup = ...; p.draw = ...; }; new p5(sketch);` でスケッチを定義する

基本構造は[シミュレーション実装方法](./index.md#実装パターン)を参照してください。

### `ts/init.ts`

初期化処理（フレームレートの設定、DOM要素のイベント登録、初期値の設定）を担当します。`p.setup` から呼び出します。

### `ts/state.ts`

シミュレーション全体で共有する状態（変数）を管理します。

```ts title="ts/state.ts の基本構造"
export const state: Record<string, unknown> = {};
```

### `ts/logic.ts`

シミュレーションの中心となるロジックを定義します。

### `ts/element-function.ts`

操作部品（ボタン・スライダーなど）のイベントハンドラーを定義します。

### `ts/class.ts`

シミュレーション固有のクラスを定義します。

### `ts/graph.ts`

グラフ描画の処理を定義します。

### `@bicpema/lib/canvas/canvas-controller.js`

キャンバスのサイズ制御を担当するクラスです。

- `fixedAspectRatio=true`（既定値）の場合、キャンバスを 16:9 の比率に固定し、ビューポート高さに合わせてクランプする
- `p.createCanvas()` / `p.resizeCanvas()` を `p5` インスタンス（`p`）経由で呼び出す
- オプションの一覧は[シミュレーションの実装方法](./index.md#実装パターン)を参照

```ts title="BicpemaCanvasController の使い方"
import { BicpemaCanvasController } from "@bicpema/lib/canvas/canvas-controller.js";

const canvasController = new BicpemaCanvasController();

// p.setup 内
canvasController.createCanvas(p);

// p.windowResized 内
canvasController.resizeCanvas(p);
```
