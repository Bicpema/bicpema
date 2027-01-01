import { CANVAS } from "./helpers/canvas.js";
import { openSimulation, test } from "./helpers/flow.js";

test("波を発生させ、速さの変更とストッパーの移動ができる", async ({ page }) => {
  const sim = await openSimulation(page, "wave-machine");

  const box = await page.locator(CANVAS).boundingBox();
  if (!box) throw new Error("キャンバスが表示されていません");
  const centerY = box.y + box.height / 2;

  /** 左側の赤いボタンを短時間押して、波を発生させる。 */
  const pressRedButton = async () => {
    await page.mouse.move(box.x + 100, centerY + 50);
    await page.mouse.down();
    await page.waitForTimeout(100);
    await page.mouse.up();
  };
  await sim.expectChange(pressRedButton);
  await sim.expectMoving();

  await page.locator("#decelerationButton").click();
  await sim.stable();
  await page.locator("#accelerationButton").click();
  await sim.expectMoving();

  await page.locator("#decelerationButton").click();
  await sim.expectChange(async () => {
    const stopperX = box.x + box.width - 55 - (box.width - 200) / 100;
    await page.mouse.move(stopperX, centerY);
    await page.mouse.down();
    await page.waitForTimeout(100);
    await page.mouse.move(stopperX - 200, centerY - 100, { steps: 20 });
    await page.waitForTimeout(100);
    await page.mouse.up();
  });
});
