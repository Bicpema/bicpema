import { openSimulation, test } from "./helpers/flow.js";

test("2つの力の先端をドラッグして合力を変え、設定パネルを開閉できる", async ({
  page
}) => {
  const sim = await openSimulation(page, "force-composition", {
    panel: "#forceSettingsModal",
    open: "#forceSettingsButton"
  });

  await sim.expectChange(() => sim.drag([650, 181], [700, 331]));
  await sim.expectChange(() => sim.drag([450, 181], [300, 331]));
  await sim.expectChange(() => sim.touchDrag([700, 331], [650, 181]));
  await sim.openPanel();
  await sim.closePanel();
});
