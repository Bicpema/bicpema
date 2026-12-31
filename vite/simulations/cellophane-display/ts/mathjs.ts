/**
 * このシミュレーションで使うmathjsの関数。
 * mathjs全体を読み込むとチャンクが大きくなるため、使う関数の依存だけを指定して生成する。
 * 関数を追加する場合は、対応する`〜Dependencies`も追加する。
 * @see https://mathjs.org/docs/custom_bundling.html
 */
import {
  absDependencies,
  complexDependencies,
  create,
  expDependencies,
  multiplyDependencies,
  sumDependencies
} from "mathjs";

export const math = create({
  absDependencies,
  complexDependencies,
  expDependencies,
  multiplyDependencies,
  sumDependencies
});
