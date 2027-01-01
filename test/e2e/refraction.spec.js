import { CANVAS } from "./helpers/canvas.js";
import { openSimulation, test } from "./helpers/flow.js";

/** リモコンの画像の大きさ（px） */
const REMOCON_IMAGE = { width: 301, height: 101 };

test("リモコンの操作と表示モードの切り替えができる", async ({ page }) => {
  const sim = await openSimulation(page, "refraction");

  const box = await page.locator(CANVAS).boundingBox();
  if (!box) throw new Error("キャンバスが表示されていません");
  const { width, height } = box;
  const remoconWidth = Math.max(width / 6, Math.min(150, width * 0.4));
  const remoconHeight =
    (remoconWidth * REMOCON_IMAGE.height) / REMOCON_IMAGE.width;
  const slotHeight = Math.max(remoconHeight, 88);
  const upOffset = Math.max(44, remoconHeight / 2) / 2;
  const click = (/** @type {number} */ x, /** @type {number} */ y) =>
    page.locator(CANVAS).click({ position: { x, y } });
  const selectMode = (/** @type {number} */ index) =>
    click(width - ((4 - index) * width) / 8 + width / 16, height / 40);

  // 光源の回転、入射側の屈折率、屈折側の屈折率の「上」のボタン
  await sim.expectChange(() =>
    click(width - remoconWidth / 10, height - slotHeight / 2 - upOffset)
  );
  await sim.expectChange(() =>
    click(remoconWidth * 0.9, height / 2 + slotHeight / 2 - upOffset)
  );
  await sim.expectChange(() =>
    click(remoconWidth * 0.9, height / 2 - slotHeight / 2 - upOffset)
  );
  await sim.expectChange(() => selectMode(2));
  await sim.expectChange(() => selectMode(0));
  await sim.expectMoving();
});
