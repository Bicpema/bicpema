# Dependabot

## 概要

[Dependabot](https://docs.github.com/ja/code-security/dependabot) は、依存関係の脆弱性を検出し、自動的に更新 PR を作成する GitHub の機能です。  
Bicpema では `.github/dependabot.yml` で設定を管理しています。

## 設定内容

```yaml title=".github/dependabot.yml"
version: 2
updates:
    # npm (JavaScript) の依存関係
    - package-ecosystem: "npm"
      directory: "/"
      schedule:
          interval: "weekly"
      open-pull-requests-limit: 50
      cooldown:
          default-days: 7
          # git依存では、待機期間中のタグを除いた最大のタグが使用中より古くても更新先に選ばれるため、対象外にする
          exclude:
              - "@bicpema/*"
      labels:
          - "依存関係"
          - "npm"

    # GitHub Actions の依存関係
    - package-ecosystem: "github-actions"
      directories:
          - "/.github/workflows"
          - "/.github/actions/*"
      schedule:
          interval: "weekly"
      open-pull-requests-limit: 50
      cooldown:
          default-days: 7
      labels:
          - "依存関係"
          - "github actions"
      # codeql-action の init と analyze は同じバージョンで揃える必要があるため、1つのPRにまとめる
      groups:
          codeql-action:
              patterns:
                  - "github/codeql-action/*"

    # Python（yamllint 等の開発ツール）の依存関係
    - package-ecosystem: "pip"
      directory: "/"
      schedule:
          interval: "weekly"
      open-pull-requests-limit: 50
      cooldown:
          default-days: 7
      labels:
          - "依存関係"
          - "pip"

    # Hugoテーマ（git submodule）の依存関係
    - package-ecosystem: "gitsubmodule"
      directory: "/"
      schedule:
          interval: "weekly"
      open-pull-requests-limit: 50
      cooldown:
          default-days: 7
      labels:
          - "依存関係"
```

| 項目                             | 設定値 |
| -------------------------------- | ------ |
| npm 依存関係の更新頻度           | 毎週   |
| GitHub Actions の更新頻度        | 毎週   |
| pip 依存関係の更新頻度           | 毎週   |
| git submodule の更新頻度         | 毎週   |
| 公開から更新PR作成までの待機期間 | 7日    |

`@bicpema/lib` と `@bicpema/cli` は待機期間の対象外です。git依存の待機期間では使用中のタグも除外されることがあり、古いタグへ下げるPRが作成されるためです。

## 自動更新の対象

### npm パッケージ

`package.json` に定義されている依存パッケージ（`dependencies` / `devDependencies`）が対象です。

| パッケージ    | 用途                         |
| ------------- | ---------------------------- |
| `p5`          | シミュレーション描画エンジン |
| `tailwindcss` | UI フレームワーク            |
| `chart.js`    | グラフ描画                   |
| `mathjs`      | 数学演算ライブラリ           |
| `vite`        | ビルドツール                 |
| `prettier`    | コードフォーマッター         |

### Python パッケージ

`requirements-dev.txt` に定義されている開発ツール（yamllint など）が対象です。

### GitHub Actions

`.github/workflows/` と `.github/actions/` で使用しているアクション（例: `actions/checkout`, `peaceiris/actions-hugo`）が対象です。

### git submodule

`.gitmodules` に定義されているHugoテーマ（`themes/hugo-theme-tailwind`）が対象です。テーマの追跡ブランチの最新コミットへ更新するPRが作成されます。Hugo本体のバージョン（`.hugo-version`）は対象外です。

## Dependabot PR の対応手順

1. Dependabot が自動的に更新 PR を作成する
2. PR の内容を確認し、**破壊的変更がないか**チェックする
3. ローカルで動作確認を行う（`npm ci && npm run build`）
4. 問題がなければ `main` にマージする

!!! warning
メジャーバージョンアップ（例: `p5` の v1 → v2）は破壊的変更を含む可能性があります。  
必ずシミュレーションの動作を確認してからマージしてください。

## Dependabot アラートの確認

依存パッケージに脆弱性が検出された場合、[Security タブ](https://github.com/Bicpema/bicpema/security/dependabot) で確認できます。  
重大な脆弱性は優先的に対応してください。
