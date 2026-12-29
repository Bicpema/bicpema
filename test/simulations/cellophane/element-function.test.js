import { describe, it, expect, vi, beforeEach } from "vitest";
import {
  onPlayPause,
  rButtonFunction,
  gButtonFunction,
  bButtonFunction
} from "../../../vite/simulations/cellophane/ts/element-function.js";
import { state } from "../../../vite/simulations/cellophane/ts/state.js";

vi.mock("../../../vite/simulations/cellophane/ts/graph.js", () => ({
  updateGraph: () => undefined
}));

const s = /** @type {any} */ (state);

/** クラスの付け外しができる要素のモック */
function button() {
  return { elt: { classList: { add: vi.fn(), remove: vi.fn() } } };
}

beforeEach(() => {
  Object.assign(s, {
    rIs: true,
    gIs: true,
    bIs: true,
    isRunning: false,
    rButton: button(),
    gButton: button(),
    bButton: button(),
    playPauseButton: { html: vi.fn() }
  });
});

describe("onPlayPause", () => {
  it("再生と停止を切り替え、ボタンの表示を更新する", () => {
    onPlayPause();
    expect(state.isRunning).toBe(true);
    expect(s.playPauseButton.html).toHaveBeenLastCalledWith("一時停止");
    onPlayPause();
    expect(state.isRunning).toBe(false);
    expect(s.playPauseButton.html).toHaveBeenLastCalledWith("開始");
  });
});

describe("色の表示切り替え", () => {
  it.each([
    ["rIs", rButtonFunction],
    ["gIs", gButtonFunction],
    ["bIs", bButtonFunction]
  ])("%s だけを切り替える", (key, toggle) => {
    toggle();
    expect(s[key]).toBe(false);
    expect([s.rIs, s.gIs, s.bIs].filter(Boolean)).toHaveLength(2);
    toggle();
    expect(s[key]).toBe(true);
  });
});
