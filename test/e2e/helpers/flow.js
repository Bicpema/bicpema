import { test as base, expect } from "@playwright/test";
import { CANVAS, stableCanvasImage } from "./canvas.js";
import { touchDrag } from "./touch.js";

/**
 * ページで発生した例外のメッセージ
 * @type {WeakMap<import("@playwright/test").Page, string[]>}
 */
const pageErrors = new WeakMap();

/**
 * @type {import("@playwright/test").Fixtures<
 *   { knownError: string },
 *   {},
 *   import("@playwright/test").PlaywrightTestArgs &
 *     import("@playwright/test").PlaywrightTestOptions
 * >}
 */
const fixtures = {
  knownError: ["", { option: true }],
  page: async ({ page, knownError }, use) => {
    /** @type {string[]} */
    const errors = [];
    pageErrors.set(page, errors);
    page.on("pageerror", ({ message }) => errors.push(message));
    await use(page);
    expect(errors.filter((message) => message !== knownError)).toEqual([]);
  }
};

/**
 * 操作中にページで例外が発生した場合に失敗するテスト。
 * 未修正の不具合で発生する例外は、knownErrorにメッセージを指定して除外する。
 */
export const test = base.extend(fixtures);

/** 開いたシミュレーションを、最初から最後まで続けて操作する */
class SimulationFlow {
  /**
   * @param {import("@playwright/test").Page} page - ページ
   * @param {{ panel: string, open: string }} selectors - 設定パネルと、それを開くボタン
   */
  constructor(page, { panel, open }) {
    this.page = page;
    this.panel = page.locator(panel);
    this.openButton = page.locator(open);
  }

  /** メインキャンバスの描画内容 */
  image() {
    return this.page
      .locator(CANVAS)
      .evaluate((canvas) =>
        /** @type {HTMLCanvasElement} */ (canvas).toDataURL()
      );
  }

  /** キャンバスに何かが描かれるまで待つ。 */
  async expectDrawn() {
    await expect
      .poll(
        () =>
          this.page.locator(CANVAS).evaluate((element) => {
            const canvas = /** @type {HTMLCanvasElement} */ (element);
            const blank = document.createElement("canvas");
            blank.width = canvas.width;
            blank.height = canvas.height;
            return canvas.toDataURL() !== blank.toDataURL();
          }),
        { timeout: 30_000 }
      )
      .toBe(true);
  }

  /** 描画が変化しなくなるまで待ち、その描画内容を返す。 */
  stable() {
    return stableCanvasImage(this.page, () => this.image());
  }

  /**
   * 描画が、指定した内容になるまで待つ。
   * @param {string} expected - 描画内容
   */
  async expectImage(expected) {
    await expect
      .poll(async () => (await this.image()) === expected, { timeout: 15_000 })
      .toBe(true);
  }

  /** 描画が動き続けていることを確認する。 */
  async expectMoving() {
    const before = await this.image();
    await expect
      .poll(async () => (await this.image()) === before, { timeout: 15_000 })
      .toBe(false);
  }

  /**
   * 描画が止まっている状態で操作し、描画が変わることを確認する。
   * @param {() => Promise<unknown>} operate - 操作
   */
  async expectChange(operate) {
    const before = await this.stable();
    await operate();
    await expect
      .poll(async () => (await this.image()) === before, { timeout: 15_000 })
      .toBe(false);
  }

  /** 設定パネルを開く。 */
  async openPanel() {
    await expect(this.panel).toBeHidden();
    await this.openButton.click();
    await expect(this.panel).toBeVisible();
  }

  /** 設定パネルを閉じる。 */
  async closePanel() {
    await this.panel.locator(".js-modal-close").first().click();
    await expect(this.panel).toBeHidden();
  }

  /**
   * 開始、一時停止、再開、リセットを続けて操作し、描画が操作のとおりに変わることを確認する。
   * @param {{ start?: string, stop?: string, labels?: string[] }} [options] -
   *   ボタンのセレクターと、開始前・再生中・一時停止中のボタンの文言
   */
  async expectPlayback({
    start = "#playPauseButton",
    stop = start,
    labels
  } = {}) {
    const startButton = this.page.locator(start);
    const expectLabel = async (/** @type {number} */ index) => {
      if (labels) await expect(startButton).toHaveText(labels[index]);
    };
    const initial = await this.stable();
    await expectLabel(0);
    await startButton.click();
    await expectLabel(1);
    await this.expectMoving();
    await this.page.locator(stop).click();
    await expectLabel(2);
    const paused = await this.stable();
    expect(paused === initial).toBe(false);
    await startButton.click();
    await expectLabel(1);
    await this.expectMoving();
    await this.page.locator("#resetButton").click();
    await expectLabel(0);
    await this.expectImage(initial);
  }

  /**
   * キャンバスの幅を1000とした位置を、ページ上の座標に変換する。
   * @param {[number, number]} position - キャンバス上の位置
   */
  async toPagePoint([x, y]) {
    const box = await this.page.locator(CANVAS).boundingBox();
    if (!box) throw new Error("キャンバスが表示されていません");
    const scale = box.width / 1000;
    return { x: box.x + x * scale, y: box.y + y * scale };
  }

  /**
   * キャンバス上でドラッグする。座標は、キャンバスの幅を1000とした位置で指定する。
   * @param {[number, number]} from - 開始位置
   * @param {[number, number]} to - 終了位置
   */
  async drag(from, to) {
    const start = await this.toPagePoint(from);
    const end = await this.toPagePoint(to);
    const { mouse } = this.page;
    await mouse.move(start.x, start.y);
    await mouse.down();
    await mouse.move(end.x, end.y, { steps: 5 });
    // 描画のたびにマウスの位置を読むため、離す前に数フレーム待つ
    await this.page.waitForTimeout(200);
    await mouse.up();
    await mouse.move(0, 0);
  }

  /**
   * キャンバス上で、1本の指でドラッグする。座標は、キャンバスの幅を1000とした位置で指定する。
   * @param {[number, number]} from - 開始位置
   * @param {[number, number]} to - 終了位置
   */
  async touchDrag(from, to) {
    await touchDrag(
      this.page,
      await this.toPagePoint(from),
      await this.toPagePoint(to)
    );
  }

  /** 画面サイズを変えるとキャンバスの大きさが変わり、戻すと元の大きさに戻ることを確認する。 */
  async expectResizable() {
    const size = this.page.viewportSize();
    if (!size) throw new Error("画面サイズを取得できません");
    const canvas = this.page.locator(CANVAS);
    const getWidth = async () => (await canvas.boundingBox())?.width;
    const width = (await getWidth()) ?? 0;
    await this.page.setViewportSize({
      width: Math.round(size.width * 0.8),
      height: size.height
    });
    await expect.poll(getWidth).not.toBeCloseTo(width, 0);
    await this.page.setViewportSize(size);
    await expect.poll(getWidth).toBeCloseTo(width, 0);
    await this.expectDrawn();
  }
}

/**
 * シミュレーションを開き、読み込みが終わってキャンバスが表示されるまで待つ。
 * @param {import("@playwright/test").Page} page - ページ
 * @param {string} name - シミュレーションのフォルダー名
 * @param {{ panel?: string, open?: string }} [selectors] - 設定パネルと、それを開くボタン
 */
export async function openSimulation(
  page,
  name,
  { panel = "#settingsModal", open = "#toggleModal" } = {}
) {
  await page.goto(`/vite/simulations/${name}/`);
  await expect(page.locator("#loadingSpinner")).toBeHidden({ timeout: 30_000 });
  await expect(page.locator(CANVAS)).toBeVisible();
  // スマートフォンの画面では、setupの前に画面サイズが変わって例外が発生する
  // シミュレーションがあるため、読み込みが終わってからの例外だけを確認する
  pageErrors.get(page)?.splice(0);
  return new SimulationFlow(page, { panel, open });
}
