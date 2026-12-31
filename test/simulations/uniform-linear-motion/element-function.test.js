import { describe, it, expect, vi, beforeEach } from "vitest";
import {
  onPlayPause,
  graphButtonFunction
} from "../../../vite/simulations/uniform-linear-motion/ts/element-function.js";
import { state } from "../../../vite/simulations/uniform-linear-motion/ts/state.js";

const s = /** @type {any} */ (state);

/** html() / show() / hide() を持つ操作部品のモック */
function mockButton() {
  return { html: vi.fn(), show: vi.fn(), hide: vi.fn() };
}

beforeEach(() => {
  s.playButton = mockButton();
  s.isPlaying = true;
  s.graphData = true;
});

describe("onPlayPause", () => {
  it("呼ぶたびに停止と再生を切り替える", () => {
    onPlayPause();
    expect(state.isPlaying).toBe(false);
    onPlayPause();
    expect(state.isPlaying).toBe(true);
    expect(s.playButton.html).toHaveBeenLastCalledWith(
      expect.stringContaining("一時停止")
    );
  });
});

describe("graphButtonFunction", () => {
  it("呼ぶたびに表示するグラフを切り替える", () => {
    graphButtonFunction();
    expect(state.graphData).toBe(false);
    graphButtonFunction();
    expect(state.graphData).toBe(true);
  });
});
