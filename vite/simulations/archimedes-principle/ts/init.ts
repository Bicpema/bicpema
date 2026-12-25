import type p5 from "p5";
import { Tank } from "./tank.js";
import { Cylinder } from "./cylinder.js";
import { state } from "./state.js";
import { updateDensityLabel } from "./element-function.js";
import { bindResetControl } from "@bicpema/lib/bicpema-controls-controller.js";

export const FPS = 60;

// 基準座標系
export const BASE_W = 1000;
export const BASE_H = 562.5;

// 水槽パラメータ（基準座標系）
export const TANK_CX = 500;
export const TANK_BOTTOM_Y = 460;
export const TANK_W = 520;
export const TANK_H = 340;
export const TANK_D = 80;
export const WATER_FILL_RATIO = 0.9;

// 円柱パラメータ（基準座標系）
export const CYL_R = 60;
export const CYL_H = 100;

/**
 * シミュレーションの初期値を設定する関数。
 * @param p - p5インスタンス（未使用だが呼び出し元との引数形式を揃えるために受け取る）。
 */
export function initValue(p?: p5) {
  state.waterSurfaceY = TANK_BOTTOM_Y - TANK_H * WATER_FILL_RATIO;

  state.tank = new Tank(TANK_CX, TANK_BOTTOM_Y, TANK_W, TANK_H, TANK_D);

  const densitySlider = document.getElementById(
    "densitySlider"
  ) as HTMLInputElement | null;
  const density = densitySlider ? parseFloat(densitySlider.value) : 1.0;

  let initBottomY;
  if (density <= 1.0) {
    initBottomY = state.waterSurfaceY + CYL_H * density;
  } else {
    // 質量が大きいときは最初から底に移動させず、水中に浮かべてから沈下させる
    initBottomY = state.waterSurfaceY + CYL_H;
  }

  state.cylinder = new Cylinder(TANK_CX, initBottomY, CYL_R, CYL_H, density);
  updateDensityLabel(density);
}

/**
 * UI要素のイベントリスナーを設定する関数。
 * @param p - p5インスタンス。
 */
export function elCreate(p: p5) {
  bindResetControl(p, {
    resetSelector: "#resetButton",
    /** リセットボタンが押されたときに初期状態へ戻す。 */
    onReset: () => initValue(p)
  });

  const densitySlider = document.getElementById(
    "densitySlider"
  ) as HTMLInputElement | null;
  if (densitySlider) {
    densitySlider.addEventListener("input", () => {
      const density = parseFloat(densitySlider.value);
      updateDensityLabel(density);
      if (state.cylinder) {
        state.cylinder.density = density;
        state.cylinder.vy = 0;

        // 位置はそのまま維持し、物理挙動で滑らかに沈むようにする
        // 過剰にはみ出している場合は最低限の制限をかける
        if (state.cylinder.cy > TANK_BOTTOM_Y) {
          state.cylinder.cy = TANK_BOTTOM_Y;
        }
        const minY = state.waterSurfaceY - CYL_H;
        if (state.cylinder.cy < minY) {
          state.cylinder.cy = minY;
        }
      }
    });
  }
}
