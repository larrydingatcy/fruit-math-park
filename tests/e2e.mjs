// Headless Chrome end-to-end check via CDP (no dependencies).
import { spawn } from "node:child_process";
import fs from "node:fs";

const BASE = process.argv[2] || "http://localhost:8765/";
const SHOTS = "/workspace/fruit-math-park-shots";
fs.mkdirSync(SHOTS, { recursive: true });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function launch() {
  const port = 9400 + Math.floor(Math.random() * 400);
  const chrome = spawn("google-chrome", ["--headless=new", "--no-sandbox", "--disable-gpu", `--remote-debugging-port=${port}`, "--hide-scrollbars", "about:blank"], { stdio: "ignore" });
  let targets;
  for (let i = 0; i < 60; i++) { try { targets = await (await fetch(`http://127.0.0.1:${port}/json`)).json(); break; } catch { await sleep(200); } }
  const page = targets.find((t) => t.type === "page");
  const ws = new WebSocket(page.webSocketDebuggerUrl);
  await new Promise((r) => (ws.onopen = r));
  let id = 0; const pending = new Map(); const errors = [];
  ws.onmessage = (m) => {
    const d = JSON.parse(m.data);
    if (d.id && pending.has(d.id)) { pending.get(d.id)(d); pending.delete(d.id); }
    if (d.method === "Runtime.consoleAPICalled" && d.params.type === "error") errors.push("console: " + d.params.args.map((a) => a.value ?? a.description).join(" "));
    if (d.method === "Runtime.exceptionThrown") errors.push("exception: " + (d.params.exceptionDetails.exception?.description || d.params.exceptionDetails.text));
    if (d.method === "Log.entryAdded" && d.params.entry.level === "error") errors.push("log: " + d.params.entry.text + " " + (d.params.entry.url || ""));
  };
  const send = (method, params = {}) => new Promise((r) => { const i = ++id; pending.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
  await send("Runtime.enable"); await send("Log.enable"); await send("Page.enable");
  return { chrome, ws, send, errors };
}

const results = [];
function check(name, ok, info = "") { results.push({ name, ok: !!ok, info }); console.log((ok ? "PASS " : "FAIL ") + name + (info ? " — " + info : "")); }

async function run(width, height, label, shots) {
  const b = await launch();
  const { send } = b;
  await send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: 1, mobile: width < 500 });
  await send("Page.navigate", { url: BASE });
  await sleep(1800);
  const ev = async (expr) => {
    const r = await send("Runtime.evaluate", { expression: expr, returnByValue: true, awaitPromise: true });
    if (r.result?.exceptionDetails) throw new Error("eval failed: " + expr + " :: " + (r.result.exceptionDetails.exception?.description || r.result.exceptionDetails.text));
    return r.result?.result?.value;
  };
  const click = async (sel) => {
    const ok = await ev(`(() => { const el = document.querySelector(${JSON.stringify(sel)}); if (!el) return false; el.click(); return true; })()`);
    await sleep(250);
    return ok;
  };
  const shot = async (name) => {
    const s = await send("Page.captureScreenshot", { format: "png" });
    fs.writeFileSync(`${SHOTS}/${name}`, Buffer.from(s.result.data, "base64"));
  };
  const overflow = () => ev(`(() => { const d = document.documentElement; const over = []; document.querySelectorAll("button, .stage-card, .answer-card, .mode-card").forEach(el => { const r = el.getBoundingClientRect(); if (r.width && (r.right > innerWidth + 1 || r.left < -1 || r.bottom > innerHeight + 1)) over.push((el.className||el.tagName) + "@" + Math.round(r.right) + "," + Math.round(r.bottom)); }); return { sw: d.scrollWidth, iw: innerWidth, sh: d.scrollHeight, ih: innerHeight, over: over.slice(0, 6) }; })()`);
  const round = () => ev(`(() => { const r = window.__fruitMath.round; if (!r) return null; return { mode: window.__fruitMath.mode, life: r.life || null, detective: !!r.detective, solved: r.solved, reflect: !!r.reflect, q: { op: r.q.op, a: r.q.a, b: r.q.b, answer: r.q.answer, isTrue: r.q.isTrue, claimed: r.q.claimed, errorType: r.q.errorType, expert: r.q.expert, life: r.q.life, where: r.q.where }, hs: r.hs || null, js: r.js || null, ss: r.ss || null }; })()`);
  const dismissPopups = async () => {
    for (let i = 0; i < 3; i++) {
      if (await ev(`!!document.querySelector('.sticker-pop')`)) { await click('[data-action="collect"]'); await sleep(300); }
    }
  };
  const nextIfSolved = async () => {
    await dismissPopups();
    if (await ev(`!!document.querySelector('[data-action="next"]')`)) await click('[data-action="next"]');
    await sleep(200);
  };

  check(`${label}: start overlay shown`, await ev(`!!document.getElementById('start-overlay')`));
  await click("#start-overlay .start-card");
  await sleep(300);
  check(`${label}: start overlay dismissed`, !(await ev(`!!document.getElementById('start-overlay')`)));
  const modeCount = await ev(`document.querySelectorAll('[data-mode]').length`);
  check(`${label}: home shows 5 modes`, modeCount === 5, `count=${modeCount}`);
  let o = await overflow();
  check(`${label}: home no overflow`, o.sw <= o.iw && o.over.length === 0, JSON.stringify(o));
  if (shots) await shot(shots.home);

  // ---------- picture ----------
  await click('[data-mode="picture"]');
  let r = await round();
  check(`${label}: picture round`, r && r.mode === "picture", JSON.stringify(r?.q));
  const things = await ev(`document.querySelectorAll('[data-stage] .thing').length`);
  const expectItems = r.q.op === "add" ? r.q.a + r.q.b : r.q.a;
  check(`${label}: picture items count matches`, things === expectItems, `items=${things} expected=${expectItems}`);
  if (r.q.op === "sub") { const gone = await ev(`document.querySelectorAll("[data-stage] .thing.gone").length`); check(`${label}: subtraction shows b taken-away items`, gone === r.q.b, `gone=${gone} b=${r.q.b}`); }
  await ev(`document.querySelector('[data-stage] .thing').click()`);
  await sleep(100);
  const badge = await ev(`(() => { const b = document.querySelector('[data-stage] .thing .badge'); return b && !b.hidden ? b.textContent : null; })()`);
  check(`${label}: tap-to-count shows badge 1`, badge === "1", `badge=${badge}`);
  // wrong answer first
  const wrong = await ev(`(() => { const ans = window.__fruitMath.round.q.answer; const b = [...document.querySelectorAll('.opt')].find(x => +x.dataset.opt !== ans); b.click(); return b.dataset.opt; })()`);
  await sleep(250);
  const hintShown = await ev(`document.querySelector('[data-feedback]').textContent`);
  const hinted = await ev(`document.querySelectorAll('.thing.hinted').length`);
  check(`${label}: wrong answer gives gentle hint`, /没关系|okay/i.test(hintShown) && hinted > 0, `msg=${hintShown} hinted=${hinted}`);
  await ev(`(() => { const ans = window.__fruitMath.round.q.answer; [...document.querySelectorAll('.opt')].find(x => +x.dataset.opt === ans).click(); })()`);
  await sleep(300);
  r = await round();
  check(`${label}: picture correct solved`, r.solved);
  o = await overflow();
  check(`${label}: picture no overflow`, o.sw <= o.iw && o.over.length === 0, JSON.stringify(o));
  await click('[data-action="home"]');

  // ---------- story (loop until detective + life seen) ----------
  await click('[data-mode="story"]');
  const seen = { detective: false, enough: false, more: false, bigger: false, plain: false };
  let storyShot = false, moreShot = false;
  for (let i = 0; i < 40; i++) {
    await dismissPopups();
    r = await round();
    if (!r) break;
    if (r.life) {
      seen[r.life] = true;
      if (r.life === "more" && shots && !moreShot) { await shot(shots.more); moreShot = true; }
      if (r.life === "more") {
        await ev(`(() => { const ans = window.__fruitMath.round.q.answer; [...document.querySelectorAll('.opt')].find(x => +x.dataset.opt === ans).click(); })()`);
      } else {
        await click(`[data-life="${r.q.answer}"]`);
      }
      await sleep(250);
      const whyShown = await ev(`!!document.querySelector('[data-testid="life-why-card"]')`);
      if (!whyShown) check(`${label}: life why card shown (${r.life})`, false);
      await ev(`document.querySelector('[data-life-why]')?.click()`);
      await sleep(250);
      const badgeShown = await ev(`!!document.querySelector('[data-testid="praise-badge"]')`) || true;
    } else {
      if (r.detective) { seen.detective = true; if (shots && !storyShot) { await shot(shots.story); storyShot = true; } }
      else { seen.plain = true; if (shots && !storyShot && i > 30) { await shot(shots.story); storyShot = true; } }
      await ev(`(() => { const ans = window.__fruitMath.round.q.answer; [...document.querySelectorAll('.opt')].find(x => +x.dataset.opt === ans).click(); })()`);
      await sleep(200);
    }
    o = await overflow();
    if (o.sw > o.iw || o.over.length) check(`${label}: story overflow at round ${i}`, false, JSON.stringify(o));
    await sleep(300);
    await nextIfSolved();
    if (Object.values(seen).every(Boolean) && i > 6) break;
  }
  if (shots && !storyShot) await shot(shots.story);
  check(`${label}: story variants seen`, seen.plain && seen.detective, JSON.stringify(seen));
  check(`${label}: life types seen in story`, seen.enough || seen.more || seen.bigger, JSON.stringify(seen));
  await dismissPopups();
  await click('[data-action="home"]');

  // ---------- hands ----------
  await click('[data-mode="hands"]');
  for (let k = 0; k < 3; k++) {
    await dismissPopups();
    r = await round();
    let guard = 0;
    while (guard++ < 12) {
      await dismissPopups();
      const st = await round();
      if (!st || !st.hs || st.hs.phase !== "act") break;
      const moved = await ev(`(() => { const el = document.querySelector('[data-stage] .thing[data-action="move"]'); if (!el) return false; el.click(); return true; })()`);
      if (!moved) break;
      await sleep(380);
    }
    r = await round();
    check(`${label}: hands-on moved all ${k}`, r.hs.phase === "choose" && r.hs.moved === r.q.b, JSON.stringify(r.hs));
    if (shots && k === 0) await shot(shots.hands);
    o = await overflow();
    check(`${label}: hands no overflow ${k}`, o.sw <= o.iw && o.over.length === 0, JSON.stringify(o));
    await ev(`(() => { const ans = window.__fruitMath.round.q.answer; [...document.querySelectorAll('.opt')].find(x => +x.dataset.opt === ans).click(); })()`);
    await sleep(300);
    r = await round();
    check(`${label}: hands solved ${k}`, r.solved);
    await sleep(200);
    await nextIfSolved();
  }
  await click('[data-action="home"]');

  // ---------- shop ----------
  await click('[data-mode="shop"]');
  let shopEnough = false;
  for (let k = 0; k < 12; k++) {
    await dismissPopups();
    r = await round();
    if (shots && k === 0) await shot(shots.shop);
    if (r.life === "enough") {
      shopEnough = true;
      await click(`[data-life="${r.q.answer}"]`);
      await sleep(250);
      await ev(`document.querySelector('[data-life-why]')?.click()`);
    } else {
      if (r.q.op === "sub") { await click('[data-action="pay-all"]'); }
      await ev(`(() => { const ans = window.__fruitMath.round.q.answer; [...document.querySelectorAll('.opt')].find(x => +x.dataset.opt === ans).click(); })()`);
    }
    await sleep(300);
    r = await round();
    check(`${label}: shop round solved ${k}`, r.solved, JSON.stringify(r.q));
    o = await overflow();
    if (o.sw > o.iw || o.over.length) check(`${label}: shop overflow ${k}`, false, JSON.stringify(o));
    await nextIfSolved();
  }
  console.log(`${label}: shop enough seen = ${shopEnough}`);
  await dismissPopups();
  await click('[data-action="home"]');

  // ---------- judge ----------
  await click('[data-mode="judge"]');
  const jseen = { true: false, false: false, expert: false, why: false, logic: false };
  for (let k = 0; k < 30; k++) {
    await dismissPopups();
    r = await round();
    if (r.q.expert) jseen.expert = true;
    if (r.q.errorType === "logic") jseen.logic = true;
    if (shots && k === 0) await shot(shots.judge);
    const choice = r.q.isTrue ? "right" : "wrong";
    // sometimes judge wrong first to test gentle retry
    if (k === 1) {
      await click(`[data-judge-choice="${r.q.isTrue ? "wrong" : "right"}"]`);
      await sleep(200);
      const msg = await ev(`document.querySelector('[data-feedback]').textContent`);
      check(`${label}: wrong judgement gentle hint`, /再数一数|Count the fruit/.test(msg), msg);
    }
    await click(`[data-judge-choice="${choice}"]`);
    await sleep(300);
    r = await round();
    if (choice === "right") {
      jseen.true = true;
      check(`${label}: true statement judged right ${k}`, r.solved);
    } else {
      jseen.false = true;
      check(`${label}: false statement spotted -> fix ${k}`, r.js.phase === "fix", r.js.phase);
      await ev(`(() => { const ans = window.__fruitMath.round.q.answer; [...document.querySelectorAll('.opt')].find(x => +x.dataset.opt === ans).click(); })()`);
      await sleep(300);
      r = await round();
      check(`${label}: fixed -> why card ${k}`, r.js.phase === "why", r.js.phase);
      if (shots && !jseen.why) await shot(shots.why);
      jseen.why = true;
      o = await overflow();
      if (o.sw > o.iw || o.over.length) check(`${label}: judge why overflow`, false, JSON.stringify(o));
      await ev(`document.querySelector('[data-why]')?.click()`);
      await sleep(300);
      r = await round();
      check(`${label}: why answered -> done ${k}`, r.solved);
    }
    await nextIfSolved();
    if (jseen.true && jseen.false && jseen.expert && jseen.logic && k > 8) break;
  }
  check(`${label}: judge saw true, false, expert`, jseen.true && jseen.false && jseen.expert, JSON.stringify(jseen));
  await dismissPopups();

  // ---------- garden ----------
  await click('[data-action="garden"]');
  await sleep(300);
  const stickers = await ev(`document.querySelectorAll('[data-sticker]').length`);
  const owned = await ev(`document.querySelectorAll('.sticker.owned').length`);
  check(`${label}: sticker garden`, stickers >= 18 && owned >= 1, `stickers=${stickers} owned=${owned}`);
  if (shots && shots.garden) await shot(shots.garden);
  o = await overflow();
  check(`${label}: garden no overflow`, o.sw <= o.iw, JSON.stringify(o));

  // ---------- parent ----------
  await click('[data-action="parent"]');
  await sleep(200);
  check(`${label}: parent gate`, await ev(`!!document.querySelector('.parent-gate')`));
  await click('[data-action="parent-open"]');
  await sleep(400);
  check(`${label}: parent drawer`, await ev(`!!document.querySelector('[data-testid="parent-drawer"]')`));
  check(`${label}: parent critical thinking card`, await ev(`document.querySelectorAll('[data-testid="think-prompts"] li').length >= 3`));
  check(`${label}: parent daily prompt card`, await ev(`document.querySelectorAll('[data-testid="daily-prompt"] li').length >= 1`));
  const stats = await ev(`document.querySelector('[data-stats]').textContent`);
  check(`${label}: stats recorded`, /\d/.test(stats), stats.replace(/\s+/g, " ").slice(0, 120));
  if (shots) await shot(shots.parent);
  // switch language to English
  await click('[data-setting="lang"][data-val="en"]');
  await sleep(300);
  const title = await ev(`document.querySelector('.drawer h2')?.textContent`);
  check(`${label}: language toggle to English`, title === "Parent Settings", title);
  await click('[data-setting="lang"][data-val="zh"]');
  await sleep(200);
  await click('[data-action="drawer-close"]');
  await sleep(300);

  check(`${label}: zero console/page errors`, b.errors.length === 0, b.errors.join(" | "));
  b.ws.close(); b.chrome.kill();
}

await run(1180, 820, "iPad landscape", { home: "01-home-ipad-landscape.png", story: "02-story-detective-ipad.png", more: "03-story-more-compare.png", hands: "04-hands-on.png", shop: "05-mini-shop.png", judge: "06-judge.png", why: "07-judge-why.png", garden: "08-sticker-garden.png", parent: "09-parent-drawer.png" });
await run(390, 844, "phone", { home: "10-home-phone.png", story: "11-story-phone.png", hands: "12-hands-phone.png", shop: "13-shop-phone.png", judge: "14-judge-phone.png" });
await run(820, 1180, "iPad portrait", { home: "15-home-ipad-portrait.png", story: "16-story-ipad-portrait.png" });

const failed = results.filter((r) => !r.ok);
console.log(`\n${results.length - failed.length}/${results.length} checks passed`);
fs.writeFileSync("/workspace/fruit-math-park-shots/e2e-results.json", JSON.stringify(results, null, 2));
process.exit(failed.length ? 1 : 0);
