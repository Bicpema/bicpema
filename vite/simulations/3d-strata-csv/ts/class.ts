// class.js は地点データ入力用DOM要素をまとめるクラス管理専用のファイルです。

import { placeNameInputFunction } from "./element-function.js";
import { normalizeValue } from "./input.js";
import { COORDINATE_RANGE } from "./constants.js";

/**
 * 1地点分の名前・y方向・x方向の入力欄と、地層データ編集リンクを生成するクラス。
 */
export class DOM {
  n: number;
  parentDiv: any;
  inputGroup1: any;
  inputGroup2: any;
  placeNameInput: any;
  yInput: any;
  xInput: any;
  placeDataInput: any;

  /**
   * @param n - 地点番号
   * @param p - p5インスタンス
   */
  constructor(n: number, p: any) {
    this.n = n;
    this.parentDiv = p
      .createDiv()
      .parent("placePointNameInput")
      .class("mb-2")
      .id("placeNameInput" + n);
    this.inputGroup1 = p
      .createDiv()
      .parent(this.parentDiv)
      .class("input-group");
    this.inputGroup2 = p
      .createDiv()
      .parent(this.parentDiv)
      .class("input-group");
    // input要素の上の部分
    p.createElement("span", "地点" + n + "：")
      .parent(this.inputGroup1)
      .class("input-group-text");
    this.placeNameInput = p
      .createInput()
      .parent(this.inputGroup1)
      .class("form-control")
      .input(() => placeNameInputFunction(p));
    // input要素の下の部分
    p.createElement("span", "y方向")
      .parent(this.inputGroup2)
      .class("input-group-text");
    this.yInput = p
      .createInput(0, "number")
      .parent(this.inputGroup2)
      .class("form-control");
    this.yInput.attribute("min", String(COORDINATE_RANGE.min));
    this.yInput.attribute("max", String(COORDINATE_RANGE.max));
    this.yInput.changed(() => normalizeValue(this.yInput, COORDINATE_RANGE));
    p.createElement("span", "x方向")
      .parent(this.inputGroup2)
      .class("input-group-text");
    this.xInput = p
      .createInput(0, "number")
      .parent(this.inputGroup2)
      .class("form-control");
    this.xInput.attribute("min", String(COORDINATE_RANGE.min));
    this.xInput.attribute("max", String(COORDINATE_RANGE.max));
    this.xInput.changed(() => normalizeValue(this.xInput, COORDINATE_RANGE));
    p.createDiv("地点" + n + "の名前、y方向、x方向を入力してください。")
      .parent(this.parentDiv)
      .class("text-sm text-neutral-500");
    // サブウィンドウ生成用のDOM
    this.placeDataInput = p
      // oxlint-disable-next-line no-script-url -- 実際のナビゲーション先ではなく、後続のonclick差し替え専用のプレースホルダーhref
      .createA("javascript:void(0)", "地点" + n + "のデータを編集")
      .class("mb-2 inline-block btn-outline-primary")
      .parent("placePointDataInput")
      .id("placeDataInput" + n);
  }
}
