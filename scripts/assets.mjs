import { createHash } from "node:crypto";
import { cpSync, readdirSync, readFileSync, writeFileSync } from "node:fs";

cpSync("public", "dist", { recursive: true });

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
