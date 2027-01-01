import type p5 from "p5";
import { state } from "./state.js";
import { resetState } from "./init.js";
import { computeTemperatureAtTime } from "./physics.js";
import { updateTemperatureGraph } from "./graph.js";
import {
  LABEL_FONT_SIZE,
  MOLECULE_JITTER_SCALE,
  MOLECULE_JITTER_MAX
} from "./constants.js";
import { getCheckedRadioValue } from "@bicpema/lib/utils/dom.js";

// 仮想キャンバス寸法: p.scale(p.width / 1000) 適用後の 1000×562 論理ピクセル空間
// 左側ブロック (接触前)
const L_BLK_X = 63;
const L_BLK_TOP_Y = 42;
const L_BLK_BOT_Y = 323;
const BLK_W = 250;
const BLK_H = 197;

// 右側ブロック (接触後)
const R_BLK_X = 406;
const R_BLK_TOP_Y = 84;
const R_BLK_BOT_Y = 281;

/**
 * 温度を更新し、接触前後の物質・矢印・温度変化のグラフを描画する。
 * @param p - p5インスタンス
 */
export function drawSimulation(p: p5) {
  p.background(255);

  updateTemperature();
  leftArea(p);
  rightArea(p);
  middleArrow(p);
  updateTemperatureGraph(
    (getCheckedRadioValue("contact") ?? "1") === "0",
    state.heatK
  );
}

/**
 * 接触している場合は時刻を進めて高温側・低温側の温度を計算し、接触していない場合は状態をリセットする。
 */
function updateTemperature() {
  const contactState = parseInt(getCheckedRadioValue("contact") ?? "1", 10);
  if (contactState === 0) {
    state.t++;
    state.Thot = computeTemperatureAtTime(
      state.Teq,
      state.Thot0,
      state.heatK,
      state.t
    );
    state.Tcold = computeTemperatureAtTime(
      state.Teq,
      state.Tcold0,
      state.heatK,
      state.t
    );
  } else {
    resetState();
  }
}

/**
 * 左側に接触前（初期温度）の高温・低温の物質を描画する。
 * @param p - p5インスタンス
 */
function leftArea(p: p5) {
  drawBlock(p, L_BLK_X, L_BLK_TOP_Y, BLK_W, BLK_H, state.Thot0);
  drawBlock(p, L_BLK_X, L_BLK_BOT_Y, BLK_W, BLK_H, state.Tcold0);
}

/**
 * 右側に現在の温度の高温・低温の物質を描画する。
 * @param p - p5インスタンス
 */
function rightArea(p: p5) {
  drawBlock(p, R_BLK_X, R_BLK_TOP_Y, BLK_W, BLK_H, state.Thot);
  drawBlock(p, R_BLK_X, R_BLK_BOT_Y, BLK_W, BLK_H, state.Tcold);
}

/**
 * 温度に応じた色の物質ブロックを、分子と温度ラベルとともに描画する。
 * @param p - p5インスタンス
 * @param x - 左上のX座標
 * @param y - 左上のY座標
 * @param w - 幅
 * @param h - 高さ
 * @param T - 温度（K）
 */
function drawBlock(
  p: p5,
  x: number,
  y: number,
  w: number,
  h: number,
  T: number
) {
  const coldCol = p.color(0, 120, 255, 120);
  const hotCol = p.color(255, 80, 0, 120);
  const tcol = p.constrain((T - state.Tmin) / (state.Tmax - state.Tmin), 0, 1);
  p.fill(p.lerpColor(coldCol, hotCol, tcol));
  p.stroke(0);
  p.rect(x, y, w, h);
  drawMolecules(p, x, y, w, h, T);
  p.fill(0);
  p.noStroke();
  p.textSize(LABEL_FONT_SIZE);
  p.text(`${T.toFixed(1)} K`, x + 6, y + 14);
}

/**
 * ブロック内に格子状の分子を、温度が高いほど大きく揺らして描画する。
 * @param p - p5インスタンス
 * @param x - ブロック左上のX座標
 * @param y - ブロック左上のY座標
 * @param w - ブロックの幅
 * @param h - ブロックの高さ
 * @param T - 温度（K）
 */
function drawMolecules(
  p: p5,
  x: number,
  y: number,
  w: number,
  h: number,
  T: number
) {
  const dx = w / state.cols;
  const dy = h / state.rows;
  let amp = MOLECULE_JITTER_SCALE * p.sqrt(p.max(T, 0));
  amp = p.constrain(amp, 0, MOLECULE_JITTER_MAX);
  p.fill(255);
  p.stroke(0);
  for (let j = 0; j < state.rows; j++) {
    for (let i = 0; i < state.cols; i++) {
      const cx = x + (i + 0.5) * dx;
      const cy = y + (j + 0.5) * dy;
      p.ellipse(
        cx + p.random(-amp, amp),
        cy + p.random(-amp, amp),
        state.ballR * 2
      );
    }
  }
}

/**
 * 左右の領域の間に時間経過を表す矢印を描画する。
 * @param p - p5インスタンス
 */
function middleArrow(p: p5) {
  p.fill(255, 0, 0, 120);
  p.noStroke();
  p.rect(275, 270, 69, 22);
  p.triangle(378, 281, 344, 253, 344, 309);
}
