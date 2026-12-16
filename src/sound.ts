import { nextScene, sceneList } from "./events.js";
import { meals, pantry } from "./pantry.js";

export interface Stats {
  seconds: number;
  peakDb: number;
  bursts: number;
  activeSeconds: number;
  fingerprint: number;
}

// Keep the choice separate from the display text so switching languages
// never draws another scene or changes a portion.
export type Recipe = { tasting: number } | { group: number; food: number; preparation: number };
const groupsByIndex = pantry.flat();

export interface Meal {
  recipe: Recipe;
  meal: string;
  dish: string;
  grams: number;
  kcal: number;
}

export interface Report {
  stats: Stats;
  sceneIndex: number;
  headline: string;
  line: string;
  rows: Meal[];
  total: number;
  totalGrams: number;
}

// The introductory demos feature two tasting menus. All further demos use
// the same seeded recipe selection as a microphone recording or uploaded file.
const tastings: [string, number, number][][] = [
  [
    ["1 яблоко", 155, 52],
    ["Гороховый суп с музыкой внутри", 380, 85],
    ["Сорбет «22 ряда вишнёвого сада»", 120, 144],
    ["Вода без газа. Поздно", 250, 0]
  ],
  [
    ["Сырники на молоке единорога", 180, 218],
    ["Лазанья из слоёв атмосферы", 325, 139],
    ["Икра голодного скорпиона", 45, 264],
    ["Роллы с тенью тунца", 240, 156]
  ]
];

export const dailyLimit = 5000;

export function analyze(samples: Float32Array, rate: number): Stats | null {
  if (!rate || samples.length < 0.1 * rate) return null;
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
  if (!Number.isFinite(peak) || loudest < 0.0015) return null;
  const threshold = Math.max(0.001, loudest * 0.23);
  let bursts = 0, gap = 6, active = 0;
  for (const rms of energy) {
    if (rms > threshold) {
      if (gap >= 6) bursts++;
      gap = 0;
      active++;
    } else gap++;
  }
  return {
    seconds: samples.length / rate,
    peakDb: Math.round(20 * Math.log10(peak)),
    bursts, activeSeconds: active * frame / rate, fingerprint
  };
}

export function buildReport(stats: Stats, demoIndex?: number): Report {
  const {seconds, peakDb, bursts, fingerprint} = stats;
  let seed = (fingerprint ^ Math.round(seconds * 1000) ^ (bursts << 16) ^ peakDb) >>> 0;
  function pick(count: number) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return Math.floor((seed / 4294967296) * count);
  }
  const tasting = demoIndex === undefined ? undefined : tastings[demoIndex];
  let remaining = dailyLimit;
  const rows = meals.map((meal, index) => {
    const groups = pantry[index];
    const group = groups[pick(groups.length)];
    const foodIndex = pick(group.foods.length);
    const preparationIndex = pick(group.preparations.length);
    const [food, value] = group.foods[foodIndex];
    const preparation = group.preparations[preparationIndex];
    const recipe: Recipe = tasting
      ? {tasting: tastings.indexOf(tasting) * meals.length + index}
      : {group: groupsByIndex.indexOf(group), food: foodIndex, preparation: preparationIndex};
    const size = group.min + 5 * pick(1 + Math.floor((group.max - group.min) / 5));
    const [dish, portion, density] = tasting?.[index] ?? [food + " " + preparation, size, value];
    // Reserve room for the remaining courses, even if the catalog grows.
    const grams = Math.min(portion, remaining - 5 * (meals.length - index - 1));
    remaining -= grams;
    return {recipe, meal, dish, grams, kcal: Math.round(density * grams / 100)};
  });
  const scene = nextScene(stats);
  const [headline, line] = scene;
  const total = rows.reduce((sum, row) => sum + row.kcal, 0);
  return {stats, sceneIndex: sceneList.indexOf(scene), headline, line, rows, total, totalGrams: dailyLimit - remaining};
}

// A tiny synthesizer for the demo. Slow pitch bends, flutter and low-pass noise.
export function example(rate: number, variant = 0): Float32Array {
  const parts = [
    [[0.16, 0.96, 93, 48, 0.95], [1.50, 0.25, 138, 91, 0.72]],
    [[0.14, 0.19, 122, 80, 0.83], [0.48, 0.24, 93, 69, 0.98],
      [0.89, 0.17, 100, 67, 0.92], [1.26, 0.53, 74, 46, 1]],
    [[0.14, 0.57, 178, 126, 0.058]],
    [[0.14, 2.15, 85, 38, 0.97]],
    [[0.17, 0.24, 136, 84, 0.86]],
    [[0.14, 0.91, 87, 43, 1.02]],
    [[0.12, 1.21, 107, 69, 0.49]]
  ][variant % 7];
  const end = parts[parts.length - 1];
  const output = new Float32Array(Math.ceil((end[0] + end[1] + 0.2) * rate));
  const round = Math.floor(variant / 7);
  let seed = 98 + 983 * round;
  const pitch = round === 0 ? 1 : 0.81 + ((round * 17) % 39) / 100;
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
      phase += Math.PI * 2 * freq * pitch / rate;
      const buzz = Math.tanh(2.5 * (Math.sin(phase) + 0.56 * Math.sin(phase*2 + 0.2) +
                     0.31 * Math.sin(phase*3 + 0.6)));
      const flutter = 0.76 + 0.14 * Math.sin(111*t) + 0.1 * Math.sin(173*t);
      const env = Math.min(1, t / 0.025, (length-t) / Math.min(0.19, length/2));
      prev += 0.12 * (buzz + air * 1.2 - prev);
      output[first + i] = 0.57 * prev * power * env * flutter;
    }
  }
  return output;
}
