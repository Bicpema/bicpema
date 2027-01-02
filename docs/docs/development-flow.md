# 開発フロー

## ブランチ戦略

| ブランチ     | 用途                                                                                                |
| ------------ | --------------------------------------------------------------------------------------------------- |
| `main`       | 本番リリース用。直接コミット禁止。デプロイはマージ時ではなく[リリース](./release-flow.md)時に行う。 |
| `copilot/*`  | GitHub Copilot エージェントが作業するブランチ                                                       |
| `feature/*`  | 新機能の開発                                                                                        |
| `fix/*`      | バグ修正                                                                                            |
| `chore/*`    | その他のメンテナンス作業                                                                            |
| `docs/*`     | ドキュメントのみの変更                                                                              |
| `style/*`    | 空白・フォーマットなどの変更                                                                        |
| `refactor/*` | 仕様に影響しないコードの改善                                                                        |
| `perf/*`     | パフォーマンスの改善                                                                                |
| `test/*`     | テストの追加・修正                                                                                  |

## Issue の作成

1. [Issues](https://github.com/Bicpema/bicpema/issues) から「New issue」をクリックする
2. 目的に応じたテンプレートを選択する（テンプレートは組織共通の[Bicpema/.github](https://github.com/Bicpema/.github/tree/main/.github/ISSUE_TEMPLATE)で管理します）
    - `general-template.md` — 汎用テンプレート（不具合報告も含む）
    - `simulation-create-template.md` / `simulation-maintenance-template.md` — シミュレーションの新規作成／メンテナンス
    - `article-create-template.md` / `article-maintenance-template.md` — 記事の新規作成／メンテナンス
3. タイトルと内容を記入し、適切なラベルを付ける

## プルリクエストの作成

1. `main` から作業ブランチを切る
2. 変更を加えてコミットする
3. Pull Request を作成し、テンプレートに沿って記述する
    - 実施したこと
    - 実施していないこと
    - 関連 Issue・参考ページ
    - シミュレーションを追加・修正した場合は、画面のスクリーンショット（修正の場合は変更前と変更後）
4. レビューを受けて修正する
5. CI の成功とレビューを確認して `main` にマージする（デプロイは[リリース](./release-flow.md)時に行う）

## worktreeの後始末

Issue単位の作業では `.claude/worktrees/` 配下に `git worktree` を作成します。マージ後は、使用したworktreeとローカルブランチを速やかに削除してください。

削除漏れがないか定期的に確認するには、以下を実行します。

```bash
# マージ済みPRに対応するworktreeを一覧表示する（削除はしない）
npm run clean:worktrees

# 一覧表示された削除対象のworktreeとローカルブランチを削除する
npm run clean:worktrees -- --delete
```

- マージ状態はGitHub CLI（`gh`）でPRを参照して判定します。squash mergeのため、`git branch --merged` では判定できません。
- 以下のworktreeは削除せずスキップします。
    - マージ済みPRのheadコミット以降に追加コミットがあるもの
    - 未コミットの変更・未追跡ファイルが残っているもの
- 実行時に `git worktree prune` も行い、手動で削除されたworktreeの管理情報を掃除します。

## コミットメッセージ

[コミットメッセージのスタイルガイド](https://github.com/Bicpema/bicpema/blob/main/.vscode/commit-style.md)の接頭辞ルールに従い、日本語で記述します。

```text
feat: ドップラー効果シミュレーションを追加
fix: 波の反射シミュレーションで音が鳴らない不具合を修正
chore: dependabotによる依存関係の更新
```

## 掲載URLの維持とリダイレクト

教科書などの外部出版物には Bicpema のURLが掲載されており、出版物は約4年間改訂されません。その間にリンク切れを起こさないよう、以下の運用とします。

- シミュレーション名（`vite/simulations/` のフォルダー名）・記事スラッグ（`content/post/` のフォルダー名）の変更やページの移転を行う場合は、旧URLから新URLへのリダイレクトを `firebase.json` の `hosting.redirects` に**必ず**追加する
- 外部に掲載されたURLは `data/published-urls.yaml` に登録する。掲載先（出版物名・掲載年度）が判明したら `publications` に追記する
- 登録したURLがビルド成果物（`public/`）に存在するか、`firebase.json` のリダイレクト先が存在するかを `npm run check:published-urls` で検査する。CI（`check-published-urls.yml`）でもPRごとに実行され、掲載URLにアクセスできなくなる変更はCIが失敗する

ローカルで検査する場合は、Vite・Hugoのビルド後に実行します。

```bash
npm run build
hugo --minify
npm run check:published-urls
```

## GitHub Actions

### 命名規則

Actions画面やPRのチェック一覧で何を検査しているかを判別しやすくするため、`.github/workflows/` 配下のワークフローは以下の規則で命名します。

| 対象                     | 規則                                                                                                         | 例                                                  |
| ------------------------ | ------------------------------------------------------------------------------------------------------------ | --------------------------------------------------- |
| ファイル名               | 処理内容またはツール名を表す英小文字のケバブケース                                                           | `markdownlint.yml`、`check-published-urls.yml`      |
| ワークフロー名（`name`） | 「対象 + 処理」の日本語。外部ツールで検査・テストする場合は末尾に全角括弧でツール名を付ける                  | `Markdownのリントチェック（markdownlint）`          |
| ジョブID                 | ファイル名から拡張子を除いたものと同じにする。ジョブの `name` は指定せず、ワークフロー名で内容を表す         | `markdownlint`                                      |
| ステップ名（`name`）     | 「対象 + 処理」の日本語とし、`actions/checkout` を含むすべてのステップに付ける。ツール名の括弧書きは付けない | `Node.jsのセットアップ`、`Markdownのリントチェック` |

処理を表す語は以下に揃えます。

- 検査して結果の合否のみを返すもの: `〜チェック`（例: `リントチェック`、`フォーマットチェック`、`型チェック`）
- テストを実行するもの: `〜テスト`（例: `ユニットテスト`、`E2Eテスト`）
- その他: `〜のビルド`、`〜のセットアップ`、`〜のインストール`、`〜へのデプロイ`、`〜の作成` など

共通のステップは以下の名前に統一します。

| ステップ                 | 名前                           |
| ------------------------ | ------------------------------ |
| `actions/checkout`       | `リポジトリのチェックアウト`   |
| `actions/setup-node`     | `Node.jsのセットアップ`        |
| `actions/setup-python`   | `Pythonのセットアップ`         |
| `peaceiris/actions-hugo` | `Hugoのセットアップ`           |
| `npm ci` / `pip install` | `依存パッケージのインストール` |
| `npm run build`          | `Viteのビルド`                 |
| `hugo --minify`          | `Hugoのビルド`                 |

ワークフロー名・ジョブIDを変更する場合、リポジトリのルールセット（`bicpema-rule`）のRequired status checksに指定したチェック名も合わせて更新してください（現在は指定なし）。

### ワークフロー一覧

| ファイル                         | ワークフロー名                                         | トリガー                                                                      | 処理                                                        |
| -------------------------------- | ------------------------------------------------------ | ----------------------------------------------------------------------------- | ----------------------------------------------------------- |
| `deploy.yml`                     | Firebase Hostingへのデプロイ                           | `workflow_dispatch` (手動) またはリリースタグ                                 | Vite ビルド → Hugo ビルド → Firebase Hosting へデプロイ     |
| `create-release-note.yml`        | リリースノートの作成                                   | `v*.*.*` または `v*.*.*-Beta*` タグのプッシュ                                 | GitHub Release を自動作成し、正式リリース時はデプロイを起動 |
| `build.yml`                      | シミュレーションのビルドチェック（Vite）               | Vite関連ファイル変更時のPull Request、`main` へのプッシュ                     | `npm run build`                                             |
| `check-published-urls.yml`       | 掲載URLのリンク切れチェック                            | Pull Request、`main` へのプッシュ                                             | Vite ビルド → Hugo ビルド → 掲載URLのリンク切れチェック     |
| `check-article-links.yml`        | 記事とシミュレーションのリンク整合性チェック           | 記事・シミュレーション変更時のPull Request、`main` へのプッシュ               | `npm run check:article-links`                               |
| `check-template-compliance.yml`  | シミュレーションのテンプレート準拠チェック             | テンプレート・シミュレーション変更時のPull Request、`main` へのプッシュ       | `npm run check:template-compliance`                         |
| `check-duplicate-components.yml` | 共通コンポーネントの重複定義チェック                   | シミュレーション・共通コンポーネント変更時のPull Request、`main` へのプッシュ | `npm run check:duplicate-components`                        |
| `cspell.yml`                     | ドキュメント・コードのスペルチェック（cspell）         | 対象ファイル変更時のPull Request、`main` へのプッシュ                         | `npm run lint:spell`                                        |
| `format.yml`                     | コードのフォーマットチェック（Prettier）               | Pull Request、`main` へのプッシュ                                             | `npm run format:check`                                      |
| `markdownlint.yml`               | Markdownのリントチェック（markdownlint）               | Markdownファイル変更時のPull Request、`main` へのプッシュ                     | `npm run lint:md`                                           |
| `oxlint.yml`                     | TypeScript/JavaScriptのリントチェック（oxlint）        | Vite関連ファイル変更時のPull Request、`main` へのプッシュ                     | `npm run lint`                                              |
| `docs-build.yml`                 | 開発者ドキュメントのビルドチェック（Zensical）         | `docs/` 変更時のPull Request、`main` へのプッシュ                             | `zensical build --strict`（リンク切れ・設定ミスを検知）     |
| `yamllint.yml`                   | YAMLのリントチェック（yamllint）                       | YAMLファイル変更時のPull Request、`main` へのプッシュ                         | yamllint によるYAMLファイルのリントチェック                 |
| `typecheck.yml`                  | TypeScriptの型チェック（tsc）                          | Vite関連ファイル変更時のPull Request、`main` へのプッシュ                     | `npm run typecheck`                                         |
| `unit-test.yml`                  | スクリプト・シミュレーションのユニットテスト（Vitest） | Pull Request（変更されたシミュレーションのみ）、`main` へのプッシュ           | `npm test`                                                  |
| `e2e-test.yml`                   | シミュレーションのE2Eテスト（Playwright）              | Pull Request（変更されたシミュレーションのみ）、タグのプッシュ                | `npm run test:e2e`                                          |
| `visual-test.yml`                | シミュレーションの画像比較テスト（Playwright）         | Pull Request、手動実行                                                        | `npm run test:visual`                                       |
| `verify-runtime.yml`             | シミュレーションの起動チェック（Playwright）           | Vite関連ファイル変更時のPull Request、`main` へのプッシュ                     | Vite ビルド → `npm run verify:runtime`                      |
| `actionlint.yml`                 | ワークフローの構文チェック（actionlint）               | ワークフロー変更時のPull Request、`main` へのプッシュ                         | actionlint によるワークフローの構文・式の検査               |
| `zizmor.yml`                     | ワークフローのセキュリティチェック（zizmor）           | ワークフロー変更時のPull Request、`main` へのプッシュ                         | zizmor によるワークフローのセキュリティ検査                 |
| `dependency-review.yml`          | 依存関係のセキュリティチェック（dependency-review）    | 依存関係ファイル変更時のPull Request                                          | 追加される依存関係の脆弱性を検査（重大度 high 以上で失敗）  |
| `codeql.yml`                     | コードのセキュリティ解析（CodeQL）                     | Vite関連ファイル等の変更時のPull Request、`main` へのプッシュ、毎週月曜       | JavaScript/TypeScriptの静的解析                             |

### テストの実行範囲

`unit-test.yml` と `e2e-test.yml` は、Pull Requestでは `scripts/detect-changed-tests.js` で変更ファイルから実行範囲を判定します。

| 変更内容                                                                                            | ユニットテスト           | E2Eテスト                                                  |
| --------------------------------------------------------------------------------------------------- | ------------------------ | ---------------------------------------------------------- |
| `vite/simulations/<名前>/`                                                                          | 該当シミュレーションのみ | 該当シミュレーションのみ                                   |
| `test/simulations/<名前>/`                                                                          | 該当シミュレーションのみ | 実行しない                                                 |
| `test/e2e/<名前>.spec.js`                                                                           | 実行しない               | 該当シミュレーションのみ                                   |
| 共通コード（`vite/` のうちシミュレーション以外）、共通の設定（`package.json`・`vite.config.js` 等） | 全テスト                 | 全テスト                                                   |
| `test/helpers/`・`test/_build/`・`test/scripts/`・`test/utils/`・`scripts/`                         | 全テスト                 | 実行しない（ビルドや範囲の判定に使うスクリプトは全テスト） |
| `test/e2e/helpers/`・`playwright.config.js`                                                         | 実行しない               | 全テスト                                                   |
| 上記以外（記事・ドキュメントのみなど）                                                              | 実行しない               | 実行しない                                                 |

実行するテストがない場合も、ジョブは成功扱いです。Requiredなステータスチェックでマージできなくなるのを防ぎます。

E2Eテストは、対象のファイル数に応じて最大5つのジョブ（`e2e-test-shard`）に分けて並列に実行します。全体の成否は `e2e-test` ジョブで確認できます。レポートはジョブごとに `playwright-report-<番号>` として保存されます。

全シミュレーションのE2Eテストは、タグ（`vX.X.X`）のpush時に実行します。デプロイのワークフロー（`deploy.yml`）では実行しないため、E2Eテストが失敗してもデプロイは止まりません。ユニットテストは `main` へのpush時とデプロイ前（`verify` ジョブ）に全体を実行します。

### Hugoのバージョン管理

CIとデプロイで使うHugoのバージョンは、リポジトリ直下の `.hugo-version` で一元管理しています。`deploy.yml` と `check-published-urls.yml` は、このファイルを読み取って `peaceiris/actions-hugo` に渡します。Dependabotは `.hugo-version` を検知できないため、更新は手動で行います。

Hugoのバージョンを更新する手順は以下のとおりです。

1. [Hugoのリリース](https://github.com/gohugoio/hugo/releases)で更新内容（非推奨機能の削除などの破壊的変更）を確認します。
1. `.hugo-version` を新しいバージョン（例: `0.168.0`。先頭の `v` は付けない）に書き換えます。
1. ローカルのHugoを同じバージョンに更新し、`npm run build` → `hugo --minify` でビルドが通ることを確認します。
1. READMEの `hugo version` の例が古くなっている場合は更新し、Pull Requestを作成します。CIの `check-published-urls.yml` でも新しいバージョンでのビルドを確認できます。

## ラベル一覧

| ラベル                                             | 用途                                   |
| -------------------------------------------------- | -------------------------------------- |
| `シミュレーションの新規作成`                       | 新しいシミュレーションの追加           |
| `シミュレーションのメンテナンス`                   | 既存シミュレーションの修正             |
| `記事の新規作成`                                   | Hugo 記事の追加                        |
| `記事のメンテナンス`                               | 既存記事の修正                         |
| `依存関係` / `npm` / `pip`                         | 依存関係の更新                         |
| `開発環境改善` / `github actions` / `Agent Skills` | CI・ツール改善                         |
| `Hugo`                                             | Hugo テンプレートの変更                |
| `セキュリティ`                                     | セキュリティ・脆弱性への対応           |
| `リリース`                                         | リリース関連（リリースノートから除外） |
| `not triaged`                                      | 未トリアージ（リリースノートから除外） |
