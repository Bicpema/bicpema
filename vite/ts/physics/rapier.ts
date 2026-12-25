// rapier.ts は物理エンジン rapier の読み込みを共通化するファイルです。
// WASMを埋め込んだ -compat 版を、必要になったタイミングで動的importする。

import { createLazyImporter } from "../bicpema-lazy-import.js";

/**
 * rapier2d（2D物理エンジン）を初期化して返す。複数回呼んでも初期化は一度だけ行われる。
 * @returns 初期化済みのrapier2dモジュール
 */
export const loadRapier2D = createLazyImporter(async () => {
  const { default: RAPIER } = await import("@dimforge/rapier2d-compat");
  await RAPIER.init();
  return RAPIER;
});

/**
 * rapier3d（3D物理エンジン）を初期化して返す。複数回呼んでも初期化は一度だけ行われる。
 * @returns 初期化済みのrapier3dモジュール
 */
export const loadRapier3D = createLazyImporter(async () => {
  const { default: RAPIER } = await import("@dimforge/rapier3d-compat");
  await RAPIER.init();
  return RAPIER;
});
