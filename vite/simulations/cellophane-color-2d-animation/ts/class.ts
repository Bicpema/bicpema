// class.js はセロハンのDOMクラス管理専用のファイルです。

/**
 * セロハンのDOMクラス
 */
export class Cellophane {
  number: number;

  /**
   * @param p - p5インスタンス
   * @param n - セロハンの組番号
   */
  constructor(p: p5, n: number) {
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
    p.createInput("1", "number")
      .parent(inputGroup)
      .class("form-control")
      .attribute("min", "1")
      .id("numInput-" + this.number);
    p.createSpan(this.number + "組目の回転角")
      .parent(inputGroup)
      .class("input-group-text");
    p.createInput("1", "number")
      .parent(inputGroup)
      .class("form-control")
      .id("rotateInput-" + this.number);
    //let opdSpan = createSpan(this.number + "組目の光路差").parent(inputGroup).class("input-group-text")
    //let opdIInput = createInput(270, "number").parent(inputGroup).class("form-control").id("opdInput-" + this.number)
  }
}
