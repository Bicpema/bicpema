import { afterEach, beforeEach, expect, it } from "vitest";
import {
  closeSimulation,
  expectDrawingToChange,
  expectResizable,
  openSimulation
} from "../../helpers/simulation.js";

/** @type {import("../../helpers/simulation.js").SimulationPage} */
let page;

beforeEach(async () => {
  page = await openSimulation("refraction");
  page.settle();
});

afterEach(closeSimulation);

it("読み込みが終わると、読み込み表示を消して描画する", () => {
  expect(page.isVisible("#loadingSpinner")).toBe(false);
  expect(page.calls.length).toBeGreaterThan(0);
});

it("画面サイズを変えても描画できる", () => {
  expectResizable(page);
});

/** リモコンの画像の幅と、上下のボタンの中心までの距離（画像は2:1） */
function remocon() {
  const width = Math.max(page.p.width / 6, Math.min(150, page.p.width * 0.4));
  const slotHeight = Math.max(width / 2, 88);
  return { width, slotHeight, offset: Math.max(44, width / 4) / 2 };
}

/**
 * リモコンのボタンを押す。
 * @param {"rotate" | "n1" | "n2"} name - リモコン
 * @param {"up" | "down"} direction - 上下のどちらを押すか
 * @param {number} [count] - 回数
 */
function pressRemocon(name, direction, count = 1) {
  const { width, slotHeight, offset } = remocon();
  const { width: w, height: h } = page.p;
  const x = name === "rotate" ? w - width / 10 : width * 0.9;
  const y = {
    rotate: h - slotHeight / 2,
    n1: h / 2 + slotHeight / 2,
    n2: h / 2 - slotHeight / 2
  }[name];
  for (let i = 0; i < count; i++) {
    page.pressMouse(x, direction === "up" ? y - offset : y + offset);
    page.releaseMouse();
  }
}

/**
 * 表示モードのタブを押す。
 * @param {number} index - 左からの番号
 */
function selectMode(index) {
  const { width, height } = page.p;
  page.pressMouse(width - ((4 - index) * width) / 8 + width / 16, height / 40);
  page.releaseMouse();
}

const MODES = /** @type {const} */ ([
  ["animation", 0],
  ["animationMax", 1],
  ["line", 2],
  ["lineMax", 3]
]);

it.each(/** @type {const} */ (["rotate", "n1", "n2"]))(
  "%sのリモコンの上下を押すと、描画が変わって元に戻る",
  (name) => {
    pressRemocon("rotate", "up", 3);
    const before = page.settle();
    expectDrawingToChange(page, () => pressRemocon(name, "up"));
    pressRemocon(name, "down");
    // 直後のフレームでは、変更前の屈折角で描く
    expect(page.run(3).length).toBe(before.length);
  }
);

it("表示モードごとに描画が変わる", () => {
  pressRemocon("rotate", "up", 3);
  const drawings = MODES.map(([, index]) => {
    selectMode(index);
    return page.run(3);
  });
  expect(new Set(drawings).size).toBe(4);
});

it.each(MODES.slice(0, 2))("%sモードでは光線が動き続ける", (_name, index) => {
  pressRemocon("rotate", "up", 3);
  selectMode(index);
  const before = page.run(5);
  expect(page.run(5) === before).toBe(false);
});

it.each(MODES)(
  "%sモードで、左右の限界まで回転しても全反射でも描画できる",
  (_name, index) => {
    selectMode(index);
    // 入射側の屈折率を大きくして、全反射が起こる条件にする
    pressRemocon("n1", "up", 20);
    pressRemocon("rotate", "up", 200);
    const right = page.run(120);
    pressRemocon("rotate", "down", 400);
    expect(page.run(120) === right).toBe(false);
    pressRemocon("n1", "down", 200);
    pressRemocon("n2", "down", 200);
    page.run(120);
    expect(page.calls.length).toBeGreaterThan(0);
  }
);
