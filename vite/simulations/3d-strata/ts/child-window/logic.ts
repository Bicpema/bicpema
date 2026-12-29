// logic.jsはシミュレーションの描画処理と物理更新専用のファイルです。
// このファイルでは、入力された地層データを親ウィンドウ（index.html）へ
// window.opener経由でリアルタイムに反映する処理を行います。

import type p5 from "p5";
import { state } from "./state.js";
import { readValidValue } from "../input.js";
import { DEPTH_RANGE } from "../constants.js";

/**
 * 入力中の地層データを親ウィンドウに送信し、平面データの選択肢を更新する。
 * @param p - p5インスタンス
 */
export function drawSimulation(p: p5) {
  // 取得した地層データの配列
  const strataData: string[][] = [];

  // input要素からvalueを取得
  for (let i = 0; i < state.trArr.length; i++) {
    const row = state.trArr[i];
    const top = readValidValue(row.td1Input, DEPTH_RANGE);
    const bottom = readValidValue(row.td2Input, DEPTH_RANGE);
    // 入力途中の無効な値や上端と下端の逆転は、親ウィンドウへ送らない
    if (top !== null && bottom !== null && top <= bottom) {
      row.depth = [row.td1Input.value(), row.td2Input.value()];
    }
    strataData.push([...row.depth, row.td3Select.value()]);
  }

  // ヘッダー部分のhtml要素から地点名を取得
  // element-function.jsのloadOpenerLayersでtextContentとして書き込んでいるため、
  // 読み出しもtextContentで統一する（innerHTMLだとHTMLエンティティ化された値になり得るため）。
  const placeNameEl = document.getElementById("place_name");
  const name = (placeNameEl?.textContent ?? "").split("のデータを編集")[0];

  // 地点名と地層データが格納された配列を生成し、親ウィンドウに送信
  window.opener.submit([name, strataData]);

  // 平面データの設定を常に更新
  window.opener.placeRefreshFunction();
  window.opener.firstPlaceSelectFunction();
  window.opener.secondPlaceSelectFunction();
  window.opener.thirdPlaceSelectFunction();
}
