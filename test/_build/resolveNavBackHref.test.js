import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";
import { describe, it, expect } from "vitest";
import { resolveNavBackHref } from "../../vite/_build/resolveNavBackHref.js";

const postsDir = resolve(
  dirname(fileURLToPath(import.meta.url)),
  "..",
  "scripts",
  "fixtures",
  "posts"
);

describe("resolveNavBackHref", () => {
  it("シミュレーションへリンクしている記事のURLを返す", () => {
    expect(
      resolveNavBackHref("/repo/vite/simulations/sim-a/index.html", postsDir)
    ).toBe(encodeURI("/post/記事あ/"));
  });

  it("Windowsのパス区切りでも記事のURLを返す", () => {
    expect(
      resolveNavBackHref(
        "C:\\repo\\vite\\simulations\\sim-b\\index.html",
        postsDir
      )
    ).toBe(encodeURI("/post/記事い/"));
  });

  it("対応する記事がない場合・シミュレーション以外のページはトップページを返す", () => {
    expect(
      resolveNavBackHref("/repo/vite/simulations/sim-c/index.html", postsDir)
    ).toBe("/");
    expect(resolveNavBackHref("/repo/vite/index.html", postsDir)).toBe("/");
    expect(resolveNavBackHref(undefined, postsDir)).toBe("/");
  });
});
