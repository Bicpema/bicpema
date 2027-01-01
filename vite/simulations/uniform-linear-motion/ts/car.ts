import type p5 from "p5";
import {
  MIN_CAR_SPEED,
  MAX_CAR_SPEED,
  PX_PER_DISTANCE_UNIT,
  FRAME_RATE
} from "./constants.js";
import { drawCar } from "@bicpema/lib/components/car.js";

/**
 * 車オブジェクト
 */
export class CAR {
  posx: number;
  posy: number;
  img: p5.Image;
  speed: number;
  xarr: { x: number; y: number }[];
  varr: { x: number; y: number }[];

  /**
   * @param x - x方向の座標
   * @param y - y方向の座標
   * @param i - 車の画像
   * @param v - x方向の速度
   * @param xa - 各時刻におけるx方向の座標xの配列
   * @param va - 各時刻におけるx方向の速度vの配列
   */
  constructor(
    x: number,
    y: number,
    i: p5.Image,
    v: number | undefined,
    xa: { x: number; y: number }[],
    va: { x: number; y: number }[]
  ) {
    this.posx = x;
    this.posy = y;
    this.img = i;
    this.speed = Math.max(
      MIN_CAR_SPEED,
      Math.min(MAX_CAR_SPEED, Number(v) || MIN_CAR_SPEED)
    );
    this.xarr = xa;
    this.varr = va;
  }

  /**
   * 座標をアップデートする。
   */
  update() {
    this.posx += (PX_PER_DISTANCE_UNIT * this.speed) / FRAME_RATE;
  }

  /**
   * 軌跡の描画を行う。
   * @param p - p5インスタンス
   */
  drawTrajectory(p: p5) {
    p.tint(255, 150);
    p.stroke(255, 0, 0);
    p.strokeWeight(3);
    for (let i = 0; i < this.xarr.length; i++) {
      if (
        (this.xarr[i]["y"] - this.xarr[0]["y"]) * PX_PER_DISTANCE_UNIT <
        this.posx
      ) {
        drawCar(
          p,
          this.img,
          (this.xarr[i]["y"] - this.xarr[0]["y"]) * PX_PER_DISTANCE_UNIT -
            this.img.width / 2,
          this.posy,
          this.img.width,
          this.img.height
        );
        p.line(
          (this.xarr[i]["y"] - this.xarr[0]["y"]) * PX_PER_DISTANCE_UNIT,
          this.posy + this.img.height - 10,
          (this.xarr[i]["y"] - this.xarr[0]["y"]) * PX_PER_DISTANCE_UNIT,
          this.posy + this.img.height + 10
        );
      }
    }
  }

  /**
   * 車の描画を行う。
   * @param p - p5インスタンス
   */
  drawCar(p: p5) {
    p.tint(255);
    drawCar(
      p,
      this.img,
      this.posx - this.img.width / 2,
      this.posy,
      this.img.width,
      this.img.height
    );
  }
}
