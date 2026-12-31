// oxlint-disable max-classes-per-file -- 要素とイベントのモックは、互いに参照するため1つのファイルにまとめる
/**
 * 単体テストで使う最小限のDOM。シミュレーションのindex.htmlを読み込み、
 * ボタンや入力欄の操作を再現するために必要な機能だけを持つ。
 * レイアウトとスタイルの計算はしないため、表示の確認はE2Eテストで行う。
 */

const VOID_TAGS = new Set(["br", "hr", "img", "input", "link", "meta"]);
const RAW_TEXT_TAGS = new Set(["script", "style"]);
/** @type {Record<string, string>} */
const ENTITIES = {
  "&amp;": "&",
  "&lt;": "<",
  "&gt;": ">",
  "&quot;": '"',
  "&times;": "×",
  "&nbsp;": "\u00a0"
};

/** @param {string} text - HTMLの文字列 */
function decode(text) {
  return text.replace(/&\w+;/g, (entity) => ENTITIES[entity] ?? entity);
}

/** テキストのノード */
class FakeText {
  /** @param {string} text - 文字列 */
  constructor(text) {
    this.textContent = text;
    /** @type {any} */
    this.parentNode = null;
  }
}

/** DOMのイベント */
export class FakeEvent {
  /**
   * @param {string} type - イベント名
   * @param {Record<string, any>} [init] - 追加するプロパティ
   */
  constructor(type, init = {}) {
    this.type = type;
    /** @type {any} */
    this.target = null;
    this.defaultPrevented = false;
    this.stopped = false;
    Object.assign(this, init);
  }

  preventDefault() {
    this.defaultPrevented = true;
  }

  stopPropagation() {
    this.stopped = true;
  }
}

/** イベントの登録と発火 */
class FakeEventTarget {
  /** @type {Map<string, Set<Function>>} */
  listeners = new Map();

  /**
   * @param {string} type - イベント名
   * @param {Function} listener - 処理
   */
  addEventListener(type, listener) {
    const listeners = this.listeners.get(type) ?? new Set();
    this.listeners.set(type, listeners.add(listener));
  }

  /**
   * @param {string} type - イベント名
   * @param {Function} listener - 処理
   */
  removeEventListener(type, listener) {
    this.listeners.get(type)?.delete(listener);
  }

  /** @param {any} event - 発火するイベント */
  dispatchEvent(event) {
    event.target ??= this;
    event.currentTarget = this;
    /** @type {any} */
    const self = this;
    self[`on${event.type}`]?.(event);
    for (const listener of [...(this.listeners.get(event.type) ?? [])]) {
      listener.call(this, event);
    }
    if (!event.stopped) self.parentNode?.dispatchEvent(event);
    return !event.defaultPrevented;
  }
}

/** DOMの要素 */
export class FakeElement extends FakeEventTarget {
  /**
   * @param {string} tag - タグ名
   * @param {FakeDocument} ownerDocument - 所属するdocument
   */
  constructor(tag, ownerDocument) {
    super();
    this.tagName = tag.toUpperCase();
    this.ownerDocument = ownerDocument;
    /** @type {Map<string, string>} */
    this.attributes = new Map();
    /** @type {any[]} */
    this.childNodes = [];
    /** @type {any} */
    this.parentNode = null;
    /** @type {any} */
    this.style = {
      /** @type {(name: string, value: string) => void} */
      setProperty(name, value) {
        Reflect.set(this, name, value);
      }
    };
    /** @type {any} */
    this.dataset = {};
    this.clientWidth = 1000;
    this.clientHeight = 600;
    this.offsetWidth = 1000;
    this.offsetHeight = 60;
    this.offsetLeft = 0;
    this.offsetTop = 0;
    /** @type {string | undefined} */
    this.ownValue = undefined;
    /** @type {boolean | undefined} */
    this.ownChecked = undefined;
    /** @type {boolean | undefined} */
    this.ownSelected = undefined;
  }

  get children() {
    return this.childNodes.filter((node) => node instanceof FakeElement);
  }

  get firstChild() {
    return this.childNodes[0] ?? null;
  }

  get lastChild() {
    return this.childNodes.at(-1) ?? null;
  }

  get firstElementChild() {
    return this.children[0] ?? null;
  }

  /** @returns {any} */
  get lastElementChild() {
    return this.children.at(-1) ?? null;
  }

  get childElementCount() {
    return this.children.length;
  }

  /** @returns {any} */
  get parentElement() {
    return this.parentNode instanceof FakeElement ? this.parentNode : null;
  }

  get isConnected() {
    /** @type {any} */
    let node = this;
    while (node.parentNode) node = node.parentNode;
    return node === this.ownerDocument;
  }

  get id() {
    return this.getAttribute("id") ?? "";
  }

  set id(value) {
    this.setAttribute("id", value);
  }

  get className() {
    return this.getAttribute("class") ?? "";
  }

  set className(value) {
    this.setAttribute("class", value);
  }

  get classList() {
    const names = () => new Set(this.className.split(/\s+/).filter(Boolean));
    /** @param {Set<string>} set - クラス名 */
    const save = (set) => {
      this.className = [...set].join(" ");
    };
    return {
      contains: (/** @type {string} */ name) => names().has(name),
      add: (/** @type {string[]} */ ...added) =>
        save(new Set([...names(), ...added])),
      remove: (/** @type {string[]} */ ...removed) =>
        save(new Set([...names()].filter((name) => !removed.includes(name)))),
      toggle: (/** @type {string} */ name, force = !names().has(name)) => {
        const set = names();
        if (force) set.add(name);
        else set.delete(name);
        save(set);
        return force;
      }
    };
  }

  /** @param {string} name - 属性名 */
  getAttribute(name) {
    return this.attributes.get(name) ?? null;
  }

  /** @param {string} name - 属性名 */
  hasAttribute(name) {
    return this.attributes.has(name);
  }

  /**
   * @param {string} name - 属性名
   * @param {unknown} value - 値
   */
  setAttribute(name, value) {
    this.attributes.set(name, String(value));
    if (name.startsWith("data-")) {
      const key = name
        .slice(5)
        .replace(/-(\w)/g, (_match, letter) => letter.toUpperCase());
      this.dataset[key] = String(value);
    }
  }

  /** @param {string} name - 属性名 */
  removeAttribute(name) {
    this.attributes.delete(name);
  }

  get textContent() {
    return this.childNodes.map((node) => node.textContent).join("");
  }

  set textContent(value) {
    this.replaceChildren(String(value));
  }

  get innerText() {
    return this.textContent;
  }

  set innerText(value) {
    this.textContent = value;
  }

  get innerHTML() {
    return this.childNodes
      .map((node) =>
        node instanceof FakeElement ? node.outerHTML : node.textContent
      )
      .join("");
  }

  set innerHTML(html) {
    this.replaceChildren();
    parseInto(this, String(html));
  }

  /** @returns {string} */
  get outerHTML() {
    const tag = this.tagName.toLowerCase();
    const attributes = [...this.attributes]
      .map(([name, value]) => ` ${name}="${value}"`)
      .join("");
    return `<${tag}${attributes}>${this.innerHTML}</${tag}>`;
  }

  get type() {
    return this.getAttribute("type") ?? "";
  }

  set type(value) {
    this.setAttribute("type", value);
  }

  get name() {
    return this.getAttribute("name") ?? "";
  }

  set name(value) {
    this.setAttribute("name", value);
  }

  get min() {
    return this.getAttribute("min") ?? "";
  }

  set min(value) {
    this.setAttribute("min", value);
  }

  get max() {
    return this.getAttribute("max") ?? "";
  }

  set max(value) {
    this.setAttribute("max", value);
  }

  get disabled() {
    return this.hasAttribute("disabled");
  }

  set disabled(value) {
    this.toggleAttribute("disabled", value);
  }

  get hidden() {
    return this.hasAttribute("hidden");
  }

  set hidden(value) {
    this.toggleAttribute("hidden", value);
  }

  /**
   * @param {string} name - 属性名
   * @param {boolean} [force] - trueなら付け、falseなら外す
   */
  toggleAttribute(name, force = !this.hasAttribute(name)) {
    if (force) this.setAttribute(name, "");
    else this.removeAttribute(name);
    return force;
  }

  get checked() {
    return this.ownChecked ?? this.hasAttribute("checked");
  }

  set checked(value) {
    if (value && this.type === "radio") {
      for (const radio of this.ownerDocument.querySelectorAll(
        `input[name="${this.name}"]`
      )) {
        radio.ownChecked = false;
      }
    }
    this.ownChecked = value;
  }

  /** @returns {any[]} select要素の選択肢 */
  get options() {
    return this.querySelectorAll("option");
  }

  get selectedIndex() {
    const { options } = this;
    const index = options.findLastIndex((option) => option.selected);
    return index === -1 && options.length > 0 ? 0 : index;
  }

  set selectedIndex(index) {
    this.options.forEach((option, i) => {
      option.ownSelected = i === index;
    });
  }

  get selected() {
    return this.ownSelected ?? this.hasAttribute("selected");
  }

  set selected(value) {
    const select = this.closest("select");
    if (value && select) select.selectedIndex = -1;
    this.ownSelected = value;
  }

  /** @returns {string} */
  get value() {
    if (this.tagName === "SELECT") {
      return this.options[this.selectedIndex]?.value ?? "";
    }
    if (this.tagName === "OPTION") {
      return this.getAttribute("value") ?? this.textContent.trim();
    }
    return this.ownValue ?? this.getAttribute("value") ?? "";
  }

  set value(value) {
    const text = String(value);
    if (this.tagName === "SELECT") {
      this.selectedIndex = this.options.findIndex(
        (option) => option.value === text
      );
      return;
    }
    if (this.tagName === "OPTION") {
      this.setAttribute("value", text);
      return;
    }
    if (this.type === "number") {
      // ブラウザーと同じく、数値でない値は空になる
      this.ownValue = Number.isFinite(Number(text)) ? text.trim() : "";
    } else if (this.type === "range") {
      const number = Number(text) || 0;
      const min = Number(this.min || 0);
      const max = Number(this.max || 100);
      this.ownValue = String(Math.min(max, Math.max(min, number)));
    } else {
      this.ownValue = text;
    }
  }

  /** @param {any[]} nodes - 追加するノードまたは文字列 */
  append(...nodes) {
    for (const node of nodes) {
      if (typeof node === "string") {
        const text = new FakeText(node);
        text.parentNode = this;
        this.childNodes.push(text);
      } else {
        node.parentNode?.removeChild(node);
        node.parentNode = this;
        this.childNodes.push(node);
      }
    }
  }

  /** @param {any} node - 追加するノード */
  appendChild(node) {
    this.append(node);
    return node;
  }

  /**
   * @param {any} node - 追加するノード
   * @param {any} reference - このノードの前に追加する
   */
  insertBefore(node, reference) {
    this.append(node);
    this.childNodes.pop();
    const index = reference ? this.childNodes.indexOf(reference) : -1;
    this.childNodes.splice(
      index === -1 ? this.childNodes.length : index,
      0,
      node
    );
    return node;
  }

  /** @param {any} node - 取り除くノード */
  removeChild(node) {
    this.childNodes = this.childNodes.filter((child) => child !== node);
    node.parentNode = null;
    return node;
  }

  /** @param {any[]} nodes - 新しい子ノード */
  replaceChildren(...nodes) {
    for (const child of this.childNodes) child.parentNode = null;
    this.childNodes = [];
    this.append(...nodes);
  }

  remove() {
    this.parentNode?.removeChild(this);
  }

  /** @param {string} selector - セレクター */
  matches(selector) {
    return parseSelector(selector).some((steps) => matchesSteps(this, steps));
  }

  /**
   * @param {string} selector - セレクター
   * @returns {any}
   */
  closest(selector) {
    if (this.matches(selector)) return this;
    return this.parentElement?.closest(selector) ?? null;
  }

  /**
   * @param {string} selector - セレクター
   * @returns {any[]}
   */
  querySelectorAll(selector) {
    const steps = parseSelector(selector);
    /** @type {any[]} */
    const found = [];
    /** @param {FakeElement} element - 探す範囲 */
    const visit = (element) => {
      for (const child of element.children) {
        if (steps.some((s) => matchesSteps(child, s))) found.push(child);
        visit(child);
      }
    };
    visit(this);
    return found;
  }

  /**
   * @param {string} selector - セレクター
   * @returns {any}
   */
  querySelector(selector) {
    return this.querySelectorAll(selector)[0] ?? null;
  }

  click() {
    if (this.disabled) return;
    if (this.type === "radio") this.checked = true;
    if (this.type === "checkbox") this.checked = !this.checked;
    this.dispatchEvent(new FakeEvent("click"));
    if (this.type === "radio" || this.type === "checkbox") {
      this.dispatchEvent(new FakeEvent("input"));
      this.dispatchEvent(new FakeEvent("change"));
    }
  }

  getBoundingClientRect() {
    const { clientWidth: width, clientHeight: height } = this;
    return {
      x: 0,
      y: 0,
      left: 0,
      top: 0,
      right: width,
      bottom: height,
      width,
      height
    };
  }
}

/** ページ全体 */
export class FakeDocument extends FakeElement {
  constructor() {
    super("#document", /** @type {any} */ (null));
    this.ownerDocument = this;
    this.title = "";
    this.fonts = Object.assign(new FakeEventTarget(), { status: "loaded" });
    this.append(this.createElement("html"));
    this.documentElement.append(this.createElement("body"));
  }

  get documentElement() {
    return this.children[0];
  }

  get body() {
    return this.querySelector("body");
  }

  /** @param {string} tag - タグ名 */
  createElement(tag) {
    const Class = /** @type {any} */ ({
      input: FakeInputElement,
      select: FakeSelectElement
    })[tag.toLowerCase()];
    return new (Class ?? FakeElement)(tag, this);
  }

  /** @param {string} id - 要素のid */
  getElementById(id) {
    /**
     * @param {FakeElement} element - 探す範囲
     * @returns {any}
     */
    const find = (element) => {
      for (const child of element.children) {
        const found = child.id === id ? child : find(child);
        if (found) return found;
      }
      return null;
    };
    return find(this);
  }
}

/** 入力欄（libがinstanceofで判定する） */
export class FakeInputElement extends FakeElement {}
/** 選択欄 */
export class FakeSelectElement extends FakeElement {
  /**
   * @override
   * @param {number} [index] - 取り除く選択肢の番号。省略すると選択欄を取り除く
   */
  remove(index) {
    if (index === undefined) super.remove();
    else this.options[index]?.remove();
  }
}

/**
 * HTMLを解釈して、要素の子に加える。閉じタグの省略には対応しない。
 * @param {FakeElement} parent - 追加先の要素
 * @param {string} source - HTML
 */
function parseInto(parent, source) {
  /** @type {any} */
  let current = parent;
  // コメントとDOCTYPEは、どのグループにも入らない一致として読み飛ばす
  const pattern =
    /<!--[\s\S]*?-->|<![^>]*>|<\/([\w-]+)\s*>|<([\w-]+)((?:\s+[\w:@-]+(?:\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>"']+))?)*)\s*(\/?)>/g;
  let position = 0;
  for (let match = pattern.exec(source); match; match = pattern.exec(source)) {
    const text = source.slice(position, match.index);
    if (text) current.append(decode(text));
    position = pattern.lastIndex;
    const [, closeTag, openTag, attributes, selfClosing] = match;
    if (closeTag) {
      current = current.parentNode ?? current;
    } else if (openTag) {
      const tag = openTag.toLowerCase();
      const element = parent.ownerDocument.createElement(tag);
      for (const [, name, double, single, bare] of attributes.matchAll(
        /([\w:@-]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>"']+)))?/g
      )) {
        element.setAttribute(name, decode(double ?? single ?? bare ?? ""));
      }
      current.append(element);
      if (RAW_TEXT_TAGS.has(tag)) {
        const end = source.indexOf(`</${tag}`, position);
        position = source.indexOf(">", end) + 1;
        pattern.lastIndex = position;
      } else if (!VOID_TAGS.has(tag) && !selfClosing) {
        current = element;
      }
    }
  }
  if (source.length > position) current.append(decode(source.slice(position)));
}

/**
 * @typedef {{ combinator: string, test: (element: FakeElement) => boolean }} Step
 */

/** @type {Map<string, Step[][]>} */
const selectorCache = new Map();

/**
 * セレクターを、右端から順に判定する条件の並びに変換する。
 * タグ・id・クラス・属性・:checked・:not()と、子孫・子の結合子に対応する。
 * @param {string} selector - セレクター
 * @returns {Step[][]}
 */
function parseSelector(selector) {
  const cached = selectorCache.get(selector);
  if (cached) return cached;
  const parsed = selector.split(",").map((part) => {
    /** @type {Step[]} */
    const steps = [];
    let combinator = "";
    for (const token of part.trim().match(/>|(?:\[[^\]]*\]|[^\s>[])+/g) ?? []) {
      if (token === ">") {
        combinator = ">";
      } else {
        steps.unshift({ combinator, test: parseCompound(token) });
        combinator = " ";
      }
    }
    return steps;
  });
  selectorCache.set(selector, parsed);
  return parsed;
}

/**
 * @param {string} compound - 結合子を含まないセレクター
 * @returns {(element: FakeElement) => boolean}
 */
function parseCompound(compound) {
  /** @type {((element: FakeElement) => boolean)[]} */
  const tests = [];
  const rest = compound.replace(
    /:not\(([^)]*)\)|:checked|\[([\w-]+)(?:="?([^"\]]*)"?)?\]|([#.]?)([\w-]+)|\*/g,
    (_token, not, attribute, value, prefix, name) => {
      if (not) {
        tests.push((element) => !element.matches(not));
      } else if (attribute) {
        tests.push((element) =>
          value === undefined
            ? element.hasAttribute(attribute)
            : element.getAttribute(attribute) === value
        );
      } else if (prefix === "#") {
        tests.push((element) => element.id === name);
      } else if (prefix === ".") {
        tests.push((element) => element.classList.contains(name));
      } else if (name) {
        tests.push((element) => element.tagName === name.toUpperCase());
      } else if (_token === ":checked") {
        tests.push((element) => element.checked);
      }
      return "";
    }
  );
  if (rest) throw new Error(`対応していないセレクターです: ${compound}`);
  return (element) => tests.every((test) => test(element));
}

/**
 * @param {FakeElement} element - 判定する要素
 * @param {Step[]} steps - 右端から順に並べた条件
 * @returns {boolean}
 */
function matchesSteps(element, [step, ...rest]) {
  if (!step.test(element)) return false;
  if (rest.length === 0) return true;
  let ancestor = element.parentElement;
  // 結合子は、右側の条件に記録している
  if (step.combinator === ">") {
    return ancestor !== null && matchesSteps(ancestor, rest);
  }
  while (ancestor) {
    if (matchesSteps(ancestor, rest)) return true;
    ancestor = ancestor.parentElement;
  }
  return false;
}

/**
 * HTMLからページを作る。
 * @param {string} html - ページ全体のHTML
 * @returns {FakeDocument}
 */
export function createDocument(html) {
  const document = new FakeDocument();
  document.title = html.match(/<title>([^<]*)<\/title>/)?.[1].trim() ?? "";
  const body = html.match(/<body[^>]*>([\s\S]*)<\/body>/)?.[1] ?? html;
  document.body.innerHTML = body;
  return document;
}
