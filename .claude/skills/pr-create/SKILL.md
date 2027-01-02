---
name: pr-create
description: "PR 作成の標準ワークフローを提供するスキルです。テンプレート構成での本文作成、Closes による Issue 紐付け、Assignees・Labels・Milestone・Project・Reviewers の設定、シミュレーションのスクリーンショットの添付を行います。使用例: Issue 対応後の PR 作成。"
argument-hint: "Issue 番号（例: 890）"
---

# PR 作成スキル

## 目的

[AGENTS.md](../../../AGENTS.md) の「Pull Requestの作成手順」に沿った PR を作成し、Issue を確実にクローズ紐付けします。

## 前提

- 変更が commit・push 済みであること。未 push の場合は先に push します。
- 変更領域に対応するチェック（`npm run lint:md` / `npm run lint:yaml` / `npm run format:check` / `npm run typecheck` / `npm test` など。詳細は [package.json](../../../package.json) の `scripts`）がローカルで成功済みであること。未実行・失敗が残っている場合は先に実行・修正します。
- 本文は日本語で、組織共通の [pull_request_template.md](https://github.com/Bicpema/.github/blob/main/.github/pull_request_template.md) の見出し・構成をそのまま使用します。
- PR タイトルは `<type>: <変更内容の要約>` 形式（[.vscode/commit-style.md](../../../.vscode/commit-style.md)）にします。

## 手順

1. `gh issue view <番号> --json title,body,labels,milestone` で Issue のクローズ条件・ラベル・Milestone を確認します。
2. 部分対応でクローズ条件を満たしきれない場合は、残作業を別 Issue に切り出し（`issue-create` を使用）、元の Issue は `Closes` でクローズします。
3. 本文を一時ファイルに書き出します。「実施したこと」「実施していないこと」「関連Issue・参考ページ（`Closes #番号`）」を省略せず記入します。実行したチェックは `- [x]`、実行できなかったものは `- [ ]` と理由を記載します。末尾に実行環境が指定する attribution を付けます。
4. シミュレーションを追加・修正した PR では、「[スクリーンショットの撮影と添付](#スクリーンショットの撮影と添付)」に従って画像を用意し、本文に参照を書きます。
5. `gh pr create --title ... --body-file ... --assignee @me --label ... --milestone ... --project Bicpema --reviewer ...` で、[AGENTS.md の「IssueとPull Requestのメタデータ」](../../../AGENTS.md#issueとpull-requestのメタデータ)の全項目を作成時に付与します。ラベル・Milestone は手順 1 で取得した Issue の値を使い、Issue が未設定なら先に Issue に設定します。スクリーンショットがある場合は `--attach` も付けます。
6. `gh pr view <番号> --json assignees,labels,milestone,projectItems,reviewRequests,closingIssuesReferences` で、空欄がないこと、ラベル・Milestone が Issue と同じ値であること、Issue 紐付けを確認します。不一致なら `gh pr edit` で修正します。
7. PR の URL を報告します。マージは `pr-merge` で行います。

## スクリーンショットの撮影と添付

`gh pr create` と `gh pr edit` の `--attach` を使います。`gh pr create --help` に `--attach` がない場合は、`gh` を更新します。

1. 撮影する画面を決めます。
    - 新規作成: 完成した画面。
    - メンテナンス: 変更前と変更後の画面。同じ画面サイズ・同じ操作で撮影します。見た目が変わらない修正では、変更後だけで構いません。
    - スマートフォンでの表示を変えた場合は、`--viewport-size` の代わりに `--device="Pixel 7"` を付けた画像も撮影します。
    - 多数のシミュレーションに及ぶ変更では、代表的なものを数件選び、選んだ理由を本文に書きます。
2. 画像の保存先として、リポジトリの外に一時ディレクトリを作成します。画像はコミットしません。
3. 撮影するコミットの worktree で依存関係をそろえてビルドし、プレビューサーバーをバックグラウンドで起動します。以前のビルドや古い `node_modules` のままでは、現在のコードと違う画面が写ることがあります。`@bicpema/lib` などを link 中の場合は、link が解除されるため `npm ci` を省略します。4173 番は別の worktree の E2E テストと衝突することがあるため、別のポートを使います。

    ```bash
    npm ci
    npm run build
    npx vite preview --port 4183 --strictPort
    ```

4. 画面を撮影します。

    ```bash
    npx playwright screenshot --viewport-size="1280,720" --wait-for-timeout=3000 \
      "http://localhost:4183/vite/simulations/<名前>/" "<一時ディレクトリ>/after.png"
    ```

    再生や設定の操作をしないと変更点が見えない場合は、操作してから撮影する Playwright のスクリプトを一時ディレクトリに作成します。

5. 変更前の画像（`before.png`）は、実装を始める前に同じ手順で撮影しておきます。撮影していない場合は、`origin/main` の worktree を一時的に作成し、そこでビルドして撮影します。
6. 画像を `Read` で開き、空白、読み込み途中、エラー表示がないことと、変更点が写っていることを確認します。撮影が終わったらプレビューサーバーを停止します。
7. 本文の「本プルリクエストで実施したこと」の中に `### スクリーンショット` を設け、画像を参照します。新規作成では表を使わず、画像を 1 枚ずつ並べます。

    ```markdown
    ### スクリーンショット

    | 変更前                  | 変更後                 |
    | ----------------------- | ---------------------- |
    | ![変更前](./before.png) | ![変更後](./after.png) |
    ```

8. 画像のある一時ディレクトリに移動し、本文の参照と同じパスを `--attach` に指定します。参照はアップロード先の URL に置き換わります。リポジトリの外で実行するため、`--repo` と `--head` も指定します。

    ```bash
    gh pr create --repo Bicpema/bicpema --head "<ブランチ名>" --body-file body.md \
      --attach ./before.png --attach ./after.png <手順5のその他のオプション>
    ```

    作成済みの PR に追加する場合は、`gh pr edit <番号> --repo Bicpema/bicpema` に同じ `--body-file` と `--attach` を指定します。

9. `gh pr view <番号> --repo Bicpema/bicpema --json body` で、`./before.png` などの参照が URL に置き換わっていることを確認します。一部の画像のアップロードに失敗しても PR は作成されるため、失敗した画像は `gh pr edit` で添付し直します。
10. レビュー対応で見た目が変わった場合は、撮り直して本文の画像を差し替えます。

## 非対象

- マージ操作（`pr-merge` を使用します）。
- 実装・コミット作業（`issue-work` を使用します）。

## 完了条件

- [ ] 本文が日本語で、テンプレートの見出し・構成どおりに記述されている
- [ ] `Closes #番号` で Issue と紐付いている
- [ ] Assignees・Labels・Milestone・Project・Reviewers がすべて設定され、ラベル・Milestone が Issue と一致している
- [ ] 実行したチェックの結果が本文に記載されている
- [ ] シミュレーションを追加・修正した PR では、本文にスクリーンショットが表示されている
