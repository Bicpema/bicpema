import { resolve } from "node:path";
import { globSync } from "tinyglobby";
import { configDefaults, defineConfig } from "vitest/config";
import tailwindcss from "@tailwindcss/vite";
import { getHtmlInputsRecursively } from "./vite/_build/getHtmlInputsRecursively.js";
import { uiTagsPlugin } from "@bicpema/lib/vite-plugin";
import { resolveNavBackHref } from "./vite/_build/resolveNavBackHref.js";
import { skipP5TranslationFetchPlugin } from "./vite/_build/skipP5TranslationFetch.js";

const root = resolve(import.meta.dirname, "vite");
const outDir = resolve(import.meta.dirname, "static/vite");

export default defineConfig({
  root,
  base: "/vite",
  define: {
    // p5.jsが公式のminified版で使う定数。引数の検査などのエラー表示機能を除き、
    // 描画のたびに検査が実行されるのを防ぐ
    IS_MINIFIED: "true"
  },
  resolve: {
    // @bicpema/libをローカルのソースに差し替えた場合に、lib側のnode_modulesが
    // 別モジュールとして解決され、chart.jsが二重にバンドルされるのを防ぐ
    dedupe: ["chart.js"]
  },
  build: {
    outDir,
    emptyOutDir: true,
    rolldownOptions: {
      input: getHtmlInputsRecursively(root)
    },
    chunkSizeWarningLimit: 1500,
    // バンドルしたサードパーティライブラリのライセンス一覧を出力する。
    // 既定の出力先（.vite/license.md）はFirebase Hostingのignore対象（**/.*）となるため変更する。
    license: { fileName: "third-party-licenses.md" }
  },
  test: {
    // Viteのrootはvite/のため、Vitestの基準ディレクトリはリポジトリ直下に戻す
    root: import.meta.dirname,
    include: ["test/**/*.{test,spec}.{js,mjs}"],
    // test/e2e/ はPlaywrightのテストのため、Vitestの対象から除外する
    exclude: [...configDefaults.exclude, "test/e2e/**"],
    // 高速化のためテストファイル間でモジュールを共有する。
    // 共有状態（各シミュレーションのstateなど）はbeforeEachで初期化する
    isolate: false,
    coverage: {
      // includeを指定し、テストから読み込まれないファイルも未実行として集計する
      include: ["vite/**/*.{ts,js}"],
      // 型定義ファイルは実行されるコードを持たないため除外する
      exclude: ["vite/**/*.d.ts"]
    }
  },
  plugins: [
    tailwindcss(),
    skipP5TranslationFetchPlugin(),
    // index.htmlの<bicpema-*>タグを共通UIパーツのマークアップに展開する
    uiTagsPlugin({ resolveBackHref: resolveNavBackHref }),
    // vite-ignoreをしているファイルに差分があった際も再ビルドする
    // https://stackoverflow.com/questions/63373804/rollup-watch-include-directory/63548394
    {
      name: "watch-external",
      buildStart() {
        const files = globSync("vite/**/*");
        for (const file of files) {
          this.addWatchFile(file);
        }
      }
    }
  ]
});
