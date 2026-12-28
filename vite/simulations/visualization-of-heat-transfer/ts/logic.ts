import { state } from "./state.js";
import { resetState } from "./init.js";
import { computeTemperatureAtTime } from "./physics.js";
import {
  LABEL_FONT_SIZE,
  LABEL_HEIGHT,
  HOT_COLOR,
  COLD_COLOR,
  MOLECULE_JITTER_SCALE,
  MOLECULE_JITTER_MAX
} from "./constants.js";
import { CoordinateSystem } from "@bicpema/lib/components/coordinate-system.js";
import { drawPolyline } from "@bicpema/lib/components/plot-area.js";
import { getCheckedRadioValue } from "@bicpema/lib/utils/dom.js";
import { drawDashedLine } from "@bicpema/lib/components/dashed-line.js";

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

// グラフ背景矩形
const G_BG_X = 684;
const G_BG_Y = 122;
const G_BG_W = 310;
const G_BG_H = 305;

// グラフ内部（プロット領域）
const GX = 707;
const GY = 130;
const GW = 277;
const GH = 266;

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
  drawTemperatureGraph(p);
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

/**
 * 高温側・低温側の温度変化のグラフを、平衡温度の破線と現在点のラベルとともに描画する。
 * @param p - p5インスタンス
 */
function drawTemperatureGraph(p: p5) {
  /**
   * 時刻をグラフのx座標に変換する。
   * @param t - 時刻
   * @returns グラフ上のx座標
   */
  const scaleY = GH / (state.Tmax - state.Tmin);
  // 物理座標（時間・温度）をそのままピクセルへ変換する座標系（原点は温度0の位置）
  const cs = new CoordinateSystem({
    originX: GX,
    originY: GY + GH + state.Tmin * scaleY,
    scaleX: GW / state.tMax,
    scaleY
  });
  /**
   * 時刻をグラフのx座標に変換する。
   * @param t - 時刻
   * @returns グラフ上のx座標
   */
  const tx = (t: number) => cs.toPxX(t);
  /**
   * 温度をグラフのy座標に変換する。
   * @param T - 温度
   * @returns グラフ上のy座標
   */
  const ty = (T: number) => cs.toPxY(T);

  p.push();

  // 背景矩形
  p.noStroke();
  p.fill(185, 220, 255);
  p.rect(G_BG_X, G_BG_Y, G_BG_W, G_BG_H);
  p.fill(255);
  p.rect(GX, GY, GW, GH);

  // 凡例
  p.textSize(13);
  p.fill(0);
  p.stroke(...HOT_COLOR);
  p.line(918, 147, 957, 147);
  p.noStroke();
  p.text("物質(高温)", 856, 151);
  p.stroke(...COLD_COLOR);
  p.line(918, 172, 957, 172);
  p.noStroke();
  p.text("物質(低温)", 856, 177);

  // 軸ラベル
  p.stroke(0);
  p.fill(0);
  p.text("接触してからの経過時間 (s)", 838, 416);
  p.text("温", 686, 141);
  p.text("度", 686, 157);
  p.text("(K)", 685, 172);

  // 軸線
  p.strokeWeight(1);
  p.line(GX, GY, GX, GY + GH);
  p.line(GX, GY + GH, GX + GW, GY + GH);

  // 矢印
  p.fill(0);
  p.noStroke();
  p.triangle(704, 137, 707, 130, 710, 137);
  p.triangle(984, 396, 975, 393, 975, 399);

  const contactVal = getCheckedRadioValue("contact") ?? "1";

  if (contactVal === "1") {
    p.push();
    p.strokeWeight(5);
    p.stroke(255, 0, 0, 120);
    p.point(tx(0), ty(state.Thot0));
    p.stroke(0, 0, 255, 120);
    p.point(tx(0), ty(state.Tcold0));
    p.pop();
  }

  if (contactVal === "0") {
    // 平衡温度の破線
    drawDashedLine(
      p,
      tx(0),
      ty(state.Teq),
      tx(state.tMax),
      ty(state.Teq),
      p.color(0),
      { weight: 1, dashLength: 8, gapLength: 6 }
    );

    // 温度変化曲線（高温・低温）
    /**
     * 初期温度から平衡温度へ向かう温度変化の点列を作る。
     * @param T0 - 初期温度
     * @returns 時刻と温度の点列
     */
    const curve = (T0: number) =>
      Array.from({ length: state.tMax + 1 }, (_, tt) => ({
        x: tt,
        y: computeTemperatureAtTime(state.Teq, T0, state.heatK, tt)
      }));
    drawPolyline(p, cs, curve(state.Thot0), p.color(...HOT_COLOR), 2);
    drawPolyline(p, cs, curve(state.Tcold0), p.color(...COLD_COLOR), 2);

    const t_now = p.min(state.t, state.tMax);

    // 高温側の現在点 + ラベル
    p.stroke(...HOT_COLOR);
    p.strokeWeight(5);
    p.point(tx(t_now), ty(state.Thot));
    p.push();
    const labelA = p.nf(state.Thot, 1, 2) + " K";
    p.textSize(LABEL_FONT_SIZE);
    const twA = p.textWidth(labelA);
    const thA = LABEL_HEIGHT;
    const lxA = p.constrain(tx(t_now) + 6, GX + 3, GX + GW - twA - 3);
    const lyA = p.constrain(ty(state.Thot) - 6, GY + thA + 3, GY + GH - 3);
    p.noStroke();
    p.fill(255, 220);
    p.rect(lxA - 3, lyA - thA, twA + 6, thA, 3);
    p.fill(180, 0, 0);
    p.text(labelA, lxA, lyA - 3);
    p.pop();

    // 低温側の現在点 + ラベル
    p.stroke(...COLD_COLOR);
    p.strokeWeight(5);
    p.point(tx(t_now), ty(state.Tcold));
    p.push();
    const labelB = p.nf(state.Tcold, 1, 2) + " K";
    p.textSize(LABEL_FONT_SIZE);
    const twB = p.textWidth(labelB);
    const thB = LABEL_HEIGHT;
    const lxB = p.constrain(tx(t_now) + 6, GX + 3, GX + GW - twB - 3);
    const lyB = p.constrain(ty(state.Tcold) + 20, GY + thB + 3, GY + GH - 3);
    p.noStroke();
    p.fill(255, 220);
    p.rect(lxB - 3, lyB - thB, twB + 6, thB, 3);
    p.fill(0, 0, 180);
    p.text(labelB, lxB, lyB - 3);
    p.pop();
  }

  p.pop();
}
