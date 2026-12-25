# ファイル構成（リポジトリ全体）

Bicpema リポジトリのトップレベルのディレクトリ構成と、各ファイル・フォルダの役割を説明します。

## ディレクトリ構成

```txt
bicpema/
├── .claude/                  # Claude Code / GitHub Copilot Coding Agent 共通のスキル・サブエージェント定義
│   ├── agents/                # サブエージェント定義
│   └── skills/                # ワークフロースキル定義
├── .github/                  # GitHub 関連設定
│   ├── ISSUE_TEMPLATE/       # Issue テンプレート
│   ├── workflows/            # GitHub Actions ワークフロー
│   ├── dependabot.yml        # Dependabot 設定
│   ├── pull_request_template.md  # PR テンプレート
│   └── release.yml           # リリースノートのカテゴリ設定
├── archetypes/               # `hugo new` で生成されるファイルのテンプレート
├── config/
│   ├── _default/             # 共通の Hugo 設定（hugo.toml, params.toml など）
│   └── production/           # 本番環境向けの Hugo 設定
├── content/
│   ├── categories/           # カテゴリーページ
│   ├── post/                 # 記事（各フォルダに index.md）
│   ├── series/               # シリーズページ
│   └── tags/                 # タグページ
├── data/                     # Hugo データファイル・掲載URL一覧（published-urls.yaml）
├── docs/                     # 開発者ドキュメント（Zensical）
├── e2e/                      # Playwright E2E テスト
├── i18n/                     # UI 文言の翻訳ファイル
├── layouts/                  # Hugo レイアウトのオーバーライド
├── public/                   # Hugo ビルド出力先（生成物・git 管理外）
├── resources/                # Hugo 生成キャッシュ（生成物・git 管理外）
├── scripts/                  # 開発用スクリプト（雛形生成・各種チェック・ベンチマーク）
├── static/                   # 静的ファイル（CSS, 画像, ビルド済みシミュレーション）
│   └── vite/                 # Vite ビルド出力先（生成物・git 管理外）
├── test/                     # Vitest 単体テスト
├── themes/                   # Hugo テーマ（サブモジュール）
├── vite/                     # シミュレーションのソースコード
│   ├── _build/               # ビルド設定
│   ├── _templates/           # シミュレーション雛形テンプレート（ビルド対象外）
│   ├── css/                  # 共通 CSS
│   ├── js/                   # 共通 JavaScript
│   ├── simulations/          # 各シミュレーション
│   └── types/                # 型定義
├── .gitignore
├── .gitmodules               # Git サブモジュール設定（themes/）
├── .prettierignore
├── .prettierrc               # Prettier 設定
├── AGENTS.md                 # 開発者向けインストラクション（Claude Code / Copilot 共通の実体）
├── CLAUDE.md                  # Claude Code用のAGENTS.md参照
├── cors.json                 # Firebase Storage CORS 設定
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
`hosting.redirects` には、名称変更・移転したページの旧URLからのリダイレクトを定義します。外部に掲載されたURLを維持するため、URLを変更する場合は必ずリダイレクトを追加してください（[掲載URLの維持とリダイレクト](../development-flow.md#掲載urlの維持とリダイレクト)）。

### `data/published-urls.yaml`

教科書などの外部出版物に掲載されたURLの一覧です。`npm run check:published-urls`（`scripts/check-published-urls.js`）と CI の `check-published-urls.yml` で、各URLがビルド成果物からアクセス可能か検査します。

### `scripts/new-simulation.js`

新規シミュレーションの雛形を生成する Node.js スクリプトです。`npm run new:simulation` で実行します。  
日本語名と英語名を入力すると `vite/simulations/` 配下にフォルダと基本テンプレートを生成します。命名規則のチェックと既存フォルダーとの重複チェックを行います。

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

npm と GitHub Actions の依存関係を週次で自動更新する Dependabot の設定です。
