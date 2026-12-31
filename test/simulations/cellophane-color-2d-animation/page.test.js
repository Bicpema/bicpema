import { afterEach, beforeEach, expect, it, vi } from "vitest";
import {
  closeSimulation,
  expectDrawingToChange,
  expectModalToggles,
  expectResizable,
  openSimulation
} from "../../helpers/simulation.js";
import { loadOpticsTable } from "../../helpers/optics-tables.js";

/** @type {import("../../helpers/simulation.js").SimulationPage} */
let page;

beforeEach(async () => {
  page = await openSimulation("cellophane-color-2d-animation", {
    p5: { loadTable: loadOpticsTable }
  });
  await waitForMath();
});

/** 行列計算のライブラリの読み込みが終わり、描画が始まるまで待つ。 */
async function waitForMath() {
  await vi.waitFor(() => {
    page.settle();
    expect(page.argsOf("image").length).toBeGreaterThan(0);
  });
}

afterEach(closeSimulation);

it("読み込みが終わると、読み込み表示を消して描画する", () => {
  expect(page.isVisible("#loadingSpinner")).toBe(false);
  expect(page.calls.length).toBeGreaterThan(0);
});

it("画面サイズを変えても描画できる", () => {
  expectResizable(page);
});

it("スクリーンショットの画像をダウンロードする", async () => {
  /** @type {any[]} */
  const links = [];
  const createElement = page.document.createElement.bind(page.document);
  page.document.createElement = (/** @type {string} */ tag) => {
    const element = createElement(tag);
    if (tag === "a") links.push(element);
    return element;
  };
  page.click("#screenshotButton");
  await vi.waitFor(() => expect(links).toHaveLength(1));
  expect(links[0].download).toBe("screenshot.png");
  await vi.waitFor(() =>
    expect(page.get("#screenshotButton").disabled).toBe(false)
  );
});

it("設定パネルを開閉できる", () => {
  expectModalToggles(page, {
    open: ".js-settings-modal-open",
    modal: "#simulationSettingModal"
  });
});

it("セロハンテープの組を追加・削除すると、描画が変わる", () => {
  page.click(".js-settings-modal-open");
  expectDrawingToChange(page, () => page.click("#cellophaneAddButton"));
  expect(page.isVisible("#cellophane-1")).toBe(true);
  expectDrawingToChange(page, () => page.click("#cellophaneRemoveButton"));
  expect(page.document.querySelector("#cellophane-1")).toBeNull();
  page.click("#cellophaneRemoveButton");
  page.settle();
});

it("2組以上の計算を最後まで進め、上矢印キーでやり直せる", () => {
  page.click("#cellophaneAddButton");
  page.fill("#rotateInput-1", "45");
  page.click("#cellophaneAddButton");
  page.fill("#rotateInput-2", "30");
  const first = page.settle();
  // 計算と塗り分けは、複数のフレームに分けて進む
  const finished = page.run(6);
  expect(finished === first).toBe(false);
  expect(page.settle() === finished).toBe(true);

  page.pressKey("ArrowUp", 38);
  expect(page.settle() === finished).toBe(false);
  expect(page.run(6) === finished).toBe(true);

  page.click("#cellophaneAddButton");
  expect(page.run(6) === finished).toBe(false);
});

it("テープの幅・補助線・材質を変えると描画が変わる", () => {
  page.click("#cellophaneAddButton");
  page.fill("#rotateInput-1", "45");
  page.run(3);
  expectDrawingToChange(page, () => page.fill("input[type=range]", "200"));
  expectDrawingToChange(page, () => page.click("input[value=補助線あり]"));
  page.click("input[value=OPPフィルム]");
  page.run(3);
  page.click("input[value=セロハンテープ]");
  page.run(3);
});

it.each([
  ["#numInput-1", "", "1"],
  ["#numInput-1", "100000", "100"],
  ["#numInput-1", "2.7", "2"],
  ["#rotateInput-1", "999", "360"],
  ["#opdInput", "-1", "0"]
])("%sの入力「%s」は、確定すると%sになる", (selector, value, expected) => {
  page.click("#cellophaneAddButton");
  expect(page.fill(selector, value)).toBe(expected);
});

it("偏光板の配置を切り替えると描画が変わり、戻すと元に戻る", () => {
  const parallel = page.run(3);
  page.fill("#polarizerSelect", "直交ニコル配置");
  expect(page.run(3) === parallel).toBe(false);
  page.fill("#polarizerSelect", "平行ニコル配置");
  expect(page.run(3) === parallel).toBe(true);
});

it("組がない状態の直交ニコルは黒、平行ニコルは光源の色になる", () => {
  const color = (/** @type {string} */ selector) =>
    page.get(selector).style.backgroundColor;
  page.fill("#polarizerSelect", "直交ニコル配置");
  page.run(3);
  expect(color("#afterColor").replaceAll(" ", "")).toBe("rgb(0,0,0)");
  page.fill("#polarizerSelect", "平行ニコル配置");
  page.run(3);
  expect(color("#afterColor")).toBe(color("#beforeColor"));
});
