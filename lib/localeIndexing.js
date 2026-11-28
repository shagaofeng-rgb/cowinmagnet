import { productSearchLandingSlugs } from "../data/productSearchLandingSlugs.js";

/** Keep sitemap entries, response headers and page metadata on one policy. */
export const publicLocales = /** @type {const} */ (["en", "es", "ru", "ar", "fr", "pt"]);

// These pages have localized headings, body text and actions in every language.
const reviewedPaths = new Set(["/", "/about", "/contact"]);
const bilingualProductPaths = new Set(Object.values(productSearchLandingSlugs).map((slug) => `/products/${slug}`));

export function localesForIndexablePath(path) {
  if (reviewedPaths.has(path)) return publicLocales;
  if (bilingualProductPaths.has(path)) return ["en", "es"];
  return ["en"];
}
