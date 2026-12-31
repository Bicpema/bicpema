import { openSimulation, test } from "./helpers/flow.js";

test("2つの物質の種類と質量を変えられる", async ({ page }) => {
  const sim = await openSimulation(page, "specific-heat-and-heat-capacity");

  await sim.openPanel();
  for (const [selector, value] of [
    ["#materialSelectA", "2"],
    ["#massSelectA", "0"],
    ["#materialSelectB", "4"],
    ["#massSelectB", "1"]
  ]) {
    // oxlint-disable-next-line no-await-in-loop -- 同じ画面を順に操作する
    await sim.expectChange(() => page.locator(selector).selectOption(value));
  }
  await sim.closePanel();
});
