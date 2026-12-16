import { copy, type Language } from "./copy.js";

function supported(tag?: string | null): Language | undefined {
  const code = tag?.toLowerCase().split(/[-_]/)[0];
  return code && Object.hasOwn(copy, code) ? code as Language : undefined;
}

// A link can open a specific language without changing the recipient's preference.
export function chooseLanguage(link: string | null, saved: string | null, browser: readonly string[]): Language {
  return supported(link) ?? supported(saved) ?? browser.map(supported).find(Boolean) ?? "en";
}

const preference = "pukoskop.language";
export function initialLanguage(): Language {
  let saved: string | null = null;
  try { saved = localStorage.getItem(preference); } catch { /* Storage is optional. */ }
  const link = new URLSearchParams(location.search).get("lang") || document.documentElement.dataset.language;
  return chooseLanguage(link ?? null, saved, navigator.languages?.length ? navigator.languages : [navigator.language]);
}

export function selectLanguage(lang: Language) {
  try { localStorage.setItem(preference, lang); } catch { /* Keep the in-memory choice. */ }
  try { history.replaceState(null, "", "./" + lang + ".html"); } catch { /* Embedded browser. */ }
}
