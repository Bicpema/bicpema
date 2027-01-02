import { expect, it } from "vitest";
import { computeLayout } from "../../../vite/simulations/water-flow-model/ts/layout.js";
import { SCENE } from "../../../vite/simulations/water-flow-model/ts/water-model.js";

it.each([
  [1280, 660],
  [839, 352],
  [412, 779],
  [810, 1020],
  [500, 500]
])("%i x %iのcanvasに、重ならずに収まる", (width, height) => {
  const layout = computeLayout(width, height);
  const { scale, offsetX, offsetY, water, graph } = layout;
  expect(offsetX).toBeGreaterThanOrEqual(0);
  expect(offsetY).toBeGreaterThanOrEqual(0);
  expect(layout.width * scale).toBeLessThanOrEqual(width + 1e-6);
  expect(layout.height * scale).toBeLessThanOrEqual(height + 1e-6);

  expect(graph.x + graph.width).toBeLessThanOrEqual(layout.width);
  expect(graph.y + graph.height).toBeLessThanOrEqual(layout.height);
  const isSideBySide = graph.x >= water.x + SCENE.width;
  const isStacked = graph.y >= water.y + SCENE.height;
  expect(isSideBySide || isStacked).toBe(true);
});

it("縦長の画面では、グラフを水流モデルの下に置く", () => {
  const { graph, water } = computeLayout(412, 779);
  expect(graph.y).toBeGreaterThan(water.y + SCENE.height);
});
