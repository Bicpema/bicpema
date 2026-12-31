// state.jsは画像・UI要素・描画サイズの状態管理専用のファイルです。

import type p5 from "p5";
import type { computeLayout } from "./layout.js";

/**
 * p.createSelect()が返すp5.Elementは、実際にはoption()メソッドを
 * 持つが、`@types/p5`の型定義には含まれていないため、ここで補って扱う。
 */
export type SelectElement = p5.Element & {
  /**
   * セレクトボックスに選択肢を追加する。
   * @param value - 選択肢の値
   * @param label - 選択肢の表示名（省略時は値を表示）
   * @returns 戻り値（本シミュレーションでは使用しない）
   */
  option(value: string, label?: string): unknown;
};

/**
 * p.createSlider()が返すp5.Elementの value() は `@types/p5` 上
 * `string | number` だが、スライダーの値は実際には常に number である。
 * 算術演算で使用するため、value() の戻り値を number に絞り込んで扱う。
 */
export type SliderElement = Omit<p5.Element, "value"> & {
  /**
   * スライダーの現在値を取得する。
   * @returns スライダーの値
   */
  value(): number;
};

type State = {
  /** キャンバスの大きさに応じた寸法 */
  layout: ReturnType<typeof computeLayout>;
  headImg: p5.Image | null;
  convexLensImg: p5.Image | null;
  concaveLensImg: p5.Image | null;
  candleImg: p5.Image | null;
  fImg: p5.Image | null;
  ledImg: p5.Image | null;
  /** 物体の位置のスライダー */
  objectXSlider: SliderElement;
  /** スクリーンの位置のスライダー */
  screenXSlider: SliderElement;
  /** 焦点距離のスライダー */
  focusLengthSlider: SliderElement;
  /** レンズの種類のセレクトボックス */
  lensSelect: SelectElement;
  /** 物体の種類のセレクトボックス */
  objectSelect: SelectElement;
  /** レンズの幅 */
  lensWidth: number;
  /** レンズの高さ */
  lensHeight: number;
  /** スクリーンの幅 */
  screenWidth: number;
  /** スクリーンの高さ */
  screenHeight: number;
  /** 物体の先端のy座標 */
  objectY: number;
  /** スクリーンに映る像の描画先 */
  pg: p5.Graphics;
};

// 画像以外の値は、setup()内のbuttonCreation()とinitSettings()で設定する
export const state = {
  headImg: null,
  convexLensImg: null,
  concaveLensImg: null,
  candleImg: null,
  fImg: null,
  ledImg: null
} as State;
