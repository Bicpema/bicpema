// oxlint-disable max-classes-per-file -- p5の要素や画像のモックは、互いに作り合うため1つのファイルにまとめる
/**
 * シミュレーションのindex.htmlとエントリーポイントを、ブラウザーなしで動かす。
 * p5とDOMはモックで、描画の呼び出しを1フレームごとに記録する。
 */

import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { expect, vi } from "vitest";
// @ts-expect-error -- 型定義のないViteのプラグインから読み込む
import { expandUiTags } from "@bicpema/lib/vite-plugin";
import {
  createDocument,
  FakeElement,
  FakeEvent,
  FakeInputElement,
  FakeSelectElement
} from "./dom.js";
import { recorderP5 } from "./p5-recorder.js";

const SIMULATIONS_DIR = resolve(import.meta.dirname, "../../vite/simulations");

/** 値を返すだけで描画しないため、フレームの記録に含めない関数 */
const NOT_DRAWING = new Set(["describe", "cursor", "pixelDensity"]);

/** p5.Elementの代わりに、FakeElementを操作するモック */
export class MockElement {
  /** @param {any} elt - 対象の要素 */
  constructor(elt) {
    this.elt = elt;
    this.width = elt.offsetWidth;
    this.height = elt.offsetHeight;
  }

  /** @param {any} [value] - 設定する値。省略すると現在の値を返す */
  value(value) {
    if (value === undefined) {
      return this.elt.type === "range"
        ? parseFloat(this.elt.value)
        : this.elt.value;
    }
    this.elt.value = value;
    return this;
  }

  /**
   * @param {string} [html] - 設定するHTML
   * @param {boolean} [append] - trueなら末尾に加える
   */
  html(html, append) {
    if (html === undefined) return this.elt.innerHTML;
    this.elt.innerHTML = append ? this.elt.innerHTML + html : html;
    return this;
  }

  /** @param {any} [parent] - 親にする要素、またはid */
  parent(parent) {
    if (parent === undefined) return this.elt.parentNode;
    const { ownerDocument } = this.elt;
    const target =
      typeof parent === "string"
        ? ownerDocument.getElementById(parent.replace(/^#/, ""))
        : (parent.elt ?? parent);
    target.appendChild(this.elt);
    return this;
  }

  /** @param {any} [child] - 子にする要素 */
  child(child) {
    if (child === undefined) return this.elt.childNodes;
    this.elt.append(child.elt ?? child);
    return this;
  }

  /** @param {string} [id] - 設定するid */
  id(id) {
    if (id === undefined) return this.elt.id;
    this.elt.id = id;
    return this;
  }

  /** @param {string} [names] - 設定するクラス */
  class(names) {
    if (names === undefined) return this.elt.className;
    this.elt.className = names;
    return this;
  }

  /** @param {string} names - 加えるクラス */
  addClass(names) {
    this.elt.classList.add(...names.split(" "));
    return this;
  }

  /** @param {string} names - 外すクラス */
  removeClass(names) {
    this.elt.classList.remove(...names.split(" "));
    return this;
  }

  /** @param {string} name - クラス */
  hasClass(name) {
    return this.elt.classList.contains(name);
  }

  /** @param {string} name - クラス */
  toggleClass(name) {
    this.elt.classList.toggle(name);
    return this;
  }

  /**
   * @param {string} name - 属性名
   * @param {unknown} [value] - 設定する値
   */
  attribute(name, value) {
    if (value === undefined) return this.elt.getAttribute(name);
    this.elt.setAttribute(name, value);
    return this;
  }

  /** @param {string} name - 属性名 */
  removeAttribute(name) {
    this.elt.removeAttribute(name);
    return this;
  }

  /**
   * @param {string} name - プロパティ名
   * @param {any} [value] - 設定する値
   * @returns {any}
   */
  style(name, value) {
    if (value === undefined && name.includes(":")) {
      // p5は「background-color: red」のような宣言も受け取る
      const [property, ...rest] = name.split(":");
      return this.style(property.trim(), rest.join(":").trim());
    }
    const key = name.replace(/-(.)/g, (_match, letter) => letter.toUpperCase());
    if (value === undefined) return this.elt.style[key];
    this.elt.style[key] = String(value);
    return this;
  }

  /**
   * @param {any} [x] - 左端の位置
   * @param {any} [y] - 上端の位置
   */
  position(x, y) {
    if (x === undefined) {
      return { x: this.elt.offsetLeft, y: this.elt.offsetTop };
    }
    this.elt.style.left = `${x}px`;
    this.elt.style.top = `${y}px`;
    return this;
  }

  /**
   * @param {any} [width] - 幅
   * @param {any} [height] - 高さ
   */
  size(width, height) {
    if (width === undefined) return { width: this.width, height: this.height };
    this.width = width;
    this.height = height ?? this.height;
    this.elt.style.width = `${width}px`;
    if (height !== undefined) this.elt.style.height = `${height}px`;
    return this;
  }

  hide() {
    this.elt.style.display = "none";
    return this;
  }

  show() {
    this.elt.style.display = "block";
    return this;
  }

  remove() {
    this.elt.remove();
  }

  /** @param {boolean} [checked] - 設定する状態 */
  checked(checked) {
    const input = this.elt.querySelector("input") ?? this.elt;
    if (checked === undefined) return input.checked;
    input.checked = checked;
    return this;
  }

  /**
   * p5と同じく、イベントの処理を登録する。
   * @param {string} type - イベント名
   * @param {any} listener - 処理
   */
  on(type, listener) {
    if (typeof listener === "function") {
      this.elt.addEventListener(type, listener.bind(this));
    }
    return this;
  }
}

/** p5.Elementのメソッド名と、対応するDOMのイベント名 */
const ELEMENT_EVENTS = {
  input: "input",
  changed: "change",
  mousePressed: "mousedown",
  mouseReleased: "mouseup",
  mouseClicked: "click",
  mouseOver: "mouseover",
  mouseOut: "mouseout",
  touchStarted: "touchstart",
  touchEnded: "touchend"
};
for (const [method, type] of Object.entries(ELEMENT_EVENTS)) {
  /** @type {any} */ (MockElement.prototype)[method] = function listen(
    /** @type {any} */ listener
  ) {
    return this.on(type, listener);
  };
}

/** p5のcreateSelect()が返す要素 */
class MockSelect extends MockElement {
  /**
   * @param {string} label - 表示する文字列
   * @param {unknown} [value] - 値
   */
  option(label, value = label) {
    const option = this.elt.ownerDocument.createElement("option");
    option.value = value;
    option.textContent = label;
    this.elt.append(option);
  }

  /** @param {unknown} [value] - 選択する値 */
  selected(value) {
    if (value === undefined) return this.elt.value;
    this.elt.value = value;
    return this;
  }
}

/** p5のcreateRadio()が返す要素 */
class MockRadio extends MockElement {
  /**
   * @param {string} value - 値
   * @param {string} [label] - 表示する文字列
   */
  option(value, label = value) {
    const { ownerDocument } = this.elt;
    const input = ownerDocument.createElement("input");
    input.type = "radio";
    input.name = this.elt.radioName;
    input.setAttribute("value", value);
    const wrapper = ownerDocument.createElement("label");
    const text = ownerDocument.createElement("span");
    text.textContent = label;
    wrapper.append(input, text);
    this.elt.append(wrapper);
    return input;
  }

  /**
   * @param {any} [value] - 選択する値
   */
  selected(value) {
    const inputs = this.elt.querySelectorAll("input");
    if (value !== undefined) {
      for (const input of inputs) input.checked = input.value === String(value);
    }
    return inputs.find((/** @type {any} */ input) => input.checked) ?? null;
  }

  /**
   * @override
   * @param {any} [value] - 選択する値
   */
  value(value) {
    if (value !== undefined) {
      this.selected(value);
      return this;
    }
    return this.selected()?.value ?? "";
  }
}

/** 画像の代わりに、大きさだけを持つモック */
class MockImage {
  /** @param {string} name - 画像の名前 */
  constructor(name) {
    this.name = name;
    this.width = 200;
    this.height = 100;
    /** @type {Uint8ClampedArray} */
    this.pixels = new Uint8ClampedArray();
    this.checksum = 0;
  }

  loadPixels() {
    const length = Math.round(this.width) * Math.round(this.height) * 4;
    if (this.pixels.length !== length) {
      this.pixels = new Uint8ClampedArray(length);
    }
  }

  updatePixels() {
    // 画素の違いをフレームの比較に含める
    this.checksum = this.pixels.reduce(
      (sum, value) => (sum * 31 + value) % 1_000_000_007,
      7
    );
  }

  get() {
    const copy = new MockImage(this.name);
    Object.assign(copy, this, { pixels: this.pixels.slice() });
    return copy;
  }

  /**
   * @param {number} width - 幅。0なら縦横比を保つ
   * @param {number} height - 高さ。0なら縦横比を保つ
   */
  resize(width, height) {
    const ratio = this.width / this.height;
    this.width = width || height * ratio;
    this.height = height || width / ratio;
  }

  filter() {
    return this;
  }

  toJSON() {
    return `${this.name.slice(-12)} ${this.width}x${this.height} ${this.checksum}`;
  }
}

/** p5.Tableの代わりに、列の値を持つモック */
export class MockTable {
  /** @param {Record<string, unknown[]>} columns - 列名と値 */
  constructor(columns) {
    this.columns = columns;
  }

  getRowCount() {
    return Object.values(this.columns)[0].length;
  }

  /** @param {string} name - 列名 */
  getColumn(name) {
    return this.columns[name].map(String);
  }

  /**
   * @param {number} row - 行の番号
   * @param {number} column - 列の番号
   */
  getNum(row, column) {
    return Number(Object.values(this.columns)[column][row]);
  }
}

/** Chart.jsの代わりに、設定とデータを保持するモック */
class MockChart {
  static defaults = { font: {}, color: "" };
  /** @type {Record<string, MockChart>} */
  static instances = {};

  /**
   * @param {any} canvas - 描画先
   * @param {any} config - グラフの設定
   */
  constructor(canvas, { data, options, ...config }) {
    this.canvas = canvas;
    this.config = config;
    this.data = data;
    this.options = options;
    this.updateCount = 0;
    MockChart.instances[canvas?.id ?? ""] = this;
  }

  update() {
    this.updateCount++;
  }

  destroy() {
    delete MockChart.instances[this.canvas?.id ?? ""];
  }
}

/**
 * 描画の引数に、計算の誤りで生じる値が含まれていないかを確認する。
 * @param {string} name - 関数名
 * @param {any[]} args - 引数
 */
function assertDrawable(name, args) {
  const broken = args.some(
    (arg) =>
      (typeof arg === "number" && Number.isNaN(arg)) ||
      (name === "text" && /NaN|undefined/.test(String(arg)))
  );
  if (broken) {
    throw new Error(
      `${name}(${args.map(String).join(", ")})に不正な値が渡されました`
    );
  }
}

/** 開いているページの後始末 */
const MODULES = ["p5", "chart.js/auto", "modern-screenshot"];

/** ブラウザーなしで動かすシミュレーションのページ */
export class SimulationPage {
  /** @type {[string, any[]][]} */
  calls = [];
  /** @type {any} */
  p = null;
  looping = true;
  /** canvasの説明文 */
  description = "";

  /**
   * @param {ReturnType<typeof createDocument>} document - ページ
   * @param {{ width: number, height: number }} size - 画面の大きさ
   */
  constructor(document, size) {
    this.document = document;
    this.size = size;
    /** @type {any} */
    this.window = new FakeElement("window", document);
  }

  /**
   * p5インスタンスを作る。
   * @param {(p: any) => void} sketch - スケッチ
   */
  start(sketch) {
    this.p = this.createP5();
    sketch(this.p);
    this.p.preload?.();
    this.p.setup?.();
  }

  /**
   * 描画の呼び出しをこのページに記録するp5のモックを作る。
   * @param {Record<string, any>} [values] - 上書きするプロパティ
   */
  createP5(values = {}) {
    const { document } = this;
    /** @type {any} */
    const p = {};
    let seed = 1;
    /** @type {Record<string, any>} */
    const members = {
      width: 100,
      height: 100,
      windowWidth: this.size.width,
      windowHeight: this.size.height,
      mouseX: 0,
      mouseY: 0,
      pmouseX: 0,
      pmouseY: 0,
      mouseIsPressed: false,
      mouseButton: "left",
      touches: [],
      key: "",
      keyCode: 0,
      UP_ARROW: 38,
      DOWN_ARROW: 40,
      LEFT_ARROW: 37,
      RIGHT_ARROW: 39,
      ENTER: 13,
      frameCount: 0,
      deltaTime: 1000 / 60,
      // 呼び出しのたびに記録し、破線などの違いもフレームの比較に含める
      drawingContext: this.createContext(),
      asin: Math.asin,
      acos: Math.acos,
      atan: Math.atan,
      atan2: Math.atan2,
      floor: Math.floor,
      ceil: Math.ceil,
      round: Math.round,
      pow: (/** @type {number} */ base, /** @type {number} */ exponent) =>
        base ** exponent,
      exp: Math.exp,
      log: Math.log,
      int: (/** @type {any} */ value) => parseInt(value, 10),
      float: parseFloat,
      str: String,
      sq: (/** @type {number} */ value) => value ** 2,
      mag: Math.hypot,
      degrees: (/** @type {number} */ rad) => (rad * 180) / Math.PI,
      // テストのたびに同じ値になる乱数
      random: (/** @type {any[]} */ ...args) => {
        const [a = 1, b] = args;
        seed = (seed * 16807) % 2147483647;
        const ratio = seed / 2147483647;
        if (Array.isArray(a)) return a[Math.floor(ratio * a.length)];
        return b === undefined ? ratio * a : a + ratio * (b - a);
      },
      lerpColor: (/** @type {any} */ a, /** @type {any} */ b) => [a, b],
      red: (/** @type {any} */ color) => color[0],
      green: (/** @type {any} */ color) => color[1],
      blue: (/** @type {any} */ color) => color[2],
      displayDensity: () => 1,
      frameRate: () => 60,
      textWidth: (/** @type {unknown} */ text) => String(text).length * 10,
      textAscent: () => 10,
      textDescent: () => 3,
      loadImage: (/** @type {string} */ url, /** @type {any} */ callback) => {
        const image = new MockImage(url);
        callback?.(image);
        return image;
      },
      loadFont: () => ({}),
      createCanvas: (
        /** @type {number} */ width,
        /** @type {number} */ height
      ) => {
        Object.assign(members, { width, height });
        const canvas = new MockElement(document.createElement("canvas"));
        canvas.id("defaultCanvas0").parent(document.body);
        members.canvas = canvas.elt;
        return canvas;
      },
      resizeCanvas: (
        /** @type {number} */ width,
        /** @type {number} */ height
      ) => {
        Object.assign(members, { width, height });
        // p5のresizeCanvas()は、noRedrawを指定しない限り描き直す
        if (members.frameCount > 0) this.frame();
      },
      createGraphics: (
        /** @type {number} */ width,
        /** @type {number} */ height
      ) => this.createP5({ width, height, remove: () => undefined }),
      loop: () => {
        this.looping = true;
      },
      noLoop: () => {
        this.looping = false;
      },
      isLooping: () => this.looping,
      redraw: () => this.frame(),
      select: (/** @type {string} */ selector) => {
        const element = document.querySelector(selector);
        return element && this.wrap(element);
      },
      selectAll: (/** @type {string} */ selector) =>
        document.querySelectorAll(selector).map((e) => this.wrap(e)),
      ...this.createElementFunctions(),
      ...values
    };
    const recorder = recorderP5();
    return new Proxy(p, {
      has: () => true,
      set: (_target, key, value) => {
        members[String(key)] = value;
        return true;
      },
      get: (_target, key) => {
        const name = String(key);
        if (name in members) return members[name];
        // createGraphics()の描画先を描いた場合に、比較用の文字列へ変換できるようにする
        if (name === "toJSON") return () => "p5";
        // シミュレーションが定義しなかったイベントの処理
        if (HOOKS.has(name)) return undefined;
        const value = recorder[name];
        if (typeof value !== "function" || name in recorder) return value;
        return (/** @type {any[]} */ ...args) => this.record(name, args);
      }
    });
  }

  /**
   * @param {string} name - 関数名
   * @param {any[]} args - 引数
   */
  record(name, args) {
    if (name === "describe") [this.description] = args;
    if (NOT_DRAWING.has(name)) return;
    assertDrawable(name, args);
    this.calls.push([name, args]);
  }

  /** canvasのコンテキストの代わりに、プロパティの変更と呼び出しを記録するモック */
  createContext() {
    /** @type {any} */
    const target = {};
    return new Proxy(target, {
      get: (_target, key) => {
        const name = String(key);
        if (name in target) return target[name];
        return (/** @type {any[]} */ ...args) => {
          // グラデーションは作っただけでは描かれないため、塗りに使ったときに記録する
          if (/^create.*Gradient$/.test(name)) {
            /** @type {any[][]} */
            const stops = [];
            return {
              name,
              args,
              stops,
              addColorStop: (/** @type {any[]} */ ...stop) => stops.push(stop)
            };
          }
          this.record(`context.${name}`, args);
          if (name === "measureText") return { width: args[0].length * 10 };
          return undefined;
        };
      },
      set: (_target, key, value) => {
        target[key] = value;
        this.record(`context.${String(key)}`, [value]);
        return true;
      }
    });
  }

  /** p5のcreateButton()などの関数 */
  createElementFunctions() {
    const { document } = this;
    /**
     * @param {string} tag - タグ名
     * @param {typeof MockElement} [Class] - p5.Elementのモック
     */
    const create = (tag, Class = MockElement) => {
      const elt = document.createElement(tag);
      document.body.append(elt);
      return new Class(elt);
    };
    /**
     * @param {string} type - 種類
     * @param {any} value - 値
     */
    const createInput = (type, value) => {
      const input = create("input");
      input.elt.type = type;
      input.value(value);
      return input;
    };
    let radioCount = 0;
    return {
      createElement: (/** @type {string} */ tag, /** @type {any} */ html) => {
        const element = create(tag);
        return html === undefined ? element : element.html(html);
      },
      createDiv: (html = "") => create("div").html(html),
      createSpan: (html = "") => create("span").html(html),
      createP: (html = "") => create("p").html(html),
      createButton: (/** @type {string} */ label) =>
        create("button").html(label),
      createA: (
        /** @type {string} */ href,
        /** @type {string} */ html,
        /** @type {string} */ target
      ) => {
        const link = create("a").html(html).attribute("href", href);
        return target ? link.attribute("target", target) : link;
      },
      createFileInput: (/** @type {(file: any) => void} */ callback) => {
        const input = createInput("file", "");
        input.elt.addEventListener("change", () => {
          for (const file of input.elt.files) callback(file);
        });
        return input;
      },
      createInput: (value = "", type = "text") => createInput(type, value),
      createSlider: (
        /** @type {number} */ min,
        /** @type {number} */ max,
        value = (min + max) / 2,
        step = 1
      ) => {
        const slider = createInput("range", min);
        slider.attribute("min", min);
        slider.attribute("max", max);
        slider.attribute("step", step);
        return slider.value(value);
      },
      createCheckbox: (label = "", checked = false) => {
        const box = create("div");
        const input = createInput("checkbox", "");
        input.elt.checked = checked;
        box.child(input);
        box.elt.append(label);
        return box;
      },
      createSelect: (/** @type {any} */ existing) =>
        existing?.elt
          ? new MockSelect(existing.elt)
          : create("select", MockSelect),
      createRadio: (/** @type {any} */ name) => {
        const radio = create("div", MockRadio);
        radio.elt.radioName =
          typeof name === "string" ? name : `radio${radioCount++}`;
        return radio;
      }
    };
  }

  /** @param {any} element - 要素 */
  // oxlint-disable-next-line class-methods-use-this -- createP5()から種類を問わず呼ぶ
  wrap(element) {
    if (element.tagName === "SELECT") return new MockSelect(element);
    return new MockElement(element);
  }

  /** 1フレームだけ描画する。 */
  frame() {
    const previous = this.calls;
    this.calls = [];
    this.p.frameCount++;
    this.p.draw?.();
    // 何も描かなかった場合は、canvasに前のフレームの描画が残る
    if (this.calls.length === 0) this.calls = previous;
  }

  /**
   * 描画ループが動いている場合だけ、指定した回数のフレームを進める。
   * @param {number} [count] - フレーム数
   * @returns {string} 最後のフレームの描画
   */
  run(count = 1) {
    for (let i = 0; i < count && this.looping; i++) this.frame();
    return this.drawing();
  }

  /**
   * 操作をした後の画面の描画を返す。描画ループが止まっている場合は、
   * 操作によって描き直されていなければ、前の描画のままになる。
   */
  settle() {
    return this.run(1);
  }

  /**
   * 最後のフレームでの描画の呼び出しを、文字列にして返す。
   * 文字列が同じなら、同じ画面を描いたとみなせる。
   */
  drawing() {
    return JSON.stringify(this.calls);
  }

  /** 最後のフレームで描いた文字列 */
  texts() {
    return this.calls
      .filter(([name]) => name === "text")
      .map(([, args]) => String(args[0]));
  }

  /**
   * 最後のフレームでの、指定した関数の引数
   * @param {string} name - 関数名
   */
  argsOf(name) {
    return this.calls.filter(([n]) => n === name).map(([, args]) => args);
  }

  /**
   * @param {string} selector - セレクター
   * @returns {any}
   */
  get(selector) {
    const element = this.document.querySelector(selector);
    if (!element) throw new Error(`要素が見つかりません: ${selector}`);
    return element;
  }

  /**
   * 要素の文字列を、前後の空白を除いて返す。
   * @param {string} selector - セレクター
   * @returns {string}
   */
  text(selector) {
    return this.get(selector).textContent.trim();
  }

  /**
   * 要素を押して離す。
   * @param {string} selector - セレクター
   */
  click(selector) {
    const element = this.get(selector);
    element.dispatchEvent(new FakeEvent("mousedown"));
    element.dispatchEvent(new FakeEvent("mouseup"));
    element.click();
  }

  /**
   * 確定せずに値を入力する。
   * @param {string} selector - セレクター
   * @param {unknown} value - 値
   */
  type(selector, value) {
    const element = this.get(selector);
    element.value = value;
    element.dispatchEvent(new FakeEvent("input"));
  }

  /**
   * 値を入力して確定する。
   * @param {string} selector - セレクター
   * @param {unknown} value - 値
   * @returns {string} 確定後の入力欄の値
   */
  fill(selector, value) {
    this.type(selector, value);
    this.get(selector).dispatchEvent(new FakeEvent("change"));
    return this.get(selector).value;
  }

  /**
   * hiddenクラス・hidden属性・display: noneのいずれでも隠れていなければtrue
   * @param {string} selector - セレクター
   */
  isVisible(selector) {
    /** @type {any} */
    let element = this.get(selector);
    while (element instanceof FakeElement && element.tagName !== "BODY") {
      const hidden =
        element.classList.contains("hidden") ||
        element.hidden ||
        element.style.display === "none";
      if (hidden) return false;
      element = element.parentNode;
    }
    return true;
  }

  /**
   * canvas上でマウスを動かす。
   * @param {number} x - canvas上のx座標
   * @param {number} y - canvas上のy座標
   */
  moveMouse(x, y) {
    const { p } = this;
    Object.assign(p, { pmouseX: p.mouseX, pmouseY: p.mouseY });
    Object.assign(p, { mouseX: x, mouseY: y });
    if (p.mouseIsPressed) p.mouseDragged?.(new FakeEvent("mousemove"));
    else p.mouseMoved?.(new FakeEvent("mousemove"));
  }

  /**
   * canvas上でマウスのボタンを押す。
   * @param {number} x - canvas上のx座標
   * @param {number} y - canvas上のy座標
   */
  pressMouse(x, y) {
    this.moveMouse(x, y);
    this.p.mouseIsPressed = true;
    this.p.mousePressed?.(
      new FakeEvent("mousedown", { target: this.p.canvas })
    );
  }

  /** マウスのボタンを離す。 */
  releaseMouse() {
    this.p.mouseIsPressed = false;
    this.p.mouseReleased?.(new FakeEvent("mouseup", { target: this.p.canvas }));
    this.p.mouseClicked?.(new FakeEvent("click", { target: this.p.canvas }));
  }

  /**
   * canvas上でドラッグし、途中のフレームも描画する。
   * 座標は、canvasの幅を1000とした位置で指定する。
   * @param {number[]} from - 開始位置
   * @param {number[]} to - 終了位置
   */
  drag([fromX, fromY], [toX, toY]) {
    const scale = this.p.width / 1000;
    this.pressMouse(fromX * scale, fromY * scale);
    this.run(1);
    for (let i = 1; i <= 5; i++) {
      this.moveMouse(
        (fromX + ((toX - fromX) * i) / 5) * scale,
        (fromY + ((toY - fromY) * i) / 5) * scale
      );
      this.run(1);
    }
    this.releaseMouse();
    this.moveMouse(0, 0);
    this.run(1);
  }

  /**
   * キーを押す。
   * @param {string} key - キーの名前
   * @param {number} [keyCode] - キーの番号
   */
  pressKey(key, keyCode = 0) {
    Object.assign(this.p, { key, keyCode });
    this.document.dispatchEvent(new FakeEvent("keydown", { key }));
    this.p.keyPressed?.(new FakeEvent("keydown", { key, keyCode }));
  }

  /**
   * 画面の大きさを変える。
   * @param {number} width - 幅
   * @param {number} height - 高さ
   */
  resize(width, height) {
    this.size = { width, height };
    Object.assign(this.p, { windowWidth: width, windowHeight: height });
    Object.assign(this.window, { innerWidth: width, innerHeight: height });
    for (const element of this.document.querySelectorAll("*")) {
      Object.assign(element, { clientWidth: width, clientHeight: height - 60 });
    }
    this.window.dispatchEvent(new FakeEvent("resize"));
    this.p.windowResized?.();
  }

  /**
   * idを指定して、読み込み済みのグラフを返す。
   * @param {string} canvasId - グラフのcanvasのid
   * @returns {Promise<any>}
   */
  // oxlint-disable-next-line class-methods-use-this -- ページの操作としてまとめる
  chart(canvasId) {
    return vi.waitFor(() => {
      const chart = MockChart.instances[canvasId];
      if (!chart) throw new Error(`グラフが作られていません: ${canvasId}`);
      return chart;
    });
  }
}

/** シミュレーションが必要に応じて定義する、p5のイベントの処理 */
const HOOKS = new Set([
  "preload",
  "setup",
  "draw",
  "windowResized",
  "mousePressed",
  "mouseReleased",
  "mouseClicked",
  "mouseMoved",
  "mouseDragged",
  "mouseWheel",
  "doubleClicked",
  "keyPressed",
  "keyReleased",
  "keyTyped",
  "touchStarted",
  "touchMoved",
  "touchEnded"
]);

/**
 * シミュレーションを開く。モジュールを読み込み直すため、毎回初期状態から始まる。
 * 使い終わったらcloseSimulation()を呼ぶ。
 * @param {string} name - シミュレーションのフォルダー名
 * @param {{
 *   file?: string,
 *   width?: number,
 *   height?: number,
 *   p5?: Record<string, any>,
 *   globals?: Record<string, any>
 * }} [options] - 開くHTML、画面の大きさ、上書きするp5とwindowのプロパティ
 * @returns {Promise<SimulationPage>}
 */
export async function openSimulation(
  name,
  { file = "index.html", width = 1280, height = 720, p5, globals } = {}
) {
  const dir = resolve(SIMULATIONS_DIR, name);
  const html = expandUiTags(readFileSync(resolve(dir, file), "utf-8"));
  const document = createDocument(html);
  const page = new SimulationPage(document, { width, height });
  Object.assign(page.window, {
    innerWidth: width,
    innerHeight: height,
    opener: null,
    document,
    matchMedia: () => ({
      matches: false,
      addEventListener: () => undefined
    }),
    alert: vi.fn(),
    open: vi.fn(),
    close: vi.fn(),
    ...globals
  });
  MockChart.instances = {};

  vi.stubGlobal("document", document);
  vi.stubGlobal("window", page.window);
  vi.stubGlobal("alert", page.window.alert);
  vi.stubGlobal("Event", FakeEvent);
  vi.stubGlobal("HTMLElement", FakeElement);
  vi.stubGlobal("HTMLInputElement", FakeInputElement);
  vi.stubGlobal("HTMLSelectElement", FakeSelectElement);

  // テストのたびに同じ値になる乱数
  let seed = 1;
  vi.spyOn(Math, "random").mockImplementation(() => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  });

  vi.resetModules();
  vi.doMock("p5", () => ({
    default: class {
      /** @param {(p: any) => void} sketch - スケッチ */
      constructor(sketch) {
        if (p5) {
          const createP5 = page.createP5.bind(page);
          page.createP5 = (values) => createP5({ ...p5, ...values });
        }
        page.start(sketch);
      }
    }
  }));
  vi.doMock("chart.js/auto", () => ({ default: MockChart }));
  vi.doMock("modern-screenshot", () => ({
    domToCanvas: vi.fn(),
    domToPng: vi.fn(async () => "data:image/png;base64,")
  }));

  const entry = html.match(/<script[^>]*src="([^"]+)"/)?.[1];
  const path = resolve(dir, file, "..", entry ?? "");
  if (!entry || !existsSync(path)) {
    throw new Error(`エントリーポイントが見つかりません: ${name}/${file}`);
  }
  await import(/* @vite-ignore */ path);
  return page;
}

/** 開いているシミュレーションの後始末をする。afterEachで呼ぶ。 */
export function closeSimulation() {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  for (const name of MODULES) vi.doUnmock(name);
  vi.resetModules();
}

/**
 * 設定パネルが、ボタンとEscapeキーで開閉することを確認する。
 * @param {SimulationPage} page - ページ
 * @param {{ open: string, modal: string, close?: string }} selectors - セレクター
 */
export function expectModalToggles(page, { open, modal, close }) {
  expect(page.isVisible(modal)).toBe(false);
  page.click(open);
  expect(page.isVisible(modal)).toBe(true);
  page.click(close ?? `${modal} .js-modal-close`);
  expect(page.isVisible(modal)).toBe(false);

  page.click(open);
  page.pressKey("Escape");
  expect(page.isVisible(modal)).toBe(false);
}

/**
 * 開始で描画が動き、一時停止で止まり、リセットで初期状態に戻ることを確認する。
 * @param {SimulationPage} page - ページ
 * @param {{
 *   start?: string,
 *   stop?: string,
 *   reset?: string,
 *   labels?: string[],
 *   frames?: number
 * }} [options] - ボタンのセレクター、開始前・再生中・停止中・リセット後のボタンの文言、
 *   動きを見るために進めるフレーム数
 */
export function expectPlayback(
  page,
  {
    start = "#playPauseButton",
    stop = start,
    reset = "#resetButton",
    labels,
    frames = 10
  } = {}
) {
  const expectLabel = (/** @type {number} */ index) => {
    if (labels) expect(page.text(start)).toBe(labels[index]);
  };
  const initial = page.settle();
  expect(page.run(frames) === initial).toBe(true);
  expectLabel(0);

  page.click(start);
  expectLabel(1);
  const playing = page.run(frames);
  expect(playing === initial).toBe(false);
  expect(page.run(frames) === playing).toBe(false);

  page.click(stop);
  expectLabel(2);
  const stopped = page.settle();
  expect(stopped === initial).toBe(false);
  expect(page.run(frames) === stopped).toBe(true);

  page.click(reset);
  expectLabel(3);
  expect(page.run(2) === initial).toBe(true);
}

/**
 * 操作の前後で描画が変わることを確認する。
 * @param {SimulationPage} page - ページ
 * @param {() => unknown} operate - 操作
 */
export function expectDrawingToChange(page, operate) {
  const before = page.settle();
  operate();
  expect(page.settle() === before).toBe(false);
}

/**
 * 画面の大きさを変えるとcanvasの大きさが変わり、描画が続くことを確認する。
 * @param {SimulationPage} page - ページ
 */
export function expectResizable(page) {
  const { width, height } = page.p;
  page.resize(500, 700);
  expect([page.p.width, page.p.height]).not.toEqual([width, height]);
  expect(page.p.width).toBeLessThanOrEqual(500);
  page.settle();
  expect(page.calls.length).toBeGreaterThan(0);
}
