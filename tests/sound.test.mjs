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
    await access("dist/"+file.split("?")[0]);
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
    assert.equal(new Set(cycle.map(item=>item[0])).size,8);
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
  assert.equal(JSON.parse([...mem.values()][0]).used.length,2);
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

test("every quiet scene can come first and subsequent draws are random too", () => {
  const quiet = analyze(example(48000, 2), 48000);
  assert.ok(quiet.peakDb < -26);
  const first = new Set(), second = new Set();
  for (let i = 0; i < 8; i++) {
    first.add(createScenePicker(undefined, () => (i + 0.5) / 8)(quiet)[0]);
  }
  assert.equal(first.size, 8);
  for (let i = 0; i < 7; i++) {
    const values = [0.26, (i + 0.5) / 7];
    const next = createScenePicker(undefined, () => values.shift());
    assert.equal(next(quiet)[0], "Старый паркет");
    second.add(next(quiet)[0]);
  }
  assert.equal(second.size, 7);
  assert.ok(!second.has("Старый паркет"));
});

test("quiet recordings never repeat within a round or the last four, even across tabs", () => {
  const quiet = analyze(example(48000, 2), 48000);
  const mem = new Map();
  const storage = {getItem: k=>mem.get(k) ?? null, setItem: (k,v)=>mem.set(k,v)};
  const tabs = [createScenePicker(storage), createScenePicker(storage)];
  const history = [];
  for (let i = 0; i < 10000; i++) {
    const next = i % 3 === 0 ? createScenePicker(storage) : tabs[i%2];
    const line = next(quiet)[1];
    assert.ok(!history.slice(-4).includes(line));
    history.push(line);
    if ((i+1)%8 === 0) assert.equal(new Set(history.slice(-8)).size,8);
  }
  assert.equal(history.filter(s=>s.includes("паркет")).length,1250);
});

test("corrupted or read-only storage does not freeze the picker", () => {
  const quiet = analyze(example(48000, 2), 48000);
  for (const raw of ["{", "null", '{"used":[77],"recent":[]}', '{"used":[0,0],"recent":[]}', '{"used":[],"recent":[]}']) {
    const storage = {getItem: ()=>raw, setItem: ()=>{throw Error("Read-only")}};
    const next = createScenePicker(storage, () => 0.26);
    assert.equal(new Set(Array.from({length:8},()=>next(quiet)[0])).size,8);
  }
});

test("the first new scene avoids the last one shown by the old tab", () => {
  const quiet = analyze(example(48000, 2), 48000);
  const original = Object.getOwnPropertyDescriptor(globalThis,"sessionStorage");
  try {
    Object.defineProperty(globalThis,"sessionStorage",{configurable:true,
      value:{getItem:key=>key==="pukoskop.scene.quiet"?"3":null}});
    assert.notEqual(createScenePicker(undefined,()=>0.26)(quiet)[0],"Старый паркет");
  } finally {
    if (original) Object.defineProperty(globalThis,"sessionStorage",original);
    else delete globalThis.sessionStorage;
  }
});

test("entry point, nested modules and worklet use a single release revision", async () => {
  const html = await readFile("dist/index.html","utf8");
  const tag = html.match(/app\.js(\?v=[0-9a-f]{12})/)[1];
  for (const path of ["app.js","audio.js","sound.js"]) {
    const js = await readFile("dist/"+path,"utf8");
    const imports = [...js.matchAll(/"(\.\/[\w.-]+\.js)([^"]*)"/g)];
    assert.ok(imports.length > 0);
    for(const [,file,version] of imports) {
      assert.equal(version,tag);
      await access("dist/"+file);
    }
  }
});
