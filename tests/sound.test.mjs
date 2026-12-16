import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile, access } from "node:fs/promises";
import { analyze, buildReport, example } from "../dist/sound.js";
import { duration, peak } from "../dist/card.js";

test("reject empty, very short, non-finite and quiet input", () => {
  for (const clip of [new Float32Array(0), new Float32Array(900).fill(1), new Float32Array(44100),
    new Float32Array(44100).fill(NaN), new Float32Array(44100).fill(0.0001)]) {
    assert.equal(analyze(clip,44100),null);
  }
});

test("one second of a half-scale sine has a -6 dBFS peak and one burst", () => {
  const x = Float32Array.from({length:48000},(_,i) => 0.5 * Math.sin(i * Math.PI / 24));
  const stats = analyze(x,48000);
  assert.equal(stats.seconds,1);
  assert.equal(stats.bursts,1);
  assert.equal(stats.peakDb,-6);
  assert.equal(stats.activeSeconds,1);
});

test("brief pauses merge and gaps of 120 ms split events", () => {
  const x = new Float32Array(1000);
  x.fill(0.5,0,200);
  x.fill(0.5,300,500);
  x.fill(0.5,620,740);
  assert.equal(analyze(x,1000).bursts,2);
});

test("all three demos are reproducible and well below clipping", () => {
  for (const rate of [44100,48000]) {
    const expected = [2,4,1];
    expected.forEach((bursts,i) => {
      const stats = analyze(example(rate,i),rate);
      assert.equal(stats.bursts,bursts);
      assert.ok(stats.peakDb < 0);
      assert.deepEqual(stats,analyze(example(rate,i+3),rate));
    });
  }
});

test("repeatable menus, different demo results, exact sums", () => {
  const reports = [0,1,2].map(i => buildReport(analyze(example(48000,i),48000)));
  assert.equal(new Set(reports.map(r=>r.headline)).size,3);
  assert.equal(new Set(reports.map(r=>JSON.stringify(r.rows))).size,3);
  for (const report of reports) {
    assert.deepEqual(report,buildReport(report.stats));
    assert.deepEqual(report.rows.map(r => r.meal),["Завтрак","Обед","Перекус","Ужин"]);
    assert.equal(report.total, report.rows.reduce((sum,r) => sum + r.kcal,0));
  }
});

test("duration and peak use Russian typography", () => {
  assert.equal(duration(1.456),"1,46 с");
  assert.equal(peak(-15),"−15 dBFS");
});

test("static assets are included and links work at a project subpath", async () => {
  const html = await readFile("dist/index.html","utf8");
  const css = await readFile("dist/style.css","utf8");
  const assets = [...html.matchAll(/(?:src|href)="([^"#]+)"/g), ...css.matchAll(/url\(([^)]+)\)/g)];
  for (const [,file] of assets) {
    assert.match(file,/^\.\//);
    await access("dist/"+file);
  }
  await access("dist/capture.js");
  await access("dist/.nojekyll");
});

test("the first demo serves the apple, the peas and the cherry orchard", () => {
  const report = buildReport(analyze(example(48000,0),48000));
  assert.deepEqual(report.rows.slice(0,3).map(r=>r.dish),[
    "1 яблоко","Полвагона гороха","22 ряда вишнёвого сада"
  ]);
  assert.equal(report.total,1040074);
});
