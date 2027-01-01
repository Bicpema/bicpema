// load-assets.tsは、シミュレーションで使う素材を読み込む共通の処理を管理するファイルです。

import type p5 from "p5";

/**
 * 画像を読み込む。
 * p5.js v2では読み込みの失敗が例外になり、`setup` が中断されるため、
 * 失敗した場合は透明な画像を返して、シミュレーションを起動できるようにする。
 * @param p - p5インスタンス
 * @param url - 画像のURL
 * @returns 読み込んだ画像
 */
export async function loadImageSafely(p: p5, url: string): Promise<p5.Image> {
  try {
    return await p.loadImage(url);
  } catch (error) {
    // 失敗をユーザーへ通知するUIがないため、原因調査用にログのみ出力する。
    // oxlint-disable-next-line no-console -- 上記コメントの理由により意図的な出力
    console.warn("画像の読み込みに失敗しました。", url, error);
    return p.createImage(1, 1);
  }
}

/**
 * CSVの表を読み込む。
 * 表がないと計算できず、誤った結果を表示することになるため、失敗した場合は例外をそのまま伝える。
 * @param p - p5インスタンス
 * @param url - CSVのURL
 * @param header - 1行目を列名として扱う場合は `"header"`
 * @returns 読み込んだ表
 */
export async function loadCsvTable(
  p: p5,
  url: string,
  header?: "header"
): Promise<p5.Table> {
  // p5.jsの型定義上、loadTable()の戻り値は`object`型となっているため、
  // 実際の戻り値であるp5.Tableへ明示的にキャストする。
  return (await p.loadTable(url, ",", header)) as p5.Table;
}
