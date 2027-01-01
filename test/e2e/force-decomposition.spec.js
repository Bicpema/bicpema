import { openSimulation, test } from "./helpers/flow.js";

test("力の先端をドラッグして分力を変え、元に戻せる", async ({ page }) => {
  const sim = await openSimulation(page, "force-decomposition");

  await sim.expectChange(() => sim.drag([650, 281], [600, 131]));
  await sim.expectChange(() => sim.drag([600, 131], [650, 281]));
  await sim.expectChange(() => sim.touchDrag([650, 281], [600, 131]));
});
