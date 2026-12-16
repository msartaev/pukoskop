import type { Stats } from "./sound.js";

type Scene = readonly [headline: string, line: string];

// The headline and the punchline always travel together, including on the PNG.
const scenes = {
  quiet: [
    ["Кот хулиганит", "Все посмотрели на кота. Кот медленно повернулся и тоже посмотрел на тебя."],
    ["Пролетел сверчок", "Мимо микрофона пролетел сверчок. На вираже задел его коленкой."],
    ["Старый паркет", "Звук едва уловимый. Соседи пока думают, что это скрипнул паркет."],
    ["В читальном зале", "Библиотекарь подняла глаза и очень тактично перевернула страницу погромче."],
    ["Мышиный переезд", "За плинтусом крошечный грузчик сказал «оп» и подвинул шкаф на миллиметр."],
    ["Спящий режим", "Ребёнок даже не проснулся. Просто во сне натянул одеяло на нос."],
    ["Тайный агент", "Операция прошла бесшумно. Присутствие агента выдал спаниель."],
    ["Тихий час", "Воспитательница прошла между кроватками, открыла форточку и молча вышла."]
  ],
  series: [
    ["Печатает…", "Судя по паузам, кто-то набрал длинное сообщение, всё стёр и отправил «ок»."],
    ["Дятел на связи", "Дятел за окном отложил шишку. Дождался паузы. Ответил."],
    ["Семейный совет", "Высказались все. Последнее слово, как обычно, осталось за бабушкой."],
    ["Урок чечётки", "Хореограф попросил повторить. На этот раз с участием ног."],
    ["Касса свободна", "Кассир пробил все позиции. На последней попросил позвать Галю."],
    ["Голубиный сход", "На подоконник слетелись голуби. Один принёс протокол прошлого собрания."],
    ["Поезд тронулся", "Сначала застучали колёса. Потом в стакане тихонько зазвенела ложечка."],
    ["Джазовый квартет", "Каждое блюдо сыграло соло. Ужин, кажется, вышел на бис."]
  ],
  echo: [
    ["Перекличка", "Из-под дивана кто-то ответил. На всякий случай туда пока не заглядывай."],
    ["Домофон", "После первого сигнала бабушка спросила «Кто там?». После второго открыла."],
    ["Утка и селезень", "С берега позвали утку. Она отозвалась. До ближайшего пруда четыре километра."],
    ["Контрольный скрип", "Ты ещё раз подвигался на стуле, чтобы повторить звук. Получилось совсем другое."],
    ["Эхо в горах", "Первый звук ушёл в ущелье. Обратно вернулся с лёгким грузинским акцентом."],
    ["Режим повтора", "Лифт почти закрылся. Второй звук успел просунуть ногу в дверь."],
    ["Спор за ужином", "Сначала высказался обед. Ужин немного помолчал и возразил."],
    ["Автоответчик", "После короткого сигнала ты оставил ещё один короткий сигнал."]
  ],
  short: [
    ["Пробка вылетела", "Все потянулись за бокалами. Человек с шампанским всё ещё борется с фольгой."],
    ["Фото на паспорт", "Фотограф успел сказать только «Не улыбайтесь». Теперь придётся переснимать."],
    ["Мыльный пузырь", "Один пузырь лопнул. Остальные дети ловить передумали."],
    ["Судья дал свисток", "У телевизора потребовали повтор. Остальные резко возразили."],
    ["Одна кнопка", "На куртке расстегнулась кнопка. Судя по лицам пассажиров, версия рабочая."],
    ["Фокус с монеткой", "Раздался хлопок. Монетка осталась в руке, зато зрители исчезли."],
    ["Тост готов", "Все обернулись на тостер. Он обиделся. Его ещё вчера убрали в шкаф."],
    ["Хлопок в зале", "Кто-то один начал аплодировать и сразу понял, что спектакль ещё идёт."]
  ],
  long: [
    ["Баржа в тумане", "Капитан дал протяжный гудок. На кухне ему ответил закипевший чайник."],
    ["Сдувается матрас", "К концу записи гости на надувном матрасе уже лежали на полу."],
    ["Зависла клавиша", "Органист ушёл на обед. В соборе всё ещё звучит нота фа."],
    ["Переезд сверху", "Соседи опять тащат шкаф. По длительности звука уже должны быть у метро."],
    ["Взлёт разрешён", "Самолёт долго набирал скорость. Диван остался на месте, но подлокотник дрогнул."],
    ["Растянули мехи", "Баянист уже свёл руки вместе. А звук всё шёл."],
    ["Голосовое от папы", "Мама успела прослушать на двойной скорости и написать «Короче, что купить?»."],
    ["Длинный гудок", "Жильцы успели найти источник звука, обсудить его в чате и создать второй чат."]
  ],
  loud: [
    ["Гроза в квартире", "Пёс спрятался под ванну. Кот остался у окна ждать молнию."],
    ["Во дворе тревога", "Под окнами сработала сигнализация. У велосипеда."],
    ["Соседи в курсе", "Соседи сверху постучали в пол. Будем считать это аплодисментами."],
    ["Звонок на перемену", "В соседней школе дети вышли из класса. Учитель объяснять ничего не стал."],
    ["Открытие сезона", "С балкона крикнули «Ура!». Потом долго ждали салют."],
    ["Громкая связь", "На совещании попросили выключить микрофон. Он уже был выключен."],
    ["Будильник", "Проснулись все, кроме человека, которому через пять минут на работу."],
    ["Кино в объёме", "В последнем ряду подпрыгнул попкорн. Реклама кинотеатра ещё не началась."]
  ],
  hum: [
    ["Шмель в отпуске", "В комнату влетел упитанный шмель. Сделал круг и сел отдышаться на диван."],
    ["Холодильник", "На кухне привычно загудело. Холодильник в это время размораживался на балконе."],
    ["Кит на связи", "Где-то в Тихом океане синий кит остановился, прислушался и сменил курс."],
    ["Робот-пылесос", "Из-под кровати выехал робот-пылесос. Видимо, услышал команду на родном языке."],
    ["Репетиция хора", "Хормейстер довольно кивнул и попросил басов на этот раз встать."],
    ["Мопед у подъезда", "С третьей попытки мопед завёлся. Ключи всё это время лежали в прихожей."],
    ["Кофе готовится", "Бариста подставил чашку. Кофемашина удивлённо замолчала."],
    ["Сонный медведь", "В берлоге перевернулись на другой бок. В палатке напротив тоже. Очень медленно."]
  ]
} as const satisfies Record<string, readonly Scene[]>;

export const sceneList: readonly Scene[] = Object.values(scenes).flat();
type Kind = keyof typeof scenes;

function classify({peakDb, bursts, activeSeconds}: Stats): Kind {
  if (peakDb < -26) return "quiet";
  if (bursts >= 4) return "series";
  if (bursts >= 2) return "echo";
  if (activeSeconds < 0.36) return "short";
  if (activeSeconds >= 1.65) return "long";
  if (peakDb >= -5) return "loud";
  return "hum";
}

type SceneStorage = Pick<Storage, "getItem" | "setItem">;
type Rotation = { used: number[]; recent: number[] };

function restore(raw: string | null, size: number): Rotation | undefined {
  if (!raw) return;
  try {
    const data = JSON.parse(raw);
    const valid = (list: unknown, limit: number) => Array.isArray(list)
      && list.length <= limit && new Set(list).size === list.length
      && list.every(i => Number.isInteger(i) && i >= 0 && i < size);
    if (valid(data?.used, size) && valid(data?.recent, Math.floor(size / 2))) {
      return {used: data.used, recent: data.recent};
    }
  } catch { /* Ignore broken or obsolete state. */ }
  return undefined;
}

function previousScene(kind: Kind, size: number): number[] {
  // The old tab-local cursor pointed to the next scene, not the last one shown.
  try {
    const cursor = globalThis.sessionStorage?.getItem("pukoskop.scene." + kind);
    if (cursor && /^[0-9]+$/.test(cursor) && Number(cursor) < size) {
      return [(Number(cursor) + size - 1) % size];
    }
  } catch { /* Private browsing may disable storage. */ }
  return [];
}

export function createScenePicker(storage?: SceneStorage, random = Math.random) {
  const memory = new Map<Kind, Rotation>();
  return (stats: Stats): Scene => {
    const kind = classify(stats);
    const pool = scenes[kind];
    const key = "pukoskop.scenes.v2." + kind;
    // Read on every draw so sequential visits in different tabs share progress.
    let saved: Rotation | undefined;
    try { saved = restore(storage?.getItem(key) ?? null, pool.length); }
    catch { storage = undefined; }
    const state = saved ?? memory.get(kind) ?? {used: [], recent: previousScene(kind, pool.length)};
    if (state.used.length === pool.length) state.used = [];

    // Draw without replacement. Keep the recent half of the previous round
    // out of reach at the boundary, even when only one type of sound occurs.
    const unused = pool.map((_, i) => i).filter(i => !state.used.includes(i));
    const fresh = unused.filter(i => !state.recent.includes(i));
    const options = fresh.length ? fresh : unused;
    const index = options[Math.floor(random() * options.length)];
    state.used.push(index);
    state.recent = [...state.recent, index].slice(-Math.floor(pool.length / 2));
    memory.set(kind, state);
    try { storage?.setItem(key, JSON.stringify(state)); }
    catch { storage = undefined; }
    return pool[index];
  };
}

function browserStorage(): SceneStorage | undefined {
  try { if (globalThis.localStorage) return globalThis.localStorage; } catch { /* Try tab storage. */ }
  try { return globalThis.sessionStorage; } catch { return undefined; }
}

export const nextScene = createScenePicker(browserStorage());
