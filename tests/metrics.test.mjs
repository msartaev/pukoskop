import {test} from "node:test";
import assert from "node:assert/strict";
import {beginVisit, createCounter, totalText} from "../dist/metrics.js";

test("one rolling visit across languages and tabs, even after clock or storage corruption", () => {
  const values = new Map();
  const storage = {getItem: k=>values.get(k), setItem:(k,v)=>values.set(k,v)};
  const minute = 60_000;
  const open = n => beginVisit(storage, n*minute);
  assert.deepEqual([open(1),open(1),open(30),open(58),open(88),open(2)], [true,false,false,false,true,true]);
  assert.equal(values.size,1);
  storage.setItem([...values.keys()][0],"bad");
  assert.ok(open(3));
});

test("total is localized on all five pages, including Russian teens", () => {
  for (const [n,word] of [[0,"пуков"],[1,"пук"],[2,"пука"],[5,"пуков"],[11,"пуков"],[14,"пуков"],[21,"пук"],[22,"пука"],[112,"пуков"]]) {
    assert.equal(totalText(n,"ru"), (word==="пук"?"Исследован ":"Исследовано ") + n + " " + word);
  }
  assert.equal(totalText(1,"en"),"1 fart analyzed");
  assert.equal(totalText(2,"es"),"2 pedos analizados");
  assert.match(totalText(27,"id"),/27 kentut/);
  assert.equal(totalText(42,"zh"),"已研究 42 个屁");
});

test("public feedback uses empty requests and never regresses on delayed or broken responses", async t => {
  const live = {origin:"https://msartaev.github.io", pathname:"/pukoskop/en.html"};
  const totals=[], requests=[];
  const show = n => totals.push(n);
  let resolveFirst;
  const slow = new Promise(resolve=>{resolveFirst=resolve;});
  t.mock.method(globalThis,"fetch",async (url,options)=>{
    requests.push({url,options});
    if (url.endsWith("/visit")) return slow;
    if (url.endsWith("/share")) throw Error("offline");
    if (url.endsWith("/demo")) return Response.json({total:-1});
    if (url.endsWith("/sample")) return new Response("denied",{status:403});
    return Response.json({total:9});
  });
  await createCounter({...live,origin:"http://localhost"},show).send("analysis");
  await createCounter({...live,pathname:"/elsewhere/"},show).send("demo");
  assert.equal(requests.length,0);
  const c=createCounter(live,show);
  const pending=c.send("visit");
  await c.send("analysis");
  resolveFirst(Response.json({total:7}));
  await pending;
  for (const name of ["sample","demo","share",undefined]) await c.send(name);
  assert.deepEqual(totals,[9]);
  assert.equal(requests.length,6);
  for(const {url,options} of requests) {
    assert.equal(options.credentials,"omit");
    assert.equal(options.referrerPolicy,"no-referrer");
    assert.equal(options.body,undefined);
    assert.equal(options.method,url.endsWith("/count")?"GET":"POST");
    assert.equal(new URL(url).search,"");
  }
});
