// class.ts は Ball クラス管理専用のファイルです。

import type p5 from "p5";
import { state } from "./state.js";
import { computePendulumWaveAngle } from "./physics.js";
import { PIVOT_Y } from "./constants.js";
import { drawMetalBall } from "@bicpema/lib/components/metal-ball.js";

/**
 * 振り子の波を構成する1つのおもりを表すクラス。
 */
export class Ball {
  posx: number;
  posy: number;
  theta: number;
  length: number;
  theta0: number;

  /**
   * @param length - 振り子の長さ（データ上の単位）
   * @param theta0 - 振れ幅（初期角度、ラジアン）
   */
  constructor(length: number, theta0: number) {
    this.posx = 0;
    this.posy = 0;
    this.theta = 0;
    this.length = length;
    this.theta0 = theta0;
  }

  /**
   * 現在のフレームカウントに応じて位置を更新する。
   * @param p - p5インスタンス
   */
  move(p: p5) {
    this.theta = computePendulumWaveAngle(
      this.theta0,
      this.length,
      state.gravity,
      state.count
    );
    this.posx = p.width / 2 + this.length * p.sin(this.theta);
    this.posy = PIVOT_Y + this.length * p.cos(this.theta);
  }

  /**
   * 支点からの紐とおもりを描画する。
   * @param p - p5インスタンス
   */
  display(p: p5) {
    p.line(p.width / 2, PIVOT_Y, this.posx, this.posy);
    if (!state.weightImage) return;
    drawMetalBall(
      p,
      state.weightImage,
      this.posx,
      this.posy,
      state.weightImage.width
    );
  }
}
