import { boostyProfile } from "./config.js?v=d31f18ebc737";
import { Session, InputError } from "./audio.js?v=d31f18ebc737";
import { waves } from "./display.js?v=d31f18ebc737";
import { analyze, buildReport } from "./sound.js?v=d31f18ebc737";
import { makeCard, duration, peak, calories } from "./card.js?v=d31f18ebc737";
const el = (id) => document.getElementById(id);
const record = el("record");
const upload = el("upload");
const demo = el("demo");
const share = el("share");
const file = el("file");
const help = el("help");
const about = el("about");
const download = el("download");
const meterWave = waves(el("wave"), document.querySelector(".mascot"));
let state = "idle";
let session;
let demoIndex = 0;
let picture;
let generation = 0;
const labels = { demo: "Демо со звуком", record: "Твоя запись", file: "Аудиофайл" };
const messages = { idle: "Готов к записи", permission: "Жду микрофон", record: "Идёт запись", demo: "Играет демо", file: "Слушаю файл" };
function button(button, icon, label) {
    button.querySelector("use").setAttribute("href", "#" + icon);
    button.querySelector("span").textContent = label;
}
function setState(next) {
    state = next;
    document.querySelector(".machine").dataset.mode = next;
    el("status").textContent = messages[next];
    el("time").textContent = next === "record" ? "00:00 / 00:07" : "00:00";
    el("progress").style.width = "0%";
    button(record, next === "record" ? "stop" : "mic", next === "record" ? "Готово" : "Записать пук");
    button(upload, next === "idle" ? "folder" : "cross", next === "idle" ? "Выбрать файл" : "Отменить");
    button(demo, next === "demo" ? "stop" : "play", next === "demo" ? "Остановить демо" : "Демо со звуком");
    record.disabled = next !== "idle" && next !== "record";
    demo.disabled = next !== "idle" && next !== "demo";
    help.disabled = next !== "idle";
    meterWave(next === "record" || next === "demo" ? 0 : undefined);
}
const clock = (n) => "00:" + String(Math.floor(n)).padStart(2, "0");
const meter = (elapsed, total, volume) => {
    const ratio = Math.min(1, elapsed / total);
    el("time").textContent = clock(Math.min(elapsed, total)) + (state === "record" ? " / " + clock(total) : "");
    el("progress").style.width = ratio * 100 + "%";
    meterWave(volume);
};
function error(message) {
    el("error").textContent = message;
    el("error").hidden = !message;
}
function resetSession() {
    const previous = session;
    session = undefined;
    previous?.dispose();
    setState("idle");
}
function explain(e, mode) {
    if (e instanceof InputError)
        return e.message;
    if (mode === "file")
        return "Не удалось прочитать запись. Попробуй WAV, MP3 или M4A до одной минуты.";
    if (mode === "demo")
        return "Не удалось включить демо. Открой сайт в Safari или Chrome и попробуй снова.";
    if (e instanceof DOMException) {
        if (e.name === "NotAllowedError" || e.name === "SecurityError") {
            return "Нет доступа к микрофону. Разреши запись в настройках сайта или выбери аудиофайл.";
        }
        if (e.name === "NotFoundError")
            return "Микрофон не найден. Можно выбрать файл или включить демо.";
        if (e.name === "NotReadableError")
            return "Микрофон занят. Закрой другие приложения с записью звука и попробуй ещё раз.";
    }
    return "Микрофон недоступен. Открой сайт в браузере или выбери файл.";
}
async function start(mode, input) {
    if (state !== "idle")
        return;
    error("");
    let job;
    try {
        if (typeof AudioContext === "undefined")
            throw new InputError("Этот браузер не поддерживает звук. Попробуй обновить Safari или Chrome.");
        job = session = new Session();
        let clip;
        if (mode === "record") {
            setState("permission");
            clip = await job.record(() => setState("record"), meter);
        }
        else if (mode === "demo") {
            setState("demo");
            clip = await job.demo(demoIndex, meter);
        }
        else {
            setState("file");
            clip = await job.fromFile(input);
        }
        if (session !== job)
            return;
        const stats = analyze(clip.samples, clip.rate);
        if (!stats)
            throw new InputError("Слышу только тишину. Попробуй ещё раз или хлопни в ладоши.");
        resetSession();
        render(buildReport(stats, mode === "demo" ? demoIndex++ : undefined), mode);
    }
    catch (e) {
        if (job && session !== job)
            return;
        resetSession();
        error(explain(e, mode));
    }
}
function clearPicture() {
    generation++;
    picture = undefined;
    if (download.hasAttribute("href"))
        URL.revokeObjectURL(download.href);
    download.removeAttribute("href");
    download.hidden = true;
    el("shareStatus").textContent = "";
}
function canShare(image) {
    try {
        return !!navigator.canShare?.({ files: [image] });
    }
    catch {
        return false;
    }
}
function render(report, mode) {
    clearPicture();
    const version = generation;
    const label = labels[mode];
    el("source").textContent = label;
    el("resultTitle").textContent = report.headline;
    el("verdict").textContent = report.line;
    el("duration").textContent = duration(report.stats.seconds);
    el("peak").textContent = peak(report.stats.peakDb);
    el("bursts").textContent = String(report.stats.bursts);
    el("dishes").replaceChildren(...report.rows.map(({ meal, dish, grams, kcal }) => {
        const row = document.createElement("div");
        row.className = "meal";
        const name = document.createElement("small");
        name.textContent = meal;
        const weight = document.createElement("span");
        weight.className = "grams";
        weight.textContent = grams + " г";
        const item = document.createElement("span");
        item.className = "dish";
        item.textContent = dish;
        const energy = document.createElement("b");
        energy.textContent = calories(kcal);
        row.append(name, item, weight, energy);
        return row;
    }));
    el("weight").textContent = report.totalGrams.toLocaleString("ru-RU") + " г";
    el("calories").textContent = calories(report.total);
    el("home").hidden = true;
    el("result").hidden = false;
    el("resultTitle").focus({ preventScroll: true });
    window.scrollTo(0, 0);
    share.disabled = true;
    button(share, "shareIcon", "Готовлю PNG…");
    void makeCard(report, el("puff"), label).then(blob => {
        if (version !== generation)
            return;
        picture = new File([blob], "pukoskop.png", { type: "image/png" });
        download.href = URL.createObjectURL(blob);
        button(share, "shareIcon", canShare(picture) ? "Поделиться" : "Скачать PNG");
        share.disabled = false;
    }).catch(() => {
        if (version !== generation)
            return;
        button(share, "shareIcon", "Печать");
        share.disabled = false;
    });
}
share.addEventListener("click", async () => {
    if (!picture) {
        window.print();
        return;
    }
    if (canShare(picture)) {
        try {
            await navigator.share({ files: [picture], title: "Пукоскоп" });
        }
        catch (e) {
            if (!(e instanceof DOMException && e.name === "AbortError"))
                download.hidden = false;
        }
    }
    else
        download.click();
});
el("restart").addEventListener("click", () => {
    clearPicture();
    el("result").hidden = true;
    el("home").hidden = false;
    record.focus({ preventScroll: true });
    window.scrollTo(0, 0);
});
record.onclick = () => state === "record" ? session?.done() : void start("record");
demo.onclick = () => state === "demo" ? resetSession() : void start("demo");
upload.onclick = () => state === "idle" ? file.click() : resetSession();
file.onchange = () => {
    const input = file.files?.[0];
    file.value = "";
    if (input)
        void start("file", input);
};
help.onclick = () => about.showModal();
about.querySelectorAll("button.close").forEach(close => close.addEventListener("click", () => about.close()));
about.addEventListener("click", event => {
    if (event.target !== about)
        return;
    const r = about.getBoundingClientRect();
    if (event.clientX < r.left || event.clientX > r.right || event.clientY < r.top || event.clientY > r.bottom)
        about.close();
});
window.addEventListener("keydown", event => {
    if (event.key === "Escape" && session)
        resetSession();
});
window.addEventListener("pagehide", resetSession);
document.addEventListener("visibilitychange", () => {
    if (document.hidden && (state === "record" || state === "demo")) {
        resetSession();
        error("Остановили звук, пока вкладка была скрыта. Можно начать заново.");
    }
});
if (/^https:\/\/boosty\.to\/[a-z\d_.-]+\/?$/i.test(boostyProfile)) {
    const support = el("support");
    support.href = boostyProfile;
    support.hidden = false;
}
