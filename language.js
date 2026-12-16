import { copy } from "./copy.js?v=cf75c79b8852";
function supported(tag) {
    const code = tag?.toLowerCase().split(/[-_]/)[0];
    return code && Object.hasOwn(copy, code) ? code : undefined;
}
// A link can open a specific language without changing the recipient's preference.
export function chooseLanguage(link, saved, browser) {
    return supported(link) ?? supported(saved) ?? browser.map(supported).find(Boolean) ?? "en";
}
const preference = "pukoskop.language";
export function initialLanguage() {
    let saved = null;
    try {
        saved = localStorage.getItem(preference);
    }
    catch { /* Storage is optional. */ }
    const link = new URLSearchParams(location.search).get("lang") || document.documentElement.dataset.language;
    return chooseLanguage(link ?? null, saved, navigator.languages?.length ? navigator.languages : [navigator.language]);
}
export function selectLanguage(lang) {
    try {
        localStorage.setItem(preference, lang);
    }
    catch { /* Keep the in-memory choice. */ }
    try {
        history.replaceState(null, "", "./" + lang + ".html");
    }
    catch { /* Embedded browser. */ }
}
