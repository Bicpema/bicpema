// logic.ts はシミュレーションの描画ロジック専用のファイルです。

import type p5 from "p5";
import {
  state,
  V_W,
  WALL_X,
  WALL_W,
  WALL_TOP,
  WALL_BOTTOM,
  GRAPH_PANEL
} from "./state.js";
import { drawGround } from "@bicpema/lib/components/ground.js";
import { drawDashedLine } from "@bicpema/lib/components/dashed-line.js";
import { updateHookeGraph } from "./graph.js";

/**
 * 壁（地面画像を90°回転）を描画する
 * @param p - p5 インスタンス。
 */
function drawWall(p: p5) {
  if (!state.wallImg) return;

  const wallH = WALL_BOTTOM - WALL_TOP;
  const wallW = WALL_W;
  const cx = WALL_X + wallW / 2;
  const cy = WALL_TOP + wallH / 2;

  p.push();
  p.translate(cx, cy);
  // 地面画像（横向き）を -90° 回転して縦向きの壁にする
  p.rotate(p.HALF_PI);
  // 回転後: 元画像の幅→壁の高さ方向, 元画像の高さ→壁の幅方向
  drawGround(p, state.wallImg, -wallH / 2, -wallW / 2, wallH, wallW);
  p.pop();
}

/**
 * 左右の区切り線を描画する
 * @param p - p5 インスタンス。
 */
function drawDivider(p: p5) {
  drawDashedLine(
    p,
    510,
    GRAPH_PANEL.y,
    510,
    GRAPH_PANEL.y + GRAPH_PANEL.height,
    p.color(200),
    {
      weight: 1.5,
      dashLength: 6,
      gapLength: 6
    }
  );
}

/**
 * シミュレーション全体を描画する。
 * @param p - p5 インスタンス。
 */
export function drawSimulation(p: p5) {
  p.background(255);
  p.scale(p.width / V_W);

  const vmx = (p.mouseX / p.width) * V_W;
  const vmy = (p.mouseY / p.width) * V_W;

  for (const spring of state.springs) {
    if (spring.isDragging) {
      spring.drag(p, vmx);
    }
  }

  drawWall(p);

  for (const spring of state.springs) {
    spring.display(p);
  }

  drawDivider(p);
  updateHookeGraph();

  const anyInteracting =
    state.springs.some((s) => s.isOverHandle(vmx, vmy)) ||
    state.springs.some((s) => s.isDragging);
  p.cursor(anyInteracting ? "grab" : "default");
}
