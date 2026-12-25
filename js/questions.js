// Question generation, difficulty rules and multiple-choice options.
import { randInt, pick, shuffle } from "./rng.js";

export const OPS = ["mixed", "add", "sub"];
export const LEVELS = ["easy", "hard", "adaptive"];

/** Probability of a subtraction question in mixed mode. */
export const MIXED_SUB_PROB = 0.55;

export function chooseOp(opFocus, rng) {
  if (opFocus === "add") return "add";
  if (opFocus === "sub") return "sub";
  return rng() < MIXED_SUB_PROB ? "sub" : "add";
}

/**
 * Adaptive subtraction stage from the child's progress.
 * 0: within 10
 * 1: introduce 11–15, no borrowing (ones digit stays big enough)
 * 2: up to 18, simple borrowing allowed
 */
export function adaptiveSubStage(progress = {}) {
  const solved = progress.subSolved || 0;
  const streak = progress.streak || 0;
  if (solved >= 10 || (solved >= 6 && streak >= 3)) return 2;
  if (solved >= 4 || (solved >= 2 && streak >= 2)) return 1;
  return 0;
}

function genAddition(maxSum, rng) {
  // Keep both groups visible and countable; avoid trivially tiny sums sometimes.
  const sum = randInt(rng, Math.min(4, maxSum), maxSum);
  const a = randInt(rng, 1, sum - 1);
  const b = sum - a;
  return { a, b, answer: sum };
}

function genSubtraction(level, stage, rng) {
  if (level === "easy" || (level === "adaptive" && stage === 0)) {
    const a = randInt(rng, 3, 10);
    const b = randInt(rng, 1, a - 1);
    return { a, b, answer: a - b, stage: 0 };
  }
  if (level === "hard") {
    const a = randInt(rng, 6, 20);
    const b = randInt(rng, 1, a - 1);
    return { a, b, answer: a - b, stage: 2 };
  }
  if (stage === 1) {
    // 11–15 minus a single digit, no borrowing: ones digit of a >= b.
    const a = randInt(rng, 11, 15);
    const ones = a - 10;
    const b = randInt(rng, 1, Math.max(1, ones));
    return { a, b, answer: a - b, stage: 1 };
  }
  // stage 2: up to 18; half the time simple borrowing (ones of a < b).
  const a = randInt(rng, 11, 18);
  const ones = a - 10;
  let b;
  if (rng() < 0.5 && ones < 9) {
    b = randInt(rng, ones + 1, 9);
  } else {
    b = randInt(rng, 1, Math.max(1, ones));
  }
  return { a, b, answer: a - b, stage: 2 };
}

/** Four unique options: the answer plus nearby plausible distractors. */
export function makeOptions(answer, rng, { max = 20 } = {}) {
  const set = new Set([answer]);
  const near = shuffle(rng, [answer - 1, answer + 1, answer - 2, answer + 2, answer + 3, answer - 3]);
  for (const c of near) {
    if (set.size >= 4) break;
    if (c >= 0 && c <= max + 2) set.add(c);
  }
  let guard = 0;
  while (set.size < 4 && guard++ < 50) {
    const c = randInt(rng, 0, max);
    set.add(c);
  }
  return shuffle(rng, [...set]);
}

/**
 * Generate a core arithmetic question.
 * settings: { opFocus: 'mixed'|'add'|'sub', level: 'easy'|'hard'|'adaptive' }
 * progress: { subSolved, streak }
 */
export function generateQuestion(settings = {}, progress = {}, rng = Math.random) {
  const opFocus = OPS.includes(settings.opFocus) ? settings.opFocus : "mixed";
  const level = LEVELS.includes(settings.level) ? settings.level : "adaptive";
  const op = chooseOp(opFocus, rng);
  let q;
  if (op === "add") {
    const maxSum = level === "easy" ? 10 : 20;
    q = { op, ...genAddition(maxSum, rng) };
  } else {
    const stage = level === "adaptive" ? adaptiveSubStage(progress) : level === "easy" ? 0 : 2;
    q = { op, ...genSubtraction(level, stage, rng) };
  }
  q.options = makeOptions(q.answer, rng, { max: 20 });
  q.equation = op === "add" ? `${q.a} + ${q.b} = ?` : `${q.a} − ${q.b} = ?`;
  return q;
}

/** Validate a question against the rules. Returns list of problems (empty = ok). */
export function validateQuestion(q, settings = {}) {
  const errs = [];
  const level = settings.level || "adaptive";
  if (!Number.isInteger(q.a) || !Number.isInteger(q.b)) errs.push("non-integer operands");
  if (q.a < 1 || q.b < 1) errs.push("operands must be >= 1");
  const expected = q.op === "add" ? q.a + q.b : q.a - q.b;
  if (q.answer !== expected) errs.push("answer mismatch");
  if (q.answer < 0) errs.push("negative answer");
  if (q.op === "add") {
    const cap = level === "easy" ? 10 : 20;
    if (q.a + q.b > cap) errs.push("addition exceeds cap");
  } else if (q.op === "sub") {
    if (q.b >= q.a) errs.push("subtraction must leave something or at least not exceed");
    const cap = level === "easy" ? 10 : level === "hard" ? 20 : 18;
    if (q.a > cap) errs.push("subtraction exceeds cap");
    if (level === "adaptive" && q.stage === 0 && q.a > 10) errs.push("stage0 beyond 10");
    if (level === "adaptive" && q.stage === 1) {
      if (q.a > 15) errs.push("stage1 beyond 15");
      if (q.a - 10 < q.b) errs.push("stage1 borrows");
    }
  } else errs.push("bad op");
  if (!Array.isArray(q.options) || q.options.length !== 4) errs.push("need 4 options");
  else {
    if (new Set(q.options).size !== 4) errs.push("options not unique");
    if (!q.options.includes(q.answer)) errs.push("answer missing from options");
    if (q.options.some((o) => !Number.isInteger(o) || o < 0)) errs.push("bad option value");
  }
  return errs;
}
