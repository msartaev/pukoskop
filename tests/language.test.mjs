import {test} from "node:test";
import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {copy} from "../dist/copy.js";
import {catalogs, dishName, localize} from "../dist/reports.js";
import {chooseLanguage} from "../dist/language.js";
import {cardFileName, shareOptions, invitation, link} from "../dist/share.js";
import {analyze, example, buildReport} from "../dist/sound.js";
import {sceneList} from "../dist/events.js";
import {pantry} from "../dist/pantry.js";
import {duration, calories} from "../dist/card.js";

test("explicit link, preference, first supported browser language and fallback", () => {
  assert.equal(chooseLanguage("zh-Hans","es",["en"]), "zh");
  assert.equal(chooseLanguage("bad","id-ID",["ru"]), "id");
  assert.equal(chooseLanguage(null,null,["de","es-MX","en-US"]), "es");
  assert.equal(chooseLanguage("__proto__","constructor",["RU_ru"]), "ru");
  assert.equal(chooseLanguage(null,null,["de"]), "en");
  assert.equal(chooseLanguage(null,null,[]), "en");
  assert.equal(duration(1.456, "en"), "1.46 s");
  assert.equal(duration(1.456, "es"), "1,46 s");
  assert.equal(calories(2345,"zh"), "2,345千卡");
});

const editions = {
  ru: ["Пукоскоп", "Попробуй Пукоскоп!", "pukoskop.png"],
  en: ["Fartscope", "Try Fartscope!", "fartscope.png"],
  es: ["Pedómetro", "¡Prueba el Pedómetro!", "pedómetro.png"],
  id: ["Kentutologi", "Coba Kentutologi, yuk!", "kentutologi.png"],
  zh: ["一屁了然", "快来试试「一屁了然」！", "一屁了然.png"]
};

for (const [lang, words] of Object.entries(copy)) {
  test(lang + " shared page, preview, PNG caption and link-only share", async () => {
    const [brand, invite, fileName] = editions[lang];
    assert.equal(words.brand, brand);
    assert.equal(words.invite, invite);
    assert.equal(cardFileName(lang), fileName);
    const url = new URL(link(lang));
    assert.equal(url.origin, "https://msartaev.github.io");
    assert.equal(url.pathname, "/pukoskop/"+lang+".html");
    assert.equal(url.search + url.hash, "");
    const html = await readFile("dist/"+lang+".html", "utf8");
    assert.ok(html.includes('data-language="'+lang+'"'));
    assert.ok(html.includes('property="og:title" content="'+words.invite+'"'));
    assert.ok(html.includes('property="og:description" content="'+words.lead+'"'));
    assert.ok(html.includes('data-i18n="headline">'+words.headline+'<'));
    assert.ok(!html.includes("undefined"));
    for (const [,key] of html.matchAll(/data-i18n="(\w+)"/g)) assert.ok(words[key]);
    if (lang !== "ru") {
      assert.doesNotMatch(html.replace("Русский",""), /\p{Script=Cyrillic}/u);
      assert.doesNotMatch(JSON.stringify(words), /\p{Script=Cyrillic}/u);
    }
    if (lang === "en") {
      assert.equal(words.brand, "Fartscope");
      assert.ok(html.includes("<title>Fartscope — What did you eat today?</title>"));
      assert.doesNotMatch(html, /Pukoskop/i);
      assert.equal(invitation(lang), "Try Fartscope!\nhttps://msartaev.github.io/pukoskop/en.html");
    }
    assert.ok(html.includes("<title>" + brand + " — " + words.headline + "</title>"));
    assert.ok(html.includes('data-i18n="brand">' + brand + '<'));
    assert.ok(words.menu.includes(brand));
    assert.ok(words.faqReport.includes(brand));
    assert.doesNotMatch(JSON.stringify(words), /Pukoskop|噗噗镜/);
    const card = new File(["test"], cardFileName(lang), {type:"image/png"});
    const message = words.invite + "\n" + url.href;
    if (lang === "ru") assert.equal(message, "Попробуй Пукоскоп!\nhttps://msartaev.github.io/pukoskop/ru.html");
    assert.equal(invitation(lang), message);
    const device = {share(){}, canShare: () => true};
    assert.deepEqual(shareOptions(lang, card, device), {files:[card], text:message});
    const plain = {text:words.invite, url:url.href};
    assert.deepEqual(shareOptions(lang, card, {...device, canShare: data => !data.files}), plain);
    assert.deepEqual(shareOptions(lang, undefined, device), plain);
    assert.deepEqual(shareOptions(lang, card, {share(){}}), plain);
    assert.equal(shareOptions(lang, card, {}), undefined);
    assert.equal(shareOptions(lang, card, {...device, canShare(){throw Error()}}), undefined);
  });
}

for (const [lang, catalog] of Object.entries(catalogs)) {
  test(lang + " covers 56 scenes, 8 demo dishes and all 2,048 recipes", () => {
    assert.equal(catalog.scenes.length, sceneList.length);
    assert.equal(new Set(catalog.scenes.map(s => s[0])).size, 56);
    assert.equal(new Set(catalog.scenes.map(s => s[1])).size, 56);
    assert.equal(catalog.tastings.length, 8);
    assert.doesNotMatch(JSON.stringify(catalog), /\p{Script=Cyrillic}/u);
    const groups = pantry.flat();
    assert.equal(catalog.groups.length, groups.length);
    const dishes = new Set();
    for (const [group, entry] of catalog.groups.entries()) {
      assert.equal(entry.foods.length, groups[group].foods.length);
      assert.equal(entry.preparations.length, groups[group].preparations.length);
      for (const food of entry.foods.keys()) for (const preparation of entry.preparations.keys()) {
        const name = dishName({group, food, preparation}, lang);
        assert.ok(name && !name.includes("undefined"));
        dishes.add(name);
      }
    }
    assert.equal(dishes.size, 2048);
    assert.equal(catalog.tastings[6], dishName({group:16,food:0,preparation:0},lang));
  });
}

test("language switches never change results or advance the scene rotation", () => {
  for (let i=0; i<7; i++) {
    const stats = analyze(example(48000,i),48000);
    const round = new Set();
    for (let n=0; n<8; n++) {
      const report=buildReport(stats,n===0 ? i : undefined);
      const original=structuredClone(report);
      round.add(report.headline);
      assert.deepEqual([report.headline,report.line], sceneList[report.sceneIndex]);
      for (const [lang, catalog] of Object.entries(catalogs)) {
        const translated=localize(report,lang);
        assert.deepEqual([translated.headline,translated.line], catalog.scenes[report.sceneIndex]);
        assert.equal(translated.total,report.total);
        assert.equal(translated.totalGrams,report.totalGrams);
        assert.deepEqual(translated.stats,report.stats);
        translated.rows.forEach((row,j)=>{
          assert.equal(row.grams,report.rows[j].grams);
          assert.equal(row.kcal,report.rows[j].kcal);
          if(n===0 && i < 2) assert.equal(row.dish,catalog.tastings[i*4+j]);
          assert.doesNotMatch(row.dish + row.meal,/\p{Script=Cyrillic}/u);
        });
      }
      assert.deepEqual(localize(report,"ru"), original);
    }
    assert.equal(round.size,8);
  }
});

test("every README links to all other translations and opens its own app language", async () => {
  const files = {
    en: "README.md", ru: "README.ru-RU.md", es: "README.es-ES.md",
    id: "README.id-ID.md", zh: "README.zh-CN.md"
  };
  assert.deepEqual(Object.keys(files).sort(), Object.keys(copy).sort());
  for (const [lang, file] of Object.entries(files)) {
    const doc = await readFile(file, "utf8");
    assert.ok(doc.includes("# " + copy[lang].brand + "\n"));
    assert.ok(doc.includes("](" + link(lang) + ")"));
    assert.ok(doc.includes(copy[lang].invite));
    assert.doesNotMatch(doc, /Pukoskop|噗噗镜/);
    for (const other of Object.values(files)) {
      assert.equal(doc.includes("](" + other + ")"), file !== other);
    }
    assert.ok(doc.includes("npm test"));
    assert.ok(doc.includes("public/OFL.txt"));
    assert.ok(doc.includes("FoodData Central"));
  }
});
