import { describe, it, expect, vi, beforeEach, afterAll } from "vitest";
import { drawArrow } from "@bicpema/lib/components/arrow.js";
import { drawInfoPanel as panel } from "@bicpema/lib/components/info-panel.js";
import {
  drawScene,
  drawInfoPanel,
  drawVelocityArrow
} from "../../../vite/simulations/velocity-composition/ts/logic.js";
import { state } from "../../../vite/simulations/velocity-composition/ts/state.js";
import { recorderP5 } from "../../helpers/p5-recorder.js";

// 他のテストファイルが読み込んだモジュールを引き継がず、このファイルのモックを適用する
vi.hoisted(() => vi.resetModules());
afterAll(() => vi.resetModules());

vi.mock("@bicpema/lib/components/arrow.js", () => ({ drawArrow: vi.fn() }));
vi.mock("@bicpema/lib/components/info-panel.js", () => ({
  drawInfoPanel: vi.fn(),
  INFO_PANEL_STYLE: { margin: 10 }
}));

beforeEach(() => {
  vi.clearAllMocks();
});

describe("速度の矢印のラベル", () => {
  it.each([
    ["左向き", 100, "RIGHT", 94],
    ["右向き", 300, "LEFT", 306],
    ["長さ0", 200, "LEFT", 206]
  ])("%sの矢印は終点の外側に置く", (_name, toX, align, x) => {
    const p = recorderP5();

    drawVelocityArrow(p, 200, 50, toX, 50, [0, 0, 0], "v");

    expect(drawArrow).toHaveBeenCalledOnce();
    expect(p.argsOf("textAlign")).toEqual([[align, "CENTER"]]);
    expect(p.argsOf("text")).toEqual([["v", x, 50]]);
  });
});

describe("速度パネル", () => {
  it("向きは矢印文字、大きさは絶対値で表示する", () => {
    state.boat = /** @type {any} */ ({
      riverSpeed: 2,
      boatSpeed: -2,
      compositeSpeed: 0
    });

    drawInfoPanel(recorderP5());

    const rows = vi.mocked(panel).mock.calls[0][1];
    expect(rows.map((r) => [r.label, r.value])).toEqual([
      ["v川 ←", "2.0"],
      ["v船 →", "2.0"],
      ["v合 静止", "0.0"]
    ]);
  });

  it("船がなければ表示しない", () => {
    state.boat = null;

    drawInfoPanel(recorderP5());

    expect(panel).not.toHaveBeenCalled();
  });
});

describe("背景", () => {
  it("川の流れの向きと3つの速度の凡例を表示する", () => {
    const p = recorderP5();

    drawScene(p);

    expect(p.texts()).toEqual(
      expect.arrayContaining(["← 川の流れ", "v川", "v船", "v合"])
    );
  });
});
