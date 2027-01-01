import type p5 from "p5";
import { state } from "./state.js";
import {
  GRAVITY,
  BALL_RADIUS,
  DEFAULT_INITIAL_VELOCITY,
  GRAPH_DATA_INTERVAL,
  GROUND_LEVEL_HEIGHT,
  CANVAS_VIRTUAL_WIDTH,
  GROUND_HEIGHT,
  BUILDING_HEIGHT,
  BUILDING_CENTER_X,
  HEIGHT_SCALE,
  LABEL_TEXT_SIZE,
  STATUS_TEXT_SIZE,
  STATUS_BLOCK_HEIGHT,
  SCALE_LINE_DASH,
  LINE_STROKE_WEIGHT,
  ARROW_LENGTH_VELOCITY_SCALE,
  ARROW_MAX_LENGTH
} from "./constants.js";
import { drawBrownBall } from "@bicpema/lib/components/brown-ball.js";
import { drawGround } from "@bicpema/lib/components/ground.js";
import { drawBuilding } from "@bicpema/lib/components/building.js";
import { drawDashedLine } from "@bicpema/lib/components/dashed-line.js";
import { drawArrow } from "@bicpema/lib/components/arrow.js";

/** 速度の矢印の色（初回描画時に生成して使い回す） */
let velocityArrowColor: p5.Color | null = null;

/**
 * Ballクラス
 * 鉛直投げ下ろし運動をする物体を表現
 */
export class Ball {
  initialHeight: number;
  initialVelocity: number;
  height: number;
  velocity: number;
  time: number;
  g: number;
  radius: number;
  isMoving: boolean;
  graphDataInterval: number;
  lastGraphUpdate: number;

  /**
   * @param initialHeight - 初期高さ (m)
   * @param initialVelocity - 初速度 (m/s) - 下向きを正とする
   */
  constructor(
    initialHeight: number,
    initialVelocity: number = DEFAULT_INITIAL_VELOCITY
  ) {
    this.initialHeight = initialHeight;
    this.initialVelocity = initialVelocity;
    this.height = initialHeight;
    this.velocity = initialVelocity;
    this.time = 0;
    this.g = GRAVITY;
    this.radius = BALL_RADIUS;
    this.isMoving = false;
    this.graphDataInterval = GRAPH_DATA_INTERVAL;
    this.lastGraphUpdate = 0;
  }

  /**
   * 位置を更新
   * @param dt - 時間刻み (秒)
   */
  update(dt: number) {
    if (!this.isMoving) return;

    this.time += dt;
    this.velocity = this.initialVelocity + this.g * this.time;
    this.height =
      this.initialHeight -
      (this.initialVelocity * this.time + 0.5 * this.g * this.time * this.time);

    if (this.height <= GROUND_LEVEL_HEIGHT) {
      this.height = GROUND_LEVEL_HEIGHT;
      this.isMoving = false;
    }

    // グラフデータ記録
    if (
      this.isMoving &&
      this.time - this.lastGraphUpdate >= this.graphDataInterval
    ) {
      state.vtData.push({
        x: parseFloat(this.time.toFixed(3)),
        y: parseFloat(this.velocity.toFixed(2))
      });
      state.ytData.push({
        x: parseFloat(this.time.toFixed(3)),
        y: parseFloat((this.initialHeight - this.height).toFixed(2))
      });
      this.lastGraphUpdate = this.time;
    }
  }

  /**
   * ボールを描画
   * @param p - p5インスタンス
   * @param canvasHeight - キャンバスの高さ
   */
  display(p: p5, canvasHeight: number) {
    const ballY =
      canvasHeight - GROUND_HEIGHT - this.height * HEIGHT_SCALE - this.radius;

    if (state.tallBuildingImage) {
      const buildingWidth =
        BUILDING_HEIGHT *
        (state.tallBuildingImage.width / state.tallBuildingImage.height);
      const buildingX = BUILDING_CENTER_X - buildingWidth / 2;
      const buildingY = canvasHeight - GROUND_HEIGHT - BUILDING_HEIGHT;

      drawBuilding(
        p,
        state.tallBuildingImage,
        buildingX,
        buildingY,
        buildingWidth,
        BUILDING_HEIGHT
      );

      const initialBallY =
        canvasHeight - GROUND_HEIGHT - this.initialHeight * HEIGHT_SCALE;
      const [dashLength, gapLength] = SCALE_LINE_DASH;
      drawDashedLine(
        p,
        buildingX + buildingWidth,
        initialBallY,
        buildingX + 2 * buildingWidth,
        initialBallY,
        p.color(0),
        { weight: 3, dashLength, gapLength }
      );

      p.fill(0, 0, 0);
      p.noStroke();
      p.textAlign(p.LEFT, p.CENTER);
      p.textSize(LABEL_TEXT_SIZE);
      p.text(
        `${this.initialHeight.toFixed(0)} m`,
        buildingX + 2 * buildingWidth + 10,
        initialBallY
      );

      const ballX = BUILDING_CENTER_X + buildingWidth;

      if (state.ballImage) {
        drawBrownBall(p, state.ballImage, ballX, ballY, this.radius * 2);
      } else {
        p.fill(255, 100, 100);
        p.noStroke();
        p.circle(ballX, ballY, this.radius * 2);
      }

      // 速度ベクトル（下向き矢印）
      const arrowLen = Math.min(
        this.velocity * ARROW_LENGTH_VELOCITY_SCALE,
        ARROW_MAX_LENGTH
      );
      velocityArrowColor ??= p.color(220, 60, 60);
      // 矢印の頭の分（10px）だけ、矢印の長さを伸ばす
      drawArrow(
        p,
        ballX,
        ballY + this.radius,
        ballX,
        ballY + this.radius + arrowLen + 10,
        velocityArrowColor,
        { weight: LINE_STROKE_WEIGHT, headSize: 10, headWidthDivisor: 5 / 3 }
      );

      p.fill(255, 100, 100);
      p.noStroke();
      p.textAlign(p.LEFT, p.CENTER);
      p.textSize(LABEL_TEXT_SIZE);
      p.text(
        `${this.velocity.toFixed(1)} m/s`,
        ballX + this.radius + 10,
        ballY
      );
    }

    if (state.groundImage) {
      drawGround(
        p,
        state.groundImage,
        0,
        canvasHeight - GROUND_HEIGHT - 10,
        CANVAS_VIRTUAL_WIDTH,
        GROUND_HEIGHT
      );
    } else {
      p.stroke(255);
      p.strokeWeight(LINE_STROKE_WEIGHT);
      p.line(
        0,
        canvasHeight - GROUND_HEIGHT,
        CANVAS_VIRTUAL_WIDTH,
        canvasHeight - GROUND_HEIGHT
      );
    }

    p.fill(255);
    p.noStroke();
    p.textAlign(p.RIGHT, p.TOP);
    p.textSize(STATUS_TEXT_SIZE);
    // 右下（グラフの下、地面の上）に表示し、グラフ・イラストと重ならないようにする
    const rightX = CANVAS_VIRTUAL_WIDTH - 20;
    const statusTop = canvasHeight - GROUND_HEIGHT - STATUS_BLOCK_HEIGHT;
    p.text(`時間: ${this.time.toFixed(2)} s`, rightX, statusTop);
    p.text(`高さ: ${this.height.toFixed(2)} m`, rightX, statusTop + 30);
    p.text(`速度: ${this.velocity.toFixed(2)} m/s`, rightX, statusTop + 60);
    p.text(
      `初速: ${this.initialVelocity.toFixed(1)} m/s`,
      rightX,
      statusTop + 90
    );
  }

  /**
   * リセット
   * @param newHeight - 新しい初期高さ
   * @param newInitialVelocity - 新しい初速度
   */
  reset(newHeight: number, newInitialVelocity?: number) {
    this.initialHeight = newHeight;
    this.height = newHeight;
    if (newInitialVelocity !== undefined) {
      this.initialVelocity = newInitialVelocity;
    }
    this.velocity = this.initialVelocity;
    this.time = 0;
    this.isMoving = false;
    state.vtData.length = 0;
    state.ytData.length = 0;
    this.lastGraphUpdate = 0;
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
