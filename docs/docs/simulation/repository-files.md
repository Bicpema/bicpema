# ファイル構成（リポジトリ全体）

Bicpema リポジトリのトップレベルのディレクトリ構成と、各ファイル・フォルダの役割を説明します。

## ディレクトリ構成

```txt
bicpema/
├── .claude/                  # Claude Code / GitHub Copilot Coding Agent 共通のスキル定義
│   └── skills/                # ワークフロースキル定義
├── .github/                  # GitHub 関連設定
│   ├── workflows/            # GitHub Actions ワークフロー
│   ├── dependabot.yml        # Dependabot 設定
│   └── release.yml           # リリースノートのカテゴリ設定
├── archetypes/               # `hugo new` で生成されるファイルのテンプレート
├── assets/                   # Hugo Pipes で処理するアセット（CSS）
├── config/
│   ├── _default/             # 共通の Hugo 設定（hugo.toml, params.toml など）
│   └── production/           # 本番環境向けの Hugo 設定
├── content/
│   ├── post/                 # 記事（各フォルダに index.md）
│   └── *.md                  # 固定ページ（about.md など）
├── data/                     # Hugo データファイル・掲載URL一覧（published-urls.yaml）
├── docs/                     # 開発者ドキュメント（Zensical）
├── i18n/                     # UI 文言の翻訳ファイル
├── layouts/                  # Hugo レイアウトのオーバーライド
├── public/                   # Hugo ビルド出力先（生成物・git 管理外）
├── resources/                # Hugo 生成キャッシュ（生成物・git 管理外）
├── scripts/                  # 開発用スクリプト（雛形生成・各種チェック・ベンチマーク）
├── static/                   # 静的ファイル（CSS, 画像, ビルド済みシミュレーション）
│   └── vite/                 # Vite ビルド出力先（生成物・git 管理外）
├── test/                     # テスト
│   └── e2e/                  # Playwright E2E テスト（それ以外は Vitest 単体テスト）
├── themes/                   # Hugo テーマ（サブモジュール）
├── vite/                     # シミュレーションのソースコード
│   ├── _build/               # ビルド設定
│   ├── css/                  # 共通 CSS
│   ├── simulations/          # 各シミュレーション
│   └── types/                # 型定義
├── .gitignore
├── .gitmodules               # Git サブモジュール設定（themes/）
├── .prettierignore
├── .prettierrc               # Prettier 設定
├── AGENTS.md                 # 開発者向けインストラクション（Claude Code / Copilot 共通の実体）
├── CLAUDE.md                  # Claude Code用のAGENTS.md参照
├── cors.json                 # Firebase Storage CORS 設定（手動で適用）
├── firebase.json             # Firebase Hosting 設定
├── package.json              # npm 設定・依存関係
├── package-lock.json
├── playwright.config.js      # Playwright 設定
├── tsconfig.json             # TypeScript（型チェック）設定
└── vite.config.js            # Vite ビルド設定・Vitest 設定
```

## 主要ファイルの説明

### `vite.config.js`

Vite のビルド設定と Vitest の設定（`test` キー）をまとめたファイルです。

- ルートディレクトリ: `./vite`
- 出力先: `static/vite`
- ベースパス: `/vite`
- 共通部品は `@bicpema/lib` パッケージ（[bicpema-lib](https://github.com/Bicpema/bicpema-lib)）から読み込みます
- Vitest の基準ディレクトリ（`test.root`）はリポジトリ直下で、`test/**/*.{test,spec}.{js,mjs}` を対象とし `test/e2e/` を除外します

### `config/_default/hugo.toml`

Hugo の基本設定ファイルです。サイトの URL、タイトル、使用テーマ（`hugo-theme-tailwind`）などを設定します。

### `firebase.json`

Firebase Hosting の設定ファイルです。Hugo のビルド出力先（`public/`）をホスティングルートとして指定します。  
`hosting.headers` では、ファイル名にハッシュが付く `/vite/assets/**` を長期キャッシュします。この配下には、内容が変わるとファイル名も変わるファイルだけを置いてください。  
`hosting.redirects` には、名称変更・移転したページの旧URLからのリダイレクトを定義します。外部に掲載されたURLを維持するため、URLを変更する場合は必ずリダイレクトを追加してください（[掲載URLの維持とリダイレクト](../development-flow.md#掲載urlの維持とリダイレクト)）。

### `cors.json`

Firebase Storage（Cloud Storage）のバケット `bicpema.firebasestorage.app` に適用する CORS 設定です。任意のオリジンからの `GET` / `HEAD` を許可し、シミュレーションが Storage 上のCSVや画像を読み込めるようにします。

このファイルはリポジトリ内のスクリプトや CI から参照されず、`firebase deploy` でも適用されません。内容を変更した場合は、リポジトリ直下で次のコマンドを手動で実行して反映します。

```bash
# gcloud CLI で認証する（バケットの設定を変更できる権限を持つアカウントを使う）
gcloud auth login

# 現在の設定を確認する
gcloud storage buckets describe gs://bicpema.firebasestorage.app --format="default(cors_config)"

# cors.json を適用する（本番のバケットの設定が置き換わる）
gcloud storage buckets update gs://bicpema.firebasestorage.app --cors-file=cors.json
```

適用には `storage.buckets.update` 権限（Storage 管理者ロールなど）が必要です。詳細は [Cloud Storage の CORS 設定](https://cloud.google.com/storage/docs/using-cors)を参照してください。

### `data/published-urls.yaml`

教科書などの外部出版物に掲載されたURLの一覧です。`npm run check:published-urls`（`scripts/check-published-urls.js`）と CI の `check-published-urls.yml` で、各URLがビルド成果物からアクセス可能か検査します。

### `.github/workflows/deploy.yml`

Firebase Hosting へのデプロイワークフローです。  
`workflow_dispatch`（手動実行）またはリリースタグへの自動連携で実行されます。  
Hugo ビルドと npm ビルドを行い、Firebase に配信します。

### `.github/workflows/create-release-note.yml`

`v*.*.*` または `v*.*.*-Beta*` タグがプッシュされたときに実行されます。  
GitHub Release を自動作成し、正式リリース時はデプロイワークフローを起動します。

### `.github/release.yml`

リリースノートに含めるカテゴリとラベルの対応を定義します。

### `.github/dependabot.yml`

npm・GitHub Actions・pip・git submodule（Hugoテーマ）の依存関係を週次で自動更新する Dependabot の設定です。
