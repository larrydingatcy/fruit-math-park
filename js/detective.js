// 侦探故事题: story problems with one harmless irrelevant detail (a distractor),
// training the child to tell relevant from irrelevant information.
import { generateQuestion, makeOptions } from "./questions.js";
import { randInt, pick, shuffle } from "./rng.js";

export const DETECTIVE_PROB = 0.3;

export const DETECTIVE_STORIES = [
  { id: "det-basket-fruit", op: "add", character: "bunny", itemA: "apple", itemB: "orange", distractor: "butterfly",
    zh: "篮子里有 {a} 个苹果和 {b} 个橘子，旁边停着 {d} 只小蝴蝶。一共有几个水果？",
    en: "There are {a} apples and {b} oranges in the basket, and {d} little butterflies are resting nearby. How many pieces of fruit are there?" },
  { id: "det-picnic-snacks", op: "add", character: "bear", itemA: "strawberry", itemB: "cookie", distractor: "flower",
    zh: "野餐垫上有 {a} 颗草莓和 {b} 块饼干，旁边开着 {d} 朵小花。草莓和饼干一共有几个？",
    en: "There are {a} strawberries and {b} cookies on the picnic blanket, and {d} little flowers bloom nearby. How many strawberries and cookies are there altogether?" },
  { id: "det-pond-friends", op: "add", character: "duck", itemA: "duck", itemB: "frog", distractor: "fish",
    zh: "池塘边有 {a} 只小鸭和 {b} 只青蛙，水里还有 {d} 条小鱼。岸上的小鸭和青蛙一共有几只？",
    en: "By the pond there are {a} ducklings and {b} frogs, and {d} little fish swim in the water. How many ducklings and frogs are on the bank?" },
  { id: "det-apple-birds", op: "sub", character: "hedgehog", itemA: "apple", itemB: "apple", distractor: "bird",
    zh: "树上有 {a} 个苹果，小刺猬摘走了 {b} 个。旁边的树枝上停着 {d} 只小鸟。树上还剩几个苹果？",
    en: "There are {a} apples on the tree, and the hedgehog picks {b}. {d} little birds are sitting on a branch nearby. How many apples are left on the tree?" },
  { id: "det-carrot-butterfly", op: "sub", character: "bunny", itemA: "carrot", itemB: "carrot", distractor: "butterfly",
    zh: "小兔有 {a} 根胡萝卜，吃掉了 {b} 根。草地上飞来了 {d} 只蝴蝶。小兔还剩几根胡萝卜？",
    en: "The bunny has {a} carrots and eats {b}. {d} butterflies flutter over the grass. How many carrots does the bunny have left?" },
  { id: "det-cookie-flowers", op: "sub", character: "kitten", itemA: "cookie", itemB: "cookie", distractor: "flower",
    zh: "盘子里有 {a} 块饼干，小猫吃掉了 {b} 块。窗台上摆着 {d} 朵花。盘子里还剩几块饼干？",
    en: "There are {a} cookies on the plate, and the kitten eats {b}. There are {d} flowers on the windowsill. How many cookies are left on the plate?" },
];

export function detectiveStoriesFor(op) {
  return DETECTIVE_STORIES.filter((s) => s.op === op);
}

export function fillDetective(story, lang, a, b, d) {
  const tpl = lang === "en" ? story.en : story.zh;
  return tpl.replaceAll("{a}", String(a)).replaceAll("{b}", String(b)).replaceAll("{d}", String(d));
}

/** Build a detective story round on top of a normal question. */
export function makeDetectiveQuestion(settings = {}, progress = {}, rng = Math.random, base = null, pool = null) {
  const q = base ? { ...base } : generateQuestion(settings, progress, rng);
  const source = Array.isArray(pool) && pool.length ? pool : DETECTIVE_STORIES;
  const matching = source.filter((s) => s.op === q.op);
  const story = pick(rng, matching.length ? matching : detectiveStoriesFor(q.op));
  // Irrelevant detail: 1–4, and different from the answer so it is a real distractor.
  let d = randInt(rng, 1, 4);
  if (d === q.answer) d = d === 4 ? 3 : d + 1;
  const options = makeOptions(q.answer, rng, { max: 20 });
  // Put the distractor number among the choices when it fits, so filtering matters.
  if (!options.includes(d)) {
    const idx = options.findIndex((o) => o !== q.answer);
    options[idx] = d;
  }
  return {
    ...q,
    detective: true,
    story,
    d,
    item: story.itemA,
    itemB: story.itemB,
    distractor: story.distractor,
    options: shuffle(rng, options),
  };
}

export function validateDetective(q) {
  const errs = [];
  if (!q.detective) errs.push("not detective");
  if (!q.story || q.story.op !== q.op) errs.push("story op mismatch");
  if (!(q.d >= 1 && q.d <= 4)) errs.push("distractor count out of range");
  if (q.d === q.answer) errs.push("distractor equals answer");
  const truth = q.op === "add" ? q.a + q.b : q.a - q.b;
  if (q.answer !== truth) errs.push("answer uses irrelevant detail");
  if (q.options.length !== 4 || new Set(q.options).size !== 4) errs.push("bad options");
  if (!q.options.includes(q.answer)) errs.push("answer missing");
  const text = fillDetective(q.story, "zh", q.a, q.b, q.d);
  if (/\{\w\}/.test(text)) errs.push("unfilled placeholder");
  if (!text.includes(String(q.d))) errs.push("distractor not mentioned");
  return errs;
}
