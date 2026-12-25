// "Little Teacher: Judge & Fix" mode, with critical-thinking design.
// An animal — or a confident "expert" (博士猫头鹰 Dr. Owl / 小机器人 Robo-Helper) —
// states a conclusion. ~50% true, ~50% false. False conclusions are either
// off by 1–2 (never negative) or mix up + and − (claimed = the other operation).
// Step 1: judge right/wrong. Step 2: fix. Step 3 (quick, optional): "How did you know?"
import { generateQuestion, makeOptions } from "./questions.js";
import { storiesFor } from "./stories.js";
import { pick, shuffle, randInt } from "./rng.js";

export const TRUE_PROB = 0.5;
export const EXPERT_PROB = 0.5;
export const EXPERTS = ["owl", "robot"];

const JUDGES = ["bear", "bunny", "kitten", "squirrel", "duck", "panda", "monkey", "penguin", "puppy", "frog", "hedgehog"];

/** Make a wrong claimed answer: off by 1 or 2, never negative, never equal to the truth. */
export function wrongClaim(answer, rng) {
  const deltas = shuffle(rng, [-2, -1, 1, 2]);
  for (const d of deltas) {
    const c = answer + d;
    if (c >= 0 && c <= 22) return c;
  }
  return answer + 1;
}

/** The result you get if you use the wrong operation sign. */
export function swappedResult(op, a, b) {
  return op === "add" ? a - b : a + b;
}

export function makeJudgeQuestion(settings = {}, progress = {}, rng = Math.random, content = null) {
  const base = generateQuestion(settings, progress, rng);
  const isTrue = rng() < TRUE_PROB;
  const expert = rng() < EXPERT_PROB;
  let errorType = "none";
  let claimed = base.answer;
  let logicKind = null;
  if (!isTrue) {
    const roll = rng();
    const swap = swappedResult(base.op, base.a, base.b);
    const swapOk = swap >= 0 && swap !== base.answer && swap <= 30;
    if (roll < 0.36) {
      // "这个数字合理吗？" traps: spot the error by pure logic, before counting.
      const kinds = base.op === "sub" ? ["sub-bigger", "wild"] : ["add-smaller", "wild"];
      logicKind = pick(rng, kinds);
      errorType = "logic";
      if (logicKind === "sub-bigger") {
        claimed = base.a + randInt(rng, 1, 3);
      } else if (logicKind === "add-smaller") {
        const big = Math.max(base.a, base.b);
        claimed = Math.max(0, big - randInt(rng, 1, Math.min(2, big)));
        if (claimed >= big) claimed = Math.max(0, big - 1);
      } else {
        claimed = base.answer + randInt(rng, 8, 12);
      }
      if (claimed === base.answer) { claimed = base.answer + 9; }
    } else if (swapOk && roll < 0.62) {
      errorType = "sign";
      claimed = swap;
    } else {
      errorType = "off";
      claimed = wrongClaim(base.answer, rng);
    }
  }
  const style = rng() < 0.5 ? "equation" : "story";
  const storyPool = content && Array.isArray(content.stories) && content.stories.length ? content.stories : null;
  const storyMatch = storyPool ? storyPool.filter((s) => s.op === base.op) : [];
  const story = pick(rng, storyMatch.length ? storyMatch : storiesFor(base.op));
  const speaker = expert
    ? pick(rng, EXPERTS)
    : story.character && JUDGES.includes(story.character) ? story.character : pick(rng, JUDGES);
  const q = {
    mode: "judge",
    op: base.op,
    a: base.a,
    b: base.b,
    answer: base.answer,
    stage: base.stage,
    isTrue,
    claimed,
    errorType,
    logicKind,
    expert,
    style,
    story,
    item: story.item,
    character: speaker,
  };
  // Fix-step options: the right answer, the speaker's wrong claim, and nearby distractors.
  let opts = makeOptions(q.answer, rng, { max: 20 });
  if (!isTrue && !opts.includes(claimed)) {
    const idx = opts.findIndex((o) => o !== q.answer);
    opts = opts.slice();
    opts[idx] = claimed;
  }
  q.options = shuffle(rng, opts);
  q.equation = q.op === "add" ? `${q.a} + ${q.b} = ${claimed}` : `${q.a} − ${q.b} = ${claimed}`;
  return q;
}

/** Story text with the question turned into the speaker's conclusion. */
export function judgeStoryText(q, lang) {
  const s = q.story;
  const tpl = lang === "en" ? s.en : s.zh;
  if (!tpl) return q.equation;
  const filled = tpl.replaceAll("{a}", String(q.a)).replaceAll("{b}", String(q.b)).replaceAll("{claimed}", String(q.claimed));
  if (tpl.includes("{claimed}")) return filled;
  if (lang === "en") {
    return filled.replace(/How many[^.?]*\?/i, `I think the answer is ${q.claimed}.`);
  }
  return filled.replace(/几/, String(q.claimed)).replace(/？\s*$/, "。");
}

/**
 * "你是怎么发现的？" reasons. All offered reasons are valid ways of checking,
 * so any tap earns the detective praise. The reason matching the error type comes first.
 */
export function whyReasons(q) {
  if (q.errorType === "logic") {
    const match = q.logicKind === "sub-bigger" ? "fewer" : q.logicKind === "add-smaller" ? "more" : "wild";
    return [match, "counted", "picture"];
  }
  const match = q.errorType === "sign" ? "sign" : "off";
  return [match, "recount", "picture"];
}

export function createJudgeState(q) {
  return { phase: "judge", isTrue: q.isTrue, answer: q.answer, mistakes: 0, judgedRight: false, why: null };
}

/** choice: "right" | "wrong" */
export function judge(state, choice) {
  if (state.phase !== "judge") return { state, result: "ignored" };
  const saysTrue = choice === "right";
  if (saysTrue === state.isTrue) {
    if (state.isTrue) return { state: { ...state, phase: "done", judgedRight: true }, result: "correct" };
    return { state: { ...state, phase: "fix", judgedRight: true }, result: "spotted" };
  }
  return { state: { ...state, mistakes: state.mistakes + 1 }, result: "retry" };
}

export function fix(state, choice) {
  if (state.phase !== "fix") return { state, result: "ignored" };
  if (choice === state.answer) return { state: { ...state, phase: "why" }, result: "fixed" };
  return { state: { ...state, mistakes: state.mistakes + 1 }, result: "retry" };
}

/** Quick reflection step. Any offered reason (or skip) finishes the round. */
export function answerWhy(state, reason) {
  if (state.phase !== "why") return { state, result: "ignored" };
  return { state: { ...state, phase: "done", why: reason || "skip" }, result: "reflected" };
}

/** Check a judge question's internal consistency. Returns list of problems. */
export function validateJudgeQuestion(q) {
  const errs = [];
  const truth = q.op === "add" ? q.a + q.b : q.a - q.b;
  if (q.answer !== truth) errs.push("answer mismatch");
  if (q.claimed < 0) errs.push("negative claim");
  if (q.isTrue) {
    if (q.claimed !== q.answer) errs.push("true statement has wrong claim");
    if (q.errorType !== "none") errs.push("true statement has error type");
  } else {
    if (q.claimed === q.answer) errs.push("false statement has right claim");
    if (q.errorType === "off") {
      const d = Math.abs(q.claimed - q.answer);
      if (d < 1 || d > 2) errs.push("off error not off by 1-2");
    } else if (q.errorType === "logic") {
      if (q.logicKind === "sub-bigger") {
        if (q.op !== "sub") errs.push("sub-bigger on addition");
        if (!(q.claimed > q.a)) errs.push("sub-bigger claim not bigger than start");
      } else if (q.logicKind === "add-smaller") {
        if (q.op !== "add") errs.push("add-smaller on subtraction");
        if (!(q.claimed < Math.max(q.a, q.b))) errs.push("add-smaller claim not smaller than a part");
      } else if (q.logicKind === "wild") {
        if (q.claimed - q.answer < 8) errs.push("wild claim not far enough");
      } else errs.push("logic error missing kind");
    } else if (q.errorType === "sign") {
      if (q.claimed !== swappedResult(q.op, q.a, q.b)) errs.push("sign error claim mismatch");
    } else errs.push("false statement missing error type");
  }
  if (q.expert && !EXPERTS.includes(q.character)) errs.push("expert speaker mismatch");
  if (!Array.isArray(q.options) || q.options.length !== 4 || new Set(q.options).size !== 4) errs.push("bad options");
  else if (!q.options.includes(q.answer)) errs.push("answer missing from options");
  if (q.options && q.options.some((o) => o < 0)) errs.push("negative option");
  return errs;
}

/**
 * Turn a fixed content-pack judge item into a full judge question.
 * Classifies the claim: true / off-by-1-2 / sign mix-up / logic trap.
 */
export function judgeFromPackItem(item, rng = Math.random) {
  const answer = item.op === "add" ? item.a + item.b : item.a - item.b;
  const claimed = item.claimed;
  let isTrue = claimed === answer;
  let errorType = "none";
  let logicKind = null;
  if (!isTrue) {
    // Logic traps win over "sign mix-up" when the claim is unreasonable at a glance.
    if (item.op === "sub" && claimed > item.a) { errorType = "logic"; logicKind = "sub-bigger"; }
    else if (item.op === "add" && claimed < Math.max(item.a, item.b)) { errorType = "logic"; logicKind = "add-smaller"; }
    else if (claimed === swappedResult(item.op, item.a, item.b)) errorType = "sign";
    else if (Math.abs(claimed - answer) <= 2) errorType = "off";
    else { errorType = "logic"; logicKind = "wild"; }
  }
  const expert = EXPERTS.includes(item.character);
  let opts = makeOptions(answer, rng, { max: 20 });
  if (!isTrue && !opts.includes(claimed) && claimed <= 30) {
    const idx = opts.findIndex((o) => o !== answer);
    opts = opts.slice();
    opts[idx] = claimed;
  }
  const story = {
    id: item.id, op: item.op, character: item.character, item: item.item || "strawberry",
    zh: item.zh || "", en: item.en || "",
  };
  return {
    mode: "judge", op: item.op, a: item.a, b: item.b, answer, isTrue, claimed, errorType, logicKind,
    expert, style: item.style === "story" && (item.zh || item.en) ? "story" : "equation",
    story, item: item.item || "strawberry", character: item.character,
    options: shuffle(rng, opts), fromPack: true,
    equation: item.op === "add" ? `${item.a} + ${item.b} = ${claimed}` : `${item.a} − ${item.b} = ${claimed}`,
  };
}
