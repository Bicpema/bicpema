# 環境構築

Bicpema の開発を始めるための環境構築手順を説明します。

## 必要なツール

| ツール                                     | バージョン                                                      | 用途                                     |
| ------------------------------------------ | --------------------------------------------------------------- | ---------------------------------------- |
| [Hugo](https://gohugo.io/installation/)    | リポジトリ直下の `.hugo-version` に記載のバージョン（extended） | 静的サイトジェネレーター                 |
| [Node.js](https://nodejs.org/ja/download/) | 24.x                                                            | JavaScript ランタイム                    |
| npm                                        | 11.x                                                            | パッケージマネージャー（Node.js と同梱） |
| [Python](https://www.python.org/)・pip     | 3.x                                                             | yamllint、開発者ドキュメント（Zensical） |
| [Git](https://git-scm.com/)                | 最新版                                                          | バージョン管理                           |

インストール確認コマンド:

```bash
hugo version
# hugo v0.168.0+extended ...

node -v
# v24.x.x

npm -v
# 11.x.x
```

## セクション一覧

- [シミュレーション開発手順](./simulation.md) — シミュレーションを新規作成・編集する手順
- [ドキュメント閲覧手順](./documentation.md) — この開発者ドキュメントをローカルで閲覧する手順
