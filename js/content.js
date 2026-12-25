// Data-driven content packs.
// A future routine updates public/content-pack.json; `npm run build` copies it to ./content-pack.json.
// At runtime the game fetches ./content-pack.json and merges it safely into the built-in pools.
// Anything invalid is skipped; if the file is missing/offline/broken, built-ins are used unchanged.
import { STORIES } from "./stories.js";
import { DETECTIVE_STORIES } from "./detective.js";

export const BUILTIN_THEME = {
  id: "fruit-park",
  titleZh: "水果数学乐园",
  titleEn: "Fruit Math Park",
  subtitleZh: "和小动物一起玩加法、学减法",
  subtitleEn: "Play addition and learn subtraction with animal friends",
  badgeEmoji: "🍓",
  accentColor: "#ff8fab",
};

const CHARACTERS = ["bunny", "kitten", "bear", "duck", "squirrel", "bird", "panda", "monkey", "hedgehog", "frog", "penguin", "puppy", "bee", "owl", "robot"];
const ITEMS = ["strawberry", "apple", "banana", "orange", "grape", "watermelon", "carrot", "cookie", "acorn", "bamboo", "mushroom", "flower", "balloon", "fish", "cherry", "cake", "duck", "bird"];
const DISTRACTORS = ["butterfly", "flower", "bird", "fish", "bee"];
const SCENES = ["grass", "tree", "pond", "orchard", "picnic", "sky"];
const LIFE_KINDS = { enough: "enough", more_than: "more", more: "more", bigger: "bigger" };
const PROMPT_TYPES = ["enough", "more", "bigger", "know"];

const isStr = (v, max = 400) => typeof v === "string" && v.trim().length > 0 && v.length <= max;
const isInt = (v, min, max) => Number.isInteger(v) && v >= min && v <= max;
const hasPlaceholders = (s, keys) => keys.every((k) => s.includes("{" + k + "}"));
const safeColor = (c) => typeof c === "string" && /^#[0-9a-fA-F]{3,8}$/.test(c);

function validTheme(t) {
  if (!t || typeof t !== "object") return null;
  if (!isStr(t.titleZh, 40)) return null;
  return {
    id: isStr(t.id, 40) ? t.id : "theme",
    titleZh: t.titleZh.trim(),
    titleEn: isStr(t.titleEn, 60) ? t.titleEn.trim() : t.titleZh.trim(),
    subtitleZh: isStr(t.subtitleZh, 60) ? t.subtitleZh.trim() : "",
    subtitleEn: isStr(t.subtitleEn, 80) ? t.subtitleEn.trim() : "",
    badgeEmoji: isStr(t.badgeEmoji, 8) ? t.badgeEmoji : "🍓",
    accentColor: safeColor(t.accentColor) ? t.accentColor : BUILTIN_THEME.accentColor,
  };
}

function validStory(s, i) {
  if (!s || typeof s !== "object") return null;
  const kind = s.kind || s.type || "story";
  const op = s.op === "sub" ? "sub" : s.op === "add" ? "add" : null;
  if (!isStr(s.zh) || !isStr(s.en)) return null;
  if (LIFE_KINDS[kind]) {
    const id = isStr(s.id, 60) ? s.id : `pack-life-${i}`;
    return { id, kind: "life", life: LIFE_KINDS[kind], op: op || null, zh: s.zh, en: s.en, fromPack: true };
  }
  if (!op) return null;
  const id = isStr(s.id, 60) ? s.id : `pack-${kind}-${i}`;
  const character = CHARACTERS.includes(s.character) ? s.character : "bunny";
  if (kind === "detective") {
    if (!hasPlaceholders(s.zh, ["a", "b", "d"]) || !hasPlaceholders(s.en, ["a", "b"])) return null;
    return {
      id, op, character, detective: true,
      itemA: ITEMS.includes(s.itemA) ? s.itemA : "apple",
      itemB: ITEMS.includes(s.itemB) ? s.itemB : (ITEMS.includes(s.itemA) ? s.itemA : "orange"),
      distractor: DISTRACTORS.includes(s.distractor) ? s.distractor : "butterfly",
      zh: s.zh, en: s.en, fromPack: true,
    };
  }
  if (LIFE_KINDS[kind]) {
    return { id, kind: "life", life: LIFE_KINDS[kind], op, zh: s.zh, en: s.en, character, item: ITEMS.includes(s.item) ? s.item : "strawberry", fromPack: true };
  }
  if (kind !== "story") return null;
  if (!hasPlaceholders(s.zh, ["a", "b"]) || !hasPlaceholders(s.en, ["a", "b"])) return null;
  return {
    id, op, character,
    item: ITEMS.includes(s.item) ? s.item : "strawberry",
    scene: SCENES.includes(s.scene) ? s.scene : "grass",
    zh: s.zh, en: s.en, fromPack: true,
  };
}

function validJudge(j, i) {
  if (!j || typeof j !== "object") return null;
  const op = j.op === "sub" ? "sub" : j.op === "add" ? "add" : null;
  if (!op) return null;
  const out = {
    id: isStr(j.id, 60) ? j.id : `pack-judge-${i}`,
    op,
    character: CHARACTERS.includes(j.character) ? j.character : "owl",
    item: ITEMS.includes(j.item) ? j.item : null,
    style: j.style === "story" ? "story" : "equation",
    zh: isStr(j.zh) ? j.zh : null,
    en: isStr(j.en) ? j.en : null,
    fromPack: true,
  };
  if (j.a !== undefined || j.b !== undefined || j.claimed !== undefined) {
    if (!isInt(j.a, 1, 20) || !isInt(j.b, 1, 20)) return null;
    if (op === "add" && j.a + j.b > 20) return null;
    if (op === "sub" && j.b >= j.a) return null;
    const answer = op === "add" ? j.a + j.b : j.a - j.b;
    const claimed = j.claimed === undefined ? answer : j.claimed;
    if (!isInt(claimed, 0, 40)) return null;
    Object.assign(out, { a: j.a, b: j.b, claimed, answer, fixed: true });
  }
  return out;
}

function validPrompt(p) {
  if (typeof p === "string") return isStr(p, 200) ? { type: null, zh: p.trim(), en: p.trim() } : null;
  if (!p || typeof p !== "object" || !isStr(p.zh, 200)) return null;
  return {
    type: PROMPT_TYPES.includes(p.type) ? p.type : null,
    zh: p.zh.trim(),
    en: isStr(p.en, 240) ? p.en.trim() : p.zh.trim(),
  };
}

/** Built-in content pools (solid fallback). */
export function builtinContent() {
  return {
    packVersion: "builtin",
    updatedAt: null,
    theme: { ...BUILTIN_THEME },
    stories: STORIES.map((s) => ({ ...s })),
    detectiveStories: DETECTIVE_STORIES.map((s) => ({ ...s })),
    lifeTemplates: [],
    judgeItems: [],
    parentPrompts: [],
    source: "builtin",
    skipped: 0,
  };
}

/**
 * Pure helper: validate a content pack and merge it into the built-in content.
 * Never throws; invalid entries are skipped and counted in `skipped`.
 */
export function mergeContentPack(pack, base = builtinContent()) {
  const out = {
    ...base,
    theme: { ...base.theme },
    stories: base.stories.slice(),
    detectiveStories: base.detectiveStories.slice(),
    lifeTemplates: base.lifeTemplates.slice(),
    judgeItems: base.judgeItems.slice(),
    parentPrompts: base.parentPrompts.slice(),
  };
  if (!pack || typeof pack !== "object" || Array.isArray(pack)) return out;
  let skipped = 0;
  if (isStr(pack.packVersion, 40)) out.packVersion = pack.packVersion.trim();
  if (isStr(pack.updatedAt, 40) && !Number.isNaN(Date.parse(pack.updatedAt))) out.updatedAt = pack.updatedAt;
  const theme = validTheme(pack.theme);
  if (theme) out.theme = theme;
  else if (pack.theme !== undefined) skipped++;

  const ids = new Set([...out.stories, ...out.detectiveStories].map((s) => s.id));
  const extras = Array.isArray(pack.extraStories) ? pack.extraStories : [];
  if (pack.extraStories !== undefined && !Array.isArray(pack.extraStories)) skipped++;
  extras.forEach((s, i) => {
    const v = validStory(s, i);
    if (!v || ids.has(v.id)) { skipped++; return; }
    ids.add(v.id);
    if (v.detective) out.detectiveStories.push(v);
    else if (v.kind === "life") out.lifeTemplates.push(v);
    else out.stories.push(v);
  });

  const judges = Array.isArray(pack.extraJudgeItems) ? pack.extraJudgeItems : [];
  if (pack.extraJudgeItems !== undefined && !Array.isArray(pack.extraJudgeItems)) skipped++;
  const jids = new Set();
  judges.forEach((j, i) => {
    const v = validJudge(j, i);
    if (!v || jids.has(v.id)) { skipped++; return; }
    jids.add(v.id);
    out.judgeItems.push(v);
  });

  const prompts = Array.isArray(pack.extraParentPrompts) ? pack.extraParentPrompts : [];
  if (pack.extraParentPrompts !== undefined && !Array.isArray(pack.extraParentPrompts)) skipped++;
  prompts.forEach((p) => {
    const v = validPrompt(p);
    if (!v) { skipped++; return; }
    out.parentPrompts.push(v);
  });

  out.source = "pack";
  out.skipped = skipped;
  return out;
}

/** Runtime loader with graceful fallback. */
export async function loadContentPack(fetchFn = (typeof fetch !== "undefined" ? fetch : null), url = "./content-pack.json") {
  const base = builtinContent();
  if (!fetchFn) return base;
  try {
    const res = await fetchFn(url, { cache: "no-cache" });
    if (!res || !res.ok) return base;
    const pack = await res.json();
    return mergeContentPack(pack, base);
  } catch {
    return base;
  }
}

// Active content (starts as built-in, replaced after load).
let active = builtinContent();
export function getContent() { return active; }
export function setContent(c) { active = c; }
