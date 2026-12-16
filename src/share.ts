import { copy, type Language } from "./copy.js";

export const link = (lang: Language) => "https://msartaev.github.io/pukoskop/" + lang + ".html";
export const cardFileName = (lang: Language) =>
  (lang === "ru" ? "pukoskop" : copy[lang].brand.toLowerCase()) + ".png";
export const invitation = (lang: Language) => copy[lang].invite + "\n" + link(lang);

// Some share targets drop the URL field when a file is attached. Keep the
// clickable link and invitation together in the caption, without a title.
export function shareData(lang: Language, image?: File): ShareData {
  return image ? { files: [image], text: invitation(lang) } : { text: copy[lang].invite, url: link(lang) };
}

export function shareOptions(lang: Language, image?: File, device: Pick<Navigator, "share" | "canShare"> = navigator) {
  const options = image ? [shareData(lang, image), shareData(lang)] : [shareData(lang)];
  return options.find(data => {
    if (!device.share) return false;
    try { return device.canShare ? device.canShare(data) : !data.files; }
    catch { return false; }
  });
}
