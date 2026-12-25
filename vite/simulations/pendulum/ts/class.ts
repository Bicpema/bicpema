// class.tsはクラス管理専用のファイルです。

import p5 from "p5";
import { state } from "./state.js";
import { RapierPendulum } from "./rapier-pendulum.js";
import { LENGTH_TO_METER_DIVISOR } from "./constants.js";

/**
 * 振り子のおもりを表すクラス。
 */
export class Ball {
  posx: number;
  posy: number;
  stringLength: number;
  theta0: number;
  theta: number;
  private body: RapierPendulum;
  /** ポインタでつかまれている間はtrue（物理演算を進めない） */
  held = false;

  /**
   * @param stringLength - 振り子の長さ（表示ピクセル単位）
   * @param theta0 - 振れ幅（初期角度、度）
   */
  constructor(stringLength: number, theta0: number) {
    this.posx = 0;
    this.posy = 0;
    this.stringLength = stringLength;
    this.theta0 = theta0;
    this.theta = (this.theta0 * Math.PI) / 180;
    this.body = this.createBody();
  }

  /**
   * 現在の紐の長さ・振れ幅・重力加速度からrapierの振り子を生成する。
   * @returns 初期位置にある振り子
   */
  private createBody() {
    return new RapierPendulum(
      state.rapier!,
      this.stringLength / LENGTH_TO_METER_DIVISOR,
      (this.theta0 * Math.PI) / 180,
      state.gravity
    );
  }

  /** 紐の長さ・振れ幅の現在の設定で、振り子を初期位置に戻す。 */
  reset() {
    this.body.dispose();
    this.body = this.createBody();
    this.theta = (this.theta0 * Math.PI) / 180;
  }

  /** 物理演算用のメモリを解放する。 */
  dispose() {
    this.body.dispose();
  }

  /**
   * おもりを指定した振れ角の位置へ移動する。移動後の角度を新しい振れ幅（初期角度）とする。
   * @param theta - 鉛直下向きからの角度(ラジアン)。右向きが正
   */
  setAngle(theta: number) {
    this.body.setAngle(theta);
    this.theta = theta;
    this.theta0 = (theta * 180) / Math.PI;
  }

  /** 物理演算を1ステップ（1/60秒）進めて振れ角を更新する。 */
  step() {
    this.body.step();
    this.theta = this.body.angle;
  }

  /**
   * 現在の振れ角に応じて位置を更新する。
   * @param p - p5インスタンス
   * @param n - 支点のオフセットx座標
   */
  calculate(p: p5, n: number) {
    const displayLength = this.stringLength * state.displayScale;
    this.posx = n + p.width / 6 + displayLength * p.sin(this.theta);
    this.posy = state.pivotY + displayLength * p.cos(this.theta);
  }

  /**
   * 支点からの糸とおもりを描画する。
   * @param p - p5インスタンス
   * @param n - 支点のオフセットx座標
   */
  display(p: p5, n: number) {
    p.line(this.posx, this.posy, n + p.width / 6, state.pivotY);
    p.image(
      state.weightImage!,
      this.posx - state.radi,
      this.posy - state.radi,
      state.radi * 2,
      state.radi * 2
    );
  }
}
