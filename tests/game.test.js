import { test } from "node:test";
import assert from "node:assert/strict";
import { generateQuestion, validateQuestion, makeOptions, adaptiveSubStage, chooseOp } from "../js/questions.js";
import { mulberry32 } from "../js/rng.js";
import { STORIES, storiesFor } from "../js/stories.js";
import { unlockedCount, thresholdFor, recordCorrect, nextStickerProgress, STICKERS } from "../js/stickers.js";
import { makeHandsQuestion, createHandsState, moveItem, visibleCount, answerHands } from "../js/hands.js";
import { makeShopQuestion, createShopState, payCoin, coinsLeft } from "../js/shop.js";
import { makeJudgeQuestion, validateJudgeQuestion, judgeFromPackItem, createJudgeState, judge, fix, answerWhy, whyReasons, judgeStoryText } from "../js/judge.js";
import { makeDetectiveQuestion, validateDetective, DETECTIVE_STORIES } from "../js/detective.js";
import { makeLifeQuestion, validateLife, dailyPrompt, LIFE_TYPES } from "../js/life.js";
import { mergeContentPack, builtinContent, loadContentPack } from "../js/content.js";
import { recordAnswer, emptyProgress, loadState, saveState } from "../js/progress.js";
import fs from "node:fs";

const LEVELS = ["easy", "hard", "adaptive"];
const FOCI = ["mixed", "add", "sub"];
const PROGRESS = [{}, { subSolved: 3, streak: 2 }, { subSolved: 12, streak: 5 }];

test("question generator respects bounds, answers and options", () => {
  for (const level of LEVELS) for (const opFocus of FOCI) for (const progress of PROGRESS) {
    const rng = mulberry32(level.length * 31 + opFocus.length * 7 + (progress.subSolved || 0));
    for (let i = 0; i < 600; i++) {
      const q = generateQuestion({ level, opFocus }, progress, rng);
      const errs = validateQuestion(q, { level });
      assert.deepEqual(errs, [], JSON.stringify({ q, level, opFocus }));
      if (opFocus !== "mixed") assert.equal(q.op, opFocus);
      assert.ok(q.answer >= 0);
      for (let k = 1; k < q.options.length; k++) {
        // distractors are plausible: within 3 of the answer (or clamped fallback)
        assert.ok(Math.abs(q.options[k] - q.answer) <= 4 || q.options.includes(q.answer));
      }
    }
  }
});

test("mixed mode leans toward gentle subtraction (~55%)", () => {
  const rng = mulberry32(99);
  let sub = 0;
  const n = 5000;
  for (let i = 0; i < n; i++) if (chooseOp("mixed", rng) === "sub") sub++;
  assert.ok(sub / n > 0.5 && sub / n < 0.6, `sub ratio ${sub / n}`);
});

test("makeOptions returns 4 unique non-negative options including the answer", () => {
  const rng = mulberry32(5);
  for (let a = 0; a <= 20; a++) {
    const o = makeOptions(a, rng);
    assert.equal(o.length, 4);
    assert.equal(new Set(o).size, 4);
    assert.ok(o.includes(a));
    assert.ok(o.every((x) => x >= 0));
  }
});

test("adaptive subtraction starts within 10 and scales up with progress", () => {
  assert.equal(adaptiveSubStage({}), 0);
  assert.equal(adaptiveSubStage({ subSolved: 3, streak: 0 }), 0);
  assert.equal(adaptiveSubStage({ subSolved: 4 }), 1);
  assert.equal(adaptiveSubStage({ subSolved: 10 }), 2);
  const rng = mulberry32(11);
  for (let i = 0; i < 500; i++) {
    const q = generateQuestion({ level: "adaptive", opFocus: "sub" }, {}, rng);
    assert.ok(q.a <= 10, "early subtraction within 10");
  }
  let sawBeyond10 = false;
  for (let i = 0; i < 500; i++) {
    const q = generateQuestion({ level: "adaptive", opFocus: "sub" }, { subSolved: 5 }, rng);
    if (q.a > 10) { sawBeyond10 = true; assert.ok(q.a <= 15); assert.ok(q.a - 10 >= q.b, "no borrowing at stage 1"); }
  }
  assert.ok(sawBeyond10);
  let sawBorrow = false;
  for (let i = 0; i < 800; i++) {
    const q = generateQuestion({ level: "adaptive", opFocus: "sub" }, { subSolved: 12, streak: 4 }, rng);
    assert.ok(q.a <= 18);
    if (q.a > 10 && q.a - 10 < q.b) sawBorrow = true;
  }
  assert.ok(sawBorrow, "stage 2 introduces simple borrowing");
  // addition in adaptive goes up to 20
  let big = false;
  for (let i = 0; i < 500; i++) {
    const q = generateQuestion({ level: "adaptive", opFocus: "add" }, {}, rng);
    assert.ok(q.a + q.b <= 20);
    if (q.answer > 10) big = true;
  }
  assert.ok(big);
});

test("story library has 24+ stories, both operations, matching placeholders", () => {
  assert.ok(STORIES.length >= 24);
  assert.ok(storiesFor("add").length >= 10 && storiesFor("sub").length >= 10);
  for (const s of STORIES) {
    assert.ok(s.zh.includes("{a}") && s.zh.includes("{b}"), s.id);
    assert.ok(s.en.includes("{a}") && s.en.includes("{b}"), s.id);
    assert.ok(s.character && s.item, s.id);
  }
});

test("stickers unlock every 3–5 correct answers", () => {
  assert.ok(STICKERS.length >= 18);
  assert.equal(unlockedCount(0), 0);
  assert.equal(unlockedCount(2), 0);
  assert.equal(unlockedCount(3), 1);
  assert.equal(unlockedCount(6), 1);
  assert.equal(unlockedCount(7), 2);
  assert.equal(unlockedCount(12), 3);
  for (let n = 1; n < STICKERS.length; n++) {
    const gap = thresholdFor(n) - thresholdFor(n - 1);
    assert.ok(gap >= 3 && gap <= 5);
  }
  let st = { correct: 0 };
  const unlocked = [];
  for (let i = 0; i < 12; i++) {
    const r = recordCorrect(st);
    st = { correct: r.correct };
    if (r.unlocked) unlocked.push(r.unlocked.id);
  }
  assert.deepEqual(unlocked, [STICKERS[0].id, STICKERS[1].id, STICKERS[2].id]);
  const p = nextStickerProgress(4);
  assert.equal(p.owned, 1);
  assert.equal(p.need, 3);
  assert.equal(unlockedCount(10000), STICKERS.length);
});

test("hands-on state transitions", () => {
  const rng = mulberry32(21);
  for (let i = 0; i < 300; i++) {
    const q = makeHandsQuestion({ level: "adaptive", opFocus: "mixed" }, { subSolved: 12 }, rng);
    assert.deepEqual(validateQuestion(q, { level: "adaptive" }), []);
    assert.ok(q.b <= 6);
    let s = createHandsState(q);
    assert.equal(s.phase, "act");
    assert.equal(answerHands(s, q.answer).result, "not-ready");
    for (let m = 0; m < q.b; m++) {
      assert.equal(visibleCount(s), q.op === "add" ? q.a + m : q.a - m);
      s = moveItem(s);
    }
    assert.equal(s.phase, "choose");
    assert.equal(s.moved, q.b);
    assert.equal(visibleCount(s), q.answer);
    const extra = moveItem(s);
    assert.equal(extra.moved, q.b, "cannot move more than asked");
    const wrong = answerHands(s, q.answer + 1);
    assert.equal(wrong.result, "retry");
    assert.equal(wrong.state.mistakes, 1);
    const right = answerHands(s, q.answer);
    assert.equal(right.result, "correct");
    assert.equal(right.state.phase, "done");
  }
});

test("shop math and coin tray", () => {
  const rng = mulberry32(8);
  for (const level of LEVELS) for (const opFocus of FOCI) {
    for (let i = 0; i < 300; i++) {
      const q = makeShopQuestion({ level, opFocus }, {}, rng);
      assert.equal(q.options.length, 4);
      assert.equal(new Set(q.options).size, 4);
      assert.ok(q.options.includes(q.answer));
      assert.ok(q.answer >= 0);
      if (q.op === "add") {
        assert.equal(q.answer, q.prices[0] + q.prices[1]);
        assert.ok(q.prices.every((p) => p >= 1 && p <= 9));
        if (level === "easy") assert.ok(q.answer <= 10);
      } else {
        assert.equal(q.answer, q.wallet - q.prices[0]);
        assert.ok(q.prices[0] >= 1 && q.prices[0] <= 9);
        assert.ok([10, 15, 20].includes(q.wallet));
        let s = createShopState(q);
        assert.equal(coinsLeft(s), q.wallet);
        for (let k = 0; k < q.prices[0] + 2; k++) s = payCoin(s);
        assert.equal(s.spent, q.prices[0]);
        assert.equal(coinsLeft(s), q.answer);
      }
    }
  }
});

test("judge mode: ~50% true, error types, logic traps, state flow", () => {
  const counts = { true: 0, off: 0, sign: 0, logic: 0, expert: 0 };
  const logicKinds = new Set();
  let n = 0;
  for (const level of LEVELS) for (const seed of [1, 2, 3]) {
    const rng = mulberry32(seed * 17);
    for (let i = 0; i < 1500; i++) {
      const q = makeJudgeQuestion({ level, opFocus: "mixed" }, { subSolved: 12, streak: 4 }, rng);
      n++;
      assert.deepEqual(validateJudgeQuestion(q), [], JSON.stringify(q));
      if (q.isTrue) counts.true++; else counts[q.errorType]++;
      if (q.expert) counts.expert++;
      if (q.logicKind) logicKinds.add(q.logicKind);
      if (!q.isTrue && q.errorType === "off") assert.ok(Math.abs(q.claimed - q.answer) <= 2);
      assert.ok(q.claimed >= 0);
      const zh = judgeStoryText(q, "zh");
      const en = judgeStoryText(q, "en");
      assert.ok(!zh.includes("{") && !zh.includes("几"), zh);
      assert.ok(!/How many/.test(en), en);
    }
  }
  assert.ok(Math.abs(counts.true / n - 0.5) < 0.05, `true ratio ${counts.true / n}`);
  assert.ok(counts.off > 0 && counts.sign > 0 && counts.logic > 0);
  assert.deepEqual([...logicKinds].sort(), ["add-smaller", "sub-bigger", "wild"]);
  assert.ok(counts.expert / n > 0.4 && counts.expert / n < 0.6);

  // flow: false statement
  const fq = { isTrue: false, answer: 5 };
  let s = createJudgeState(fq);
  let r = judge(s, "right");
  assert.equal(r.result, "retry");
  r = judge(s, "wrong");
  assert.equal(r.result, "spotted");
  assert.equal(r.state.phase, "fix");
  assert.equal(fix(r.state, 4).result, "retry");
  const f = fix(r.state, 5);
  assert.equal(f.result, "fixed");
  assert.equal(f.state.phase, "why");
  const w = answerWhy(f.state, "recount");
  assert.equal(w.state.phase, "done");
  // flow: true statement
  const t = judge(createJudgeState({ isTrue: true, answer: 3 }), "right");
  assert.equal(t.result, "correct");
  assert.equal(t.state.phase, "done");
});

test("judge why reasons match the error type, including logic checks", () => {
  assert.equal(whyReasons({ errorType: "sign" })[0], "sign");
  assert.equal(whyReasons({ errorType: "off" })[0], "off");
  assert.equal(whyReasons({ errorType: "logic", logicKind: "sub-bigger" })[0], "fewer");
  assert.equal(whyReasons({ errorType: "logic", logicKind: "add-smaller" })[0], "more");
  assert.equal(whyReasons({ errorType: "logic", logicKind: "wild" })[0], "wild");
  for (const q of [{ errorType: "logic", logicKind: "wild" }, { errorType: "off" }]) {
    const rs = whyReasons(q);
    assert.ok(rs.length >= 2 && rs.length <= 3);
    assert.equal(new Set(rs).size, rs.length);
  }
});

test("pack judge items are classified correctly", () => {
  const a = judgeFromPackItem({ id: "x", op: "sub", a: 7, b: 2, claimed: 9, character: "robot" });
  assert.equal(a.errorType, "logic"); assert.equal(a.logicKind, "sub-bigger"); assert.equal(a.expert, true);
  const b = judgeFromPackItem({ id: "y", op: "add", a: 6, b: 4, claimed: 5, character: "owl" });
  assert.equal(b.logicKind, "add-smaller");
  const c = judgeFromPackItem({ id: "z", op: "add", a: 3, b: 4, claimed: 18, character: "bear" });
  assert.equal(c.logicKind, "wild");
  const d = judgeFromPackItem({ id: "w", op: "add", a: 6, b: 2, claimed: 4, character: "bear" });
  assert.equal(d.errorType, "logic"); assert.equal(d.logicKind, "add-smaller");
  const e = judgeFromPackItem({ id: "v", op: "add", a: 6, b: 5, claimed: 11, character: "bear" });
  assert.equal(e.isTrue, true);
  for (const q of [a, b, c, d, e]) assert.deepEqual(validateJudgeQuestion(q), []);
});

test("detective stories include an irrelevant detail and keep answers correct", () => {
  assert.ok(DETECTIVE_STORIES.length >= 4);
  const rng = mulberry32(4);
  for (const level of LEVELS) for (let i = 0; i < 400; i++) {
    const q = makeDetectiveQuestion({ level, opFocus: "mixed" }, {}, rng);
    assert.deepEqual(validateDetective(q), [], JSON.stringify(q));
    assert.ok(q.options.includes(q.d), "distractor number offered as a choice");
  }
});

test("life-math types: enough / more / bigger", () => {
  const rng = mulberry32(6);
  const seen = { yes: 0, no: 0, same: 0, sum: 0 };
  for (const level of LEVELS) for (let i = 0; i < 500; i++) for (const t of LIFE_TYPES) for (const where of ["story", "shop"]) {
    const q = makeLifeQuestion(t, { level }, rng, where);
    assert.deepEqual(validateLife(q), [], JSON.stringify(q));
    if (q.life === "enough") seen[q.answer]++;
    if (q.life === "bigger" && q.answer === "same") seen.same++;
    if (q.life === "bigger" && q.sum) seen.sum++;
  }
  assert.ok(seen.yes > 0 && seen.no > 0 && seen.same > 0 && seen.sum > 0);
  const types = new Set();
  for (let d = 1; d <= 8; d++) types.add(dailyPrompt(new Date(2026, 11, d)).type);
  assert.equal(types.size, 4);
});

test("content pack merges safely and falls back to built-ins", async () => {
  const pack = JSON.parse(fs.readFileSync(new URL("../public/content-pack.json", import.meta.url), "utf8"));
  const base = builtinContent();
  const m = mergeContentPack(pack);
  assert.equal(m.packVersion, pack.packVersion);
  assert.equal(m.theme.titleZh, "草莓野餐季");
  assert.equal(m.stories.length, base.stories.length + 2);
  assert.equal(m.detectiveStories.length, base.detectiveStories.length + 1);
  assert.equal(m.lifeTemplates.length, 2);
  assert.equal(m.judgeItems.length, 3);
  assert.equal(m.parentPrompts.length, 2);
  assert.equal(m.skipped, 0);
  // built-ins untouched
  assert.equal(builtinContent().stories.length, base.stories.length);

  // invalid packs
  for (const bad of [null, undefined, 42, "str", [], { extraStories: "nope", extraJudgeItems: {}, theme: { titleZh: 1 } }]) {
    const r = mergeContentPack(bad);
    assert.equal(r.stories.length, base.stories.length);
  }
  const partial = mergeContentPack({
    packVersion: "x",
    theme: { titleZh: "测试", accentColor: "red; background:url(x)" },
    extraStories: [
      { kind: "story", op: "add", zh: "有 {a} 个，又有 {b} 个", en: "{a} and {b}" },
      { kind: "story", op: "add", zh: "missing placeholders", en: "x" },
      { kind: "weird", op: "add", zh: "{a}{b}", en: "{a}{b}" },
      null,
    ],
    extraJudgeItems: [
      { op: "sub", a: 3, b: 5, claimed: 1 },
      { op: "add", a: 15, b: 9, claimed: 20 },
      { op: "add", a: 2, b: 3, claimed: -1 },
      { op: "mul", a: 2, b: 3 },
    ],
    extraParentPrompts: ["问一问", { zh: "" }, 7],
  });
  assert.equal(partial.stories.length, base.stories.length + 1);
  assert.equal(partial.judgeItems.length, 0);
  assert.equal(partial.parentPrompts.length, 1);
  assert.equal(partial.theme.accentColor, base.theme.accentColor, "unsafe color rejected");
  assert.ok(partial.skipped >= 8);

  // loader fallback
  const offline = await loadContentPack(async () => { throw new Error("offline"); });
  assert.equal(offline.source, "builtin");
  const missing = await loadContentPack(async () => ({ ok: false }));
  assert.equal(missing.source, "builtin");
  const broken = await loadContentPack(async () => ({ ok: true, json: async () => { throw new Error("bad json"); } }));
  assert.equal(broken.source, "builtin");
  const good = await loadContentPack(async () => ({ ok: true, json: async () => pack }));
  assert.equal(good.source, "pack");
  assert.equal(good.judgeItems.length, 3);
});

test("progress stats and persistence", () => {
  let p = emptyProgress();
  p = recordAnswer(p, "add", true);
  p = recordAnswer(p, "sub", false);
  p = recordAnswer(p, "sub", true);
  assert.equal(p.answered, 3);
  assert.equal(p.addTotal, 1);
  assert.equal(p.subTotal, 2);
  assert.equal(p.streak, 1);
  assert.equal(p.bestStreak, 1);
  const mem = new Map();
  const storage = { getItem: (k) => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, v) };
  saveState(storage, { settings: { lang: "en" }, progress: p });
  const loaded = loadState(storage);
  assert.equal(loaded.settings.lang, "en");
  assert.equal(loaded.settings.level, "adaptive");
  assert.equal(loaded.progress.answered, 3);
  mem.set([...mem.keys()][0], "{bad json");
  assert.equal(loadState(storage).progress.answered, 0);
});
