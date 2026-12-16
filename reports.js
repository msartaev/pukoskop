import { copy } from "./copy.js?v=4fc59468c117";
import { en } from "./en.js?v=4fc59468c117";
import { es } from "./es.js?v=4fc59468c117";
import { id } from "./id.js?v=4fc59468c117";
import { zh } from "./zh.js?v=4fc59468c117";
export const catalogs = { en, es, id, zh };
export function dishName(recipe, lang) {
    const catalog = catalogs[lang];
    if ("tasting" in recipe)
        return catalog.tastings[recipe.tasting];
    const group = catalog.groups[recipe.group];
    const name = group.foods[recipe.food];
    const preparation = group.preparations[recipe.preparation];
    return lang === "zh" ? preparation + name : name + " " + preparation;
}
// Always render from the original report. No audio or random state is needed.
export function localize(report, lang) {
    if (lang === "ru")
        return report;
    const [headline, line] = catalogs[lang].scenes[report.sceneIndex];
    const t = copy[lang];
    const meals = [t.breakfast, t.lunch, t.snack, t.dinner];
    const rows = report.rows.map((row, i) => ({
        ...row, meal: meals[i], dish: dishName(row.recipe, lang)
    }));
    return { ...report, headline, line, rows };
}
