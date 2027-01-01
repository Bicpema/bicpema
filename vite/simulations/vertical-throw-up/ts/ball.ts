import type p5 from "p5";
import { state } from "./state.js";
import {
  GRAVITY,
  BALL_RADIUS,
  DEFAULT_INITIAL_VELOCITY,
  GROUND_HEIGHT,
  GROUND_WIDTH,
  BALL_X,
  ANIMATION_AREA_TOP_MARGIN,
  HEIGHT_SCALE_RATIO,
  ANNOTATION_TEXT_SIZE,
  MAX_HEIGHT_LINE_DASH,
  ZERO_LINE_DASH
} from "./constants.js";
import { drawBrownBall } from "@bicpema/lib/components/brown-ball.js";
import { drawGround } from "@bicpema/lib/components/ground.js";
import { drawDashedLine } from "@bicpema/lib/components/dashed-line.js";

/**
 * Ballクラス
 * 鉛直投げ上げ運動をする物体を表現
 */
export class Ball {
  initialVelocity: number;
  height: number;
  velocity: number;
  time: number;
  g: number;
  radius: number;
  isMoving: boolean;
  maxHeight: number;
  history: { t: number; y: number; v: number }[];

  /**
   * @param initialVelocity - 初速度 (m/s) - 上向きを正とする
   */
  constructor(initialVelocity: number = DEFAULT_INITIAL_VELOCITY) {
    this.initialVelocity = initialVelocity;
    this.height = 0;
    this.velocity = initialVelocity;
    this.time = 0;
    this.g = GRAVITY;
    this.radius = BALL_RADIUS;
    this.isMoving = false;
    this.maxHeight = (initialVelocity * initialVelocity) / (2 * this.g);
    this.history = [];
  }

  /**
   * 位置を更新
   * @param dt - 時間刻み (秒)
   */
  update(dt: number) {
    if (!this.isMoving) return;

    this.time += dt;
    this.velocity = this.initialVelocity - this.g * this.time;
    this.height =
      this.initialVelocity * this.time - 0.5 * this.g * this.time * this.time;

    if (this.height <= 0) {
      this.height = 0;
      this.isMoving = false;
      return;
    }

    this.history.push({ t: this.time, y: this.height, v: this.velocity });
  }

  /**
   * ボールを描画
   * @param p - p5インスタンス
   * @param canvasHeight - キャンバスの高さ
   */
  display(p: p5, canvasHeight: number) {
    // 高さスケールを動的に計算（最高到達点がアニメーションエリアに収まるよう調整）
    const availableH =
      canvasHeight -
      GROUND_HEIGHT -
      this.radius * 2 -
      ANIMATION_AREA_TOP_MARGIN;
    const heightScale =
      (availableH * HEIGHT_SCALE_RATIO) / Math.max(this.maxHeight, 1);

    const ballY =
      canvasHeight - GROUND_HEIGHT - this.height * heightScale - this.radius;

    // 最高到達点の点線を描画
    const maxHeightY =
      canvasHeight - GROUND_HEIGHT - this.maxHeight * heightScale;
    const [dashLength, gapLength] = MAX_HEIGHT_LINE_DASH;
    const lineEndX = BALL_X + 310;
    drawDashedLine(
      p,
      BALL_X + 30,
      maxHeightY,
      lineEndX,
      maxHeightY,
      p.color(80),
      { weight: 1.5, dashLength, gapLength }
    );

    // 最高到達点の高さテキスト
    p.fill(50);
    p.noStroke();
    // 最高点付近でボールの速度ラベルと重ならないよう、点線の右端に寄せる
    p.textAlign(p.RIGHT, p.CENTER);
    p.textSize(ANNOTATION_TEXT_SIZE);
    p.text(
      `最高到達点: ${this.maxHeight.toFixed(1)} m`,
      lineEndX,
      maxHeightY - 14
    );

    // ボール
    if (state.ballImage) {
      drawBrownBall(p, state.ballImage, BALL_X, ballY, this.radius * 2);
    } else {
      p.fill(255, 100, 100);
      p.noStroke();
      p.circle(BALL_X, ballY, this.radius * 2);
    }

    // ボールの右側に速度を描画
    p.fill(220, 60, 60);
    p.noStroke();
    p.textAlign(p.LEFT, p.CENTER);
    p.textSize(ANNOTATION_TEXT_SIZE);
    const velocityText =
      this.velocity >= 0
        ? `↑ ${this.velocity.toFixed(1)} m/s`
        : `↓ ${Math.abs(this.velocity).toFixed(1)} m/s`;
    p.text(velocityText, BALL_X + this.radius + 10, ballY);

    // 地面（左エリアのみ）
    if (state.groundImage) {
      drawGround(
        p,
        state.groundImage,
        0,
        canvasHeight - GROUND_HEIGHT - 5,
        GROUND_WIDTH,
        GROUND_HEIGHT
      );
    } else {
      p.stroke(100);
      p.strokeWeight(2);
      p.line(
        0,
        canvasHeight - GROUND_HEIGHT,
        GROUND_WIDTH,
        canvasHeight - GROUND_HEIGHT
      );
    }

    // 情報表示（左上）
    p.fill(50);
    p.noStroke();
    p.textAlign(p.LEFT, p.TOP);
    p.textSize(ANNOTATION_TEXT_SIZE);
    p.text(`時間: ${this.time.toFixed(2)} s`, 15, 65);
    p.text(`高さ: ${this.height.toFixed(2)} m`, 15, 88);
    p.text(`速度: ${this.velocity.toFixed(2)} m/s`, 15, 111);
    p.text(`初速: ${this.initialVelocity.toFixed(1)} m/s`, 15, 134);

    // グラフを描画
    this._drawGraphs(p, canvasHeight);
  }

  /**
   * y-t グラフと v-t グラフを描画
   * @param p - p5インスタンス
   * @param canvasHeight - キャンバスの高さ
   */
  _drawGraphs(p: p5, canvasHeight: number) {
    const maxTime = (2 * this.initialVelocity) / this.g;
    const v0 = this.initialVelocity;

    const graphX = 555;
    const graphW = 430;
    const graphGap = 28;
    const graphH = (canvasHeight - 40 - graphGap) / 2;
    const g1Y = 20;
    const g2Y = g1Y + graphH + graphGap;

    // y-t グラフ（位置 vs 時間）
    this._drawGraph(
      p,
      graphX,
      g1Y,
      graphW,
      graphH,
      maxTime,
      0,
      this.maxHeight,
      (t) => this.initialVelocity * t - 0.5 * this.g * t * t,
      this.history,
      "y",
      "y-t グラフ",
      "時間 t (s)",
      "高さ y (m)"
    );

    // v-t グラフ（速度 vs 時間）
    this._drawGraph(
      p,
      graphX,
      g2Y,
      graphW,
      graphH,
      maxTime,
      -v0,
      v0,
      (t) => this.initialVelocity - this.g * t,
      this.history,
      "v",
      "v-t グラフ",
      "時間 t (s)",
      "速度 v (m/s)"
    );
  }

  /**
   * 汎用グラフ描画メソッド
   */
  _drawGraph(
    p: p5,
    gx: number,
    gy: number,
    gw: number,
    gh: number,
    maxX: number,
    minY: number,
    maxY: number,
    theoreticalFn: (t: number) => number,
    history: { t: number; y: number; v: number }[],
    yKey: "y" | "v",
    title: string,
    xLabel: string,
    yLabel: string
  ) {
    const padL = 52;
    const padR = 12;
    const padT = 26;
    const padB = 36;

    const plotX = gx + padL;
    const plotY = gy + padT;
    const plotW = gw - padL - padR;
    const plotH = gh - padT - padB;

    /**
     * 時刻をグラフのプロットエリア上のx座標に変換する。
     * @param t - 時刻
     * @returns プロットエリア上のx座標
     */
    const mapX = (t: number) => plotX + (maxX > 0 ? (t / maxX) * plotW : 0);
    /**
     * 値をグラフのプロットエリア上のy座標に変換する。
     * @param v - 縦軸の値
     * @returns プロットエリア上のy座標
     */
    const mapY = (v: number) =>
      plotY + plotH - ((v - minY) / (maxY - minY)) * plotH;

    // グラフ背景
    p.fill(245, 247, 250);
    p.noStroke();
    p.rect(gx, gy, gw, gh, 6);

    // プロットエリア背景
    p.fill(255);
    p.stroke(220);
    p.strokeWeight(1);
    p.rect(plotX, plotY, plotW, plotH);

    // タイトル
    p.fill(50);
    p.noStroke();
    p.textAlign(p.CENTER, p.TOP);
    p.textSize(13);
    p.text(title, gx + gw / 2, gy + 6);

    // グリッドライン
    const gridN = 4;
    p.stroke(230);
    p.strokeWeight(0.5);
    for (let i = 0; i <= gridN; i++) {
      const yv = minY + (maxY - minY) * (i / gridN);
      p.line(plotX, mapY(yv), plotX + plotW, mapY(yv));
      const xp = plotX + (i / gridN) * plotW;
      p.line(xp, plotY, xp, plotY + plotH);
    }

    // ゼロライン（v-t グラフで y=0 の破線）
    if (minY < 0 && maxY > 0) {
      const [dashLength, gapLength] = ZERO_LINE_DASH;
      drawDashedLine(p, plotX, mapY(0), plotX + plotW, mapY(0), p.color(160), {
        weight: 1,
        dashLength,
        gapLength
      });
    }

    // 軸線
    p.stroke(120);
    p.strokeWeight(1.5);
    p.line(plotX, plotY, plotX, plotY + plotH);
    p.line(plotX, plotY + plotH, plotX + plotW, plotY + plotH);

    // 目盛り数値
    p.fill(80);
    p.noStroke();
    p.textSize(11);
    p.textAlign(p.CENTER, p.TOP);
    for (let i = 0; i <= gridN; i++) {
      const t = maxX * (i / gridN);
      p.text(t.toFixed(1), mapX(t), plotY + plotH + 4);
    }
    p.textAlign(p.RIGHT, p.CENTER);
    for (let i = 0; i <= gridN; i++) {
      const val = minY + (maxY - minY) * (i / gridN);
      p.text(val.toFixed(0), plotX - 4, mapY(val));
    }

    // 軸ラベル
    p.fill(60);
    p.noStroke();
    p.textAlign(p.CENTER, p.BOTTOM);
    p.textSize(12);
    p.text(xLabel, plotX + plotW / 2, gy + gh - 3);

    p.push();
    p.translate(gx + 12, plotY + plotH / 2);
    p.rotate(-p.HALF_PI);
    p.textAlign(p.CENTER, p.CENTER);
    p.textSize(12);
    p.text(yLabel, 0, 0);
    p.pop();

    // 理論曲線（薄いグレー）
    const steps = 100;
    p.stroke(200);
    p.strokeWeight(1.5);
    p.noFill();
    p.beginShape();
    for (let i = 0; i <= steps; i++) {
      const t = maxX * (i / steps);
      const val = theoreticalFn(t);
      p.vertex(mapX(t), p.constrain(mapY(val), plotY, plotY + plotH));
    }
    p.endShape();

    // 実際の軌跡（青）
    if (history.length > 1) {
      p.stroke(70, 130, 200);
      p.strokeWeight(2);
      p.noFill();
      p.beginShape();
      for (const pt of history) {
        p.vertex(mapX(pt.t), p.constrain(mapY(pt[yKey]), plotY, plotY + plotH));
      }
      p.endShape();
    }

    // 現在地点（赤い点）
    if (this.time > 0) {
      const clampedT = Math.min(this.time, maxX);
      const val = theoreticalFn(clampedT);
      p.fill(220, 50, 50);
      p.noStroke();
      p.circle(mapX(clampedT), p.constrain(mapY(val), plotY, plotY + plotH), 9);
    }
  }

  /**
   * リセット
   * @param newVelocity - 新しい初速度
   */
  reset(newVelocity: number) {
    this.initialVelocity = newVelocity;
    this.height = 0;
    this.velocity = newVelocity;
    this.time = 0;
    this.isMoving = false;
    this.maxHeight = (newVelocity * newVelocity) / (2 * this.g);
    this.history = [];
  }

  /**
   * 運動を開始
   */
  start() {
    this.isMoving = true;
  }

  /**
   * 運動を停止
   */
  stop() {
    this.isMoving = false;
  }
}
