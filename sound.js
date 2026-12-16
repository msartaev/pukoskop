// Menu entries are grouped by meal and paired with their display values.
const menu = [
    ["Завтрак",
        ["2 росинки и кофе", 8], ["1 яблоко", 52],
        ["Половинка сырника", 94], ["Одинокий пельмень", 38],
        ["Крошка от круассана", 3], ["Краешек блина", 26],
        ["Яичница из одного яйца", 99], ["Чай с намёком на сахар", 4]],
    ["Обед",
        ["Бассейн борща", 385000], ["3 этажа лазаньи", 73008],
        ["Фура хумуса", 450000], ["Полвагона гороха", 820000],
        ["Семейство шаурмы", 5450], ["Экскаватор оливье", 125000],
        ["2 гектара фасоли", 371000], ["Пельмени на весь подъезд", 92900]],
    ["Перекус",
        ["Километр спагетти", 44000], ["11 вёдер черешни", 66120],
        ["Сугроб сахарной пудры", 78200], ["Стадо мармеладных мишек", 9900],
        ["Погонный метр халвы", 8000], ["3 мешка кураги", 55677],
        ["Вся кукуруза из кинотеатра", 17500], ["22 ряда вишнёвого сада", 220022]],
    ["Ужин",
        ["Кефир. Одна капля", 1], ["Лист салата на двоих", 2],
        ["Огурец без серединки", 9], ["Вода без газа. Поздно", 0],
        ["Пол-укропинки", 1], ["Один диетический сухарик", 19],
        ["Петрушка для свежести", 2], ["Чай без торта. Почти", 24]]
];
export function analyze(samples, rate) {
    if (!rate || samples.length < 0.1 * rate)
        return null;
    const frame = Math.max(1, Math.round(0.02 * rate));
    const energy = [];
    let peak = 0, loudest = 0, fingerprint = 2166136261;
    for (let i = 0; i < samples.length; i += frame) {
        let sum = 0;
        const end = Math.min(samples.length, i + frame);
        for (let j = i; j < end; j++) {
            const s = samples[j];
            peak = Math.max(peak, Math.abs(s));
            sum += s * s;
        }
        const rms = Math.sqrt(sum / (end - i));
        loudest = Math.max(loudest, rms);
        energy.push(rms);
        fingerprint = Math.imul(fingerprint ^ Math.round(10000 * rms), 16777619) >>> 0;
    }
    if (!Number.isFinite(peak) || loudest < 0.0015)
        return null;
    const threshold = Math.max(0.001, loudest * 0.23);
    let bursts = 0, gap = 6, active = 0;
    for (const rms of energy) {
        if (rms > threshold) {
            if (gap >= 6)
                bursts++;
            gap = 0;
            active++;
        }
        else
            gap++;
    }
    return {
        seconds: samples.length / rate,
        peakDb: Math.round(20 * Math.log10(peak)),
        bursts, activeSeconds: active * frame / rate, fingerprint
    };
}
export function buildReport(stats) {
    const { seconds, peakDb, bursts, activeSeconds, fingerprint } = stats;
    let seed = (fingerprint ^ Math.round(seconds * 1000) ^ (bursts << 16) ^ peakDb) >>> 0;
    function pick(count) {
        seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
        return Math.floor((seed / 4294967296) * count);
    }
    const rows = menu.map(([meal, ...options]) => {
        const [dish, kcal] = options[pick(options.length)];
        return { meal, dish, kcal };
    });
    let headline, line;
    if (peakDb < -26) {
        headline = "Тихий заговор";
        line = "Звук едва уловимый. Соседи пока думают, что это скрипнул паркет.";
    }
    else if (bursts >= 4) {
        headline = "Джазовый квартет";
        line = "Каждое блюдо сыграло соло. Ужин, кажется, вышел на бис.";
    }
    else if (bursts >= 2) {
        headline = "Двойное эхо";
        line = "Сначала высказался обед. Ужин немного помолчал и возразил.";
    }
    else if (activeSeconds < 0.36) {
        headline = "Коротко и по делу";
        line = "Даже микрофон не успел моргнуть. Зато повар всё понял.";
    }
    else if (activeSeconds >= 1.65) {
        headline = "Затяжное соло";
        line = "На одном дыхании. В середине записи дирижёр успел уйти на обед.";
    }
    else if (peakDb >= -5) {
        headline = "Громкая премьера";
        line = "Соседи сверху постучали в пол. Будем считать это аплодисментами.";
    }
    else {
        headline = "Бархатный баритон";
        line = "Мягкое вступление, уверенная середина. Послевкусие оценят в соседней комнате.";
    }
    return { stats, headline, line, rows, total: rows.reduce((n, r) => n + r.kcal, 0) };
}
// A tiny synthesizer for the demo. Slow pitch bends, flutter and low-pass noise.
export function example(rate, variant = 0) {
    const parts = [
        [[0.16, 0.96, 93, 48, 0.95], [1.50, 0.25, 138, 91, 0.72]],
        [[0.14, 0.19, 122, 80, 0.83], [0.48, 0.24, 93, 69, 0.98],
            [0.89, 0.17, 100, 67, 0.92], [1.26, 0.53, 74, 46, 1]],
        [[0.14, 2.15, 85, 38, 0.97]]
    ][variant % 3];
    const end = parts[parts.length - 1];
    const output = new Float32Array(Math.ceil((end[0] + end[1] + 0.2) * rate));
    let seed = 98;
    const random = () => {
        seed = Math.imul(48271, seed) >>> 0;
        return seed / 2147483648 - 1;
    };
    for (const [start, length, high, low, power] of parts) {
        let phase = 0, jitter = 0, air = 0, prev = 0;
        const first = Math.round(start * rate);
        for (let i = 0; i < rate * length; i++) {
            const t = i / rate, p = t / length;
            jitter += 0.012 * (random() - jitter);
            air += 0.105 * (random() - air);
            const freq = high + (low - high) * Math.pow(p, 0.45) +
                4 * Math.sin(31 * t) + 2.8 * Math.sin(91 * t) + jitter * 83;
            phase += Math.PI * 2 * freq / rate;
            const buzz = Math.tanh(2.5 * (Math.sin(phase) + 0.56 * Math.sin(phase * 2 + 0.2) +
                0.31 * Math.sin(phase * 3 + 0.6)));
            const flutter = 0.76 + 0.14 * Math.sin(111 * t) + 0.1 * Math.sin(173 * t);
            const env = Math.min(1, t / 0.025, (length - t) / Math.min(0.19, length / 2));
            prev += 0.12 * (buzz + air * 1.2 - prev);
            output[first + i] = 0.57 * prev * power * env * flutter;
        }
    }
    return output;
}
