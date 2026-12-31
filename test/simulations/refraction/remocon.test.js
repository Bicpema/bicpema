import { describe, it, expect, beforeEach } from "vitest";
import {
  isOnRemoconButton,
  remoconImageWidth,
  remoconRect
} from "../../../vite/simulations/refraction/ts/remocon.js";
import { state } from "../../../vite/simulations/refraction/ts/state.js";

const s = /** @type {any} */ (state);
// Pixel 7相当のキャンバス。リモコン画像は301x101を幅150pxに縮小する
const CANVAS = { width: 412, height: 855 };
const REMOCON = { width: 150, height: (150 * 101) / 301 };

const NAMES = /** @type {const} */ (["rotate", "n1", "n2"]);
const DIRECTIONS = /** @type {const} */ (["up", "down"]);
const BUTTONS = NAMES.flatMap((name) =>
  DIRECTIONS.map((direction) => ({ name, direction }))
);

/**
 * 画面の全ピクセルを調べ、ボタンの当たり判定に含まれる範囲を返す。
 * @param {(typeof BUTTONS)[number]} button
 */
function hitArea({ name, direction }) {
  const points = [];
  for (let x = 0; x <= CANVAS.width; x++) {
    for (let y = 0; y <= CANVAS.height; y++) {
      const p = /** @type {any} */ ({ ...CANVAS, mouseX: x, mouseY: y });
      if (isOnRemoconButton(p, name, direction)) points.push(`${x},${y}`);
    }
  }
  return points;
}

beforeEach(() => {
  s.rotateRemocon = REMOCON;
  s.nRemocon = REMOCON;
});

describe("スマートフォン幅のリモコン", () => {
  it("どのボタンも指で押せる大きさの当たり判定を持つ", () => {
    for (const button of BUTTONS) {
      const points = hitArea(button).map((point) =>
        point.split(",").map(Number)
      );
      const xs = points.map(([x]) => x);
      const ys = points.map(([, y]) => y);
      expect(Math.max(...xs) - Math.min(...xs)).toBeGreaterThanOrEqual(43);
      expect(Math.max(...ys) - Math.min(...ys)).toBeGreaterThanOrEqual(43);
    }
  });

  it("当たり判定はボタンどうしで重ならない", () => {
    const points = BUTTONS.flatMap(hitArea);
    expect(new Set(points).size).toBe(points.length);
  });

  it("リモコン画像は画面内に収まる", () => {
    for (const name of NAMES) {
      const rect = remoconRect(/** @type {any} */ (CANVAS), name);
      expect(rect.x).toBeGreaterThanOrEqual(0);
      expect(rect.x + rect.width).toBeLessThanOrEqual(CANVAS.width);
      expect(rect.y + rect.height).toBeLessThanOrEqual(CANVAS.height);
    }
  });
});

describe("remoconImageWidth", () => {
  it.each([
    [320, 128],
    [412, 150],
    [1200, 200]
  ])("キャンバス幅%iではリモコン幅が%iになる", (canvas, expected) => {
    expect(remoconImageWidth(canvas)).toBe(expected);
  });
});
