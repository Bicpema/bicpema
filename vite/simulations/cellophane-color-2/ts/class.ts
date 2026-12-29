// class.js はセロハンの組ごとの入力DOM要素を管理するCellophaneクラス管理専用のファイルです。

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
    p.createSpan(this.number + "組目の光路差")
      .parent(inputGroup)
      .class("input-group-text");
    p.createInput("270", "number")
      .parent(inputGroup)
      .class("form-control")
      .id("opdInput-" + this.number);
  }
}
