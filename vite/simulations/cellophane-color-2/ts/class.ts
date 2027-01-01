// class.js はセロハンの組ごとの入力DOM要素を管理するCellophaneクラス管理専用のファイルです。

import type p5 from "p5";
import { normalizeValue, type InputRange } from "./input.js";
import {
  SHEET_COUNT_RANGE,
  ROTATE_ANGLE_RANGE,
  OPD_RANGE
} from "./constants.js";

/**
 * 1組分のセロハンの枚数・回転角・光路差の入力欄を生成するクラス。
 */
export class Cellophane {
  number: number;

  /**
   * @param n - セロハンの組番号
   * @param p - p5インスタンス
   */
  constructor(n: number, p: p5) {
    this.number = n;
    const parentDiv = p
      .createDiv()
      .parent("#cellophaneColabNum")
      .id("cellophane-" + this.number)
      .class("mb-1 pb-1");
    const inputGroup = p.createDiv().parent(parentDiv).class("input-group");
    p.createSpan(this.number + "組目の枚数")
      .parent(inputGroup)
      .class("input-group-text");
    createSettingInput(p, SHEET_COUNT_RANGE)
      .parent(inputGroup)
      .class("form-control")
      .id("numInput-" + this.number);
    p.createSpan(this.number + "組目の回転角")
      .parent(inputGroup)
      .class("input-group-text");
    createSettingInput(p, ROTATE_ANGLE_RANGE)
      .parent(inputGroup)
      .class("form-control")
      .id("rotateInput-" + this.number);
    p.createSpan(this.number + "組目の光路差")
      .parent(inputGroup)
      .class("input-group-text");
    createSettingInput(p, OPD_RANGE)
      .parent(inputGroup)
      .class("form-control")
      .id("opdInput-" + this.number);
  }
}

/**
 * 許容範囲を設定した数値の入力欄を生成する。確定した値は範囲内へ補正する。
 * @param p - p5インスタンス
 * @param range - 許容範囲
 * @returns 生成した入力欄
 */
function createSettingInput(p: p5, range: InputRange) {
  const input = p
    .createInput(String(range.initial), "number")
    .attribute("min", String(range.min))
    .attribute("max", String(range.max));
  input.changed(() => normalizeValue(input, range));
  return input;
}
