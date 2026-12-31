// class.ts はクラス管理専用のファイルです。

import type p5 from "p5";
import { PX_PER_M, MIN_SPRING_LENGTH, MAX_SPRING_LENGTH } from "./state.js";
import { FORCE_ARROW_COLOR } from "./constants.js";
import { drawDashedLine } from "@bicpema/lib/components/dashed-line.js";
import { drawArrow } from "@bicpema/lib/components/arrow.js";

// 変位の表示しきい値 (m) ─ これ以下は変位・弾性力を表示しない
const DISPLACEMENT_THRESHOLD = 0.001;
// ばねコイルの振幅（上下の高さ px）
const SPRING_COIL_AMPLITUDE = 20;
// ばね両端の直線部分の長さ（px）
const SPRING_STRAIGHT_SEGMENT = 18;

/** 弾性力の矢印の色（初回描画時に生成して使い回す） */
let forceArrowColor: p5.Color | null = null;

/**
 * Springクラス
 * 弾性力シミュレーションにおけるばねを表現する
 */
export class Spring {
  attachX: number;
  attachY: number;
  naturalLength: number;
  k: number;
  coilCount: number;
  endX: number;
  endY: number;
  isDragging: boolean;
  dragOffsetX: number;
  hitR: number;

  /**
   * @param attachX - ばねの壁側端点 X座標（仮想座標）
   * @param attachY - ばねの壁側端点 Y座標（仮想座標）
   * @param naturalLength - ばねの自然長（ピクセル）
   * @param k - ばね定数 (N/m)
   * @param coilCount - コイルの数（偶数）
   */
  constructor(
    attachX: number,
    attachY: number,
    naturalLength: number,
    k: number,
    coilCount = 12
  ) {
    this.attachX = attachX;
    this.attachY = attachY;
    this.naturalLength = naturalLength;
    this.k = k;
    this.coilCount = coilCount;

    // ばねの先端（引っ張る側）の位置
    this.endX = attachX + naturalLength;
    this.endY = attachY;

    // ドラッグ状態
    this.isDragging = false;
    this.dragOffsetX = 0;

    // 先端ヒット判定の半径（仮想座標）
    this.hitR = 30;
  }

  /**
   * ばねの現在の長さ (px)
   * @returns
   */
  get currentLength() {
    return this.endX - this.attachX;
  }

  /**
   * 伸び・縮み (m)
   * 正：伸び、負：縮み
   * @returns
   */
  get displacement() {
    return (this.currentLength - this.naturalLength) / PX_PER_M;
  }

  /**
   * 弾性力の大きさ (N)
   * F = k * |x|
   * @returns
   */
  get forceMagnitude() {
    return this.k * Math.abs(this.displacement);
  }

  /**
   * ばねの変形状態に応じた色を返す
   * 青: 自然長、赤系: 伸び、緑系: 縮み
   * @param p - p5 インスタンス
   * @returns [r, g, b]
   */
  getSpringColor(p: p5) {
    const dispM = this.displacement;
    const maxStretchM = (MAX_SPRING_LENGTH - this.naturalLength) / PX_PER_M;
    const maxCompressM = (this.naturalLength - MIN_SPRING_LENGTH) / PX_PER_M;

    if (Math.abs(dispM) < DISPLACEMENT_THRESHOLD) {
      return [50, 120, 230];
    }

    if (dispM > 0) {
      const t = p.constrain(dispM / maxStretchM, 0, 1);
      return [220, p.lerp(90, 30, t), p.lerp(90, 30, t)];
    }

    const t = p.constrain(Math.abs(dispM) / maxCompressM, 0, 1);
    return [p.lerp(90, 30, t), 190, p.lerp(90, 30, t)];
  }

  /**
   * マウスがばね先端の上にあるか判定
   * @param mx - マウスX（仮想座標）
   * @param my - マウスY（仮想座標）
   * @returns
   */
  isOverHandle(mx: number, my: number) {
    const dx = mx - this.endX;
    const dy = my - this.endY;
    return dx * dx + dy * dy <= this.hitR * this.hitR;
  }

  /**
   * ドラッグ開始
   * @param mx - マウスX（仮想座標）
   */
  startDrag(mx: number) {
    this.isDragging = true;
    this.dragOffsetX = this.endX - mx;
  }

  /**
   * ドラッグ中の位置更新
   * @param p - p5 インスタンス
   * @param mx - マウスX（仮想座標）
   */
  drag(p: p5, mx: number) {
    if (!this.isDragging) return;
    const minEndX = this.attachX + MIN_SPRING_LENGTH;
    const maxEndX = this.attachX + MAX_SPRING_LENGTH;
    this.endX = p.constrain(mx + this.dragOffsetX, minEndX, maxEndX);
  }

  /**
   * ドラッグ終了
   */
  stopDrag() {
    this.isDragging = false;
  }

  /**
   * 自然長位置を示す縦の点線を描画
   * @param p - p5 インスタンス
   */
  drawNaturalLengthLine(p: p5) {
    const nx = this.attachX + this.naturalLength;
    const y = this.attachY;
    drawDashedLine(p, nx, y - 35, nx, y + 35, p.color(180), {
      weight: 1.5,
      dashLength: 8,
      gapLength: 8
    });

    p.fill(150);
    p.noStroke();
    p.textAlign(p.CENTER, p.BOTTOM);
    p.textSize(13);
    p.text("自然長", nx, y - 38);
  }

  /**
   * ばねのコイル形状（ジグザグ）を描画
   * @param p - p5 インスタンス
   */
  drawCoil(p: p5) {
    const x1 = this.attachX;
    const y = this.attachY;
    const x2 = this.endX;
    const len = x2 - x1;

    if (len < 10) return;

    const amplitude = SPRING_COIL_AMPLITUDE;
    const straightLen = SPRING_STRAIGHT_SEGMENT;
    const coilLen = len - 2 * straightLen;
    // coilCount個のコイル = coilCount*2 個のピーク
    const halfCoils = this.coilCount * 2;
    const segLen = coilLen / halfCoils;

    const [r, g, b] = this.getSpringColor(p);
    p.stroke(r, g, b);
    p.strokeWeight(2.5);
    p.noFill();

    p.beginShape();
    p.curveVertex(x1, y);
    p.curveVertex(x1, y);
    p.curveVertex(x1 + straightLen, y);

    for (let i = 0; i < halfCoils; i++) {
      const cx = x1 + straightLen + (i + 0.5) * segLen;
      const cy = y + (i % 2 === 0 ? -amplitude : amplitude);
      p.curveVertex(cx, cy);
    }

    p.curveVertex(x2 - straightLen, y);
    p.curveVertex(x2, y);
    p.curveVertex(x2, y);
    p.endShape();
  }

  /**
   * 変位と弾性力の数値・矢印を描画
   * @param p - p5 インスタンス
   */
  drawForceInfo(p: p5) {
    const dispM = this.displacement;
    const dispCm = dispM * 100;
    const F = this.forceMagnitude;

    if (Math.abs(dispM) < DISPLACEMENT_THRESHOLD) return;

    // 変位ラベル（ばねの上）
    const labelX = (this.attachX + this.endX) / 2;
    const labelY = this.attachY - 42;
    p.noStroke();
    p.fill(0);
    p.textAlign(p.CENTER, p.CENTER);
    p.textSize(16);
    const xSign = dispCm > 0 ? "+" : "";
    p.text("x = " + xSign + dispCm.toFixed(1) + " cm", labelX, labelY);

    // 弾性力ラベル（ばねの下）
    p.textSize(16);
    p.fill(...FORCE_ARROW_COLOR);
    p.text("F = " + F.toFixed(2) + " N", labelX, this.attachY + 46);

    // 弾性力の矢印（ばね先端から弾性力の向きへ）
    const arrowDir = dispM > 0 ? -1 : 1;
    const arrowLen = F * 20;
    const arrowStartX = this.endX;
    const arrowEndX = arrowStartX + arrowDir * arrowLen;
    forceArrowColor ??= p.color(...FORCE_ARROW_COLOR);
    drawArrow(
      p,
      arrowStartX,
      this.attachY,
      arrowEndX,
      this.attachY,
      forceArrowColor,
      { weight: 2.5, headSize: 12, headWidthDivisor: 5 / 3 }
    );
  }

  /**
   * ばね全体を描画
   * @param p - p5 インスタンス
   */
  display(p: p5) {
    this.drawNaturalLengthLine(p);
    this.drawCoil(p);
    this.drawForceInfo(p);
  }

  /**
   * ばねを自然長の状態にリセット
   */
  reset() {
    this.endX = this.attachX + this.naturalLength;
    this.endY = this.attachY;
    this.isDragging = false;
  }

  /**
   * ばね定数を更新
   * @param newK - 新しいばね定数 (N/m)
   */
  updateK(newK: number) {
    this.k = newK;
  }
}
