// class.tsはクラス管理専用のファイルです。

import p5 from "p5";
import { state } from "./state.js";
import { RapierPendulum } from "./rapier-pendulum.js";
import { LENGTH_TO_METER_DIVISOR } from "./constants.js";

/** 紐を描くときの折れ線の分割数 */
const STRING_SEGMENTS = 24;

/**
 * 支点からおもりまでの紐を描く。距離が紐の長さに満たないときは、下向きにたるませる。
 * たるみは放物線で近似し、弧長がおよそ紐の長さに一致するように深さを決める。
 * @param p - p5インスタンス
 * @param from - 支点の位置(px)
 * @param to - おもりの位置(px)
 * @param length - 紐の長さ(px)
 */
function drawString(
  p: p5,
  from: { x: number; y: number },
  to: { x: number; y: number },
  length: number
) {
  const distance = p.dist(from.x, from.y, to.x, to.y);
  // 弧長 ≒ d + 8h²/(3d) より、たるみの深さh（弦の中点からの距離）を求める
  const sag =
    distance > 0 && length > distance
      ? Math.sqrt((3 * distance * (length - distance)) / 8)
      : 0;
  if (sag < 1) {
    p.line(from.x, from.y, to.x, to.y);
    return;
  }
  p.noFill();
  p.beginShape();
  for (let i = 0; i <= STRING_SEGMENTS; i++) {
    const t = i / STRING_SEGMENTS;
    const hang = 4 * sag * t * (1 - t);
    p.vertex(from.x + (to.x - from.x) * t, from.y + (to.y - from.y) * t + hang);
  }
  p.endShape();
}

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
  /** 支点を原点とするおもりの位置(m)。x軸は右向き、y軸は下向きが正 */
  positionM = { x: 0, y: 0 };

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
    this.syncFromBody();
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
    this.syncFromBody();
  }

  /** 物理演算用のメモリを解放する。 */
  dispose() {
    this.body.dispose();
  }

  /**
   * おもりを指定した位置へ移動する。紐の長さを超える場合は紐が張る位置へ補正し、
   * 紐の長さ未満ならたるむ。移動後の向きを新しい振れ幅（初期角度）とする。
   * @param x - 支点を原点とするx座標(m)
   * @param y - 支点を原点とするy座標(m)
   */
  setPosition(x: number, y: number) {
    this.body.setPosition(x, y);
    this.syncFromBody();
    this.theta0 = (this.theta * 180) / Math.PI;
  }

  /** 物理世界のおもりの位置と振れ角を読み取る。 */
  private syncFromBody() {
    this.theta = this.body.angle;
    this.positionM = this.body.position;
  }

  /** 物理演算を1ステップ（1/60秒）進めて振れ角を更新する。 */
  step() {
    this.body.step();
    this.syncFromBody();
  }

  /**
   * 現在のおもりの位置に応じて、表示位置(px)を更新する。
   * @param p - p5インスタンス
   * @param n - 支点のオフセットx座標
   */
  calculate(p: p5, n: number) {
    const metersToPx = LENGTH_TO_METER_DIVISOR * state.displayScale;
    this.posx = n + p.width / 6 + this.positionM.x * metersToPx;
    this.posy = state.pivotY + this.positionM.y * metersToPx;
  }

  /**
   * 支点からの糸とおもりを描画する。
   * @param p - p5インスタンス
   * @param n - 支点のオフセットx座標
   */
  display(p: p5, n: number) {
    drawString(
      p,
      { x: n + p.width / 6, y: state.pivotY },
      { x: this.posx, y: this.posy },
      this.stringLength * state.displayScale
    );
    p.image(
      state.weightImage!,
      this.posx - state.radi,
      this.posy - state.radi,
      state.radi * 2,
      state.radi * 2
    );
  }
}
