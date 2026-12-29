---
name: p5js-simulation
description: "vite/simulations/ 配下のシミュレーションを新規作成・改修するワークフロースキルです。雛形の生成、実装、動作確認、記事の追加までを行います。使用例: 新しいシミュレーションの追加、既存シミュレーションの機能追加・不具合修正。テストの整備だけを行う場合は p5js-simulation-testing を使います。"
argument-hint: "作りたいシミュレーションの内容、または改修対象のフォルダー名と内容"
---

# p5.js シミュレーション実装スキル

## 前提

- 実装ルールは [AGENTS.md の実装の注意点](../../../AGENTS.md#実装の注意点)と[シミュレーション実装方法](../../../docs/docs/simulation/index.md)に従います。着手前に両方を読みます。
- 見た目と構成は、雛形（`node_modules/@bicpema/cli/templates/simulation/`）と分野の近い既存シミュレーションに合わせます。UIは TailwindCSS と `<bicpema-*>` タグで作り、共通部品は `@bicpema/lib` を使います。色などのデザインは `node_modules/@bicpema/lib/DESIGN.md` に従います。
- 雛形の手書きの再生・リセットボタンは `<bicpema-play-controls>` に置き換えます（[共通UIコンポーネント](../../../docs/docs/simulation/index.md#共通uiコンポーネント)）。
- `@bicpema/lib` の部品の追加・変更は別リポジトリの作業です。必要になった場合はユーザーに確認し、[コンポーネント追加手順](../../../docs/docs/simulation/index.md#コンポーネント追加手順)に従います。

## 手順

### 1. 要件を確認する

次の項目を整理します。依頼やIssueから読み取れず、実装が変わるものはユーザーに確認します。

- 何の現象を、どの学年向けに示すか
- 物理モデル（式・単位・前提条件）
- 操作できる値とその範囲、画面に表示する値

### 2. 対象を用意する

新規作成の場合は、次のコマンドで雛形を生成します。フォルダー名は半角英小文字・数字のハイフン区切りです。

```bash
npm run new:simulation -- <フォルダー名> --title "<日本語名>"
```

改修の場合は雛形を生成せず、`vite/simulations/<フォルダー名>/` と関連する記事・テストを読んでから着手します。古い構成を見つけても、依頼にない書き換えはしません。

フォルダー名の変更はURLの変更になるため、`firebase.json` にリダイレクトを追加します。

### 3. 実装する

1. 新規作成の場合は、`ts/index.ts` のサンプル（`demoArrow`、`components`、「共通コンポーネントの使用例」ブロック）と不要になった import を削除します。
2. 雛形の各ファイル先頭のコメントに書かれた役割に沿って実装します。使わないファイルは削除します。
3. 物理計算は p5 とDOMに依存しない関数に分け、単体テストができる形にします。
4. 再生操作や設定パネルが必要な場合は、`index.html` のコメントアウトされた雛形を使います。
5. `ts/init.ts` の `FPS` は[パフォーマンス方針](../../../docs/docs/simulation/index.md#パフォーマンス方針)に合わせます。

### 4. テストを書く

`p5js-simulation-testing` スキルに従い、物理計算の単体テストを `test/simulations/` に追加・更新します。

### 5. ブラウザで動作確認する

1. 次のコマンドで、ビルドと実行時エラーの検査を行います。

    ```bash
    npm run build
    npm run verify:runtime -- --filter=<フォルダー名>
    ```

2. `npx vite preview` で起動し、`/vite/simulations/<フォルダー名>/` をブラウザで開きます。
3. 描画、すべての操作、ウィンドウサイズの変更後のレイアウト、スクロールが出ないことを確認します。
4. ブラウザを操作できない環境では、目視確認をしていないことを報告します。

### 6. 記事を追加・更新する

新規作成の場合は、[記事の追加](../../../docs/docs/simulation/index.md#記事の追加)に従って `content/post/` に解説記事を追加します。改修で操作や表示が変わった場合は、既存の記事を更新します。

## 完了条件

次のコマンドが通ることを確認します。

- [ ] `npm run typecheck`
- [ ] `npm run lint`
- [ ] `npm run format:check`
- [ ] `npm test`
- [ ] `npm run build` と `npm run verify:runtime -- --filter=<フォルダー名>`
- [ ] `npm run check:template-compliance`
- [ ] `npm run check:duplicate-components`
- [ ] `npm run check:article-links`
- [ ] 記事を追加・変更した場合は `npm run lint:md`

あわせて次を確認します。

- [ ] 雛形のサンプルコードが残っていない
- [ ] ブラウザでの目視確認の結果（未実施の場合はその旨）を報告した
