import type { Language } from "./copy.js";

const endpoint = "https://pukoskop-counter.deep-llama-0117.chatgpt.site/api/";
const visitKey = "pukoskop.lastOpen";
export type EventName = "visit" | "analysis" | "demo" | "sample" | "share";

// Only the timestamp lives in this browser. No user or session ID is generated.
export function beginVisit(storage: Pick<Storage, "getItem" | "setItem">, now: number): boolean {
  const last = Number(storage.getItem(visitKey));
  storage.setItem(visitKey, String(now));
  return !Number.isFinite(last) || last <= 0 || last > now || now - last >= 30 * 60_000;
}

export function totalText(n: number, lang: Language): string {
  const value = n.toLocaleString(lang);
  switch (lang) {
    case "ru": {
      const form = new Intl.PluralRules("ru").select(n);
      if (form === "one") return "Исследован " + value + " пук";
      return "Исследовано " + value + (form === "few" ? " пука" : " пуков");
    }
    case "en": return value + (n === 1 ? " fart analyzed" : " farts analyzed");
    case "es": return value + (n === 1 ? " pedo analizado" : " pedos analizados");
    case "id": return value + " kentut sudah diteliti";
    case "zh": return "已研究 " + value + " 个屁";
  }
}

export function createCounter(page: Pick<Location, "origin" | "pathname">, show: (n: number) => void) {
  const live = page.origin === "https://msartaev.github.io" && page.pathname.startsWith("/pukoskop/");
  let highest = -1;
  async function send(event?: EventName) {
    if (!live) return;
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 8000);
      try {
        const response = await fetch(endpoint + (event ? "tick/" + event : "count"), {
          method: event ? "POST" : "GET", credentials: "omit", referrerPolicy: "no-referrer",
          cache: "no-store", keepalive: true, signal: controller.signal
        });
        if (!response.ok) return;
        const {total} = await response.json();
        if (Number.isSafeInteger(total) && total >= 0 && total > highest) {
          highest = total;
          show(total);
        }
      } finally { clearTimeout(timer); }
    } catch { /* Offline, timeout or blocker. Never interrupt recording or retry an increment. */ }
  }
  function visit() {
    try { return beginVisit(localStorage, Date.now()); }
    catch { return true; }
  }
  async function open() {
    if (!live) return;
    let fresh: boolean;
    try { fresh = navigator.locks ? await navigator.locks.request(visitKey, visit) : visit(); }
    catch { fresh = visit(); }
    await send(fresh ? "visit" : undefined);
  }
  return {open, send};
}
