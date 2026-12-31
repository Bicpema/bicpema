---
name: thumbnail-update
description: "記事のサムネイル画像（Firebase Storageのthumbnail/配下）を撮り直して差し替える標準ワークフローを提供するスキルです。撮影、確認、バックアップ、ダウンロードtokenを引き継いだ上書き、表示確認を行います。使用例: シミュレーションの画面変更後のサムネイル更新、サムネイル未設定の記事への追加。"
argument-hint: "対象のシミュレーション名（例: wave-machine）"
---

# サムネイル更新スキル

## 目的

記事のサムネイル画像を、記事が参照しているURLを変えずに差し替えます。

## 前提

- `gcloud` が、バケット `bicpema.firebasestorage.app` に書き込めるアカウントで認証済みであること（`gcloud auth list` で確認します）。未認証の場合は、ユーザーに `! gcloud auth login` の実行を依頼します。
- 記事は、フロントマターの `image` でサムネイルのダウンロードURLを参照します。URLの `token` は、オブジェクトのカスタムメタデータ `firebaseStorageDownloadTokens` と一致している必要があります。
- 上書きはカスタムメタデータを引き継ぎません。tokenを指定せずにアップロードすると、記事の画像が表示できなくなります。
- 上書きは、デプロイを待たずに公開サイトへ反映されます。
- token、ダウンロードURL、バケットのファイル一覧は、GitHub（Issue・PR・コミット・コメント）に記載しません。

## 手順

コマンドはリポジトリ直下で実行します。変数は同じシェル内でのみ有効なため、手順ごとに分けて実行する場合は再設定します。

1. 対象の記事を特定します。`grep -l 'simulation-link "/vite/simulations/<名前>/"' content/post/*/index.md` で探し、フロントマターの `image` を確認します。
2. `image` から保存先を決めます。URLの `/o/` と `?` の間をURLデコードした値がオブジェクト名です（例: `thumbnail%2F<名前>.png` は `thumbnail/<名前>.png`）。ファイル名はシミュレーション名と異なる場合があるため、推測しません。`image` がないか、Storage以外を指す場合は「[サムネイルを新規に追加する場合](#サムネイルを新規に追加する場合)」に進みます。

    ```bash
    OBJ="gs://bicpema.firebasestorage.app/thumbnail/<ファイル名>.png"
    WORK="$(mktemp -d)"
    ```

3. 現在の画像をバックアップし、大きさと構図を確認します。

    ```bash
    gcloud storage cp "$OBJ" "$WORK/old.png"
    sips -g pixelWidth -g pixelHeight "$WORK/old.png"
    ```

4. ビルドして、プレビューサーバーをバックグラウンドで起動します。

    ```bash
    npm run build
    npx vite preview --port 4173 --strictPort
    ```

5. 画面を撮影します。

    ```bash
    npx playwright screenshot --viewport-size="1920,870" --wait-for-timeout=3000 \
      "http://localhost:4173/vite/simulations/<名前>/" "$WORK/new.png"
    ```

    再生や設定の操作をしないと内容が伝わらない場合は、操作してから撮影するPlaywrightのスクリプトを一時ディレクトリに作成します。ユーザーが画像を指定した場合は、撮影せずにその画像を `$WORK/new.png` にコピーします。

6. `old.png` と `new.png` を `Read` で開いて比較します。空白、読み込み途中、エラー表示、文字の重なりがある場合は撮り直します。
7. 新旧の画像の場所を提示し、上書きしてよいかユーザーに確認します。ユーザーが確認不要と指示している場合は省略します。
8. 既存のtokenを引き継いで上書きします。tokenは画面に出力しません。

    ```bash
    TOKEN="$(gcloud storage objects describe "$OBJ" --format='value(custom_fields.firebaseStorageDownloadTokens)')"
    [ -n "$TOKEN" ] && gcloud storage cp "$WORK/new.png" "$OBJ" \
      --content-type=image/png \
      --custom-metadata="firebaseStorageDownloadTokens=$TOKEN"
    ```

    tokenが空の場合はアップロードされません。中断してユーザーに報告します。

9. 記事の `image` のURLで、新しい画像が取得できることを確認します。`200` と表示され、`cmp` が何も出力しなければ成功です。

    ```bash
    URL="$(sed -n 's/^image: "\(.*\)"$/\1/p' "content/post/<記事名>/index.md")"
    curl -s -o "$WORK/check.png" -w '%{http_code}\n' "$URL"
    cmp "$WORK/new.png" "$WORK/check.png"
    ```

10. 失敗した場合は、手順8の `"$WORK/new.png"` を `"$WORK/old.png"` に置き換えて元に戻します。
11. プレビューサーバーを停止し、更新したオブジェクト名とバックアップの場所を報告します。

## サムネイルを新規に追加する場合

1. 手順4〜6で撮影し、`thumbnail/<名前>.png` が未使用であることを確認します（`gcloud storage ls "$OBJ"` が該当なしのエラーになります）。
2. ユーザーに確認したうえで、新しいtokenを付けてアップロードします。

    ```bash
    TOKEN="$(uuidgen | tr '[:upper:]' '[:lower:]')"
    gcloud storage cp "$WORK/new.png" "$OBJ" \
      --content-type=image/png \
      --custom-metadata="firebaseStorageDownloadTokens=$TOKEN" \
      --if-generation-match=0
    echo "https://firebasestorage.googleapis.com/v0/b/bicpema.firebasestorage.app/o/thumbnail%2F<名前>.png?alt=media&token=$TOKEN"
    ```

3. 出力されたURLを記事の `image` に設定します。変更は [issue-work](../issue-work/SKILL.md) の手順でPRにします。

## 非対象

- サムネイル以外のStorageのファイル（`data/`・`img/` など）の更新。
- Storageのファイルの移動・削除。

## 完了条件

- [ ] 上書き前の画像をバックアップしている
- [ ] 新しい画像を目視で確認している
- [ ] 記事のURLで新しい画像が取得できる
- [ ] GitHubにtoken・URL・ファイル一覧を記載していない
