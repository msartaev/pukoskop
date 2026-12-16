import {copy, type Language} from "./copy.js";
import type {Report, Recipe} from "./sound.js";
import {en} from "./en.js";
import {es} from "./es.js";
import {id} from "./id.js";
import {zh} from "./zh.js";

export interface Catalog {
  // Same order as sceneList, the tasting menus and pantry.flat() respectively.
  scenes: [string, string][];
  tastings: string[];
  groups: {foods: string[]; preparations: string[]}[];
}
export const catalogs = {en, es, id, zh};
type Translation = keyof typeof catalogs;

export function dishName(recipe: Recipe, lang: Translation): string {
  const catalog = catalogs[lang];
  if ("tasting" in recipe) return catalog.tastings[recipe.tasting];
  const group = catalog.groups[recipe.group];
  const name = group.foods[recipe.food];
  const preparation = group.preparations[recipe.preparation];
  return lang === "zh" ? preparation + name : name + " " + preparation;
}

// Always render from the original report. No audio or random state is needed.
export function localize(report: Report, lang: Language): Report {
  if (lang === "ru") return report;
  const [headline, line] = catalogs[lang].scenes[report.sceneIndex];
  const t = copy[lang];
  const meals = [t.breakfast, t.lunch, t.snack, t.dinner];
  const rows = report.rows.map((row, i) => ({
    ...row, meal: meals[i], dish: dishName(row.recipe, lang)
  }));
  return {...report, headline, line, rows};
}
