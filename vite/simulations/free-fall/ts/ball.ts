import type p5 from "p5";
import { state } from "./state.js";
import { computeDragFreeFall } from "./physics.js";
import {
  GRAVITY,
  BALL_RADIUS,
  GRAPH_DATA_INTERVAL,
  GROUND_LEVEL_HEIGHT,
  CANVAS_VIRTUAL_WIDTH,
  SCALE_LINE_MARGIN,
  GROUND_HEIGHT,
  HEIGHT_SCALE,
  LABEL_TEXT_SIZE,
  STATUS_TEXT_SIZE,
  SETTINGS_BUTTON_SPACE,
  SCALE_LINE_DASH,
  LINE_STROKE_WEIGHT
} from "./constants.js";
import { drawBrownBall } from "@bicpema/lib/components/brown-ball.js";
import { drawGround } from "@bicpema/lib/components/ground.js";
import { drawDashedLine } from "@bicpema/lib/components/dashed-line.js";

/**
 * Ballクラス
 * 自由落下運動をする物体を表現
 */
export class Ball {
  initialHeight: number;
  initialVelocity: number;
  height: number;
  velocity: number;
  time: number;
  g: number;
  dragCoefficient: number;
  radius: number;
  isMoving: boolean;
  graphDataInterval: number;
  lastGraphUpdate: number;

  /**
   * @param initialHeight - 初期高さ (m)
   * @param dragCoefficient - 空気抵抗係数（質量1kgあたり）
   */
  constructor(initialHeight: number, dragCoefficient: number = 0) {
    this.initialHeight = initialHeight;
    this.initialVelocity = 0;
    this.height = initialHeight;
    this.velocity = 0;
    this.time = 0;
    this.g = GRAVITY;
    this.dragCoefficient = dragCoefficient;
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
    const { distanceFallen, velocity } = computeDragFreeFall({
      t: this.time,
      gravity: this.g,
      k: this.dragCoefficient
    });
    this.velocity = velocity;
    this.height = this.initialHeight - distanceFallen;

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
   * @param options - 描画オプション
   *   - `ballImage`: ボール画像
   *   - `groundImage`: 地面画像
   */
  display(
    p: p5,
    canvasHeight: number,
    options: { ballImage?: p5.Image; groundImage?: p5.Image } = {}
  ) {
    const { ballImage, groundImage } = options;

    const ballX = CANVAS_VIRTUAL_WIDTH / 2;
    const ballY =
      canvasHeight - GROUND_HEIGHT - this.height * HEIGHT_SCALE - this.radius;
    const initialBallY =
      canvasHeight - GROUND_HEIGHT - this.initialHeight * HEIGHT_SCALE;

    // 目盛り線（初期高さ）
    const [dashLength, gapLength] = SCALE_LINE_DASH;
    drawDashedLine(
      p,
      SCALE_LINE_MARGIN,
      initialBallY,
      CANVAS_VIRTUAL_WIDTH - SCALE_LINE_MARGIN,
      initialBallY,
      p.color(0),
      { weight: LINE_STROKE_WEIGHT, dashLength, gapLength }
    );

    p.fill(0);
    p.noStroke();
    p.textAlign(p.LEFT, p.CENTER);
    p.textSize(LABEL_TEXT_SIZE);
    p.text(
      `${this.initialHeight.toFixed(0)} m`,
      CANVAS_VIRTUAL_WIDTH - SCALE_LINE_MARGIN + 10,
      initialBallY
    );

    // ボール
    if (ballImage) {
      drawBrownBall(p, ballImage, ballX, ballY, this.radius * 2);
    } else {
      p.fill(255, 100, 100);
      p.noStroke();
      p.circle(ballX, ballY, this.radius * 2);
    }

    // 速度表示
    p.fill(255, 100, 100);
    p.noStroke();
    p.textAlign(p.LEFT, p.CENTER);
    p.textSize(LABEL_TEXT_SIZE);
    p.text(`${this.velocity.toFixed(1)} m/s`, ballX + this.radius + 10, ballY);

    // 地面
    if (groundImage) {
      drawGround(
        p,
        groundImage,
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

    // 状態表示
    p.fill(0);
    p.noStroke();
    p.textAlign(p.RIGHT, p.TOP);
    p.textSize(STATUS_TEXT_SIZE);
    const rightX = canvasHeight * (16 / 9) - 20;
    // 設定ボタンの大きさは画面上で固定のため、仮想座標に換算して下から描き始める
    const top = SETTINGS_BUTTON_SPACE / (p.width / CANVAS_VIRTUAL_WIDTH);
    p.text(`時間: ${this.time.toFixed(2)} s`, rightX, top);
    p.text(`速度: ${this.velocity.toFixed(2)} m/s`, rightX, top + 30);
    p.text(
      `空気抵抗係数: ${this.dragCoefficient.toFixed(2)}`,
      rightX,
      top + 60
    );
  }

  /**
   * リセット
   * @param newHeight - 新しい初期高さ
   * @param dragCoefficient - 新しい空気抵抗係数
   */
  reset(newHeight: number, dragCoefficient: number = this.dragCoefficient) {
    this.initialHeight = newHeight;
    this.height = newHeight;
    this.initialVelocity = 0;
    this.velocity = 0;
    this.time = 0;
    this.dragCoefficient = dragCoefficient;
    this.isMoving = false;
    state.vtData.length = 0;
    state.ytData.length = 0;
    this.lastGraphUpdate = 0;
    state.graph?.reset();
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
