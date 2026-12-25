// Sticker garden: 20 collectible stickers, unlocked every 3–5 correct answers.
export const STICKERS = [
  { id: "bunny", kind: "bunny", zh: "小兔", en: "Bunny" },
  { id: "strawberry", kind: "strawberry", zh: "草莓", en: "Strawberry" },
  { id: "kitten", kind: "kitten", zh: "小猫", en: "Kitten" },
  { id: "apple", kind: "apple", zh: "苹果", en: "Apple" },
  { id: "bear", kind: "bear", zh: "小熊", en: "Bear" },
  { id: "rainbow", kind: "rainbow", zh: "彩虹", en: "Rainbow" },
  { id: "duck", kind: "duck", zh: "小鸭", en: "Duck" },
  { id: "banana", kind: "banana", zh: "香蕉", en: "Banana" },
  { id: "squirrel", kind: "squirrel", zh: "松鼠", en: "Squirrel" },
  { id: "watermelon", kind: "watermelon", zh: "西瓜", en: "Watermelon" },
  { id: "bird", kind: "bird", zh: "小鸟", en: "Bird" },
  { id: "orange", kind: "orange", zh: "橙子", en: "Orange" },
  { id: "panda", kind: "panda", zh: "熊猫", en: "Panda" },
  { id: "grape", kind: "grape", zh: "葡萄", en: "Grapes" },
  { id: "frog", kind: "frog", zh: "青蛙", en: "Frog" },
  { id: "cherry", kind: "cherry", zh: "樱桃", en: "Cherries" },
  { id: "penguin", kind: "penguin", zh: "企鹅", en: "Penguin" },
  { id: "star", kind: "star", zh: "星星", en: "Star" },
  { id: "monkey", kind: "monkey", zh: "小猴", en: "Monkey" },
  { id: "cake", kind: "cake", zh: "蛋糕", en: "Cake" },
  { id: "hedgehog", kind: "hedgehog", zh: "刺猬", en: "Hedgehog" },
  { id: "flower", kind: "flower", zh: "小花", en: "Flower" },
  { id: "puppy", kind: "puppy", zh: "小狗", en: "Puppy" },
  { id: "carrot", kind: "carrot", zh: "胡萝卜", en: "Carrot" },
];

// Gaps between unlocks cycle 3, 4, 5 correct answers.
const GAPS = [3, 4, 5];

/** Total correct answers needed to own n stickers. */
export function thresholdFor(n) {
  let total = 0;
  for (let i = 0; i < n; i++) total += GAPS[i % GAPS.length];
  return total;
}

/** How many stickers are unlocked after `correct` correct answers. */
export function unlockedCount(correct) {
  let n = 0;
  while (n < STICKERS.length && thresholdFor(n + 1) <= correct) n++;
  return n;
}

/** Progress toward the next sticker. */
export function nextStickerProgress(correct) {
  const owned = unlockedCount(correct);
  if (owned >= STICKERS.length) return { owned, need: 0, done: 0, complete: true };
  const prev = thresholdFor(owned);
  const next = thresholdFor(owned + 1);
  return { owned, need: next - correct, done: correct - prev, span: next - prev, complete: false };
}

/**
 * Record a correct answer. Returns { correct, unlocked: sticker|null, newCount }.
 */
export function recordCorrect(state) {
  const before = unlockedCount(state.correct || 0);
  const correct = (state.correct || 0) + 1;
  const after = unlockedCount(correct);
  return {
    correct,
    newCount: after,
    unlocked: after > before ? STICKERS[after - 1] : null,
  };
}
