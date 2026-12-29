import { describe, it, expect, vi, beforeEach } from "vitest";
import { onPlayPause } from "../../../vite/simulations/cart-work-ruler/ts/element-function.js";
import { state } from "../../../vite/simulations/cart-work-ruler/ts/state.js";

const s = /** @type {any} */ (state);

/** html() / show() / hide() を持つ操作部品のモック */
function mockButton() {
  return { html: vi.fn(), show: vi.fn(), hide: vi.fn() };
}

beforeEach(() => {
  s.playPauseButton = mockButton();
  s.phase = "idle";
  s.isRunning = false;
});

describe("onPlayPause", () => {
  it("開始前は接近フェーズへ移り、再生する", () => {
    onPlayPause();
    expect(state.phase).toBe("approach");
    expect(state.isRunning).toBe(true);
  });

  it("フェーズを保ったまま一時停止と再開を切り替える", () => {
    s.phase = "contact";
    s.isRunning = true;
    onPlayPause();
    expect(state.isRunning).toBe(false);
    onPlayPause();
    expect(state.isRunning).toBe(true);
    expect(state.phase).toBe("contact");
  });

  it("停止後は何もしない", () => {
    s.phase = "stopped";
    onPlayPause();
    expect(state.isRunning).toBe(false);
    expect(s.playPauseButton.html).not.toHaveBeenCalled();
  });
});
