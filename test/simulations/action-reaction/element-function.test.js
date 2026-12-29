import { describe, it, expect, beforeEach } from "vitest";
import {
  addBook,
  removeBook,
  startDrag,
  moveDrag,
  endDrag,
  onPlayPause
} from "../../../vite/simulations/action-reaction/ts/element-function.js";
import { state } from "../../../vite/simulations/action-reaction/ts/state.js";

beforeEach(() => {
  Object.assign(state, {
    bookCount: 1,
    mass: 1,
    gravity: 9.8,
    isPlaying: true,
    drag: null,
    hoverId: null
  });
  state.displayed.clear();
  state.forces = [];
});

/**
 * 始点でつかみ、終点で離す。
 * @param {[number, number]} from - 始点
 * @param {[number, number]} to - 終点
 */
function drag(from, to) {
  startDrag(...from);
  moveDrag(...to);
  endDrag();
}

describe("addBook / removeBook", () => {
  it("5冊を超えて追加できず、0冊より減らせない", () => {
    for (let i = 0; i < 4; i++) expect(addBook()).toBe(true);
    expect(addBook()).toBe(false);
    expect(state.bookCount).toBe(5);
    for (let i = 0; i < 5; i++) expect(removeBook()).toBe(true);
    expect(removeBook()).toBe(false);
    expect(state.bookCount).toBe(0);
  });
});

describe("ドラッグ操作", () => {
  it("パレットから机へ置くと追加する", () => {
    drag([912, 185], [395, 250]);
    expect(state.bookCount).toBe(2);
  });

  it("パレットから机以外へ置くと追加しない", () => {
    drag([912, 185], [912, 500]);
    expect(state.bookCount).toBe(1);
  });

  it("積んだ本をゴミ箱へ置くと削除し、それ以外は元に戻す", () => {
    drag([295, 373], [912, 385]);
    expect(state.bookCount).toBe(0);
    addBook();
    drag([295, 373], [100, 100]);
    expect(state.bookCount).toBe(1);
  });
});

describe("onPlayPause", () => {
  it("一時停止すると落下の途中の表示をなくす", () => {
    state.drop.offset = 10;
    onPlayPause();
    expect(state.isPlaying).toBe(false);
    expect(state.drop.offset).toBe(0);
  });
});
