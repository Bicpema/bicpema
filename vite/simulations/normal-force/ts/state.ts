// state.js はシミュレーションの共有可変状態を管理するファイルです。

import type p5 from "p5";
import type { Material } from "./class.js";
import { GRAVITY_ACCELERATION } from "@bicpema/lib/physics/constants.js";

/** ナビゲーションバーの高さ(px) */
export const NAV_HEIGHT = 60;
/**
 * pixelDensityの上限値。高DPI環境での過大な描画負荷を避けるために設定する。
 * 詳細はdocs/docs/simulation/index.mdの「パフォーマンス方針」を参照。
 */
export const MAX_PIXEL_DENSITY = 2;
/** 操作パネルの高さ = windowHeight / この値 */
export const CONTROL_PANEL_HEIGHT_DIVISOR = 10;
/** 操作パネルを何等分してボタンを配置するか */
export const BUTTON_COLUMN_DIVISOR = 8;
/** 坂の角度の初期値[°] */
export const DEFAULT_SLOPE_ANGLE = 20;
export const SLOPE_ANGLE_MIN = 0;
export const SLOPE_ANGLE_MAX = 89.9;
export const INPUT_STEP = 0.1;
/** 質量の初期値[kg] */
export const DEFAULT_WEIGHT = 15;
export const WEIGHT_MIN = 0;
export const WEIGHT_MAX = 20;
/** 重力加速度の初期値[m/s^2] */
export const DEFAULT_GRAVITY = GRAVITY_ACCELERATION;
export const GRAVITY_MIN = 0;
export const GRAVITY_MAX = 20;

/** シミュレーションの共有状態 */
export const state = {
  /** 操作パネルの背景div（p.select()で取得するまではnull） */
  backgroundDiv: null as p5.Element | null,
  /** 開始ボタン（p.select()で取得するまではnull） */
  startButton: null as p5.Element | null,
  /** 一時停止ボタン（p.select()で取得するまではnull） */
  stopButton: null as p5.Element | null,
  /** リセットボタン（p.select()で取得するまではnull） */
  resetButton: null as p5.Element | null,
  /** 坂の角度入力のラベル（p.select()で取得するまではnull） */
  slopeAngleButtonLabel: null as p5.Element | null,
  /** 坂の角度入力（p.select()で取得するまではnull） */
  slopeAngleButton: null as p5.Element | null,
  /** 質量入力のラベル（p.select()で取得するまではnull） */
  weightButtonLabel: null as p5.Element | null,
  /** 質量入力（p.select()で取得するまではnull） */
  weightButton: null as p5.Element | null,
  /** 重力加速度入力のラベル（p.select()で取得するまではnull） */
  gravityButtonLabel: null as p5.Element | null,
  /** 重力加速度入力（p.select()で取得するまではnull） */
  gravityButton: null as p5.Element | null,
  /** 表示パターン切り替えボタン1（p.select()で取得するまではnull） */
  sortButton1: null as p5.Element | null,
  /** 表示パターン切り替えボタン2（p.select()で取得するまではnull） */
  sortButton2: null as p5.Element | null,
  /** 表示パターン切り替えボタン3（p.select()で取得するまではnull） */
  sortButton3: null as p5.Element | null,
  /** 計算に使う坂の角度[°]（検証済みの値） */
  slopeAngle: DEFAULT_SLOPE_ANGLE,
  /** 計算に使う質量[kg]（検証済みの値） */
  weight: DEFAULT_WEIGHT,
  /** 計算に使う重力加速度[m/s^2]（検証済みの値） */
  gravity: DEFAULT_GRAVITY,
  /** 経過フレーム数（累積カウンタ） */
  count: 0,
  /** 坂の幅（px） */
  slopeWidth: 0,
  /** 地面のy座標（px） */
  groundHeight: 0,
  /** 物体の幅（px） */
  materialWidth: 0,
  /** 物体の高さ（px） */
  materialHeight: 0,
  /** 坂の基準点のx座標（px） */
  referencePoint: 0,
  /** レイアウトの最小単位（px） */
  minimumUnit: 0,
  /** シミュレーションが再生中かどうか */
  clickedCount: false,
  /** リセット直後かどうか */
  resetCount: true,
  /** 坂を滑る物体（init()で生成するまでnull） */
  material: null as Material | null
};
