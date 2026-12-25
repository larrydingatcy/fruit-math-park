// Persistent progress + settings (localStorage wrapper, safe when unavailable).
export const STORAGE_KEY = "fruit-math-park-v1";

export const DEFAULT_SETTINGS = {
  lang: "zh",
  autoRead: true,
  sound: true,
  showEquation: false,
  level: "adaptive",   // easy | hard | adaptive
  opFocus: "mixed",    // mixed | add | sub
};

export function emptyProgress() {
  return {
    correct: 0,
    answered: 0,
    streak: 0,
    bestStreak: 0,
    subSolved: 0,
    addFirstTry: 0, addTotal: 0,
    subFirstTry: 0, subTotal: 0,
    stickers: 0,
  };
}

export function loadState(storage) {
  const base = { settings: { ...DEFAULT_SETTINGS }, progress: emptyProgress() };
  try {
    const raw = storage && storage.getItem(STORAGE_KEY);
    if (!raw) return base;
    const data = JSON.parse(raw);
    return {
      settings: { ...DEFAULT_SETTINGS, ...(data.settings || {}) },
      progress: { ...emptyProgress(), ...(data.progress || {}) },
    };
  } catch {
    return base;
  }
}

export function saveState(storage, state) {
  try {
    storage && storage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    /* ignore quota / private mode */
  }
}

/** Update stats when a question is finished. firstTry = solved without a wrong tap. */
export function recordAnswer(progress, op, firstTry) {
  const p = { ...progress };
  p.answered += 1;
  p.correct += 1;
  if (op === "add") {
    p.addTotal += 1;
    if (firstTry) p.addFirstTry += 1;
  } else {
    p.subTotal += 1;
    if (firstTry) p.subFirstTry += 1;
    p.subSolved += 1;
  }
  if (firstTry) {
    p.streak += 1;
    p.bestStreak = Math.max(p.bestStreak, p.streak);
  } else {
    p.streak = 0;
  }
  return p;
}

export function accuracy(first, total) {
  if (!total) return null;
  return Math.round((first / total) * 100);
}
