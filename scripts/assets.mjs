import { createHash } from "node:crypto";
import { cpSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { copy } from "../dist/copy.js";

cpSync("public", "dist", { recursive: true });

// Give shared links localized previews even when the recipient's messaging
// app reads only the initial HTML and never executes client-side scripts.
const source = readFileSync("public/index.html", "utf8");
const escape = text => text.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll('"', "&quot;");
for (const [lang, words] of Object.entries(copy)) {
  const page = source
    .replace('<html lang="ru">', '<html lang="' + (lang === "zh" ? "zh-Hans" : lang) + '" data-language="' + lang + '">')
    .replace(/<title>.*?<\/title>/, "<title>" + escape(words.brand + " — " + words.headline) + "</title>")
    .replace(/(<meta (?:name|property)="(description|og:description|og:title)" content=")[^"]*/g,
      (_, prefix, key) => prefix + escape(key === "og:title" ? words.invite : words.lead))
    .replace(/(data-i18n="(\w+)">)[^<]*/g, (_, prefix, key) => prefix + escape(words[key]))
    .replace('aria-label="Выбрать язык"', 'aria-label="' + escape(words.language) + '"')
    .replace('aria-label="Закрыть"', 'aria-label="' + escape(words.close) + '"')
    .replace('id="currentLanguage" aria-hidden="true">RU', 'id="currentLanguage" aria-hidden="true">' + (lang === "zh" ? "中文" : lang.toUpperCase()))
    .replace('<option value="' + lang + '"', '<option selected value="' + lang + '"');
  writeFileSync("dist/" + lang + ".html", page);
}

// Give each build a fresh module graph, including nested imports. A cached
// sound.js from a previous deployment must not override a new scene picker.
const files = readdirSync("dist").filter(name => /\.(js|html|css)$/.test(name)).sort();
const hash = createHash("sha256");
for (const name of files) hash.update(name).update(readFileSync("dist/" + name));
const revision = hash.digest("hex").slice(0, 12);
for (const name of files) {
  const path = "dist/" + name;
  const source = readFileSync(path, "utf8");
  const versioned = source.replace(/"(\.\/[\w.-]+\.(?:js|css))"/g, '"$1?v=' + revision + '"');
  if (versioned !== source) writeFileSync(path, versioned);
}
