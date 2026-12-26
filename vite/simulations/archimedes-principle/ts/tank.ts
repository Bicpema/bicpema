import type p5 from "p5";
import { state } from "./state.js";
import {
  drawTank,
  drawTankWaterSurface
} from "@bicpema/lib/components/tank.js";

/** 水槽画像の上端の余白（縁を含めて表示するための調整値） */
const IMAGE_TOP_MARGIN = 50;
/** 水槽画像の高さ方向の余白（上下の縁を含めて表示するための調整値） */
const IMAGE_HEIGHT_MARGIN = 100;

/**
 * Tankクラス
 * 水槽の描画と状態を保持する。
 */
export class Tank {
  cx: number;
  bottomY: number;
  w: number;
  h: number;
  d: number;

  /**
   * @param cx - 水槽中心X座標
   * @param bottomY - 水槽底面Y座標
   * @param w - 水槽幅
   * @param h - 水槽高さ
   * @param d - 水槽奥行き（未使用）
   */
  constructor(cx: number, bottomY: number, w: number, h: number, d: number) {
    this.cx = cx;
    this.bottomY = bottomY;
    this.w = w;
    this.h = h;
    this.d = d;
  }

  /**
   * 水槽を描画する。
   * @param p - p5インスタンス
   */
  draw(p: p5) {
    const halfW = this.w / 2;
    const imgX = this.cx - halfW;
    const imgY = this.bottomY - this.h;

    drawTank(
      p,
      state.tankImage!,
      imgX,
      imgY - IMAGE_TOP_MARGIN,
      this.w,
      this.h + IMAGE_HEIGHT_MARGIN
    );
  }

  /**
   * 水面の手前側の線だけを再描画する。
   * 円柱を描画した後に呼び出すことで、水面の手前の線が円柱より前面に表示され、
   * 円柱が水に沈み込んでいるように見せる。
   * @param p - p5インスタンス
   */
  drawWaterSurfaceLine(p: p5) {
    const img = state.tankImage;
    if (!img) return;

    const halfW = this.w / 2;
    const imgX = this.cx - halfW;
    const imgY = this.bottomY - this.h;

    drawTankWaterSurface(
      p,
      img,
      imgX,
      imgY - IMAGE_TOP_MARGIN,
      this.w,
      this.h + IMAGE_HEIGHT_MARGIN
    );
  }
}
