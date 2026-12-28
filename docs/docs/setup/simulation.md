# シミュレーション開発手順

## リポジトリのクローン

サブモジュール（Hugo テーマ）を含むため、`--recursive` オプション付きでクローンします。

```bash
git clone --recursive git@github.com:Bicpema/bicpema.git
cd bicpema
```

## npm パッケージのインストール

`package-lock.json` どおりの版を入れるため `npm ci` を使います（`npm install` はパッケージを追加・更新するときだけ使います）。

```bash
npm ci
```

## ローカルサーバーの起動

Hugo サーバーと Vite の watch ビルドを **別々のターミナル** で起動します。

ターミナル 1 — Hugo サーバー

```bash
hugo server -D
```

ターミナル 2 — シミュレーション（Vite）のビルド

```bash
npm run dev
```

| URL                                                            | 内容               |
| -------------------------------------------------------------- | ------------------ |
| <http://localhost:1313/>                                       | トップページ       |
| <http://localhost:1313/vite/simulations/{シミュレーション名}/> | 各シミュレーション |

## 新規シミュレーションの追加

`npm run new:simulation`（[Bicpema/bicpema-cli](https://github.com/Bicpema/bicpema-cli)の `bicpema new`）を使って雛形を生成します。

```bash
npm run new:simulation
```

対話形式で日本語名と英語名（ハイフン区切り）を入力すると、`vite/simulations/` 配下に
新しいシミュレーション用のフォルダと基本テンプレートが生成されます。
命名規則に反する名前や、既存のシミュレーションと重複する名前を入力した場合は再入力を求められます。

## コードフォーマット

Prettier を使用しています。

```bash
npm run format
```

!!! note
`.prettierignore` により、`themes/` や `static/` など一部ディレクトリは除外されます。
