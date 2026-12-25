// Mini fruit shop: coin addition (total price) and subtraction (change left).
import { randInt, pick, shuffle } from "./rng.js";
import { makeOptions } from "./questions.js";

export const SHOP_GOODS = [
  { id: "apple", kind: "apple", zh: "苹果", en: "apple" },
  { id: "banana", kind: "banana", zh: "香蕉", en: "banana" },
  { id: "strawberry", kind: "strawberry", zh: "草莓", en: "strawberry" },
  { id: "watermelon", kind: "watermelon", zh: "西瓜", en: "watermelon" },
  { id: "orange", kind: "orange", zh: "橙子", en: "orange" },
  { id: "cookie", kind: "cookie", zh: "饼干", en: "cookie" },
  { id: "cake", kind: "cake", zh: "蛋糕", en: "cake" },
  { id: "grape", kind: "grape", zh: "葡萄", en: "grapes" },
  { id: "carrot", kind: "carrot", zh: "胡萝卜", en: "carrot" },
];

export function makeShopQuestion(settings = {}, progress = {}, rng = Math.random) {
  const focus = settings.opFocus || "mixed";
  const level = settings.level || "adaptive";
  let op;
  if (focus === "add") op = "add";
  else if (focus === "sub") op = "sub";
  else op = rng() < 0.55 ? "sub" : "add";

  const goods = shuffle(rng, SHOP_GOODS);
  if (op === "add") {
    const cap = level === "easy" ? 10 : 18;
    let p1 = randInt(rng, 1, 9);
    let p2 = randInt(rng, 1, 9);
    if (p1 + p2 > cap) {
      p1 = randInt(rng, 1, Math.floor(cap / 2));
      p2 = randInt(rng, 1, cap - p1);
    }
    const q = {
      mode: "shop", op, a: p1, b: p2, answer: p1 + p2,
      goods: [goods[0], goods[1]], prices: [p1, p2],
    };
    q.options = makeOptions(q.answer, rng, { max: 20 });
    q.equation = `${p1} + ${p2} = ?`;
    return q;
  }
  // subtraction / change
  const wallet = level === "easy" ? 10 : pick(rng, [10, 10, 15, 20]);
  const maxPrice = Math.min(9, wallet - 1);
  const price = randInt(rng, 1, maxPrice);
  const q = {
    mode: "shop", op, a: wallet, b: price, answer: wallet - price,
    goods: [goods[0]], prices: [price], wallet,
  };
  q.options = makeOptions(q.answer, rng, { max: 20 });
  q.equation = `${wallet} − ${price} = ?`;
  return q;
}

/** Coin tray state for the change round: coins slide to the register one by one. */
export function createShopState(q) {
  return { op: q.op, wallet: q.wallet || 0, price: q.b, spent: 0 };
}

export function payCoin(state) {
  if (state.op !== "sub" || state.spent >= state.price) return state;
  return { ...state, spent: state.spent + 1 };
}

export function coinsLeft(state) {
  return state.wallet - state.spent;
}
