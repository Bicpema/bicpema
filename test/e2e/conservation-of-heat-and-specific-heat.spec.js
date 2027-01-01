import { expect } from "@playwright/test";
import { CANVAS } from "./helpers/canvas.js";
import { openSimulation, test } from "./helpers/flow.js";

test("金属球の選択、接触、接触前への復帰を操作でき、縦向きと横向きで配置が変わる", async ({
  page
}) => {
  const sim = await openSimulation(
    page,
    "conservation-of-heat-and-specific-heat"
  );
  const initial = await sim.stable();
  await sim.expectChange(() => page.locator("#matCu").check());
  await sim.expectChange(() => page.locator("#massHeavy").check());
  await sim.expectChange(() => page.locator("#contactYes").check());
  await page.locator("#contactNo").check();
  await page.locator("#matAl").check();
  await page.locator("#massLight").check();
  await sim.expectImage(initial);

  // スマートフォンの縦向きでは、すべての選択肢が画面内にあり、canvasを覆わない
  await page.setViewportSize({ width: 412, height: 839 });
  const canvas = page.locator(CANVAS);
  const graph = page.locator("#temperatureGraphPanel");
  const isGraphStacked = async () => {
    const g = await graph.boundingBox();
    const c = await canvas.boundingBox();
    if (!g || !c) return false;
    return g.y >= c.y + c.height && g.width >= c.width;
  };
  await expect.poll(isGraphStacked).toBe(true);
  const radios = page.getByRole("radio");
  await expect(radios).toHaveCount(8);
  await Promise.all(
    (await radios.all()).map((radio) =>
      expect(radio).toBeInViewport({ ratio: 1 })
    )
  );
  const canvasBox = await canvas.boundingBox();
  const contactBox = await page.locator("#contactYes").boundingBox();
  expect(contactBox?.y).toBeGreaterThanOrEqual(
    (canvasBox?.y ?? 0) + (canvasBox?.height ?? Infinity)
  );

  // 横向きでは、グラフをcanvasに重ねる
  await page.setViewportSize({ width: 839, height: 412 });
  await expect.poll(isGraphStacked).toBe(false);
});
