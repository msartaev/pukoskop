import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile, access } from "node:fs/promises";
import { createScenePicker } from "../dist/events.js";
import { meals, pantry } from "../dist/pantry.js";
import { analyze, buildReport, dailyLimit, example } from "../dist/sound.js";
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

test("seven demo types are reproducible and do not clip", () => {
  for (const rate of [44100,48000]) {
    const expected = [2,4,1,1,1,1,1];
    expected.forEach((bursts,i) => {
      const stats = analyze(example(rate,i),rate);
      assert.equal(stats.bursts,bursts);
      assert.ok(stats.peakDb < 0);
      assert.deepEqual(stats,analyze(example(rate,i),rate));
      assert.notEqual(stats.fingerprint,analyze(example(rate,i+7),rate).fingerprint);
    });
  }
});

test("repeatable menus, different demo results, exact sums", () => {
  const reports = [0,1,2].map(i => buildReport(analyze(example(48000,i),48000)));
  assert.equal(new Set(reports.map(r=>r.headline)).size,3);
  assert.equal(new Set(reports.map(r=>JSON.stringify(r.rows))).size,3);
  for (const report of reports) {
    const again=buildReport(report.stats);
    assert.deepEqual(report.rows,again.rows);
    assert.notEqual(report.line,again.line);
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

test("intro menus keep the signature dishes at realistic sizes", () => {
  const first = buildReport(analyze(example(48000,0),48000),0);
  const second = buildReport(analyze(example(48000,1),48000),1);
  assert.equal(first.rows[0].dish,"1 яблоко");
  assert.equal(first.rows[2].dish,"Сорбет «22 ряда вишнёвого сада»");
  assert.equal(first.totalGrams,905);
  assert.equal(second.rows[2].dish,"Икра голодного скорпиона");
  assert.equal(second.rows[2].grams,45);
  assert.equal(second.totalGrams,790);
});

test("each type cycles through eight distinct events before repeating", () => {
  const next = createScenePicker();
  const lines = new Set(), titles = new Set();
  for(let i=0; i<7; i++) {
    const stats = analyze(example(48000,i),48000);
    const cycle = Array.from({length:8},() => next(stats));
    assert.deepEqual(next(stats),cycle[0]);
    cycle.forEach(([title,line]) => { lines.add(line); titles.add(title); });
  }
  assert.equal(lines.size,56);
  assert.equal(titles.size,56);
  assert.ok(titles.has("Кот хулиганит") && titles.has("Пролетел сверчок"));
  assert.ok(lines.has("Звук едва уловимый. Соседи пока думают, что это скрипнул паркет."));
});

test("a reload preserves scene rotation, storage denial falls back to memory", () => {
  const mem = new Map();
  const storage = {getItem: k=>mem.get(k),setItem: (k,v)=>mem.set(k,v)};
  const stats = analyze(example(48000,0),48000);
  const first = createScenePicker(storage)(stats);
  assert.notDeepEqual(first,createScenePicker(storage)(stats));
  assert.equal(mem.size,1);
  assert.match([...mem.values()][0],/^[0-7]$/);
  const blocked=()=>{throw new Error("disabled")};
  const next=createScenePicker({getItem:blocked,setItem:blocked});
  assert.notDeepEqual(next(stats),next(stats));
});

test("every possible portion combination is below the daily cap", () => {
  const dishes=new Set();
  assert.equal(meals.length,4);
  assert.equal(pantry.length,meals.length);
  const worstCase=pantry.reduce((sum,groups)=>{
    for (const {min,max,foods,preparations} of groups) {
      assert.ok(min>0 && max>=min && (max-min)%5===0);
      for(const [name,value] of foods) {
        assert.ok(Number.isFinite(value) && value>=0);
        for(const extra of preparations) dishes.add(name+" "+extra);
      }
    }
    return sum+Math.max(...groups.map(g=>g.max));
  },0);
  assert.equal(dishes.size,2048);
  assert.equal(dailyLimit,5000);
  assert.ok(worstCase<=dailyLimit);
});

test("weights and totals are consistent across 10,000 audio fingerprints", () => {
  const stats=analyze(example(48000,0),48000);
  const dishes=new Set();
  for(let fingerprint=0;fingerprint<10000;fingerprint++) {
    const r=buildReport({...stats,fingerprint});
    assert.equal(r.totalGrams,r.rows.reduce((sum,row)=>sum+row.grams,0));
    assert.equal(r.total,r.rows.reduce((sum,row)=>sum+row.kcal,0));
    assert.ok(r.totalGrams<=dailyLimit);
    for(const row of r.rows){
      dishes.add(row.dish);
      assert.ok(row.grams>0 && row.grams%5===0);
    }
  }
  assert.equal(dishes.size,2048);
});
