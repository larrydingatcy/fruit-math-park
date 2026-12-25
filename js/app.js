// Fruit Math Park — main UI controller.
import { art, mascot, ICONS } from "./art.js";
import { t } from "./i18n.js";
import { generateQuestion } from "./questions.js";
import { storiesFor, fillStory } from "./stories.js";
import { makeHandsQuestion, createHandsState, moveItem, remainingToMove } from "./hands.js";
import { makeShopQuestion, createShopState, payCoin } from "./shop.js";
import { makeJudgeQuestion, judgeStoryText, createJudgeState, judge, fix, answerWhy, whyReasons } from "./judge.js";
import { makeDetectiveQuestion, fillDetective, DETECTIVE_PROB } from "./detective.js";
import { makeLifeQuestion, lifeWhyReasons, dailyPrompt, LIFE_TYPES } from "./life.js";
import { SHOP_GOODS } from "./shop.js";
import { loadContentPack, getContent, setContent } from "./content.js";
import { judgeFromPackItem } from "./judge.js";
import { STICKERS, recordCorrect, unlockedCount, nextStickerProgress } from "./stickers.js";
import { loadState, saveState, recordAnswer, emptyProgress, accuracy } from "./progress.js";
import { pick } from "./rng.js";
import * as Sound from "./audio.js";
import { speak, stopSpeaking, setSpeechLang, speakable } from "./speech.js";

const storage = (() => { try { return window.localStorage; } catch { return null; } })();
const state = loadState(storage);
const S = () => state.settings;
const P = () => state.progress;
const L = () => t(S().lang);

const app = document.getElementById("app");
const fx = document.getElementById("fx");

let view = "home";          // home | play | garden
let mode = null;            // picture | story | hands | shop | judge
let round = null;           // current round data
let started = false;
let advanceTimer = null;
let lastStoryId = null;

const PICTURE_ITEMS = ["strawberry", "apple", "orange", "banana", "grape", "watermelon", "carrot", "cherry", "cookie"];
const MODE_ART = { picture: "strawberry", story: "bird", hands: "bunny", shop: "bear", judge: "panda" };
const MODES = ["picture", "story", "hands", "shop", "judge"];

function save() { saveState(storage, state); }
function esc(s) { return String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c])); }

// ---------------------------------------------------------------- rounds
function newRound() {
  clearTimeout(advanceTimer);
  stopSpeaking();
  const settings = S();
  const prog = P();
  if (mode === "picture") {
    const q = generateQuestion(settings, prog);
    round = { mode, q, item: pick(Math.random, PICTURE_ITEMS), mistakes: 0, solved: false, hint: false };
    round.prompt = q.op === "add" ? L().pictureAddQ : L().pictureSubQ;
  } else if (mode === "story") {
    const q = generateQuestion(settings, prog);
    const pool = getContent().stories.filter((s) => s.op === q.op && s.id !== lastStoryId);
    const story = pick(Math.random, pool);
    lastStoryId = story.id;
    const roll = Math.random();
    if (roll < 0.36) {
      const type = pick(Math.random, LIFE_TYPES);
      const lq = makeLifeQuestion(type, settings, Math.random, "story");
      const tpls = getContent().lifeTemplates.filter((t) => t.life === type);
      if (tpls.length && Math.random() < 0.6) lq.template = pick(Math.random, tpls);
      round = { mode, q: lq, life: type, mistakes: 0, solved: false, hint: false, reflect: false };
      round.prompt = lifePrompt(lq);
    } else if (roll < 0.36 + DETECTIVE_PROB) {
      const dq = makeDetectiveQuestion(settings, prog, Math.random, q, getContent().detectiveStories);
      lastStoryId = dq.story.id;
      round = { mode, q: dq, story: dq.story, item: dq.item, detective: true, mistakes: 0, solved: false, hint: false, showEq: settings.showEquation };
      round.prompt = fillDetective(dq.story, settings.lang, dq.a, dq.b, dq.d);
    } else {
      round = { mode, q, story, item: story.item, mistakes: 0, solved: false, hint: false, showEq: settings.showEquation };
      round.prompt = fillStory(story, settings.lang, q.a, q.b);
    }
  } else if (mode === "hands") {
    const q = makeHandsQuestion(settings, prog);
    round = { mode, q, hs: createHandsState(q), item: q.op === "add" ? "carrot" : "strawberry", mistakes: 0, solved: false, hint: false, chomp: false };
    round.prompt = q.op === "add" ? L().handsAdd(q.a, q.b) : L().handsSub(q.a, q.b);
  } else if (mode === "shop") {
    if (Math.random() < 0.3) {
      const lq = makeLifeQuestion("enough", settings, Math.random, "shop");
      const goods = [pick(Math.random, SHOP_GOODS), pick(Math.random, SHOP_GOODS)];
      if (goods[0].id === goods[1].id) goods[1] = SHOP_GOODS[(SHOP_GOODS.indexOf(goods[1]) + 1) % SHOP_GOODS.length];
      lq.goods = goods;
      round = { mode, q: lq, life: "enough", mistakes: 0, solved: false, hint: false, reflect: false };
      round.prompt = lifePrompt(lq);
      render();
      if (settings.autoRead && started) setTimeout(() => { if (round && !round.solved) readPrompt(); }, 350);
      return;
    }
    const q = makeShopQuestion(settings, prog);
    round = { mode, q, ss: createShopState(q), mistakes: 0, solved: false, hint: false };
    const lang = settings.lang;
    if (q.op === "add") {
      round.prompt = L().shopAdd(q.goods[0][lang], q.prices[0], q.goods[1][lang], q.prices[1]);
    } else {
      round.prompt = L().shopSub(q.wallet, q.goods[0][lang], q.prices[0]);
    }
  } else if (mode === "judge") {
    const content = getContent();
    const focus = settings.opFocus || "mixed";
    const packJudges = content.judgeItems.filter((j) => j.fixed && (focus === "mixed" || j.op === focus));
    const q = packJudges.length && Math.random() < 0.4 ? judgeFromPackItem(pick(Math.random, packJudges)) : makeJudgeQuestion(settings, prog, Math.random, content);
    round = { mode, q, js: createJudgeState(q), item: q.item, mistakes: 0, solved: false, hint: false };
    round.prompt = statementText();
  }
  render();
  if (settings.autoRead && started) setTimeout(() => { if (round && !round.solved) readPrompt(); }, 350);
}

function lifePrompt(q) {
  const l = L();
  const lang = S().lang;
  if (q.template) {
    const tpl = lang === "en" ? q.template.en : q.template.zh;
    const r1 = q.rows ? q.rows[0] : null;
    const r2 = q.rows ? q.rows[1] : null;
    const vals = {
      have: q.where === "shop" ? q.wallet : q.have,
      need: q.need, a: q.a, b: q.b,
      n1: r1 ? r1.n : "", n2: r2 ? r2.n : "",
      who1: r1 ? l.names[r1.who] : "", who2: r2 ? l.names[r2.who] : "",
      ask: q.askWho ? l.names[q.askWho] : "", other: q.otherWho ? l.names[q.otherWho] : "",
      left: q.left, right: q.right,
    };
    // single pass so {a} never eats the start of {ask}
    return tpl.replace(/\{(\w+)\}/g, (m, k) => (vals[k] === undefined || vals[k] === null ? "" : String(vals[k])));
  }
  if (q.life === "enough") {
    if (q.where === "shop") return l.enoughShop(q.wallet, q.goods[0][lang], q.prices[0], q.goods[1][lang], q.prices[1]);
    return l.enoughStory(q.have, q.need, l.units[q.item] || "");
  }
  if (q.life === "more") {
    const [r1, r2] = q.rows;
    return l.moreQ(r1.n, l.names[r1.who], r2.n, l.names[r2.who], l.names[q.askWho], l.names[q.otherWho]);
  }
  if (q.sum) return l.biggerSumQ(q.sum[0], q.sum[1], q.right);
  return l.biggerQ;
}

function statementText() {
  const q = round.q;
  const name = L().names[q.character] || "";
  const says = q.expert ? L().expertSays(name) : L().judgeSays(name);
  if (q.style === "story") return says + judgeStoryText(q, S().lang);
  return says + q.equation.replace("−", S().lang === "en" ? "-" : "−");
}

function readPrompt() {
  if (!round) return;
  let text = round.prompt;
  if (mode === "hands" && round.hs.phase === "choose") text += " " + (round.q.op === "add" ? L().handsAddAsk : L().handsSubAsk);
  if (mode === "judge") {
    text = statementText();
    if (round.js.phase === "judge") text += " " + L().judgeAsk + " " + L().reasonable;
    if (round.js.phase === "fix") text = L().spotted + " " + L().fixAsk;
    if (round.js.phase === "why") text = L().whyAsk;
  }
  if (round.reflect) text = L().howKnow;
  speak(speakable(text, S().lang), S().lang);
}

// ---------------------------------------------------------------- visuals
let thingSeq = 0;
function thing(kind, { gone = false, cls = "", action = "", idx = "" } = {}) {
  const id = "t" + (++thingSeq);
  return '<button type="button" class="thing ' + (gone ? "gone " : "") + cls + '" data-thing="' + id + '"'
    + (action ? ' data-action="' + action + '"' : "") + (idx !== "" ? ' data-idx="' + idx + '"' : "")
    + ' aria-label="count">' + art(kind)
    + (gone ? '<span class="slash"></span>' : "")
    + '<span class="badge" hidden></span></button>';
}

function group(kind, n, opts = {}) {
  let h = '<div class="group ' + (opts.cls || "") + '">';
  for (let i = 0; i < n; i++) h += thing(kind, { gone: !!opts.gone });
  return h + "</div>";
}

/** Visual for a + b (two groups) or a - b (b taken away, shown greyed with a slash). */
function mathVisual(op, a, b, item) {
  if (op === "add") {
    return '<div class="groups" data-visual="add">'
      + group(item, a, { cls: "ga" })
      + '<div class="op-sign">+</div>'
      + group(item, b, { cls: "gb" })
      + "</div>";
  }
  let h = '<div class="groups" data-visual="sub"><div class="group">';
  for (let i = 0; i < a; i++) h += thing(item, { gone: i >= a - b });
  return h + "</div></div>";
}

function optionsHtml(options, { disabled = false } = {}) {
  return '<div class="options" data-options>' + options.map((o) =>
    '<button type="button" class="opt" data-opt="' + o + '"' + (disabled ? " disabled" : "") + ">" + o + "</button>").join("") + "</div>";
}

function speakerBtn() {
  return '<button type="button" class="speaker" data-action="speak" aria-label="' + L().speak + '">' + ICONS.speaker + "</button>";
}

function mascotHtml(mood, msg, tone = "") {
  return '<div class="mascot-row"><div class="mascot" data-mascot>' + mascot(mood) + "</div>"
    + '<div class="bubble ' + tone + '" data-feedback>' + esc(msg) + "</div></div>";
}

// ---------------------------------------------------------------- render
function topbar(title, { back = true } = {}) {
  const l = L();
  return '<header class="topbar">'
    + (back ? '<button type="button" class="icon-btn" data-action="home" aria-label="' + l.home + '">' + ICONS.home + "</button>" : '<span class="icon-btn ghost"></span>')
    + '<h1 class="top-title">' + esc(title) + "</h1>"
    + '<div class="top-actions">'
    + '<div class="star-pill" data-stars>' + art("star") + "<span>" + P().correct + "</span></div>"
    + '<button type="button" class="icon-btn garden-btn" data-action="garden" aria-label="' + l.garden + '">' + art("flower") + '<span class="mini-count">' + unlockedCount(P().correct) + "</span></button>"
    + '<button type="button" class="icon-btn parent-btn" data-action="parent" aria-label="' + l.parents + '">' + ICONS.lock + "</button>"
    + "</div></header>";
}

function themePillHtml() {
  const c = getContent();
  const th = c.theme;
  if (!th) return "";
  const en = S().lang === "en";
  const title = en ? th.titleEn : th.titleZh;
  const sub = en ? th.subtitleEn : th.subtitleZh;
  const label = en ? "This week's theme" : "本期主题";
  const fresh = c.source === "pack" ? (en ? " · new questions" : " · 新题上线") : "";
  return '<div class="theme-pill" data-testid="theme-pill" style="--accent:' + esc(th.accentColor || "#ff8fab") + '"><span class="theme-badge">' + esc(th.badgeEmoji || "") + "</span>"
    + '<span class="theme-label">' + esc(label) + '</span><span class="theme-title">' + esc(title) + '</span>' 
    + (sub ? '<span class="theme-sub">' + esc(sub) + "</span>" : "") + '<span class="theme-fresh">' + esc(fresh) + "</span></div>";
}

function renderHome() {
  const l = L();
  const cards = MODES.map((m, i) =>
    '<button type="button" class="mode-card m-' + m + '" data-mode="' + m + '" data-testid="mode-' + m + '">'
    + '<span class="mode-num">' + (i + 1) + "</span>"
    + '<span class="mode-art">' + art(MODE_ART[m]) + (m === "judge" ? '<span class="mode-badge">' + ICONS.check + "</span>" : "") + "</span>"
    + '<span class="mode-name">' + esc(l[m]) + "</span>"
    + '<span class="mode-desc">' + esc(l[m + "Desc"]) + "</span>"
    + "</button>").join("");
  const prog = nextStickerProgress(P().correct);
  app.innerHTML = '<div class="screen home">'
    + topbar(l.title, { back: false })
    + '<div class="hero"><div class="hero-mascot">' + mascot("happy") + "</div>"
    + '<div class="hero-text"><div class="hero-title">' + esc(l.title) + '</div><div class="hero-sub">' + esc(l.subtitle) + "</div>" + themePillHtml() + "</div>"
    + '<div class="hero-deco">' + art("rainbow") + "</div></div>"
    + '<div class="mode-grid">' + cards + "</div>"
    + '<footer class="home-foot"><button type="button" class="garden-link" data-action="garden">' + art("flower") + "<span>" + esc(l.garden) + " · " + unlockedCount(P().correct) + "/" + STICKERS.length + "</span></button>"
    + '<span class="foot-hint">' + esc(prog.complete ? l.allStickers : l.nextSticker(prog.need)) + "</span></footer>"
    + "</div>";
}

function pillsHtml() {
  const l = L();
  const s = S();
  const op = [["mixed", l.mixed], ["add", l.addOnly], ["sub", l.subOnly]];
  const lv = [["easy", l.easy], ["adaptive", l.adaptive], ["hard", l.hard]];
  return '<div class="pills">'
    + '<div class="pill-group" data-pill="op">' + op.map(([k, n]) => '<button type="button" class="pill' + (s.opFocus === k ? " on" : "") + '" data-set="opFocus" data-val="' + k + '">' + esc(n) + "</button>").join("") + "</div>"
    + '<div class="pill-group" data-pill="level">' + lv.map(([k, n]) => '<button type="button" class="pill' + (s.level === k ? " on" : "") + '" data-set="level" data-val="' + k + '">' + esc(n) + "</button>").join("") + "</div>"
    + "</div>";
}

function renderPlay() {
  const l = L();
  const r = round;
  const q = r.q;
  let prompt = r.prompt;
  let stage = "";
  let answers = "";
  let mood = "happy";
  let msg = l.tapHint;
  let tone = "";

  if (r.life) {
    stage = lifeStage(q);
    if (r.reflect) {
      answers = lifeWhyHtml(q);
      msg = l.detectivePraise;
      mood = "cheer";
      tone = "good";
    } else if (q.life === "enough") {
      answers = '<div class="choice-buttons" data-life-choices>'
        + '<button type="button" class="choice-btn yes" data-life="yes">' + ICONS.check + "<span>" + esc(l.yesEnough) + "</span></button>"
        + '<button type="button" class="choice-btn no" data-life="no"><span class="think-face">' + art("owl") + "</span><span>" + esc(l.notEnough) + "</span></button></div>";
    } else if (q.life === "bigger") {
      answers = '<div class="choice-buttons three" data-life-choices>'
        + '<button type="button" class="choice-btn left" data-life="left"><span>◀</span><span>' + esc(l.leftMore) + "</span></button>"
        + '<button type="button" class="choice-btn same" data-life="same"><span>' + esc(l.sameMany) + "</span></button>"
        + '<button type="button" class="choice-btn right" data-life="right"><span>' + esc(l.rightMore) + "</span><span>▶</span></button></div>";
    } else {
      answers = optionsHtml(q.options);
    }
  } else if (mode === "picture" || mode === "story") {
    stage = mathVisual(q.op, q.a, q.b, r.item);
    if (mode === "story" && r.detective) {
      stage = detectiveVisual(q);
    } else if (mode === "story") {
      stage = '<div class="story-scene scene-' + r.story.scene + '"><div class="scene-char">' + art(r.story.character) + "</div>" + stage + "</div>";
    }
    if (mode === "story" || S().showEquation) {
      const eq = q.op === "add" ? q.a + " + " + q.b + " = ?" : q.a + " − " + q.b + " = ?";
      if (mode === "story") {
        stage += '<div class="eq-row"><button type="button" class="eq-toggle" data-action="eq">' + esc(r.showEq ? l.hideEq : l.showEq) + "</button>"
          + (r.showEq ? '<span class="equation" data-equation>' + eq + "</span>" : "") + "</div>";
      } else if (r.solved || r.hint) {
        stage += '<div class="eq-row"><span class="equation" data-equation>' + eq + "</span></div>";
      }
    }
    answers = optionsHtml(q.options);
  } else if (mode === "hands") {
    stage = handsStage();
    const ready = r.hs.phase !== "act";
    answers = ready ? optionsHtml(q.options) : '<div class="options placeholder" data-options></div>';
    if (!ready) {
      const left = remainingToMove(r.hs);
      msg = q.op === "add" ? l.handsAddTodo(left) : l.handsSubTodo(left);
    } else {
      prompt = r.prompt;
      msg = q.op === "add" ? l.handsAddAsk : l.handsSubAsk;
    }
  } else if (mode === "shop") {
    stage = shopStage();
    answers = optionsHtml(q.options);
  } else if (mode === "judge") {
    prompt = statementText();
    stage = judgeStage();
    if (r.js.phase === "why") {
      answers = whyHtml();
      msg = l.fixed;
      mood = "cheer";
      tone = "good";
    } else if (r.js.phase === "fix") {
      answers = '<div class="fix-ask">' + esc(l.fixAsk) + "</div>" + optionsHtml(q.options);
      msg = l.spotted;
      mood = "wow";
    } else {
      answers = '<div class="judge-buttons" data-judge>'
        + '<button type="button" class="judge-btn right" data-judge-choice="right">' + ICONS.check + "<span>" + esc(l.right) + "</span></button>"
        + '<button type="button" class="judge-btn oops" data-judge-choice="wrong">' + ICONS.oops + "<span>" + esc(l.oops) + "</span></button>"
        + "</div>";
      msg = l.judgeAsk + " " + l.reasonable;
    }
  }

  if (r.solved) {
    mood = "cheer";
    tone = "good";
    msg = r.successMsg || pick(Math.random, l.correct);
    answers = '<div class="solved-row"><div class="solved-eq" data-solved-eq>' + solvedEquation() + "</div>"
      + '<button type="button" class="next-btn" data-action="next">' + esc(l.next) + ICONS.next + "</button></div>";
  } else if (r.hint) {
    mood = "think";
    tone = "soft";
    msg = r.hintMsg || l.wrong;
  }

  app.innerHTML = '<div class="screen play mode-' + mode + (r.solved ? " is-solved" : "") + '">'
    + topbar(l[mode])
    + pillsHtml()
    + '<div class="play-layout">'
    + '<section class="stage-card">'
    + '<div class="prompt-row">' + speakerBtn()
    + '<p class="prompt" data-prompt>'
    + (r.detective ? '<span class="detective-tag" data-testid="detective-tag">' + ICONS.search + esc(L().detectiveTag) + "</span>" : "")
    + (r.life ? '<span class="detective-tag life-tag" data-testid="life-tag">' + ICONS.search + esc(L().lifeTag[r.life]) + "</span>" : "")
    + esc(prompt) + "</p></div>"
    + '<div class="stage" data-stage>' + stage + "</div>"
    + "</section>"
    + '<aside class="answer-card">'
    + mascotHtml(mood, msg, tone)
    + answers
    + "</aside></div></div>";

  if (r.hint && !r.solved) highlightHint();
}

function solvedEquation() {
  const q = round.q;
  const l = L();
  if (q.life === "enough") return q.answer === "yes" ? l.yesEnough : l.notEnough;
  if (q.life === "bigger") return q.answer === "left" ? l.leftMore : q.answer === "right" ? l.rightMore : l.sameMany;
  if (q.life === "more") return q.big + " − " + q.small + " = " + q.answer;
  const sym = q.op === "add" ? "+" : "−";
  return q.a + " " + sym + " " + q.b + " = " + q.answer;
}

function handsStage() {
  const r = round;
  const q = r.q;
  const hs = r.hs;
  if (q.op === "add") {
    // pile of carrots still to drop in; basket with a + moved
    let pile = '<div class="pile" data-pile>';
    for (let i = 0; i < q.b - hs.moved; i++) pile += thing("carrot", { action: "move", cls: "movable" });
    pile += "</div>";
    let basket = '<div class="basket" data-basket><div class="basket-items">';
    for (let i = 0; i < q.a; i++) basket += thing("carrot", { cls: "in-basket" });
    for (let i = 0; i < hs.moved; i++) basket += thing("carrot", { cls: "in-basket dropped" });
    basket += '</div><div class="basket-label">' + esc(L().basket) + "</div></div>";
    const bunny = '<div class="actor">' + art("bunny") + "</div>";
    return '<div class="hands add">' + bunny + pile + '<div class="arrow">➜</div>' + basket + "</div>";
  }
  // subtraction: plate with strawberries, b of them fed (removed), bear
  let plate = '<div class="plate" data-plate><div class="plate-items">';
  for (let i = 0; i < q.a - hs.moved; i++) plate += thing("strawberry", { action: "move", cls: "movable" });
  plate += "</div></div>";
  let tummy = '<div class="fed" data-fed>';
  for (let i = 0; i < hs.moved; i++) tummy += '<span class="fed-dot">' + art("strawberry") + "</span>";
  tummy += "</div>";
  const bear = '<div class="actor bear' + (r.chomp ? " chomp" : "") + '" data-bear>' + art("bear") + tummy + "</div>";
  return '<div class="hands sub">' + plate + '<div class="arrow">➜</div>' + bear + "</div>";
}

function coin(cls = "", action = "") {
  return '<span class="coin ' + cls + '"' + (action ? ' data-action="' + action + '"' : "") + ">" + art("coin") + "</span>";
}

function shopStage() {
  const r = round;
  const q = r.q;
  const keeper = '<div class="keeper"><div class="keeper-art">' + art("bear") + '</div><div class="keeper-say">' + esc(L().shopkeeper) + "</div></div>";
  if (q.op === "add") {
    const goods = q.goods.map((g, i) =>
      '<div class="goods"><div class="goods-art">' + art(g.kind) + '</div><div class="price">' + q.prices[i] + art("coin") + "</div>"
      + '<div class="coin-row">' + Array.from({ length: q.prices[i] }, () => coin()).join("") + "</div></div>").join('<div class="op-sign">+</div>');
    return '<div class="shop">' + keeper + '<div class="shelf">' + goods + "</div></div>";
  }
  const ss = r.ss;
  let tray = '<div class="tray" data-tray><div class="tray-label">' + esc(L().wallet) + '</div><div class="tray-coins">';
  for (let i = 0; i < ss.wallet - ss.spent; i++) tray += coin("payable", "pay");
  tray += "</div></div>";
  let reg = '<div class="register" data-register><div class="tray-label">' + esc(L().register) + '</div><div class="reg-coins">';
  for (let i = 0; i < ss.spent; i++) reg += coin("spent");
  reg += "</div></div>";
  const goods = '<div class="goods small"><div class="goods-art">' + art(q.goods[0].kind) + '</div><div class="price">' + q.prices[0] + art("coin") + "</div></div>";
  const payLeft = q.prices[0] - ss.spent;
  const payBtn = payLeft > 0
    ? '<button type="button" class="pay-btn" data-action="pay-all">' + esc(L().payBtn) + " (" + payLeft + ")</button>"
    : "";
  return '<div class="shop change">' + keeper + goods + '<div class="coins-area">' + tray + reg + "</div>" + payBtn + "</div>";
}

function judgeStage() {
  const r = round;
  const q = r.q;
  const bubble = q.style === "equation"
    ? '<div class="claim" data-claim>' + esc(q.equation) + "</div>"
    : '<div class="claim story-claim" data-claim>' + esc(judgeStoryText(q, S().lang)) + "</div>";
  const spotted = r.js.phase === "fix" || r.js.phase === "why" || (r.solved && !q.isTrue);
  const verdict = spotted ? '<span class="verdict oops-mark">' + ICONS.oops + "</span>"
    : r.solved && q.isTrue ? '<span class="verdict ok-mark">' + ICONS.check + "</span>" : "";
  const note = q.expert ? '<div class="expert-note" data-expert-note>' + ICONS.search + "<span>" + esc(L().expertNote) + "</span></div>" : "";
  return '<div class="judge-scene' + (q.expert ? " expert" : "") + '"><div class="judge-animal">' + art(q.character) + verdict + "</div>"
    + '<div class="judge-bubble">' + bubble + "</div></div>"
    + note
    + mathVisual(q.op, q.a, q.b, r.item);
}

function detectiveVisual(q) {
  let h = '<div class="story-scene detective-scene" data-detective><div class="scene-char">' + art(q.story.character) + "</div>";
  if (q.op === "add") {
    h += '<div class="groups" data-visual="add">' + group(q.item, q.a, { cls: "ga relevant" })
      + '<div class="op-sign">+</div>' + group(q.itemB, q.b, { cls: "gb relevant" }) + "</div>";
  } else {
    h += '<div class="groups" data-visual="sub"><div class="group relevant">';
    for (let i = 0; i < q.a; i++) h += thing(q.item, { gone: i >= q.a - q.b });
    h += "</div></div>";
  }
  h += '<div class="distractors" data-distractors>';
  for (let i = 0; i < q.d; i++) h += '<span class="distractor" data-distractor>' + art(q.distractor) + "</span>";
  h += "</div></div>";
  return h;
}

function lifeStage(q) {
  if (q.life === "enough") {
    if (q.where === "shop") {
      let wallet = '<div class="tray" data-tray><div class="tray-label">' + esc(L().wallet) + " " + q.wallet + '</div><div class="tray-coins">';
      for (let i = 0; i < q.wallet; i++) wallet += coin();
      wallet += "</div></div>";
      const goods = q.goods.map((g, i) => '<div class="goods small"><div class="goods-art">' + art(g.kind) + '</div><div class="price">' + q.prices[i] + art("coin") + "</div>"
        + '<div class="coin-row">' + Array.from({ length: q.prices[i] }, () => coin()).join("") + "</div></div>").join('<div class="op-sign">+</div>');
      return '<div class="shop enough-shop" data-life-stage="enough">' + wallet + '<div class="shelf">' + goods + "</div></div>";
    }
    let items = '<div class="pair-row" data-pair="items">';
    for (let i = 0; i < q.have; i++) items += thing(q.item);
    items += "</div>";
    let animals = '<div class="pair-row animals" data-pair="animals">';
    const kinds = ["bunny", "bear", "kitten", "duck", "squirrel", "panda", "frog", "penguin", "puppy", "monkey", "hedgehog", "bird"];
    for (let i = 0; i < q.need; i++) animals += '<span class="pair-animal">' + art(kinds[i % kinds.length]) + "</span>";
    animals += "</div>";
    return '<div class="life-enough" data-life-stage="enough">' + items + animals + "</div>";
  }
  if (q.life === "more") {
    let h = '<div class="compare-rows" data-life-stage="more">';
    for (const row of q.rows) {
      h += '<div class="compare-row"><span class="row-who">' + art(row.who) + '</span><span class="row-items">';
      for (let i = 0; i < row.n; i++) h += thing(q.item, { cls: i >= q.small ? "extra-candidate" : "" });
      h += "</span></div>";
    }
    return h + "</div>";
  }
  // bigger
  let left = '<div class="plate-side" data-side="left"><div class="plate-items">';
  if (q.sum) {
    for (let i = 0; i < q.sum[0]; i++) left += thing(q.item);
    left += '<span class="op-sign small-sign">+</span>';
    for (let i = 0; i < q.sum[1]; i++) left += thing(q.item);
    left += '<div class="side-label">' + q.sum[0] + " + " + q.sum[1] + "</div>";
  } else {
    for (let i = 0; i < q.left; i++) left += thing(q.item);
  }
  left += "</div></div>";
  let right = '<div class="plate-side" data-side="right"><div class="plate-items">';
  for (let i = 0; i < q.right; i++) right += thing(q.item);
  right += "</div></div>";
  return '<div class="bigger-compare" data-life-stage="bigger">' + left + '<div class="vs">?</div>' + right + "</div>";
}

function lifeWhyHtml(q) {
  const l = L();
  const pics = { pair: "cookie", countboth: "bunny", lineup: "strawberry", countextra: "carrot", look: "owl" };
  return '<div class="why-card" data-testid="life-why-card"><div class="why-title">' + ICONS.search + esc(l.howKnow) + "</div>"
    + '<div class="why-options">' + lifeWhyReasons(q).map((k) =>
      '<button type="button" class="why-btn" data-life-why="' + k + '"><span class="why-art">' + art(pics[k]) + "</span><span>" + esc(l.lifeWhy[k]) + "</span></button>").join("")
    + '</div><button type="button" class="skip-btn" data-life-why="skip">' + esc(l.skip) + "</button></div>";
}

function whyHtml() {
  const l = L();
  const reasons = whyReasons(round.q);
  const pics = { sign: "butterfly", off: "carrot", recount: "bunny", picture: "owl", fewer: "strawberry", more: "apple", wild: "balloon", counted: "bunny" };
  return '<div class="why-card" data-testid="why-card"><div class="why-title">' + ICONS.search + esc(l.whyAsk) + "</div>"
    + '<div class="why-options">' + reasons.map((k) =>
      '<button type="button" class="why-btn" data-why="' + k + '"><span class="why-art">' + art(pics[k]) + "</span><span>" + esc(l.why[k]) + "</span></button>").join("")
    + '</div><button type="button" class="skip-btn" data-why="skip">' + esc(l.skip) + "</button></div>";
}

function renderGarden() {
  const l = L();
  const owned = unlockedCount(P().correct);
  const prog = nextStickerProgress(P().correct);
  const cells = STICKERS.map((s, i) =>
    '<div class="sticker' + (i < owned ? " owned" : " locked") + '" data-sticker="' + s.id + '">'
    + '<div class="sticker-art">' + art(s.kind) + "</div>"
    + '<div class="sticker-name">' + (i < owned ? esc(S().lang === "en" ? s.en : s.zh) : "?") + "</div></div>").join("");
  app.innerHTML = '<div class="screen garden">' + topbar(l.gardenTitle)
    + '<div class="garden-head"><div class="garden-progress">' + owned + " / " + STICKERS.length + "</div>"
    + '<div class="garden-hint">' + esc(prog.complete ? l.allStickers : owned === 0 ? l.gardenEmpty + " " + l.nextSticker(prog.need) : l.nextSticker(prog.need)) + "</div></div>"
    + '<div class="sticker-grid" data-garden>' + cells + "</div></div>";
}

function render() {
  document.documentElement.lang = S().lang === "en" ? "en" : "zh-CN";
  if (view === "home") renderHome();
  else if (view === "garden") renderGarden();
  else renderPlay();
  if (!started) showStart();
}

// ---------------------------------------------------------------- start overlay (unlocks audio)
function showStart() {
  if (document.getElementById("start-overlay")) return;
  const o = document.createElement("div");
  o.id = "start-overlay";
  o.className = "overlay start";
  o.innerHTML = '<button type="button" class="start-card" data-action="start">'
    + '<div class="start-mascot">' + mascot("cheer") + "</div>"
    + '<div class="start-title">' + esc(L().title) + "</div>"
    + '<div class="start-go">' + esc(L().tapToStart) + "</div></button>";
  document.body.appendChild(o);
}

// ---------------------------------------------------------------- counting
function renumber() {
  const counted = [...app.querySelectorAll(".thing.counted")].sort((a, b) => Number(a.dataset.order) - Number(b.dataset.order));
  counted.forEach((el, i) => {
    el.dataset.order = String(i + 1);
    const b = el.querySelector(".badge");
    b.textContent = String(i + 1);
    b.hidden = false;
  });
  return counted.length;
}

function onThingTap(el) {
  if (el.dataset.action === "move") {
    doMove(el);
    return;
  }
  if (el.classList.contains("counted")) {
    el.classList.remove("counted");
    el.querySelector(".badge").hidden = true;
    renumber();
    Sound.playTap();
  } else {
    el.classList.add("counted");
    const n = app.querySelectorAll(".thing.counted").length;
    el.dataset.order = String(n);
    renumber();
    Sound.playCount(n);
  }
}

function doMove(el) {
  const r = round;
  if (!r || mode !== "hands" || r.hs.phase !== "act" || el.classList.contains("moving")) return;
  el.classList.add("moving");
  r.hs = moveItem(r.hs);
  if (r.q.op === "add") Sound.playPop(); else { Sound.playChomp(); r.chomp = true; }
  Sound.playCount(r.hs.moved);
  setTimeout(() => {
    r.chomp = false;
    renderPlay();
    if (r.hs.phase === "choose" && S().autoRead) speak(speakable(r.q.op === "add" ? L().handsAddAsk : L().handsSubAsk, S().lang), S().lang);
  }, 260);
}

function payOne(all = false) {
  const r = round;
  if (!r || mode !== "shop" || r.q.op !== "sub") return;
  const before = r.ss.spent;
  if (all) { while (r.ss.spent < r.ss.price) r.ss = payCoin(r.ss); }
  else r.ss = payCoin(r.ss);
  if (r.ss.spent !== before) {
    Sound.playPop();
    renderPlay();
  }
}

// ---------------------------------------------------------------- answering
function highlightHint() {
  const stage = app.querySelector("[data-stage]");
  if (!stage) return;
  stage.classList.add("hinting");
  // number the items that matter: remaining ones for subtraction, all for addition
  const items = [...stage.querySelectorAll(".thing")].filter((el) => !el.classList.contains("gone") && !el.classList.contains("moving"));
  let list = items;
  if (mode === "hands" && round.q.op === "add") list = items.filter((el) => el.classList.contains("in-basket"));
  if (round.detective) {
    stage.querySelectorAll("[data-distractor]").forEach((d) => d.classList.add("dim-distractor"));
  }
  if (round.life === "more") {
    stage.querySelectorAll(".extra-candidate").forEach((el) => el.classList.add("extra-hint"));
  }
  if (mode === "shop") {
    const coins = [...stage.querySelectorAll(".coin")].filter((c) => !c.classList.contains("spent"));
    coins.forEach((c, i) => { c.classList.add("hint-coin"); c.dataset.n = String(i + 1); });
    return;
  }
  list.forEach((el, i) => {
    el.classList.add("hinted");
    const b = el.querySelector(".badge");
    if (b && !el.classList.contains("counted")) { b.textContent = String(i + 1); b.hidden = false; b.classList.add("hint-badge"); }
  });
}

function wobble(el) {
  if (!el) return;
  el.classList.remove("wobble");
  void el.offsetWidth;
  el.classList.add("wobble");
}

function onOption(btn) {
  const r = round;
  if (!r || r.solved) return;
  const val = Number(btn.dataset.opt);
  if (mode === "hands" && r.hs.phase !== "choose") return;
  if (r.life) {
    if (val === r.q.answer) return lifeCorrect(btn);
    return fail(btn);
  }
  if (mode === "judge") {
    const res = fix(r.js, val);
    r.js = res.state;
    if (res.result === "fixed") return fixedToWhy(btn);
    if (res.result === "retry") return fail(btn);
    return;
  }
  if (val === r.q.answer) succeed(btn);
  else fail(btn);
}

function onJudge(btn) {
  const r = round;
  if (!r || mode !== "judge" || r.solved) return;
  const res = judge(r.js, btn.dataset.judgeChoice);
  r.js = res.state;
  if (res.result === "correct") return succeed(btn, L().judgedOk);
  if (res.result === "spotted") {
    Sound.playCorrect();
    r.hint = false;
    renderPlay();
    burst(btn, 10);
    if (S().autoRead) speak(L().spotted + " " + L().fixAsk, S().lang);
    return;
  }
  if (res.result === "retry") {
    r.mistakes++;
    r.hint = true;
    r.hintMsg = L().judgeRetry;
    Sound.playGentle();
    renderPlay();
    wobble(app.querySelector('[data-judge-choice="' + btn.dataset.judgeChoice + '"]'));
    if (S().autoRead) speak(L().judgeRetry, S().lang);
  }
}

function onLifeChoice(btn) {
  const r = round;
  if (!r || !r.life || r.solved || r.reflect) return;
  if (btn.dataset.life === r.q.answer) lifeCorrect(btn);
  else {
    r.mistakes++;
    r.hint = true;
    r.hintMsg = L().wrong;
    Sound.playGentle();
    const v = btn.dataset.life;
    renderPlay();
    wobble(app.querySelector('[data-life="' + v + '"]'));
  }
}

function lifeCorrect(btn) {
  const r = round;
  r.reflect = true;
  r.hint = false;
  Sound.playCorrect();
  awardProgress();
  renderPlay();
  confetti();
  burst(btn, 8);
  if (S().autoRead) speak(pick(Math.random, L().correct) + " " + L().howKnow, S().lang);
}

function onLifeWhy(btn) {
  const r = round;
  if (!r || !r.life || !r.reflect || r.solved) return;
  r.reflect = false;
  r.solved = true;
  const reflected = btn.dataset.lifeWhy !== "skip";
  r.successMsg = reflected ? L().detectivePraise : pick(Math.random, L().correct);
  Sound.playSticker();
  renderPlay();
  if (reflected) {
    showBadge(L().detectivePraise);
    burst(app.querySelector(".mascot"), 12);
  }
  if (S().autoRead) speak(r.successMsg, S().lang);
  scheduleAdvance();
}

function fixedToWhy(btn) {
  const r = round;
  r.fixedDone = true;
  r.hint = false;
  Sound.playCorrect();
  awardProgress();
  renderPlay();
  confetti();
  burst(btn, 8);
  if (S().autoRead) speak(L().fixed + " " + L().whyAsk, S().lang);
}

function onWhy(btn) {
  const r = round;
  if (!r || mode !== "judge" || r.js.phase !== "why") return;
  const res = answerWhy(r.js, btn.dataset.why);
  r.js = res.state;
  r.solved = true;
  r.reflected = btn.dataset.why !== "skip";
  r.successMsg = r.reflected ? L().detectivePraise : L().fixed;
  Sound.playSticker();
  renderPlay();
  if (r.reflected) {
    showBadge(L().detectivePraise);
    burst(app.querySelector(".mascot"), 12);
  }
  if (S().autoRead) speak(r.successMsg, S().lang);
  scheduleAdvance();
}

function showBadge(text) {
  const b = document.createElement("div");
  b.className = "praise-badge";
  b.dataset.testid = "praise-badge";
  b.innerHTML = '<span class="badge-art">' + art("star") + "</span><span>" + esc(text) + "</span>";
  fx.appendChild(b);
  setTimeout(() => b.remove(), 2400);
}

let pendingUnlock = null;
function awardProgress() {
  const r = round;
  const firstTry = r.mistakes === 0;
  state.progress = recordAnswer(P(), r.q.op, firstTry);
  const rec = recordCorrect({ correct: P().correct - 1 });
  state.progress.stickers = rec.newCount;
  save();
  pendingUnlock = rec.unlocked;
}

function scheduleAdvance() {
  clearTimeout(advanceTimer);
  const unlock = pendingUnlock;
  pendingUnlock = null;
  advanceTimer = setTimeout(() => {
    if (unlock) showSticker(unlock);
    else if (view === "play") newRound();
  }, unlock ? 1600 : 2800);
}

function fail(btn) {
  const r = round;
  r.mistakes++;
  r.hint = true;
  r.hintMsg = r.detective ? L().detectiveHint : (r.mistakes > 1 ? L().wrongAgain : L().wrong);
  Sound.playGentle();
  const val = btn.dataset.opt;
  renderPlay();
  wobble(app.querySelector('.opt[data-opt="' + val + '"]'));
  if (S().autoRead) speak(r.hintMsg, S().lang);
}

function succeed(btn, msg) {
  const r = round;
  r.solved = true;
  r.hint = false;
  if (msg) r.successMsg = msg;
  else r.successMsg = pick(Math.random, L().correct);
  Sound.playCorrect();
  awardProgress();
  renderPlay();
  confetti();
  if (S().autoRead) speak(r.successMsg, S().lang);
  scheduleAdvance();
}

// ---------------------------------------------------------------- effects
function burst(el, n = 14) {
  const rect = el ? el.getBoundingClientRect() : { left: innerWidth / 2, top: innerHeight / 2, width: 0, height: 0 };
  const cx = rect.left + rect.width / 2;
  const cy = rect.top + rect.height / 2;
  for (let i = 0; i < n; i++) {
    const s = document.createElement("span");
    s.className = "burst-star";
    s.innerHTML = art("star");
    const ang = (Math.PI * 2 * i) / n;
    const dist = 60 + Math.random() * 60;
    s.style.left = cx + "px";
    s.style.top = cy + "px";
    s.style.setProperty("--dx", Math.cos(ang) * dist + "px");
    s.style.setProperty("--dy", Math.sin(ang) * dist + "px");
    fx.appendChild(s);
    setTimeout(() => s.remove(), 1000);
  }
}

function confetti() {
  burst(app.querySelector(".mascot"), 12);
  const colors = ["#ff8fab", "#ffd166", "#7bd389", "#6cc4f0", "#c3a6f0", "#ff9f43"];
  for (let i = 0; i < 36; i++) {
    const c = document.createElement("span");
    c.className = "confetti";
    c.style.left = Math.random() * 100 + "vw";
    c.style.background = colors[i % colors.length];
    c.style.animationDelay = Math.random() * 0.4 + "s";
    c.style.animationDuration = 1.6 + Math.random() * 1.2 + "s";
    c.style.transform = "rotate(" + Math.random() * 360 + "deg)";
    fx.appendChild(c);
    setTimeout(() => c.remove(), 3400);
  }
}

function showSticker(sticker) {
  Sound.playSticker();
  const o = document.createElement("div");
  o.className = "overlay sticker-pop";
  o.dataset.testid = "sticker-pop";
  o.innerHTML = '<div class="pop-card"><div class="pop-title">' + esc(L().newSticker) + "</div>"
    + '<div class="pop-art">' + art(sticker.kind) + "</div>"
    + '<div class="pop-name">' + esc(S().lang === "en" ? sticker.en : sticker.zh) + "</div>"
    + '<button type="button" class="next-btn" data-action="collect">' + esc(L().collect) + "</button></div>";
  document.body.appendChild(o);
  if (S().autoRead) speak(L().newSticker + " " + (S().lang === "en" ? sticker.en : sticker.zh), S().lang);
  setTimeout(() => confetti(), 100);
}

function closeSticker() {
  document.querySelector(".sticker-pop")?.remove();
  if (view === "play") newRound();
  else render();
}

// ---------------------------------------------------------------- parent drawer
function openParentGate() {
  const l = L();
  const o = document.createElement("div");
  o.className = "overlay parent-gate";
  o.innerHTML = '<div class="pop-card gate"><div class="gate-lock">' + ICONS.lock + "</div>"
    + "<p>" + esc(l.parentGate) + "</p>"
    + '<div class="gate-actions"><button type="button" class="hold-btn" data-action="hold">' + esc(l.holdOpen) + '</button>'
    + '<button type="button" class="soft-btn" data-action="parent-open">' + esc(l.open) + "</button>"
    + '<button type="button" class="soft-btn" data-action="overlay-close">' + esc(l.cancel) + "</button></div></div>";
  document.body.appendChild(o);
}

function seg(name, options, current) {
  return '<div class="seg" data-seg="' + name + '">' + options.map(([k, label]) =>
    '<button type="button" class="seg-btn' + (String(current) === String(k) ? " on" : "") + '" data-setting="' + name + '" data-val="' + k + '">' + esc(label) + "</button>").join("") + "</div>";
}

function openParent() {
  document.querySelector(".parent-gate")?.remove();
  document.querySelector(".drawer")?.remove();
  const l = L();
  const s = S();
  const p = P();
  const addAcc = accuracy(p.addFirstTry, p.addTotal);
  const subAcc = accuracy(p.subFirstTry, p.subTotal);
  const d = document.createElement("div");
  d.className = "drawer-wrap";
  d.innerHTML = '<div class="drawer-backdrop" data-action="drawer-close"></div>'
    + '<aside class="drawer" data-testid="parent-drawer" role="dialog" aria-label="' + esc(l.parentTitle) + '">'
    + '<div class="drawer-head"><h2>' + esc(l.parentTitle) + '</h2><button type="button" class="icon-btn" data-action="drawer-close" aria-label="' + esc(l.close) + '">' + ICONS.close + "</button></div>"
    + '<div class="setting"><span>' + esc(l.language) + "</span>" + seg("lang", [["zh", "中文"], ["en", "English"]], s.lang) + "</div>"
    + '<div class="setting"><span>' + esc(l.autoRead) + "</span>" + seg("autoRead", [["true", l.on], ["false", l.off]], s.autoRead) + "</div>"
    + '<div class="setting"><span>' + esc(l.soundFx) + "</span>" + seg("sound", [["true", l.on], ["false", l.off]], s.sound) + "</div>"
    + '<div class="setting"><span>' + esc(l.eqHint) + "</span>" + seg("showEquation", [["true", l.on], ["false", l.off]], s.showEquation) + "</div>"
    + '<div class="setting col"><span>' + esc(l.difficulty) + "</span>" + seg("level", [["easy", l.easy], ["hard", l.hard], ["adaptive", l.adaptive]], s.level) + "</div>"
    + '<div class="setting col"><span>' + esc(l.opFilter) + "</span>" + seg("opFocus", [["mixed", l.mixed], ["add", l.addOnly], ["sub", l.subOnly]], s.opFocus) + "</div>"
    + '<section class="think-card" data-testid="think-prompts"><h3>' + ICONS.search + esc(l.thinkTitle) + "</h3><p>" + esc(l.thinkIntro) + "</p><ol>"
    + l.thinkPrompts.map((x) => "<li>" + esc(x) + "</li>").join("") + "</ol></section>"
    + dailyCardHtml()
    + '<h3>' + esc(l.stats) + "</h3>"
    + '<div class="stats" data-stats>'
    + stat(l.totalAnswered, p.answered)
    + stat(l.addAcc, addAcc == null ? l.none : addAcc + "%")
    + stat(l.subAcc, subAcc == null ? l.none : subAcc + "%")
    + stat(l.streak, p.streak)
    + stat(l.bestStreak, p.bestStreak)
    + stat(l.stickersOwned, unlockedCount(p.correct) + " / " + STICKERS.length)
    + "</div>"
    + '<button type="button" class="danger-soft" data-action="reset">' + esc(l.reset) + "</button>"
    + '<div class="reset-confirm" hidden><span>' + esc(l.resetConfirm) + '</span><button type="button" class="soft-btn" data-action="reset-yes">' + esc(l.yes) + '</button><button type="button" class="soft-btn" data-action="reset-no">' + esc(l.no) + "</button></div>"
    + "</aside>";
  document.body.appendChild(d);
  requestAnimationFrame(() => d.classList.add("open"));
}

function dailyCardHtml() {
  const d = dailyPrompt(new Date(), S().lang);
  const extra = getContent().parentPrompts.filter((p) => !p.type || p.type === d.type).map((p) => (S().lang === "en" ? p.en : p.zh));
  if (extra.length) {
    const day = Math.floor(Date.now() / 86400000);
    d.prompts = [d.prompts[0], extra[day % extra.length]];
  }
  return '<section class="think-card daily-card" data-testid="daily-prompt" data-daily-type="' + d.type + '"><h3>' + art("star") + esc(L().dailyTitle) + " · " + esc(L().lifeTag[d.type] || L().howKnow) + "</h3><ol>"
    + d.prompts.map((x) => "<li>" + esc(x) + "</li>").join("") + "</ol></section>";
}

function stat(label, val) {
  return '<div class="stat"><span>' + esc(label) + "</span><b>" + esc(val) + "</b></div>";
}

function closeDrawer() {
  const w = document.querySelector(".drawer-wrap");
  if (!w) return;
  w.classList.remove("open");
  setTimeout(() => w.remove(), 200);
}

function applySetting(name, val) {
  if (val === "true") val = true;
  else if (val === "false") val = false;
  S()[name] = val;
  if (name === "sound") Sound.setSoundEnabled(val);
  if (name === "lang") setSpeechLang(val);
  save();
  Sound.playTap();
  if (round && mode === "story" && name === "showEquation") round.showEq = val;
  if (round && (name === "lang")) refreshPromptText();
  render();
  const drawerOpen = document.querySelector(".drawer-wrap");
  if (drawerOpen) openParent();
  if (view === "play" && round && !round.solved && (name === "level" || name === "opFocus")) newRound();
}

function refreshPromptText() {
  const r = round;
  if (!r) return;
  const q = r.q;
  const l = L();
  if (mode === "picture") r.prompt = q.op === "add" ? l.pictureAddQ : l.pictureSubQ;
  else if (mode === "story") r.prompt = r.life ? lifePrompt(q) : r.detective ? fillDetective(r.story, S().lang, q.a, q.b, q.d) : fillStory(r.story, S().lang, q.a, q.b);
  else if (mode === "hands") r.prompt = q.op === "add" ? l.handsAdd(q.a, q.b) : l.handsSub(q.a, q.b);
  else if (mode === "shop" && r.life) r.prompt = lifePrompt(q);
  else if (mode === "shop") r.prompt = q.op === "add" ? l.shopAdd(q.goods[0][S().lang], q.prices[0], q.goods[1][S().lang], q.prices[1]) : l.shopSub(q.wallet, q.goods[0][S().lang], q.prices[0]);
  else if (mode === "judge") r.prompt = statementText();
  r.successMsg = null;
}

// ---------------------------------------------------------------- events
let holdTimer = null;
document.addEventListener("pointerdown", (e) => {
  Sound.unlockAudio();
  const hold = e.target.closest('[data-action="hold"]');
  if (hold) {
    hold.classList.add("holding");
    holdTimer = setTimeout(() => { holdTimer = null; openParent(); }, 1000);
  }
  const par = e.target.closest('[data-action="parent"]');
  if (par) {
    par.dataset.long = "";
    holdTimer = setTimeout(() => { holdTimer = null; par.dataset.long = "1"; openParent(); }, 700);
  }
}, { passive: true });

document.addEventListener("pointerup", () => {
  if (holdTimer) { clearTimeout(holdTimer); holdTimer = null; }
  document.querySelector(".hold-btn.holding")?.classList.remove("holding");
});
document.addEventListener("pointercancel", () => { if (holdTimer) { clearTimeout(holdTimer); holdTimer = null; } });

document.addEventListener("click", (e) => {
  const target = e.target;
  if (target.closest("#start-overlay")) {
    started = true;
    Sound.unlockAudio();
    Sound.playPop();
    document.getElementById("start-overlay")?.remove();
    if (view === "play" && S().autoRead) readPrompt();
    return;
  }
  if (target.closest('[data-action="collect"]')) { closeSticker(); return; }

  const modeBtn = target.closest("[data-mode]");
  if (modeBtn) {
    mode = modeBtn.dataset.mode;
    view = "play";
    Sound.playTap();
    newRound();
    return;
  }
  const thingEl = target.closest(".thing");
  if (thingEl) { onThingTap(thingEl); return; }

  const opt = target.closest(".opt");
  if (opt) { onOption(opt); return; }

  const lc = target.closest("[data-life]");
  if (lc) { onLifeChoice(lc); return; }
  const lw = target.closest("[data-life-why]");
  if (lw) { onLifeWhy(lw); return; }

  const why = target.closest("[data-why]");
  if (why) { onWhy(why); return; }

  const jb = target.closest("[data-judge-choice]");
  if (jb) { onJudge(jb); return; }

  const pill = target.closest(".pill[data-set]");
  if (pill) { applySetting(pill.dataset.set, pill.dataset.val); return; }

  const setBtn = target.closest("[data-setting]");
  if (setBtn) { applySetting(setBtn.dataset.setting, setBtn.dataset.val); return; }

  const coinEl = target.closest(".coin.payable");
  if (coinEl) { payOne(false); return; }

  const act = target.closest("[data-action]");
  if (!act) return;
  const a = act.dataset.action;
  if (a === "home") { clearTimeout(advanceTimer); stopSpeaking(); view = "home"; round = null; Sound.playTap(); render(); }
  else if (a === "garden") { clearTimeout(advanceTimer); stopSpeaking(); view = "garden"; Sound.playTap(); render(); }
  else if (a === "parent") { if (act.dataset.long === "1") { act.dataset.long = ""; return; } openParentGate(); }
  else if (a === "parent-open") openParent();
  else if (a === "overlay-close") act.closest(".overlay")?.remove();
  else if (a === "drawer-close") closeDrawer();
  else if (a === "speak") { Sound.playTap(); readPrompt(); }
  else if (a === "next") { clearTimeout(advanceTimer); newRound(); }
  else if (a === "eq") { round.showEq = !round.showEq; renderPlay(); }
  else if (a === "pay-all") payOne(true);
  else if (a === "reset") { const c = document.querySelector(".reset-confirm"); if (c) c.hidden = false; }
  else if (a === "reset-no") { const c = document.querySelector(".reset-confirm"); if (c) c.hidden = true; }
  else if (a === "reset-yes") {
    state.progress = emptyProgress();
    save();
    openParent();
    render();
  }
});

// ---------------------------------------------------------------- boot
Sound.setSoundEnabled(S().sound);
setSpeechLang(S().lang);
render();
loadContentPack().then((c) => {
  setContent(c);
  if (view === "home") render();
});

if ("serviceWorker" in navigator && location.protocol.startsWith("http")) {
  window.addEventListener("load", () => { navigator.serviceWorker.register("./sw.js").catch(() => {}); });
}

// Debug/testing hook (read-only snapshot for automated checks).
window.__fruitMath = {
  get round() { return round; },
  get view() { return view; },
  get mode() { return mode; },
  state,
  get content() { return getContent(); },
};
