/** p5.jsのエラーメッセージの翻訳を取得するモジュールにだけ含まれる文字列 */
const TRANSLATION_URL = "/extracted.json";

/** 取得済みの翻訳をlocalStorageから読み出す処理 */
const LOCAL_TRANSLATION_PATTERN = /const localTranslation = [^;]+;/;

/**
 * p5.js v2が、エラーメッセージの翻訳をページを開くたびに取得するのを止める。
 * minified版と同じ設定（`IS_MINIFIED`）にしても取得は行われ、サイトにないファイルを要求して
 * 404になるため、空の翻訳を取得済みとして扱わせる。
 * @returns {import("vite").Plugin}
 */
export function skipP5TranslationFetchPlugin() {
  return {
    name: "skip-p5-translation-fetch",
    transform(code, id) {
      if (!/\/p5\/dist\//.test(id) || !code.includes(TRANSLATION_URL)) {
        return null;
      }
      if (!LOCAL_TRANSLATION_PATTERN.test(code)) {
        throw new Error(
          "p5.jsの翻訳を取得する処理が変わりました。vite/_build/skipP5TranslationFetch.jsを見直してください。"
        );
      }
      return {
        code: code.replace(
          LOCAL_TRANSLATION_PATTERN,
          'const localTranslation = "{}";'
        ),
        map: null
      };
    }
  };
}
