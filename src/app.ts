import { createCounter, totalText } from "./metrics.js";
import { boostyProfile } from "./config.js";
import { Session, InputError, type Mode, type Clip, type Meter } from "./audio.js";
import { waves } from "./display.js";
import { analyze, buildReport, type Report } from "./sound.js";
import { copy, type Key, type Language } from "./copy.js";
import { initialLanguage, selectLanguage } from "./language.js";
import { localize } from "./reports.js";
import { cardFileName, invitation, shareOptions } from "./share.js";
import { makeCard, duration, peak, calories, gramsText } from "./card.js";

const el = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
const record = el<HTMLButtonElement>("record");
const upload = el<HTMLButtonElement>("upload");
const demo = el<HTMLButtonElement>("demo");
const share = el<HTMLButtonElement>("share");
const file = el<HTMLInputElement>("file");
const help = el<HTMLButtonElement>("help");
const about = el<HTMLDialogElement>("about");
const download = el<HTMLAnchorElement>("download");
const meterWave = waves(el<HTMLCanvasElement>("wave"), document.querySelector<HTMLElement>(".mascot")!);
type State = "idle" | "permission" | Mode;
let state: State = "idle";
let session: Session | undefined;
let demoIndex = 0;
let picture: File | undefined;
let generation = 0;
const language = el<HTMLSelectElement>("language");
const manual = el<HTMLTextAreaElement>("manualCopy");
let lang = initialLanguage();
let t = copy[lang];
let lastError: Key | undefined;
let current: {report: Report; mode: Mode} | undefined;

let total: number | undefined;
function displayTotal(n: number) {
  total = n;
  el("totalText").textContent = totalText(n, lang);
  el("counter").hidden = false;
}
const counter = createCounter(location, displayTotal);

function translate() {
  if (total !== undefined) displayTotal(total);
  t = copy[lang];
  language.value = lang;
  document.documentElement.lang = lang === "zh" ? "zh-Hans" : lang;
  document.title = t.brand + " — " + t.headline;
  document.querySelector<HTMLMetaElement>('meta[name="description"]')!.content = t.lead;
  document.querySelector<HTMLMetaElement>('meta[property="og:title"]')!.content = t.invite;
  document.querySelector<HTMLMetaElement>('meta[property="og:description"]')!.content = t.lead;
  language.setAttribute("aria-label", t.language);
  el("currentLanguage").textContent = lang === "zh" ? "中文" : lang.toUpperCase();
  help.setAttribute("aria-label", t.help);
  about.querySelector("button.close")!.setAttribute("aria-label", t.close);
  for (const node of document.querySelectorAll<HTMLElement>("[data-i18n]")) {
    node.textContent = t[node.dataset.i18n as Key];
  }
  error(lastError);
  if (current) render(current.report, current.mode, true);
}

language.addEventListener("change", () => {
  lang = language.value as Language;
  selectLanguage(lang);
  translate();
});

function button(button: HTMLButtonElement, icon: string, label: string) {
  button.querySelector("use")!.setAttribute("href", "#" + icon);
  button.querySelector("span")!.textContent = label;
}

function setState(next: State) {
  state = next;
  document.querySelector<HTMLElement>(".machine")!.dataset.mode = next;
  el("status").textContent = t[next];
  el("time").textContent = next === "record" ? "00:00 / 00:07" : "00:00";
  el("progress").style.width = "0%";
  button(record, next === "record" ? "stop" : "mic", next === "record" ? t.done : t.recordButton);
  button(upload, next === "idle" ? "folder" : "cross", next === "idle" ? t.upload : t.cancel);
  button(demo, next === "demo" ? "stop" : "play", next === "demo" ? t.stopDemo : t.demoButton);
  record.disabled = next !== "idle" && next !== "record";
  demo.disabled = next !== "idle" && next !== "demo";
  language.disabled = help.disabled = next !== "idle";
  meterWave(next === "record" || next === "demo" ? 0 : undefined);
}

const clock = (n: number) => "00:" + String(Math.floor(n)).padStart(2, "0");
const meter: Meter = (elapsed, total, volume) => {
  const ratio = Math.min(1, elapsed / total);
  el("time").textContent = clock(Math.min(elapsed, total)) + (state === "record" ? " / " + clock(total) : "");
  el("progress").style.width = ratio * 100 + "%";
  meterWave(volume);
};

function error(key?: Key) {
  lastError = key;
  const message = key ? t[key] : "";
  el("error").textContent = message;
  el("error").hidden = !message;
}
function resetSession() {
  const previous = session;
  session = undefined;
  previous?.dispose();
  setState("idle");
}
function explain(e: unknown, mode: Mode): Key {
  if (e instanceof InputError) return e.key;
  if (mode === "file") return "badFile";
  if (mode === "demo") return "demoFailed";
  if (e instanceof DOMException) {
    if (e.name === "NotAllowedError" || e.name === "SecurityError") {
      return "denied";
    }
    if (e.name === "NotFoundError") return "missing";
    if (e.name === "NotReadableError") return "busy";
  }
  return "unavailable";
}

async function start(mode: Mode, input?: File) {
  if (state !== "idle") return;
  error();
  let job: Session | undefined;
  try {
    if (typeof AudioContext === "undefined") throw new InputError("audioUnsupported");
    job = session = new Session();
    let clip: Clip;
    if (mode === "record") {
      setState("permission");
      clip = await job.record(() => setState("record"), meter);
    } else if (mode === "demo") {
      setState("demo");
      clip = await job.demo(demoIndex, meter, () => { void counter.send("demo"); });
    } else {
      setState("file");
      clip = await job.fromFile(input!);
    }
    if (session !== job) return;
    const stats = analyze(clip.samples, clip.rate);
    if (!stats) throw new InputError("silent");
    resetSession();
    render(buildReport(stats, mode === "demo" ? demoIndex++ : undefined), mode);
    void counter.send(mode === "demo" ? "sample" : "analysis");
  } catch (e) {
    if (job && session !== job) return;
    resetSession();
    error(explain(e, mode));
  }
}

function clearPicture() {
  generation++;
  picture = undefined;
  if (download.hasAttribute("href")) URL.revokeObjectURL(download.href);
  download.removeAttribute("href");
  download.hidden = true;
  el("shareStatus").textContent = "";
  manual.hidden = true;
  manual.value = "";
}

function render(original: Report, mode: Mode, switching = false) {
  current = {report: original, mode};
  const report = localize(original, lang);
  clearPicture();
  const version = generation;
  const label = t[mode === "record" ? "recordLabel" : mode === "file" ? "fileLabel" : "demoLabel"];
  el("source").textContent = label;
  el("resultTitle").textContent = report.headline;
  el("verdict").textContent = report.line;
  el("duration").textContent = duration(report.stats.seconds, lang);
  el("peak").textContent = peak(report.stats.peakDb);
  el("bursts").textContent = String(report.stats.bursts);
  el("dishes").replaceChildren(...report.rows.map(({meal, dish, grams, kcal}) => {
    const row = document.createElement("div");
    row.className = "meal";
    const name = document.createElement("small");
    name.textContent = meal;
    const weight = document.createElement("span");
    weight.className = "grams";
    weight.textContent = gramsText(grams, lang);
    const item = document.createElement("span");
    item.className = "dish";
    item.textContent = dish;
    const energy = document.createElement("b");
    energy.textContent = calories(kcal, lang);
    row.append(name, item, weight, energy);
    return row;
  }));
  el("weight").textContent = gramsText(report.totalGrams, lang);
  el("calories").textContent = calories(report.total, lang);
  el("home").hidden = true;
  el("result").hidden = false;
  if (!switching) {
    el("resultTitle").focus({preventScroll:true});
    window.scrollTo(0,0);
  }
  share.disabled = true;
  button(share, "shareIcon", t.prepare);
  void makeCard(report, el<HTMLImageElement>("puff"), label, lang).then(blob => {
    if (version !== generation) return;
    download.download = cardFileName(lang);
    picture = new File([blob], download.download, {type: "image/png"});
    download.href = URL.createObjectURL(blob);
    const data = shareOptions(lang, picture);
    download.hidden = !data || !!data.files;
    button(share, "shareIcon", data ? t.share : t.download);
    share.disabled = false;
  }).catch(() => {
    if (version !== generation) return;
    button(share,"shareIcon",shareOptions(lang) ? t.share : t.print);
    share.disabled = false;
  });
}

function showInvite() {
  el("shareStatus").textContent = t.manual;
  manual.value = invitation(lang);
  manual.hidden = false;
  manual.focus();
  manual.select();
}

el("copyInvite").addEventListener("click", async () => {
  const version = generation;
  try {
    await navigator.clipboard.writeText(invitation(lang));
    if (version !== generation) return;
    manual.hidden = true;
    el("shareStatus").textContent = t.copied;
  } catch {
    if (version === generation) showInvite();
  }
});

share.addEventListener("click", async () => {
  const data = shareOptions(lang, picture);
  if (!data) {
    if (picture) download.click();
    else window.print();
    return;
  }
  const version = generation;
  try {
    void counter.send("share");
    await navigator.share(data);
  } catch (e) {
    if (version !== generation || (e instanceof DOMException && e.name === "AbortError")) return;
    download.hidden = !picture;
    showInvite();
  }
});
el("restart").addEventListener("click", () => {
  current = undefined;
  clearPicture();
  el("result").hidden = true;
  el("home").hidden = false;
  record.focus({preventScroll:true});
  window.scrollTo(0,0);
});
record.onclick = () => state === "record" ? session?.done() : void start("record");
demo.onclick = () => state === "demo" ? resetSession() : void start("demo");
upload.onclick = () => state === "idle" ? file.click() : resetSession();
file.onchange = () => {
  const input = file.files?.[0];
  file.value = "";
  if (input) void start("file", input);
};
help.onclick = () => about.showModal();
about.querySelectorAll("button.close").forEach(close => close.addEventListener("click", () => about.close()));
about.addEventListener("click", event => {
  if (event.target !== about) return;
  const r = about.getBoundingClientRect();
  if (event.clientX < r.left || event.clientX > r.right || event.clientY < r.top || event.clientY > r.bottom) about.close();
});
window.addEventListener("keydown", event => {
  if (event.key === "Escape" && session) resetSession();
});
window.addEventListener("pagehide", resetSession);
document.addEventListener("visibilitychange", () => {
  if (document.hidden && (state === "record" || state === "demo")) {
    resetSession();
    error("hidden");
  }
});

if (/^https:\/\/boosty\.to\/[a-z\d_.-]+\/?$/i.test(boostyProfile)) {
  const support = el<HTMLAnchorElement>("support");
  support.href = boostyProfile;
  support.hidden = false;
}

translate();


// A preloaded or background tab becomes a visit only once it is visible.
function onVisible() {
  if (document.visibilityState !== "visible") return;
  document.removeEventListener("visibilitychange", onVisible);
  void counter.open();
}
document.addEventListener("visibilitychange", onVisible);
onVisible();
