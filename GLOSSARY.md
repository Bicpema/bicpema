# GLOSSARY.md

開発者とAIエージェントが同じ言葉・表記を使うための用語集です。新しく書くコード・画面・記事・ドキュメントでは、この用語集の表記を使います。

既存の画面や記事には、この表記と異なる箇所が残っています。シミュレーション名・記事タイトル・フォルダー名は掲載URLに影響するため、表記をそろえる目的だけでは変更しないでください（[掲載URLの維持とリダイレクト](docs/docs/development-flow.md#掲載urlの維持とリダイレクト)）。

## 開発用語

| 用語                           | 意味                                                                                                                                  |
| ------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------- |
| シミュレーション               | `vite/simulations/<英語名>/` に置く、p5.jsで作った教材の1画面                                                                         |
| 記事                           | `content/post/<日本語名>/` に置く、現象とシミュレーションの説明ページ。画面の戻るボタンでは「解説ページ」と表示する                   |
| 雛形                           | `@bicpema/cli` の `templates/simulation/` のファイル一式。`npm run new:simulation` でコピーして使う。「テンプレート」と同じ意味       |
| テンプレート準拠チェック       | シミュレーションが雛形の必須構成に沿うかの検査（`npm run check:template-compliance`）                                                 |
| 許可リスト                     | 検査の対象外を登録する一覧（`scripts/` の `*-allowlist.js`）                                                                          |
| 共通ライブラリ                 | `@bicpema/lib`（[Bicpema/bicpema-lib](https://github.com/Bicpema/bicpema-lib)）。描画部品・UI部品・物理計算・Viteプラグインをまとめる |
| 共通コンポーネント（描画部品） | 共通ライブラリの `components/`。状態を持つ `SimComponent` と、状態を持たない描画関数がある                                            |
| 共通UIパーツ                   | `index.html` に `<bicpema-*>` タグで書き、ビルド時に展開される部品                                                                    |
| ナビバー                       | 画面上部の帯（`<bicpema-nav-bar>`、`#navBar`）                                                                                        |
| ローディングスピナー           | 初期化が終わるまで画面を覆う表示（`<bicpema-loading-spinner>`）                                                                       |
| 設定ボタン                     | 右上に置く、設定パネルを開くボタン（`<bicpema-settings-button>`）                                                                     |
| 設定パネル                     | シミュレーションの条件を変える画面。共通部品を使うものは「設定モーダル」（`<bicpema-settings-modal>`）                                |
| 再生操作エリア                 | 左下に置く、開始・一時停止・リセットなどのボタンの並び                                                                                |
| `p5Container`                  | ナビバーより下の表示領域を表す要素のID                                                                                                |
| `p5Canvas`                     | p5.jsのキャンバスを配置する要素のID                                                                                                   |
| `BicpemaCanvasController`      | 画面サイズに合わせてキャンバスの大きさを決める共通クラス                                                                              |
| 仮想キャンバス                 | 固定の大きさを基準にした座標系。`p.scale()` で実際のキャンバスの大きさに合わせる                                                      |
| インスタンスモード             | `new p5(sketch)` でp5.jsを使う書き方。グローバルモードは使わない                                                                      |
| `state`                        | `ts/state.ts` に置く、シミュレーション内で共有する状態                                                                                |
| スラッグ                       | URLやブランチ名に使う短い名前                                                                                                         |
| 掲載URL                        | 教科書などに掲載されたURL。`data/published-urls.yaml` で管理する                                                                      |
| リダイレクト                   | 旧URLから新URLへの転送。`firebase.json` の `hosting.redirects` に書く                                                                 |

## 物理用語と英語表記

識別子は `camelCase` / `PascalCase`、フォルダー名はハイフン区切りにします。

### 力学

| 日本語           | 英語                                | 識別子・フォルダー名の例                        |
| ---------------- | ----------------------------------- | ----------------------------------------------- |
| 変位             | displacement                        | `displacement`                                  |
| 速さ・速度       | speed / velocity                    | `speed`（大きさのみ）、`velocity`（向きを持つ） |
| 初速度           | initial velocity                    | `v0`                                            |
| 加速度           | acceleration                        | `acceleration`                                  |
| 重力加速度       | gravitational acceleration          | `gravity`、`GRAVITY_ACCELERATION`               |
| 力・合力         | force / net force                   | `force`、`netForce`                             |
| 力の合成・分解   | force composition / decomposition   | `force-composition`、`force-decomposition`      |
| 力のつり合い     | equilibrium of forces               | `three-force-equilibrium`                       |
| 作用反作用       | action and reaction                 | `action-reaction`                               |
| 垂直抗力         | normal force                        | `normal-force`                                  |
| 弾性力           | elastic force                       | `elastic-force`                                 |
| ばね定数         | spring constant                     | `springConstant`                                |
| 浮力             | buoyancy                            | `buoyancy`                                      |
| 仕事             | work                                | `work`                                          |
| 斜面             | slope                               | `slope-cart-motion`                             |
| 台車             | cart                                | `cart`                                          |
| 等速直線運動     | uniform linear motion               | `uniform-linear-motion`                         |
| 等加速度直線運動 | uniformly accelerated linear motion | `uniformly-accelerated-linear-motion`           |
| 自由落下         | free fall                           | `free-fall`                                     |
| 鉛直投げ上げ     | vertical throw up                   | `vertical-throw-up`                             |
| 鉛直投げ下ろし   | vertical throw down                 | `vertical-throw-down`                           |
| 水平投射         | horizontal throw                    | `horizontal-throw`                              |
| 斜方投射         | projectile motion (oblique launch)  | `projectile-motion`                             |
| 振り子           | pendulum                            | `pendulum`                                      |
| 単振動           | simple harmonic motion              | `simpleHarmonicMotion`                          |
| 周期             | period                              | `period`                                        |
| 振幅             | amplitude                           | `amplitude`                                     |

### 波動・光

| 日本語             | 英語                                       | 識別子・フォルダー名の例             |
| ------------------ | ------------------------------------------ | ------------------------------------ |
| 波長               | wavelength                                 | `wavelength`                         |
| 振動数・周波数     | frequency                                  | `frequency`                          |
| 定在波             | standing wave                              | `standing-wave`                      |
| 縦波・横波         | longitudinal / transverse                  | `tate-yoko-wave`（既存のフォルダー） |
| 反射               | reflection                                 | `wave-reflection`                    |
| 消波ブロック       | wave-dissipating block                     | `wave-dissipating-block`             |
| 護岸               | seawall                                    | `wall`                               |
| 自由端・固定端     | free end / fixed end                       | `freeEnd`、`fixedEnd`                |
| ドップラー効果     | Doppler effect                             | `doppler`                            |
| 音速               | speed of sound                             | `soundSpeed`                         |
| 音源・観測者       | source / observer                          | `source`、`observer`                 |
| 空気柱（気柱）     | air column                                 | `air-column`                         |
| 開管・閉管         | open tube / closed tube                    | `open`、`closed`                     |
| 屈折               | refraction                                 | `refraction`                         |
| 屈折率             | refractive index                           | `n1`、`n2`、`n12`                    |
| 入射角・屈折角     | angle of incidence / refraction            | `incidentAngle`、`refractionAngle`   |
| 全反射・臨界角     | total internal reflection / critical angle | `criticalAngle`                      |
| 凸レンズ・凹レンズ | convex / concave lens                      | `ConvexLens`、`ConcaveLens`          |
| 焦点距離           | focal length                               | `focalLength`                        |
| 実像・虚像         | real / virtual image                       | `realImage`、`virtualImage`          |
| 偏光板             | polarizing plate                           | `polarizer`                          |
| P波・S波           | P wave / S wave                            | `pSpeed`、`sSpeed`                   |
| P-S時間            | P-S time                                   | `p-s-time`、`psTime`                 |
| 震源距離・観測点   | hypocentral distance / station             | `distance`、`station`                |

### 熱・電磁気・原子

| 日本語           | 英語                             | 識別子・フォルダー名の例                 |
| ---------------- | -------------------------------- | ---------------------------------------- |
| 熱量             | heat                             | `heat`                                   |
| 温度             | temperature                      | `temperature`                            |
| 比熱             | specific heat                    | `specificHeat`                           |
| 熱容量           | heat capacity                    | `heatCapacity`                           |
| 熱量の保存       | conservation of heat             | `conservation-of-heat-and-specific-heat` |
| 熱の移動         | heat transfer                    | `visualization-of-heat-transfer`         |
| 内部エネルギー   | internal energy                  | `internalEnergy`                         |
| 熱力学第一法則   | first law of thermodynamics      | `first-law-of-thermodynamics`            |
| 熱機関・熱効率   | heat engine / thermal efficiency | `heat-engine`、`thermalEfficiency`       |
| 電流・電圧       | current / voltage                | `current`、`voltage`                     |
| 電気抵抗         | resistance                       | `resistance`                             |
| 合成抵抗         | total resistance                 | `totalResistance`                        |
| 直列・並列       | series / parallel                | `series`、`parallel`                     |
| 水流モデル       | water flow model                 | `water-flow-model`                       |
| 磁場             | magnetic field                   | `magnetic-field-straight`                |
| 磁力線           | magnetic field line              | `fieldLines`                             |
| 棒磁石           | bar magnet                       | `magnetic-field-bar-magnet`              |
| 磁極             | magnetic pole                    | `Pole`                                   |
| 方位磁針         | compass                          | `compass`                                |
| 変圧器           | transformer                      | `transformer`                            |
| 一次・二次コイル | primary / secondary coil         | `primaryTurns`、`secondaryTurns`         |
| 半減期           | half-life                        | `half-life`                              |

## UI・表記ルール

### ボタン名

| 使う表記               | 使わない表記・補足                                              |
| ---------------------- | --------------------------------------------------------------- |
| 開始                   | 「スタート」は使わない                                          |
| 一時停止               | 「ストップ」「停止」は使わない                                  |
| 再開                   | 開始と一時停止を1つのボタンで切り替える場合の、一時停止中の表示 |
| リセット               | 初期状態に戻す操作                                              |
| シミュレーションの設定 | 設定ボタンの既定のラベル                                        |

`AGENTS.md` などの開発文書でいう「再生・停止ボタン」は、これらの操作ボタン全体を指します。画面の文言には上の表記を使います。

### 用語の表記ゆれ

| 使う表記             | 使わない表記・補足                                         |
| -------------------- | ---------------------------------------------------------- |
| つり合い             | 「釣り合い」は使わない                                     |
| ばね                 | 「バネ」は使わない                                         |
| 紐 / 糸              | 振り子は「紐」、物体を吊るす・引くものは「糸」             |
| おもり               | 「重り」は使わない                                         |
| 定在波               | 「定常波」は同じ意味。本文で初出時に併記してよい           |
| 空気柱               | 見出し・名称は「空気柱」。本文では「気柱」も使える         |
| 開管・閉管           | 「開放管」「片側閉鎖管」は、説明として併記する場合に限る   |
| 振動数 / 周波数      | 波・音の現象は「振動数」、電気信号やスペクトルは「周波数」 |
| 振れ角               | 角度そのものを指す。入力欄のラベルは「振れ角度」でもよい   |
| パラメータ           | 「パラメーター」は使わない                                 |
| フォルダー・サーバー | 長音記号を付ける                                           |
| ブラウザ             | 画面・記事では長音記号を付けない                           |

### 単位・記号・数値

- 単位はSI単位を基本とし、cmやgのように教科書で使う単位も使えます。
- 画面のラベルは `初速度 (m/s)` のように、半角の括弧で単位を書きます。
- 数値と英字は半角で書きます。
- 組み立て単位は `m/s`、`m/s²`、`N/m`、`J/(g·K)` のように書きます。
- 物理量の記号は教科書に合わせます（例: 速度 `v`、加速度 `a`、時間 `t`、質量 `m`、力 `F`）。記事中の数式はKaTeXで書きます（[README.md](README.md#blog)）。
