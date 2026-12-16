import type { Report } from "./sound.js";
import { copy, type Language } from "./copy.js";
import { link } from "./share.js";

const ink = "#221c2d";
const paper = "#fffbf1";
const unit = (lang: Language, name: "seconds" | "grams" | "kcal") =>
  (lang === "zh" ? "" : " ") + copy[lang][name];
export const duration = (n: number, lang: Language = "ru") =>
  n.toLocaleString(lang, {minimumFractionDigits: 2, maximumFractionDigits: 2}) + unit(lang, "seconds");
export const peak = (n: number) => String(n).replace("-", "−") + " dBFS";
export const calories = (n: number, lang: Language = "ru") => n.toLocaleString(lang) + unit(lang, "kcal");
export const gramsText = (n: number, lang: Language = "ru") => n.toLocaleString(lang) + unit(lang, "grams");

// This function receives an aggregate report only. Raw sound never enters the share path.
export async function makeCard(report: Report, puff: HTMLImageElement, label: string, lang: Language = "ru"): Promise<Blob> {
  const t = copy[lang];
  await document.fonts.ready;
  await puff.decode().catch(() => undefined);
  const c = document.createElement("canvas");
  c.width = 1080; c.height = 1350;
  const g = c.getContext("2d")!;
  function box(x: number, y: number, w: number, h: number, fill: string, radius = 30) {
    g.beginPath();
    if (g.roundRect) g.roundRect(x, y, w, h, radius);
    else g.rect(x, y, w, h);
    g.fillStyle = fill; g.fill();
    g.strokeStyle = ink; g.lineWidth = 6; g.stroke();
  }
  function text(value: string, x: number, y: number, size: number, maxWidth: number,
                color = ink, align: CanvasTextAlign = "left", weight = 700) {
    g.font = weight + " " + size + "px Manrope, sans-serif";
    g.textAlign = align;
    g.fillStyle = color;
    g.fillText(value, x, y, maxWidth);
  }
  g.fillStyle = "#bba2ff"; g.fillRect(0,0,c.width,c.height);
  box(42, 42, 996, 1266, ink, 46);
  box(42, 32, 996, 1266, paper, 46);
  text(t.brand, 100, 133, 52, 460);
  text(label.toUpperCase(), 976, 127, 28, 460, "#645774", "right");
  box(94, 182, 892, 287, ink);
  if (puff.naturalWidth) g.drawImage(puff, 116, 227, 242, 188);
  text(report.headline, 375, 287, 56, 565, paper);
  text(duration(report.stats.seconds, lang) + "   /   " + peak(report.stats.peakDb),375,358,37,550,"#ccfc88");
  text(t.bursts + "  " + report.stats.bursts,375,410,31,550,paper);
  const tokens = lang === "zh" ? Array.from(report.line) : report.line.split(" ");
  let lines: string[] = [];
  let size = 38;
  do {
    size -= 2;
    g.font = "700 " + size + "px Manrope, sans-serif";
    lines = [""];
    for (const word of tokens) {
      const i = lines.length - 1;
      const next = lines[i] + (lines[i] && lang !== "zh" ? " " : "") + word;
      if (lines[i] && g.measureText(next).width > 860 && !/^[。！？、，」]/.test(word)) lines.push(word);
      else lines[i] = next;
    }
  } while (lines.length > 3 && size > 22);
  lines.forEach((value,i) => text(value,100,542 + i * 49,size,875));
  report.rows.forEach((row,i) => {
    const base = 696 + i * 87;
    text(row.meal.toUpperCase() + "  ·  " + gramsText(row.grams, lang), 100, base, 24, 570, "#685480");
    text(row.dish, 100, base + 39, 31, 695);
    text(calories(row.kcal, lang), 975, base + 39, 28, 155, ink, "right");
  });
  box(94, 1032, 892, 123, "#ffde60", 22);
  text(t.total,130,1107,38,346);
  text(gramsText(report.totalGrams, lang),612,1107,32,158,ink,"right");
  text(calories(report.total, lang),945,1107,42,310,ink,"right");
  text(t.invite,540,1212,30,875,ink,"center");
  text(link(lang).slice("https://".length),540,1260,28,875,"#645774","center");
  return new Promise<Blob>((resolve,reject) => c.toBlob(blob => {
    if (blob) resolve(blob);
    else reject(new Error("Cannot encode PNG"));
  }, "image/png"));
}
