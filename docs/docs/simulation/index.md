# シミュレーション実装方法

## 実装の流れ

```mermaid
flowchart TD
  A[npm run new:simulation を実行] --> B[日本語名・英語名を入力]
  B --> C[vite/simulations/シミュレーション名/ が生成される]
  C --> D[index.html / TypeScript を実装]
  D --> E[hugo server + npm run dev で動作確認]
  E --> F[content/post/ に記事を追加]
  F --> G[PR を作成してマージ]
```

## 関連ページ

- [ファイル構成（リポジトリ全体）](./repository-files.md) — リポジトリ全体のディレクトリ構成
- [ファイル構成（シミュレーション）](./simulation-files.md) — `vite/` ディレクトリの構成

## 雛形の生成

リポジトリルートで以下を実行します。

```bash
npm run new:simulation
```

このコマンドは[Bicpema/bicpema-cli](https://github.com/Bicpema/bicpema-cli)（`@bicpema/cli`）の `bicpema new` を実行します。雛形を変更する場合は、`bicpema-cli` で変更してタグを作成し、本リポジトリの参照するタグを更新します。

対話形式で以下を入力します。

| 項目                     | 例               |
| ------------------------ | ---------------- |
| 日本語名                 | `ドップラー効果` |
| 英語名（ハイフン区切り） | `doppler`        |

実行後、`vite/simulations/doppler/` に基本テンプレートが生成されます。

生成された `ts/index.ts` には、共通コンポーネント（`@bicpema/lib/components/`）の使用例が含まれており、ビルドするとサンプルの矢印・点線が表示されます。

- `Arrow`（`SimComponent`）: `update()` / `draw(p)` で更新・描画する、状態を持つ矢印
- `drawDashedLine` / `drawArrowWithLabel`: 状態を持たない描画関数

実装を始める際は、`index.ts` 内の「共通コンポーネントの使用例」ブロックと `demoArrow` を削除し、必要な部品に置き換えてください。

## 実装パターン

シミュレーションは **p5 インスタンスモード** で実装します（[Issue #512](https://github.com/Bicpema/bicpema/issues/512)）。p5.jsのAPIを`window`のグローバル関数として定義するグローバルモードは使用しません。

### ES モジュール + p5 インスタンスモード（標準）

シミュレーションの標準構成です。新規シミュレーションは`npm run new:simulation`が生成するひな形（[`bicpema-cli`の`templates/simulation/`](https://github.com/Bicpema/bicpema-cli/tree/main/templates/simulation)）がこの構成に沿っているため、そのまま実装を進めてください。

```txt
vite/simulations/{name}/
├── index.html
└── ts/
    ├── index.ts               # エントリーポイント（p5 スケッチの定義）
    ├── init.ts                # 初期化処理
    ├── state.ts               # 共有状態の管理
    ├── logic.ts               # シミュレーションのロジック
    ├── element-function.ts    # UI コントロールのイベントハンドラー
    ├── class.ts               # クラス定義
    └── graph.ts               # グラフ描画処理
```

キャンバスサイズ制御（`BicpemaCanvasController`）やローディングスピナー制御は共通パッケージ[`@bicpema/lib`](https://github.com/Bicpema/bicpema-lib)の共通モジュールとして提供されており、各シミュレーションからimportして利用します。

`index.ts` の基本構造:

```ts
import p5 from "p5";
import "../../../css/tailwind.css";
import { BicpemaCanvasController } from "@bicpema/lib/canvas/canvas-controller.js";
import { hideLoadingSpinner } from "@bicpema/lib/ui/loading-spinner.js";
import {
    settingInit,
    elementSelectInit,
    elementPositionInit,
    valueInit
} from "./init.js";

const sketch = (p: p5) => {
    const canvasController = new BicpemaCanvasController();
    let isFirstDraw = true;

    p.setup = () => {
        canvasController.createCanvas(p);
        settingInit(p);
        elementSelectInit(p);
        elementPositionInit(p);
        valueInit(p);
    };

    p.draw = () => {
        // 毎フレームの描画処理

        if (isFirstDraw) {
            isFirstDraw = false;
            hideLoadingSpinner();
        }
    };

    p.windowResized = () => {
        canvasController.resizeCanvas(p);
        elementPositionInit(p);
    };
};

new p5(sketch);
```

`BicpemaCanvasController`はオプションオブジェクトを1つ受け取ります。すべて省略可能で、既定値は標準の2D・全画面・16:9固定表示になるよう設定されています。

| オプション          | 型                       | 既定値     | 説明                                                                                                  |
| ------------------- | ------------------------ | ---------- | ----------------------------------------------------------------------------------------------------- |
| `fixedAspectRatio`  | `boolean`                | `true`     | `true`の場合、16:9比率を維持したままキャンバスを配置する。`false`の場合は利用可能領域いっぱいに広がる |
| `is3D`              | `boolean`                | `false`    | `true`の場合、WEBGLモードの3Dキャンバスを生成する                                                     |
| `widthRatio`        | `number`（`0.0`〜`1.0`） | `1.0`      | 算出した幅に対して掛け合わせる比率                                                                    |
| `heightRatio`       | `number`（`0.0`〜`1.0`） | `1.0`      | 算出した高さに対して掛け合わせる比率                                                                  |
| `panelSelector`     | `string \| null`         | `null`     | 指定した場合、そのDOM要素のサイズをウィンドウサイズの代わりに利用可能領域として使用する               |
| `bottomBarSelector` | `string \| null`         | `null`     | 指定した場合、そのDOM要素の高さ（+4px）を利用可能な高さから差し引く                                   |
| `heightMode`        | `"aspect" \| "half"`     | `"aspect"` | `"half"`の場合、アスペクト比の計算を行わず、利用可能な高さの半分をそのままキャンバスの高さにする      |

既定値以外を指定する場合は、必要なオプションのみを渡します。

```ts
// 3Dシミュレーションで、パネル要素を利用可能領域とする例
const canvasController = new BicpemaCanvasController({
    is3D: true,
    panelSelector: "#p5Canvas"
});
```

### 描画・UI部品のコンポーネント化

複数のシミュレーションで重複しがちな描画部品は、[bicpema-lib](https://github.com/Bicpema/bicpema-lib)の `src/components/` 配下に共通コンポーネントとして切り出します（[Issue #818](https://github.com/Bicpema/bicpema/issues/818)）。

- **共通インターフェース**: `components/sim-component.ts` の `SimComponent`（`update()` で状態更新、`draw(p)` で描画、`reset()` で初期状態へ戻す、`dispose()` でリソース解放）。一時停止中は `update()` を呼ばず `draw(p)` のみ呼ぶことで、[パフォーマンス方針](#パフォーマンス方針)の描画抑制に沿えます。
- **部品のまとめ管理**: `components/component-group.ts` の `ComponentGroup` が複数の `SimComponent` を束ね、`update()` / `draw(p)` / `reset()` / `dispose()` を一括で呼びます。コンストラクターに「一時停止中か」を返す関数を渡すと、一時停止中は `update()` をスキップして `draw(p)` のみ実行します（`new ComponentGroup(() => !isPlaying)` のように使います）。
- **設定値の反映**: 設定パネルの値は、呼び出し側（`onChange` 等のハンドラー）が部品のプロパティへ直接代入します（例: `arrow.color = ...`）。イベントバスやリアクティブ化は行いません。
- **配置場所**: 1ファイル1コンポーネント（ケバブケース）で bicpema-lib の `src/components/` に置きます。シミュレーション固有の部品は従来どおり各シミュレーションの `ts/class.ts` に置きます。
- **提供済みの部品**: 矢印（`arrow.ts`）・点線（`dashed-line.ts`）・情報パネル（`info-panel.ts`、[情報パネルの使い方](#情報パネルの使い方)）・座標系（`coordinate-system.ts`、p5非依存の物理座標とピクセルの変換）・Chart.jsのグラフ（`chart-line.ts`、[ChartLineの使い方](#chartlineの使い方)）。使用例は`npm run new:simulation`が生成するひな形の`ts/index.ts`にあります。再生・停止ボタンのバインディングは従来どおり `ui/play-controls.ts` が担います。
- **描画状態の規約**: 部品は描画の前後で`stroke`・`strokeWeight`・`fill`・`textSize`・`textAlign`などの描画状態を呼び出し側へ残さないよう、内部で`push()`/`pop()`により閉じます。呼び出し側は、部品の描画後に前の描画状態へ依存せず、必要な`stroke`/`fill`を自分で設定してください（例: 矢印の後にテキストを描く場合は`fill`を明示する）。
- **関数とクラスの選び方**: 関数は、引数だけで描画が決まり、フレームをまたいで保持すべき状態がない場合に使います。クラスは、座標や色などを保持して更新・再描画する場合に使います。どちらの場合も上記の描画状態の規約に従います。
- **既存シミュレーションの移行**: 一括移行はせず、修正するタイミングで段階的に移行します。移行済み: `force-decomposition` / `slope-force-decomposition` / `force-composition` / `archimedes-principle` / `three-force-equilibrium` / `velocity-composition` / `tate-yoko-wave` / `cart-work-ruler` / `train-acceleration` / `elastic-force` / `vertical-throw-down` / `first-law-of-thermodynamics` / `standing-wave`（矢印）。
- **Storybook**: UI部品の確認用のStorybookは、部品と同じ[Bicpema/bicpema-lib](https://github.com/Bicpema/bicpema-lib)で管理しています（[公開ページ](https://bicpema.github.io/bicpema-lib/)）。起動方法とstoryの追加方法は同リポジトリのREADMEを参照してください。
    - 部品の公開名やパスを変更する場合は、bicpema-libのstoryと本リポジトリの両方で追従してください。

#### 重複している部品の候補一覧

`vite/simulations/`（45件）を調査した、重複部品の候補です（[Issue #819](https://github.com/Bicpema/bicpema/issues/819)、2026-10-17時点）。切り出しは、この一覧を元に後続Issueで優先度の高いものから進めます。一覧は切り出しや移行が進むたびに更新してください。

| 部品                         | 重複の状況                                                                                                                                                                                                                                                                  | 切り出し先（案）                                                                          | 状態                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| ---------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 矢印                         | `drawArrow`を独自定義していた7件（`archimedes-principle` / `three-force-equilibrium` / `velocity-composition` / `force-composition` / `tate-yoko-wave` / `slope-force-decomposition` / `force-decomposition`）は、ラッパーを除去して共通の`drawArrow`を直接呼ぶ形に移行済み | `components/arrow.ts`                                                                     | 提供済み。`force-decomposition`・`slope-force-decomposition`・`force-composition`・`archimedes-principle`・`three-force-equilibrium`・`velocity-composition`・`tate-yoko-wave`は移行済み。線と三角形で手書きしていた`cart-work-ruler`（速度）・`train-acceleration`・`elastic-force`・`vertical-throw-down`・`first-law-of-thermodynamics`・`standing-wave`（x軸）も移行済み（[Issue #1045](https://github.com/Bicpema/bicpema/issues/1045)）                                                                                                                                         |
| 矢印（用途別の派生）         | `drawArrowWithLabel`（`velocity-composition` / `force-composition`）、`drawForceArrow`（`cart-work-ruler` / `force-and-acceleration`）、`drawFlowArrow`（`magnetic-field-straight`）、`arrow`（`normal-force`）など                                                         | `components/arrow.ts`にラベル付きの描画を追加し、派生は共通の矢印を呼ぶ形にする           | `drawArrowWithLabel`を提供済み。`force-composition`は共通の関数を直接呼ぶ形に移行済み（`velocity-composition`のラベル付き矢印は背景付きの独自ラベルのため`drawVelocityArrow`として残している）。`cart-work-ruler`（`drawForceArrow`）も移行済み。残すもの: `force-and-acceleration`（線を矢印の頭の手前で止める・太さ5で、共通の矢印だと先端がはみ出して見た目が変わる）、`magnetic-field-straight`（WEBGLの円錐で描く3D矢印）、`normal-force`（斜面の角度に応じた頭だけの三角形）                                                                                                    |
| グラフ（Chart.js）           | Chart.jsを直接使うグラフが`cellophane` / `cellophane-color-2` / `cellophane-color-2d-animation` / `spring` / `uniform-linear-motion`にあった                                                                                                                                | `components/chart-line.ts`の`ChartLine`                                                   | 移行済み（[bicpema-lib#97](https://github.com/Bicpema/bicpema-lib/issues/97)）                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| グラフ（p5描画）             | p5で`elastic-force` / `half-life` / `specific-heat-and-heat-capacity` / `conservation-of-heat-and-specific-heat` / `visualization-of-heat-transfer`がグラフを描いていた                                                                                                     | `ChartLine`をp5のcanvasに重ねる                                                           | 移行済み（[bicpema-lib#97](https://github.com/Bicpema/bicpema-lib/issues/97)）。`components/plot-area.ts`は使わなくなったため削除                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| 情報パネル                   | 各シミュレーションが`drawInfoPanel`・`drawXYInfoPanel`・`drawSlopeInfoPanel`やDOMの`#infoPanel`を個別に実装していた（文字サイズが11〜39で混在）                                                                                                                             | `components/info-panel.ts`（p5版）と`@bicpema/lib/tailwind.css`の`.info-panel*`（DOM版）  | 提供済み。p5版7件・DOM版2件を移行済み                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| 座標軸・グリッド             | `drawGrid`・`drawAxes`（いずれも移行済み。独自定義は`check:duplicate-components`で検出）                                                                                                                                                                                    | `components/coordinate-system.ts`（座標変換）→ `components/grid.ts`・`components/axes.ts` | `CoordinateSystem`（原点・スケール・Y軸反転・原点基準のグリッド値）と、それを使う`drawGrid`（`grid.ts`）を提供済み。`wave-reflection`・`standing-wave`・`force-composition`・`oscilloscope`・`force-decomposition`の`drawGrid`も移行済み。`axes.ts`（`drawAxes`）も提供済みで、`force-decomposition`・`force-composition`・`half-life`・`tate-yoko-wave`は軸を移行済み                                                                                                                                                                                                                |
| 点線                         | `drawDashed`: `force-decomposition` / `slope-force-decomposition`（同一実装）。同様の処理: `force-composition` / `lens` / `normal-force`                                                                                                                                    | `components/dashed-line.ts`                                                               | 提供済み。`force-decomposition`・`slope-force-decomposition`・`force-composition`・`lens`・`action-reaction`に加え、直線の破線を`drawingContext.setLineDash`で描いていた`vertical-throw-down`・`vertical-throw-up`・`free-fall`・`air-column`・`three-force-equilibrium`・`force-and-acceleration`・`elastic-force`・`conservation-of-heat-and-specific-heat`・`visualization-of-heat-transfer`も移行済み。残すもの: `normal-force`は一点鎖線（`[10, 5, 2, 5]`）で`drawDashedLine`の等間隔の点線では表現できない。`wave-reflection`は破線が曲線のため直線用の`drawDashedLine`の対象外 |
| 再生・停止・リセットボタン   | 全件が`bindToggleControls` / `bindStartStopControls`を利用済み（リセットボタンのみのシミュレーションは`bindResetControl`）                                                                                                                                                  | 既存の`ui/play-controls.ts`を継続（クラス化は不要）                                       | 移行済み                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| ボタンのマークアップ         | 再生・リセットボタンのHTML（Tailwindクラス）が各`index.html`にコピーされている                                                                                                                                                                                              | `<bicpema-play-controls>`と共通クラス（`.btn-*`）                                         | 移行済み（[経緯](#再生リセットボタンのマークアップの共通化判断)）                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| 初期化・イベントハンドラー群 | `drawSimulation`（30件）、`elCreate`（29件）、`initValue`（27件）、`settingInit`（15件）、`onReset`（13件）、`onPlayPause`（11件）などが同名で各シミュレーションに存在する                                                                                                  | 中身はシミュレーション固有のため、共通化の対象外（ひな形の構成で揃っている）              | 対象外                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |

#### 再生・リセットボタンのマークアップの共通化判断

[Issue #848](https://github.com/Bicpema/bicpema/issues/848)では、配置・個数・ID・色・ラベルの差異が大きいため「共通化しない」と判断していました。`@bicpema/lib` v0.4.0で`<bicpema-play-controls>`と汎用ボタンの共通クラスが追加されたため、[Issue #1070](https://github.com/Bicpema/bicpema/issues/1070)でこの判断を改め、ID・色・ラベル・配置をタグに揃えて移行しました。使い方は[共通UIコンポーネント](#共通uiコンポーネント)を参照してください。

#### グラフ描画の設計

グラフはすべて`ChartLine`（Chart.js）で描画します（[bicpema-lib#97](https://github.com/Bicpema/bicpema-lib/issues/97)）。[Issue #847](https://github.com/Bicpema/bicpema/issues/847)ではChart.js版とp5版を統合しない設計にしていましたが、見た目と実装を揃えるために方針を変更しました。

- 色・フォント・線の太さ・グリッドは`ChartLine`の既定値（Chart.jsの標準）を使います。
- p5で描いていた軸の矢印などの独自装飾は再現しません。
- 文字の大きさはCSSピクセルで固定のため、canvasの拡大・縮小には追従しません。
- p5で`drawGraph`などのグラフ描画を新しく実装しないでください。

#### 情報パネルの使い方

`components/info-panel.ts` は、数値を一覧で見せる情報パネルを状態を持たない関数として提供します（[Issue #883](https://github.com/Bicpema/bicpema/issues/883)）。シミュレーションごとに`drawInfoPanel`を独自実装せず、「ラベル・数値・単位の行リスト」と表示位置だけを渡します。

- `drawInfoPanel(p, rows, options)`: 影つきの白いカードに行を並べて描画し、配置結果（`x` / `y` / `width` / `height`）を返します。シミュレーション側に同名の関数がある場合は、`import { drawInfoPanel as drawInfoPanelComponent }` のように別名で読み込みます。
- 行（`InfoPanelRow`）は `label` / `value`（整形済みの文字列）/ `unit` が基本です。同じ行に角度などを並べたい場合は `secondValue` / `secondUnit`、数値の色は `color`、グループの区切りは `dividerAbove` で指定します。
- 位置は `x` / `y` と `anchorX`（`"left"` / `"right"`）・`anchorY`（`"top"` / `"bottom"`）で指定します。長いラベルがある場合は `labelWidth` で広げます。
- **文字サイズは3段階**（ラベル13・数値20・単位13）です。数値は等幅フォントの太字で右揃えにするため、値が変わっても桁がぶれません。サイズ・色・余白・角丸・影・行間は `INFO_PANEL_STYLE` に集約しているので、見た目を変える場合はここだけを編集します。
- 描画状態は `push()` / `pop()` で閉じています。`font` オプションには、ラベルと単位に使うp5のフォントを渡せます（既定は現在のフォント）。
- 位置・サイズの計算だけが必要な場合は、p5に依存しない `layoutInfoPanel(rows, options)` を使います。
- **DOM版**: HTMLで情報パネルを作るシミュレーションは、`@bicpema/lib/tailwind.css` の `.info-panel` / `.info-panel-row` / `.info-panel-row-divided` / `.info-panel-label` / `.info-panel-value` / `.info-panel-unit` / `.info-panel-note` を使います（p5版と同じ見た目になるよう値を揃えています）。JavaScriptからは `.info-panel-value` の要素に数値だけを書き込みます。
- 移行済み: `force-and-acceleration` / `velocity-composition` / `slope-cart-motion` / `train-acceleration` / `force-composition` / `force-decomposition` / `slope-force-decomposition`（p5版）、`cart-work-ruler` / `magnetic-field-straight`（DOM版）。

```ts
import {
    drawInfoPanel,
    INFO_PANEL_STYLE
} from "@bicpema/lib/components/info-panel.js";

drawInfoPanel(
    p,
    [
        { label: "速度 v", value: v.toFixed(2), unit: "m/s" },
        {
            label: "加速度 a",
            value: a.toFixed(2),
            unit: "m/s²",
            color: "rgb(220, 50, 50)"
        }
    ],
    {
        x: V_W - INFO_PANEL_STYLE.margin,
        y: V_H - INFO_PANEL_STYLE.margin,
        anchorX: "right",
        anchorY: "bottom"
    }
);
```

#### ChartLineの使い方

`components/chart-line.ts` の `ChartLine` は、Chart.jsの折れ線・散布図を扱う `SimComponent` です（[Issue #855](https://github.com/Bicpema/bicpema/issues/855)）。

- コンストラクターに canvas の ID（`canvasId`）・`type`（`scatter` / `line`、省略時は `scatter`）・軸設定（`axes`、複数軸可）・データセット設定（`datasets`）を渡します。`title`・`showLegend` も指定できます。
- データ配列は参照渡しです。シミュレーション側で配列へ点を追加し、`update()` を呼ぶと `data` と `scales.*.max` だけを更新して `chart.update("none")` を呼びます（`destroy()` による再生成はしません）。
- 軸に `maxRatio` を指定すると、`update()` のたびに最大値を「実データの最大値 × `maxRatio`」へ自動調整します（下限は `minMax`、省略時は初期の `max`）。2軸の場合は、データセットの `yAxisID` が一致する軸だけで最大値を求めます。
- Chart.jsは `createLazyImporter` で遅延読み込みします。初回の `update()` で読み込みを始め、完了後にチャートを生成します。読み込みに失敗した場合は再試行せず、ログのみ出力します。
- `reset()` はデータ配列を空にして軸の最大値を初期値へ戻し、`dispose()` はチャートを `destroy()` します。`draw(p)` は何もしません（Chart.js自身が描画するため）。
- v-t / y-t のように複数の canvas が必要な場合は、`ChartLine` を canvas ごとに生成します。
- 軸の `max` を省略すると、Chart.jsがデータから範囲を決めます（負の値を含むデータ向け）。
- `label` / `color` / `fillColor` / `data`（配列の差し替え）と軸の `title` は、書き換えると次の `update()` で反映されます。グラフのタイトルは `setTitle()` で変更します。
- 目盛りは `tickStep`（間隔）・`tickValues`（位置）・`tickFormat`（表記）・`hideTicks`（非表示）で指定します。
- データセットは `pointRadius`・`borderWidth`・`borderDash`・`fillColor`・`tension`・`showLine`・`hideInLegend`・`pointLabel`（点の横の文字列）を指定できます。
- 暗い背景では `textColor` と `gridColor` を指定します。
- Chart.jsは番号の小さいデータセットを手前に描くため、現在の点は先頭に置きます。
- 軸の最大値を `maxRatio` で表せない場合（上限の固定、初期条件に応じた値など）は、シミュレーション側で軸設定の `max` を更新したうえで `setAxisMax()` を呼び、`update()` を呼びます。データ配列は参照渡しのため、リセット時は `data.length = 0` のように同じ配列を空にしてください。

```ts
const vtGraph = new ChartLine({
    canvasId: "vtCanvas",
    title: "v-t グラフ",
    axes: [
        { id: "x", direction: "x", title: "時間 t [s]", max: 5 },
        {
            id: "y",
            direction: "y",
            title: "速度 v [m/s]",
            color: "rgb(220, 60, 60)",
            max: 10,
            maxRatio: 1.2
        }
    ],
    datasets: [
        { label: "速度 v (m/s)", color: "rgb(220, 60, 60)", data: vtData }
    ]
});
// 毎フレーム（再生中のみ）
vtGraph.update();
```

#### p5のcanvasにグラフを重ねる

p5で描くシミュレーションの中にグラフを置く場合は、グラフ用のHTML要素を `position: absolute` で用意し、`@bicpema/lib/canvas/canvas-overlay.js` の `placeOnCanvas()` でp5のcanvas上の矩形（仮想座標）に合わせます。`setup` と `windowResized` で呼び出してください。実装例は `elastic-force` の `ts/graph.ts` です。

- グラフの要素は、p5のcanvasと同じ `offsetParent` を持つ位置に置きます。
- canvasを要素指定で選ぶ場合は、グラフのcanvasを拾わないように `#p5Canvas > canvas` を使います。
- Chart.jsのcanvasは背景が透明なため、p5で描くパネルと重ならない位置に配置します。

#### 重複定義の検査

`npm run check:duplicate-components`（CIの`check-duplicate-components.yml`でも実行）が、`vite/simulations/` 内で `drawArrow` / `drawArrowWithLabel` / `drawDashed` / `drawDashedLine` / `drawGrid` / `drawAxes` / `drawGraph` / `drawPlotArea` / `drawPolyline` などの共通部品と同種の関数を独自に定義していないかを検査します（対象の関数名は `scripts/_lib/checkDuplicateComponents.js` の `COMPONENT_FUNCTION_NAMES`）。未移行の既存分は `scripts/duplicate-components-allowlist.json` に `シミュレーション名:関数名` 形式で登録します（現在は空です。共通部品と処理が異なる関数は、登録せずに用途が分かる名前にします）。新しい重複はCIで失敗し、移行して解消済みなのに許可リストへ残っているエントリも失敗するため、移行時は許可リストから削除してください。検査対象の関数名を増やす場合は `scripts/_lib/checkDuplicateComponents.js` の `COMPONENT_FUNCTION_NAMES` に追加します。

優先度は、重複数と実装の同一性から、矢印の派生 → 点線 → 座標軸・グリッド → グラフの順を推奨します。

## 実装上の注意

- スクロールが発生しないよう、`body` に `h-full overflow-hidden` を指定する
- ナビバー・ローディングスピナー・設定ボタン・設定モーダルの外枠は、マークアップを手書きせず[共通UIコンポーネント](#共通uiコンポーネント)の `<bicpema-*>` タグで記述する
- 設定モーダル・操作ボタン・フォーム部品などシミュレーション間で共通のUIパーツは、ユーティリティクラスを個別に並べる前に `@bicpema/lib/tailwind.css` の `@layer components`（`.modal-panel` / `.btn-primary` / `.form-control` 等。[ボタンと入力欄の共通クラス](#ボタンと入力欄の共通クラス)を参照）に既存のコンポーネントクラスがないか確認し、再利用する
- 再生・停止ボタンは左下に配置する
- 設定表示ボタンは右上に配置する
- 重いファイル（画像等）は [Firebase Storage](https://console.firebase.google.com/project/bicpema/storage) にアップロードし、URL で参照する
- 素材は `p.setup` を `async` にして `await` で読み込む（p5.js v2で `preload()` は廃止された）。画像は `vite/utils/load-assets.ts` の `loadImageSafely()`、CSVは `loadCsvTable()` を使い、複数ある場合は `Promise.all()` で並行して読み込む
    - 読み込みを待つ間も `windowResized` は呼ばれるため、`setup` が完了するまで何もしないようにする。実装例は `lens` の `ts/index.ts` を参照
- タッチ操作は `mousePressed` / `mouseDragged` / `mouseReleased` で扱う（p5.js v2で `touchStarted` などは廃止され、マウスと同じイベントで呼ばれる）
- 既存シミュレーションのフォルダー名（URL）を変更する場合は、`firebase.json` に旧URLからのリダイレクトを必ず追加する（[掲載URLの維持とリダイレクト](../development-flow.md#掲載urlの維持とリダイレクト)）
- フォントは個別に読み込まず、ブラウザ・OSのデフォルトフォントを使う（`loadFont()` / `textFont()` は呼ばない）。WEBGLモードの `p.text()` は読み込み済みフォントがないと描画されないため、`@bicpema/lib/components/webgl-text.js` の `drawWebglText()` を使う
- `.ts` ファイルのドキュメントコメントは [TSDoc](https://tsdoc.org/) 記法で書く。`npm run lint` の `tsdoc/syntax` ルールで検査される
    - 型はTypeScriptの型注釈で表すため、`@param {number} x` のような `{型}` は書かず、`@param x - 説明` の形式にする
    - 戻り値は `@returns 説明` と書く（`{型}` は書かない）。`@type` / `@constructor` などJSDoc固有のタグは使わない
    - オブジェクト引数のプロパティは `@param params.t` とせず、親の `@param` の説明に ``- `t`: 説明`` の箇条書きで記載する
    - 省略可能な引数の既定値は `[fps=60]` とせず、説明に「（省略時: 60）」と記載する
    - 本文中の `@` `<` `>` `{` `}` はTSDocの構文と解釈されるため、`` `@bicpema/lib` `` のようにコードスパンで囲む
- `.ts` ファイルでは、以下の宣言にドキュメントコメント（`/** */`）を必ず書く。`npm run lint` の `jsdoc-js/require-jsdoc` ルール（`eslint-plugin-jsdoc` の `require-jsdoc`）で検査される
    - 関数: 関数宣言（`function f() {}`）と、変数・プロパティに代入するアロー関数・関数式（`const sketch = (p: p5) => {}`、`p.setup = () => {}`、`{ onReset: () => {} }`、関数内のローカルな補助関数など）
    - メソッド: クラスのメソッド（`constructor`・getter・setter、クラスのプロパティに代入したアロー関数を含む）と、interface・型定義のメソッドシグネチャ（`option(value: string): unknown;`）
    - クラス宣言
    - `export` の有無は問わない。他の関数の引数として直接渡すコールバック（`arr.map((x) => x * 2)`、`addEventListener("click", () => {})` など）は対象外

## canvasの説明文（スクリーンリーダー対応）

canvasに描いた内容は、p5の [`describe()`](https://p5js.org/reference/p5/describe/) で説明します。`free-fall` と `spring` で試行しています。

- 文を作る関数は `ts/description.ts` に置き、p5や実DOMに依存させずにユニットテストします。
- 1文目にシミュレーション名、続けて設定値、最後に状態（静止・動作中など）を書きます。
- 動作中は、毎フレーム変わる値を文に含めません。測定値は停止しているときに含めます。
- `draw()` では文が変化したときだけ `describe()` を呼びます。
- 表示モードは既定の `FALLBACK` を使います（画面には表示されません）。`describe()` はライブリージョンではないため、値が変わっても自動では読み上げられません。
- 説明はcanvasの代替コンテンツになるため、Playwrightの `getByRole` では取得できません。E2Eテストでは `test/e2e/helpers/canvas.js` の `CANVAS_DESCRIPTION` を指定します。

全シミュレーションには、まだ広げません。説明がcanvasの内容を十分に伝えるかを実際のスクリーンリーダーで確認してから判断します。

## 共通UIコンポーネント

シミュレーション間で共通のUIパーツは、`index.html` に `<bicpema-*>` タグで記述します。タグはビルド時に Vite プラグイン（`@bicpema/lib/vite-plugin`）が共通のマークアップへ展開するため、DOM構造やスタイルを変更する場合はbicpema-libを修正して[参照するバージョンを更新する](#6-本体へ反映する)と、全シミュレーションに反映されます。

| タグ                                                  | 展開後                                                                                        | 属性（省略可）                                                                                                          |
| ----------------------------------------------------- | --------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------- |
| `<bicpema-nav-bar></bicpema-nav-bar>`                 | ページ上部のナビバー（`#navBar`）                                                             | `title`: 表示するタイトル（省略時は `<title>` の内容）                                                                  |
| `<bicpema-loading-spinner></bicpema-loading-spinner>` | ローディングスピナー（`#loadingSpinner`）                                                     | なし                                                                                                                    |
| `<bicpema-play-controls></bicpema-play-controls>`     | 左下の再生操作ボタン                                                                          | `mode`: `toggle`（既定）・`start-stop`・`reset`、`class`: ラッパーの配置クラス（省略時は左下）                          |
| `<bicpema-settings-button></bicpema-settings-button>` | 設定モーダルを開くボタン（`.js-settings-modal-open`）                                         | `id`: ボタンのid、`class`: ラッパーの配置クラス（省略時は右上）                                                         |
| `<bicpema-settings-modal>…</bicpema-settings-modal>`  | 設定モーダルの外枠（見出し・閉じるボタン）。タグの中身を設定項目として差し込む                | `id`（既定: `simulationSettingModal`）、`title`（既定: `シミュレーションの設定`）、`variant`、`panel-class`（下記参照） |
| `<bicpema-icon name="camera"></bicpema-icon>`         | [Bootstrap Icons](https://icons.getbootstrap.com/) のSVGアイコン（`aria-hidden="true"` 付き） | `name`: アイコン名（必須）、`size`: 幅・高さのpx（既定: `16`）、`class`: 追加するクラス                                 |

- 閉じタグは省略できません。未知のタグ名や展開できないタグがあるとビルドエラーになります
- HTMLコメント内のタグは展開されません（コメントアウトした利用例をそのまま残せます）
- 開閉などの振る舞いは従来どおり `initModal()`（`ui/modal.ts`）・`hideLoadingSpinner()`（`ui/loading-spinner.ts`）が担います
- 実行時にJSで挿入せずビルド時に展開するのは、ローディングスピナーをJSバンドル読み込み前から表示し、`#navBar` の高さを `BicpemaCanvasController` の初期化前に確定させるためです
- 戻るボタンの遷移先（解説記事との対応付け）は本リポジトリの `vite/_build/resolveNavBackHref.js` が決め、プラグインの `resolveBackHref` オプションで渡しています
- `<bicpema-settings-modal>` の `variant` は `light`（既定。背景を暗くした白いモーダル）と `dark`（`.modal-panel` の暗色パネル。背景を暗くせず、設定を変えながらシミュレーションを見られる）から選びます
- `<bicpema-settings-modal>` の `panel-class` にはパネルの幅を指定します。`light` では既定の `w-full max-w-lg` を置き換え、`dark` では `.modal-panel` の幅を上書きします（例: `panel-class="w-[340px] max-[576px]:w-[290px]"`）
- 閉じるボタンは `id` を持たないため、`initModal()` の `closeSelectors` には `#<モーダルのid> .js-modal-close` を指定します
- ナビバーの左端には解説ページへ戻るボタン（`#navBackButton`）が表示されます。戻り先はビルド時に `content/post/*/index.md` 内の `/vite/simulations/<名前>/` へのリンクから決まり、リンクしている記事がない場合はトップページになります
    - 直前のページが戻り先の解説ページの場合は履歴を1つ戻り（記事のスクロール位置を保つ）、教科書のQRコード等から直接開いた場合は戻り先へ遷移します
    - 記事のリンクを追加・変更した場合は、`npm run build` で再ビルドすると戻り先に反映されます
- アイコンは `<svg>` をべた書きせず `<bicpema-icon>` で記述します（例: `<bicpema-icon name="camera" size="20" class="pb-1"></bicpema-icon>`）。アイコン名は [Bootstrap Icons](https://icons.getbootstrap.com/) の一覧で確認でき、存在しない名前を指定するとビルドエラーになります。SVGはビルド時に `bootstrap-icons` パッケージ（`devDependencies`）から読み込みます
- `<bicpema-settings-modal>` の中身など、他の `<bicpema-*>` タグの内側に書いた `<bicpema-icon>` も展開されます
- アイコンは装飾扱い（`aria-hidden="true"`）のため、アイコンのみのボタンにはボタン側に `aria-label` を付与してください
- ナビバー・ローディングスピナー・設定ボタン（`.js-settings-modal-open` / `.btn-settings-modal-open`）・設定モーダル（`.modal-panel` / `.js-modal-close`）を手書きしている場合、Bootstrap IconsのSVG（`class="bi bi-..."`）をべた書きしている場合、`npm run check:template-compliance` がエラーにします。データ登録用など設定以外の目的のモーダルを手書きする場合は、`scripts/template-compliance-allowlist.js` の `NON_SETTINGS_MODAL_SLUGS` に追加してください

- `<bicpema-play-controls>` のボタンのIDは固定です。`ui/play-controls.ts` の関数には次のセレクタを渡します
    - `toggle`: `#resetButton`・`#playPauseButton`（`bindToggleControls`）
    - `start-stop`: `#resetButton`・`#startButton`・`#stopButton`（`bindStartStopControls`）
    - `reset`: `#resetButton`（`bindResetControl`）
- 初期表示のラベルは「▶ 開始」です。読み込み直後から再生するシミュレーションは、`ts/init.ts` で「⏸ 一時停止」に差し替えます。切り替え後のラベルも「▶ 開始」「⏸ 一時停止」「▶ 再開」に揃えます。▶・⏸・📊はSVGアイコンで表示するため、ラベルは `@bicpema/lib/ui/button-icon.js` の `iconLabelHtml()` で生成し、`innerHTML` または `p5.Element.html()` に渡します（例: `iconLabelHtml("pause-fill", "一時停止")`）
- シミュレーション固有のボタンは、タグの中身に `btn-neutral btn-floating` を指定して並べます
- `class` は配置クラスをすべて置き換えます。ボタン以外の要素と領域を分け合う場合など、重ねて表示しないときに指定します

### ボタンと入力欄の共通クラス

| 対象                                             | クラス                                          |
| ------------------------------------------------ | ----------------------------------------------- |
| 主要な操作（開始・一時停止・データの登録など）   | `.btn-primary`                                  |
| 補助の操作（リセット・表示の切り替え・増減など） | `.btn-neutral`                                  |
| 削除                                             | `.btn-danger` / `.btn-outline-danger`           |
| 枠線のボタン                                     | `.btn-outline-primary` / `.btn-outline-neutral` |
| シミュレーションの上に重ねるボタン               | 上記に続けて `.btn-floating`                    |
| テキスト・数値・選択の入力欄                     | `.form-control`                                 |
| スライダー                                       | `.form-range`                                   |
| チェックボックス・ラジオボタン                   | `.form-check`                                   |
| 見出しや単位の付いた入力欄                       | `.input-group` / `.input-group-text`            |

色・余白・文字サイズの定義は `node_modules/@bicpema/lib/DESIGN.md` を参照してください。光の三原色のように物理的な意味を持つ色は、共通の配色に置き換えません。

## パフォーマンス方針

[Issue #406](https://github.com/Bicpema/bicpema/issues/406) の調査で、`frameRate`・`pixelDensity`の扱いがシミュレーションごとにバラバラで、不要な描画・計算負荷につながっていることが分かりました。新規実装・既存実装の改善では以下の方針に従ってください。

### frameRate

- 動きが連続的な物理アニメーション（自由落下・振り子・波動など、ほとんどのシミュレーション）は **60fps** を標準とします。
- 温度変化やグラフの推移など、変化がゆっくりで60fpsの滑らかさが不要な場合に限り、**20〜30fps** への引き下げを許容します。その場合は該当箇所にコメントで理由を残してください（例: `conservation-of-heat-and-specific-heat/ts/init.ts`）。
- `p.frameRate(...)` は **`setup()`内で一度だけ** 呼び出してください。`draw()`内で毎フレーム呼び出すと無駄な処理になるうえ、他の設定を意図せず上書きする原因になります。
- フレームレートの値は他のロジックからも参照できるよう、マジックナンバーではなく`FPS`のような名前付き定数として定義してください。

### pixelDensity

- 高DPI環境（`displayDensity()`が3以上の端末等）でそのまま追従すると、キャンバスの実ピクセル数が過大になり描画負荷が急増します。
- `BicpemaCanvasController.createCanvas(p)`を使うシミュレーション（標準構成）では、内部で自動的に`p.pixelDensity(Math.min(p.displayDensity(), 2))`が適用されるため、個別対応は不要です。
- `BicpemaCanvasController`を使わず独自に`p.createCanvas(...)`するシミュレーション（レガシー実装等）では、同様の上限を自前で設定してください。

### 一時停止・アイドル時の負荷削減

- 一時停止中や、開始前の待機状態でも`draw()`は呼ばれ続けます。動きが止まっている間は物理演算や重い再描画を省略できないか検討してください。
- 入力欄の値をライブ反映する目的などで、`draw()`内で状態を作り直す実装が散見されますが、`new`によるオブジェクトの再生成は避け、既存インスタンスのフィールド更新に留めてください（例: `projectile-motion/ts/logic.ts`の待機状態描画）。
- 完全に静止させられる場面（グラフや説明パネルのみを表示する等）では`p.noLoop()` / `p.loop()`の利用も検討してください。
- `free-fall` / `projectile-motion` / `doppler` / `wave-reflection` は、停止中に描画ループを止めています（各`ts/loop.ts`の`syncLoop()`）。これらを修正する場合は、再生状態や表示内容を変える処理（ボタン・入力・`windowResized`・非同期の読み込み完了）の最後に`syncLoop()`を呼んでください。

### 毎フレームの生成物を避ける

- 配列・オブジェクト・画像・`p.createGraphics()`によるオフスクリーンキャンバスなどは、可能な限り`setup()`で一度だけ生成し、`draw()`内での再生成は避けてください。
- リサイズなどキャンバスサイズに依存する生成物は、`windowResized`のタイミングでのみ再生成してください。

### 計測方法

代表シミュレーションの実効frameRateとJSヒープ使用量は、以下のコマンドで計測できます。

```bash
npm run build
npm run benchmark:performance -- --filter=free-fall,projectile-motion
```

`--device-scale=3`のように`deviceScaleFactor`を上げると、高DPI環境を模したcanvasの実ピクセルサイズ（pixelDensityの上限が効いているか）も確認できます。

なお、ペイント頻度は`requestAnimationFrame`ベースで計測しているため、`p.frameRate(...)`で間引いているシミュレーションでは実際の`draw()`実行頻度より高い値が出ます（p5内部では間引き中も画面更新のたびに`requestAnimationFrame`は呼ばれ続けるため）。低frameRateの効果を確認したい場合は、JSヒープ使用量の推移など他の指標と合わせて判断してください。

## コンポーネント追加手順

共通の描画部品を[bicpema-lib](https://github.com/Bicpema/bicpema-lib)の `src/components/` に追加するときの手順です。1〜5はbicpema-libのリポジトリで行います（[Issue #833](https://github.com/Bicpema/bicpema/issues/833)）。背景は[描画・UI部品のコンポーネント化](#描画ui部品のコンポーネント化)を参照してください。

### 1. 切り出す対象を決める

- 2つ以上のシミュレーションで同じ実装が重複しているものを対象にします（候補は[重複している部品の候補一覧](#重複している部品の候補一覧)）。1つのシミュレーションでしか使わない部品は、そのシミュレーションの `ts/class.ts` に置きます。
- 中身がシミュレーション固有のもの（`drawSimulation` / `settingInit` など）は共通化の対象外です。

### 2. 命名と種類を決める

- ファイル名は半角英小文字・数字のケバブケース（例: `grid-lines.ts`）で、1ファイル1コンポーネントとします。
- 状態を持たない描画は関数にします。関数名は `draw` + パスカルケース（例: `drawGridLines`）、オプションは `<パスカルケース>Style` 型の最終引数にまとめます。
- 毎フレーム状態を更新する部品はクラスにします。クラス名はパスカルケース（例: `GridLines`）で、`update()`（状態の更新）と `draw(p)`（描画のみ。状態は変更しない）を持たせ、`SimComponent`（`sim-component.ts`）と互換な形にします。一時停止中は `update()` を呼ばず `draw(p)` だけを呼びます。
- p5はインスタンスモードで扱い、引数 `p` として受け取ります（グローバルの `p5` 関数は使いません）。描画後に変わる `stroke` / `fill` などの状態は、TSDocに明記します。

### 3. ひな形を生成する

```bash
npm run new:component
```

コンポーネント名（ケバブケース）・種類（`function` / `class`）を入力すると、以下の2ファイルが生成されます。既存の名前と重複する場合はエラーになります。

| ファイル                         | 内容                                                    |
| -------------------------------- | ------------------------------------------------------- |
| `src/components/<name>.ts`       | コンポーネント本体（関数またはクラス）                  |
| `test/components/<name>.test.js` | Vitestの単体テスト。p5はモック（`vi.fn()`）で差し替える |

生成された内容は仮実装です。コンポーネント本体を実装し、testを内容に合わせて書き換えてください。

### 4. testとstoryの置き場所

- 単体テストは `test/components/<name>.test.js` に置きます（命名は本体と同じケバブケース）。
- storyは[Bicpema/bicpema-lib](https://github.com/Bicpema/bicpema-lib)の `stories/<name>.stories.js` に、部品と同じPRで追加します。

### 5. 必須チェックリスト

新しい部品には、test と story を必須とします。PRを出す前に確認してください。

- [ ] `src/components/<name>.ts` に本体があり、公開する関数・クラス・メソッドにTSDocがある
- [ ] `test/components/<name>.test.js` がある（描画の呼び出し・オプションの既定値・境界値を検証している。クラスは `update()` と `draw()` の分離、`draw()` が状態を変更しないことも検証している）
- [ ] `stories/<name>.stories.js` がある
- [ ] 本体で重複していたシミュレーションのうち、1件以上を共通部品へ移行するIssueがある（または移行しない理由をPRに書いた）
- [ ] 本体の[重複している部品の候補一覧](#重複している部品の候補一覧)の「状態」を更新した
- [ ] `npm run lint` / `npm run typecheck` / `npm test` / `npm run format:check` が通る
- [ ] `npm run lint:md`（docsを変更した場合）が通る

### 6. 本体へ反映する

1. bicpema-libの `main` へのマージ後、`package.json` の `version` に合わせたタグ（`vX.Y.Z`）を作成します。
1. 本リポジトリで参照するタグを更新し、`package.json` と `package-lock.json` をPRにします。

    ```bash
    npm install --save-dev github:Bicpema/bicpema-lib#vX.Y.Z
    ```

タグを作成する前に本リポジトリで動作を確認するには、bicpema-libを同じ階層にcloneして `npm install ../bicpema-lib --no-save` を実行します。

## 記事の追加

シミュレーションを公開するには、対応する Hugo 記事も追加します。

```bash
hugo new post/{記事名}/index.md
# 例
hugo new post/ドップラー効果/index.md
```

生成されたファイルのフロントマターを編集して、タイトル・説明・サムネイル画像 URL などを設定します。

```yaml
---
title: "ドップラー効果"
description: "音源や観測者が動くときに音の高さが変わる現象を体験できます。"
image: "https://storage.googleapis.com/..."
categories:
    - 波動
tags:
    - 音波
---
```

本文冒頭の「シミュレーションのリンク」節には、`simulation-link` ショートコードでシミュレーションへのリンクを記述します。フロントマターの `image`（サムネイル）と `title` を使ったカードとして表示されます。

```markdown
## シミュレーションのリンク

{{< simulation-link "/vite/simulations/doppler/" >}}
```

引数のパスは `/vite/simulations/<名前>/` 形式で記述してください。記事とシミュレーションのリンク整合性チェック（`npm run check:article-links`）や、シミュレーションのナビバーの戻るボタンの遷移先は、このパスから決まります。

### タグ付けルール

[Issue #625](https://github.com/Bicpema/bicpema/issues/625) の整理により、`tags` / `categories` / `series` は以下の規則に従います。

- `tags` は `["物理", "<分野タグ>", "<高校 or 大学>", ...記事固有のキーワード]` の順で構成する（複数学年に該当する場合は `"高校", "大学"` の順で両方入れる）
- `categories` は `["<分野タグ>"]`（1記事1分野）
- `series` は分野ごとに固定の1つが対応する

| 分野タグ（`categories`） | `series`     |
| ------------------------ | ------------ |
| 力学                     | 力学入門     |
| 波動                     | 波動と音     |
| 熱                       | 熱力学基礎   |
| 電磁気                   | 電磁気学基礎 |
| 原子物理                 | 原子物理入門 |
| 光学                     | 光学入門     |
| 地学                     | 地学入門     |

光学（レンズ・屈折・偏光色など）と地学（地層など）は、対応する記事がまだ存在しないシミュレーション向けに新設した分野です。今後これらのシミュレーションを記事化する際は、上表の `categories` / `series` を使用してください。
