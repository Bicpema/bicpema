import { existsSync, readFileSync, readdirSync } from "node:fs";
import { resolve } from "node:path";

const SIMULATIONS_DIR = resolve(
  import.meta.dirname,
  "../../../vite/simulations"
);

/** `async setup` で素材を読み込むシミュレーションのフォルダー名 */
export const ASYNC_SETUP_SIMULATIONS = readdirSync(SIMULATIONS_DIR).filter(
  (name) => {
    const entry = resolve(SIMULATIONS_DIR, name, "ts/index.ts");
    return (
      existsSync(entry) &&
      readFileSync(entry, "utf-8").includes("p.setup = async")
    );
  }
);

/**
 * 外部から読み込む素材のURLかどうかを判定する。
 * @param {URL} url - リクエストのURL
 */
export function isExternal(url) {
  return url.protocol.startsWith("http") && url.hostname !== "localhost";
}
