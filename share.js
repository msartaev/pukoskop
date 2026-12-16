import { copy } from "./copy.js?v=4fc59468c117";
export const link = (lang) => "https://msartaev.github.io/pukoskop/" + lang + ".html";
export const cardFileName = (lang) => (lang === "ru" ? "pukoskop" : copy[lang].brand.toLowerCase()) + ".png";
export const invitation = (lang) => copy[lang].invite + "\n" + link(lang);
// Some share targets drop the URL field when a file is attached. Keep the
// clickable link and invitation together in the caption, without a title.
export function shareData(lang, image) {
    return image ? { files: [image], text: invitation(lang) } : { text: copy[lang].invite, url: link(lang) };
}
export function shareOptions(lang, image, device = navigator) {
    const options = image ? [shareData(lang, image), shareData(lang)] : [shareData(lang)];
    return options.find(data => {
        if (!device.share)
            return false;
        try {
            return device.canShare ? device.canShare(data) : !data.files;
        }
        catch {
            return false;
        }
    });
}
