import { resolve } from "node:path";
import { getSimulationArticleDirs } from "../../scripts/_lib/checkArticleSimulationLinks.js";

const TOP_PAGE_PATH = "/";
const POSTS_DIR = resolve(import.meta.dirname, "..", "..", "content", "post");

/**
 * シミュレーションのindex.htmlのパスから、ナビバーの戻るボタンの遷移先を決める。
 * シミュレーションへリンクしている解説ページ（content/post/<記事>/index.md）があればその記事、
 * なければトップページを返す。
 * @param {string | undefined} filename index.htmlの絶対パス
 * @param {string} [postsDir] 記事のディレクトリ（テスト用）
 * @returns {string}
 */
export function resolveNavBackHref(filename, postsDir = POSTS_DIR) {
  const slug = filename
    ?.replaceAll("\\", "/")
    .match(/\/simulations\/([^/]+)\/index\.html$/)?.[1];
  const articleDir = slug && getSimulationArticleDirs(postsDir).get(slug);
  return articleDir ? encodeURI(`/post/${articleDir}/`) : TOP_PAGE_PATH;
}
