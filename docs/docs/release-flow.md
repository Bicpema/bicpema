# リリースフロー

## 概要

Bicpema のリリースは **Git タグ** をトリガーとして自動化されています。

```mermaid
flowchart LR
  A[Git タグをプッシュ] --> B[create-release-note.yml が起動]
  B --> H1[変更履歴の検査]
  H1 -- 成功 --> C{Beta タグ?}
  C -- Yes --> D[プレリリースとして GitHub Release を作成]
  C -- No --> E[正式リリースとして GitHub Release を作成]
  E --> F[deploy.yml が起動]
  F --> V[リント・型チェック・テストなどの品質チェック]
  V -- 成功 --> G[Vite ビルド + Hugo ビルド]
  G --> H[Firebase Hosting へデプロイ]
```

## バージョンタグの種類

| タグパターン   | 用途                               |
| -------------- | ---------------------------------- |
| `v*.*.*`       | 正式リリース（例: `v1.2.0`）       |
| `v*.*.*-Beta*` | プレリリース（例: `v1.2.0-Beta1`） |

タグ形式の詳細は [バージョニング規約](./versioning.md) を参照してください。

## リリース手順

### 1. `main` ブランチを最新化する

```bash
git fetch origin --tags
```

### 2. 変更履歴を更新する（正式リリースのみ）

アバウトページ（`content/about.md`）の「変更履歴」の先頭に、リリースするバージョンの項目を追加し、PRで `main` にマージします。

```text
- YYYY-MM-DD: vX.Y.Z 公開（主な変更の要約：[詳細](https://github.com/Bicpema/bicpema/releases/tag/vX.Y.Z)）
```

`main` を最新化してから、記載を確認します。

```bash
npm run check:changelog -- v1.2.0
```

`create-release-note.yml` でも同じ検査を行い、記載がない場合は GitHub Release を作成せず、デプロイもしません。Beta版は記載の対象外です。

### 3. 注釈付きタグを作成してプッシュする

タグは `origin/main` の最新コミットに付与します。

```bash
# 正式リリース
git tag -a v1.2.0 origin/main -m "v1.2.0"
git push origin v1.2.0

# プレリリース
git tag -a v1.2.0-Beta1 origin/main -m "v1.2.0-Beta1"
git push origin v1.2.0-Beta1
```

### 4. GitHub Actions の完了を確認する

[Actions タブ](https://github.com/Bicpema/bicpema/actions) で以下のワークフローが正常終了したことを確認します。

1. `create-release-note.yml` — GitHub Release の作成
2. `deploy.yml`（正式リリースのみ） — 品質チェック（`verify` ジョブ）の後、Firebase Hosting へのデプロイ
3. `e2e-test.yml` — 全シミュレーションのE2Eテスト。デプロイとは独立して実行され、失敗してもデプロイは止まりません。失敗した場合は内容を確認してください。

### 5. デプロイを確認する

<https://bicpema.com/> にアクセスして、変更が反映されていることを確認します。

## リリースノートの自動生成

`.github/release.yml` に定義されたラベルとカテゴリに基づいて、PR・コミット履歴からリリースノートが自動生成されます。

| カテゴリ                          | 対象ラベル                                       |
| --------------------------------- | ------------------------------------------------ |
| 🆕 シミュレーションの新規作成     | `シミュレーションの新規作成`                     |
| 🔧 シミュレーションのメンテナンス | `シミュレーションのメンテナンス`                 |
| 📝 記事の新規作成                 | `記事の新規作成`                                 |
| ✏️ 記事のメンテナンス             | `記事のメンテナンス`                             |
| 📦 依存関係の更新                 | `依存関係`                                       |
| 🛠️ 開発環境改善                   | `開発環境改善`, `github actions`, `Agent Skills` |
| 🎨 Hugo テンプレート              | `Hugo`                                           |
| 🔒 セキュリティ                   | `セキュリティ`                                   |
| 📌 その他                         | 上記以外                                         |

!!! tip
`not triaged` ラベルと `リリース` ラベルはリリースノートから除外されます。

## 手動デプロイ

緊急時など、タグを使わずに手動でデプロイしたい場合は GitHub Actions の `deploy.yml` を手動実行できます。

1. [Actions タブ](https://github.com/Bicpema/bicpema/actions/workflows/deploy.yml) を開く
2. 「Run workflow」ボタンをクリックする
3. ブランチ（通常は `main`）を選択して実行する

## デプロイワークフローの保護

`deploy.yml` には、本番環境を守るための以下の設定が入っています。

- **品質チェック**: `verify` ジョブでリント・型チェック・ユニットテスト・テンプレート準拠チェック・記事リンク整合性チェックを実行し、すべて成功した場合のみ `deploy` ジョブが実行されます。失敗した場合は本番にデプロイされません。E2Eテストは含みません。
- **最小権限**: `permissions` で `contents: read` のみを許可しています（`check-article-links.yml` も同様）。
- **同時実行制御**: `concurrency`（グループ `deploy-production`、`cancel-in-progress: false`）により、デプロイが同時に実行されず、実行中のデプロイは中断されません。
