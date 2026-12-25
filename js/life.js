// Daily life-math question types for critical thinking:
//   enough  够不够   — compare what we have with what we need (yes/no)
//   more    多几个   — compare two amounts, how many more?
//   bigger  哪个更大 — which is bigger? (sometimes a sum vs a number)
// Each carries a "你怎么知道的" reflection with picture-based reasons.
import { randInt, pick, shuffle } from "./rng.js";

export const LIFE_TYPES = ["enough", "more", "bigger"];

const ENOUGH_ITEMS = ["cookie", "strawberry", "apple", "carrot"];
const MORE_ITEMS = ["strawberry", "apple", "carrot", "banana", "orange"];
const ANIMALS = ["bunny", "bear", "kitten", "squirrel", "duck", "panda"];

function cap(settings) {
  return settings.level === "easy" ? 10 : 20;
}

/** 够不够: have vs need. Roughly half "enough", half "not enough", sometimes exactly enough. */
export function makeEnough(settings = {}, rng = Math.random, where = "story") {
  const max = cap(settings);
  if (where === "shop") {
    const wallet = randInt(rng, 5, Math.min(max, 15));
    const p1 = randInt(rng, 1, 9);
    const p2 = randInt(rng, 1, 9);
    let need = p1 + p2;
    const wantEnough = rng() < 0.5;
    // adjust wallet so the answer matches the desired outcome sometimes exactly
    let w = wallet;
    if (wantEnough && w < need) w = Math.min(20, need + randInt(rng, 0, 2));
    if (!wantEnough && w >= need) w = Math.max(1, need - randInt(rng, 1, 3));
    if (wantEnough && w < need) need = w; // fallback exact
    return {
      life: "enough", where, op: "add", a: w, b: need, wallet: w, prices: [p1, p2], need,
      answer: w >= need ? "yes" : "no", exact: w === need,
    };
  }
  const have = randInt(rng, 3, Math.min(max, 12));
  let need = randInt(rng, 2, Math.min(max, 12));
  if (rng() < 0.2) need = have;
  return {
    life: "enough", where, op: "sub", a: have, b: need, have, need,
    item: pick(rng, ENOUGH_ITEMS),
    answer: have >= need ? "yes" : "no", exact: have === need,
  };
}

/** 多几个: two aligned rows, how many more does the bigger one have? */
export function makeMore(settings = {}, rng = Math.random) {
  const max = cap(settings);
  const big = randInt(rng, 4, Math.min(max, 12));
  const diff = randInt(rng, 1, Math.min(5, big - 1));
  const small = big - diff;
  const [c1, c2] = shuffle(rng, ANIMALS).slice(0, 2);
  const firstIsBig = rng() < 0.5;
  const cand = [...new Set([diff + 1, diff - 1, diff + 2, big, small, diff + 3].filter((x) => x >= 0 && x !== diff))];
  const options = shuffle(rng, [diff, ...shuffle(rng, cand).slice(0, 3)]);
  return {
    life: "more", op: "sub", a: big, b: small, big, small, diff,
    rows: firstIsBig ? [{ who: c1, n: big }, { who: c2, n: small }] : [{ who: c1, n: small }, { who: c2, n: big }],
    askWho: firstIsBig ? c1 : c2,
    otherWho: firstIsBig ? c2 : c1,
    item: pick(rng, MORE_ITEMS),
    answer: diff,
    options,
  };
}

/** 哪个更大: compare two plates, or a simple sum against a number. */
export function makeBigger(settings = {}, rng = Math.random) {
  const max = cap(settings);
  const useSum = rng() < 0.45;
  const item = pick(rng, MORE_ITEMS);
  let left, right, sum = null;
  if (useSum) {
    const x = randInt(rng, 2, 6);
    const y = randInt(rng, 1, 6);
    sum = [x, y];
    left = x + y;
    right = randInt(rng, Math.max(2, left - 3), Math.min(max, left + 3));
  } else {
    left = randInt(rng, 2, Math.min(max, 10));
    right = randInt(rng, 2, Math.min(max, 10));
  }
  if (rng() < 0.15) right = left; // sometimes equal
  const answer = left > right ? "left" : right > left ? "right" : "same";
  return { life: "bigger", op: "sub", a: left, b: right, left, right, sum, item, answer };
}

export function makeLifeQuestion(type, settings = {}, rng = Math.random, where = "story") {
  if (type === "enough") return makeEnough(settings, rng, where);
  if (type === "more") return makeMore(settings, rng);
  return makeBigger(settings, rng);
}

/** Reasons for "你怎么知道的" — all picture-based and valid. */
export function lifeWhyReasons(q) {
  if (q.life === "enough") return ["pair", "countboth"];
  if (q.life === "more") return ["lineup", "countextra"];
  return ["look", "countboth"];
}

export function validateLife(q) {
  const errs = [];
  if (q.life === "enough") {
    const have = q.where === "shop" ? q.wallet : q.have;
    if ((have >= q.need ? "yes" : "no") !== q.answer) errs.push("enough answer wrong");
    if (q.where === "shop" && q.need !== q.prices[0] + q.prices[1]) errs.push("shop need mismatch");
    if (have < 1 || q.need < 1) errs.push("non-positive");
  } else if (q.life === "more") {
    if (q.big - q.small !== q.answer) errs.push("more answer wrong");
    if (q.answer < 1) errs.push("more diff < 1");
    if (q.options.length !== 4 || new Set(q.options).size !== 4 || !q.options.includes(q.answer)) errs.push("bad options");
    const ns = q.rows.map((r) => r.n).sort((x, y) => x - y);
    if (ns[0] !== q.small || ns[1] !== q.big) errs.push("rows mismatch");
  } else if (q.life === "bigger") {
    const exp = q.left > q.right ? "left" : q.right > q.left ? "right" : "same";
    if (exp !== q.answer) errs.push("bigger answer wrong");
    if (q.sum && q.sum[0] + q.sum[1] !== q.left) errs.push("sum mismatch");
  } else errs.push("unknown life type");
  return errs;
}

/** Parent "今日生活亲子一问": cycles through the four daily patterns by day. */
export const DAILY_PROMPTS = {
  zh: {
    enough: ["今天分水果时问问：这些够我们每人一个吗？", "出门前问问：带 5 块饼干，我们 3 个人每人一块，够不够？"],
    more: ["摆两排积木问问：哪排多？多几个？", "你的贴纸比我的多几个呀？"],
    bigger: ["两盘水果，哪盘更多？你是一眼看出来的吗？", "3 个苹果加 2 个苹果，和 6 个比，哪个更大？"],
    know: ["你怎么知道的？能讲给我听听吗？", "如果不数，你还有别的办法知道吗？"],
  },
  en: {
    enough: ["When sharing fruit today, ask: are there enough for one each?", "Before going out: 5 cookies, 3 people, one each. Is it enough?"],
    more: ["Lay out two rows of blocks: which row has more? How many more?", "How many more stickers do you have than me?"],
    bigger: ["Two plates of fruit: which has more? Did you see it at a glance?", "3 apples plus 2 apples, compared with 6: which is bigger?"],
    know: ["How do you know? Can you tell me?", "Is there another way to know without counting?"],
  },
};

export function dailyPrompt(date = new Date(), lang = "zh") {
  const order = ["enough", "more", "bigger", "know"];
  const day = Math.floor(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86400000);
  const type = order[((day % 4) + 4) % 4];
  const list = (DAILY_PROMPTS[lang] || DAILY_PROMPTS.zh)[type];
  return { type, prompts: list };
}
