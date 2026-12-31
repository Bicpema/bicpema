import { describe, it, expect, vi, beforeEach, afterAll } from "vitest";
import { drawArrowWithLabel } from "@bicpema/lib/components/arrow.js";
import { drawInfoPanel as panel } from "@bicpema/lib/components/info-panel.js";
import { drawScene } from "../../../vite/simulations/force-composition/ts/logic.js";
import { state } from "../../../vite/simulations/force-composition/ts/state.js";
import { recorderP5 } from "../../helpers/p5-recorder.js";

// 他のテストファイルが読み込んだモジュールを引き継がず、このファイルのモックを適用する
vi.hoisted(() => vi.resetModules());
afterAll(() => vi.resetModules());

vi.mock("@bicpema/lib/components/arrow.js", () => ({
  drawArrowWithLabel: vi.fn()
}));
vi.mock("@bicpema/lib/components/info-panel.js", () => ({
  drawInfoPanel: vi.fn(),
  INFO_PANEL_STYLE: { margin: 10 }
}));
vi.mock("@bicpema/lib/components/axes.js", () => ({ drawAxes: vi.fn() }));
vi.mock("@bicpema/lib/components/grid.js", () => ({ drawGrid: vi.fn() }));
vi.mock("@bicpema/lib/components/dashed-line.js", () => ({
  drawDashedLine: vi.fn()
}));

beforeEach(() => {
  vi.clearAllMocks();
  // F1は右向き3N、F2は上向き4N（1Nは50px、yは下向きが正）
  Object.assign(state, {
    f1TipX: 150,
    f1TipY: 0,
    f2TipX: 0,
    f2TipY: -200
  });
});

describe("合力の表示", () => {
  it("合力の矢印は2力の和の位置を指す", () => {
    drawScene(recorderP5());

    const [, x1, y1, x2, y2, , label] =
      vi.mocked(drawArrowWithLabel).mock.calls[0];
    expect(label).toBe("合力 F");
    expect([x2 - x1, y2 - y1]).toEqual([150, -200]);
  });

  it("2力と合力の大きさと向きをパネルに表示する", () => {
    drawScene(recorderP5());

    const rows = vi.mocked(panel).mock.calls[0][1];
    expect(rows.map((r) => [r.label, r.value, r.secondValue])).toEqual([
      ["F1", "3.0", "0.0"],
      ["F2", "4.0", "90.0"],
      ["合力", "5.0", "53.1"]
    ]);
  });
});
