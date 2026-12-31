// element-function.jsはスライダーとセレクトボックスの管理専用のファイルです。

import type p5 from "p5";
import { HEADER_HEIGHT } from "./constants.js";
import { state } from "./state.js";
import type { SelectElement, SliderElement } from "./state.js";

/**
 * 物体・スクリーンの位置と焦点距離のスライダー、レンズと物体の種類のセレクトボックスを生成する。
 * @param p - p5インスタンス
 */
export function buttonCreation(p: p5) {
  state.objectXSlider = p.createSlider(
    0,
    (4 * p.width) / 10,
    0
  ) as SliderElement;
  state.screenXSlider = p.createSlider(
    0,
    (4 * p.width) / 10,
    (4 * p.width) / 10
  ) as SliderElement;
  state.focusLengthSlider = p.createSlider(
    0,
    (4 * p.width) / 10,
    (2 * p.width) / 10
  ) as SliderElement;
  state.lensSelect = p.createSelect() as SelectElement;
  const lensOptionArr = [
    "凸レンズ",
    "凹レンズ",
    "半分の凸レンズ",
    "縞々のスリットの凸レンズ"
  ];
  for (let i = 0; i < lensOptionArr.length; i++) {
    state.lensSelect.option(lensOptionArr[i]);
  }
  state.objectSelect = p.createSelect() as SelectElement;
  const objectOptionArr = ["F", "LED", "ろうそく"];
  for (let i = 0; i < objectOptionArr.length; i++) {
    state.objectSelect.option(objectOptionArr[i]);
  }
}

/**
 * スライダーとセレクトボックスの大きさと位置を設定する。
 * @param p - p5インスタンス
 */
export function buttonSettings(p: p5) {
  state.objectXSlider
    .size((4 * p.width) / 10, 2)
    .position(p.width / 10, HEADER_HEIGHT + (3 * p.height) / 4)
    .attribute("max", String((4 * p.width) / 10));
  state.screenXSlider
    .size((4 * p.width) / 10, 2)
    .position(p.width / 2, HEADER_HEIGHT + (3 * p.height) / 4)
    .attribute("max", String((4 * p.width) / 10));
  state.focusLengthSlider
    .size((4 * p.width) / 10, 2)
    .position(p.width / 10, HEADER_HEIGHT + (6 * p.height) / 10)
    .attribute("max", String((4 * p.width) / 10));
  state.lensSelect
    .size((4 * p.width) / 10, p.height / 16)
    .position(p.width / 10, p.windowHeight - p.height / 16);
  state.objectSelect
    .size((4 * p.width) / 10, p.height / 16)
    .position(p.width / 2, p.windowHeight - p.height / 16);
}
