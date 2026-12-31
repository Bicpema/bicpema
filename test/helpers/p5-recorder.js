/**
 * p5インスタンスの代わりに、描画の呼び出しを記録するモック。
 * 数値計算の関数はp5と同じ結果を返し、定数は名前の文字列にする。
 */

/** @type {Record<string, any>} */
const MATH = {
  PI: Math.PI,
  TWO_PI: Math.PI * 2,
  HALF_PI: Math.PI / 2,
  abs: Math.abs,
  min: (/** @type {any[]} */ ...v) => Math.min(...v.flat()),
  max: (/** @type {any[]} */ ...v) => Math.max(...v.flat()),
  sqrt: Math.sqrt,
  sin: Math.sin,
  cos: Math.cos,
  tan: Math.tan,
  float: Number,
  radians: (/** @type {number} */ deg) => (deg * Math.PI) / 180,
  dist: (
    /** @type {number} */ x1,
    /** @type {number} */ y1,
    /** @type {number} */ x2,
    /** @type {number} */ y2
  ) => Math.hypot(x2 - x1, y2 - y1),
  nf: (
    /** @type {number} */ value,
    /** @type {number} */ _left,
    /** @type {number} */ right = 0
  ) => Number(value).toFixed(right),
  constrain: (
    /** @type {number} */ v,
    /** @type {number} */ lo,
    /** @type {number} */ hi
  ) => Math.max(lo, Math.min(hi, v)),
  lerp: (
    /** @type {number} */ a,
    /** @type {number} */ b,
    /** @type {number} */ t
  ) => a + (b - a) * t,
  map: (
    /** @type {number} */ v,
    /** @type {number} */ a,
    /** @type {number} */ b,
    /** @type {number} */ c,
    /** @type {number} */ d,
    /** @type {boolean} */ clamp = false
  ) => {
    const out = c + ((v - a) / (b - a)) * (d - c);
    return clamp
      ? Math.max(Math.min(c, d), Math.min(Math.max(c, d), out))
      : out;
  }
};

/**
 * @param {Record<string, any>} [values] - 上書きするプロパティ（width、mouseXなど）
 * @returns {any} 呼び出しを `calls` に記録するp5のモック
 */
export function recorderP5(values = {}) {
  /** @type {[string, any[]][]} */
  const calls = [];
  /** @type {Record<string, any>} */
  const target = {
    width: 1000,
    height: 562,
    mouseX: 0,
    mouseY: 0,
    drawingContext: { setLineDash: () => undefined },
    color: (/** @type {any[]} */ ...args) => args,
    createGraphics: () => recorderP5(),
    textWidth: (/** @type {string} */ text) => text.length * 10,
    ...MATH,
    ...values,
    calls,
    /** 指定した関数の呼び出しごとの引数 */
    argsOf: (/** @type {string} */ name) =>
      calls.filter(([n]) => n === name).map(([, args]) => args),
    /** 描画した文字列 */
    texts: () =>
      calls.filter(([n]) => n === "text").map(([, args]) => String(args[0]))
  };
  return new Proxy(target, {
    get: (object, key) => {
      const name = String(key);
      if (name in object) return object[name];
      // 大文字の名前はp5の定数（CENTERなど）
      if (/^[A-Z_]+$/.test(name)) return name;
      return (/** @type {any[]} */ ...args) => {
        calls.push([name, args]);
      };
    }
  });
}

/**
 * p5.Elementの代わりに、値を保持するモック。
 * @param {any} [initial] - 初期値
 * @returns {any}
 */
export function element(initial = "") {
  let current = initial;
  let content = "";
  const classes = new Set();
  return {
    value: (/** @type {any} */ next) => {
      if (next === undefined) return current;
      current = next;
      return undefined;
    },
    html: (/** @type {string | undefined} */ next) => {
      if (next !== undefined) content = next;
      return content;
    },
    attribute: () => undefined,
    addClass: (/** @type {string} */ name) => classes.add(name),
    removeClass: (/** @type {string} */ name) => classes.delete(name),
    hasClass: (/** @type {string} */ name) => classes.has(name)
  };
}
