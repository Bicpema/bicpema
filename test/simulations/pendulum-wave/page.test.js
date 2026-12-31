import { afterEach, beforeEach, expect, it } from "vitest";
import {
  closeSimulation,
  MockTable,
  expectResizable,
  openSimulation
} from "../../helpers/simulation.js";

const LENGTHS = Array.from({ length: 101 }, (_, i) => 200 + i * 2);

/** @type {import("../../helpers/simulation.js").SimulationPage} */
let page;

beforeEach(async () => {
  page = await openSimulation("pendulum-wave", {
    p5: {
      // 4列目に振り子の長さを持つ表
      loadTable: () =>
        new MockTable({
          a: LENGTHS,
          b: LENGTHS,
          c: LENGTHS,
          length: LENGTHS
        })
    }
  });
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

it("操作しなくても振り子が動き続ける", () => {
  const drawings = [page.run(5), page.run(5), page.run(5)];
  expect(new Set(drawings).size).toBe(3);
});
