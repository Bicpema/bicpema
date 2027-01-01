import { describe, it, expect, vi, beforeEach } from "vitest";
import { onKeyPressed } from "../../../vite/simulations/cellophane-color-2d-animation/ts/element-function.js";
import { state } from "../../../vite/simulations/cellophane-color-2d-animation/ts/state.js";

vi.mock(
  "../../../vite/simulations/cellophane-color-2d-animation/ts/class.js",
  () => ({
    Cellophane: class {}
  })
);

/** 計算と描画が進んだ状態 */
const PROGRESSED = {
  Cluster1isDead: true,
  BisDead: true,
  CisDead: true,
  Bcount: 5,
  Bdraw: 5,
  DrawisDead: true,
  drawT: 5,
  drawCount: 5,
  changeisDead: true
};

/** 最初からやり直すときの状態 */
const INITIAL = {
  Cluster1isDead: false,
  BisDead: false,
  CisDead: false,
  Bcount: 0,
  Bdraw: 0,
  DrawisDead: false,
  drawT: 0,
  drawCount: 0,
  changeisDead: false
};

beforeEach(() => {
  Object.assign(state, PROGRESSED);
});

describe("onKeyPressed", () => {
  it("上矢印キーで計算と描画を最初からやり直す", () => {
    onKeyPressed(/** @type {any} */ ({ key: "ArrowUp" }));
    expect(state).toMatchObject(INITIAL);
  });

  it.each(["ArrowDown", "ArrowLeft", "ArrowRight", "&", "a"])(
    "上矢印以外のキー（%s）では何もしない",
    (key) => {
      onKeyPressed(/** @type {any} */ ({ key }));
      expect(state).toMatchObject(PROGRESSED);
    }
  );
});
