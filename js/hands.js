// Hands-on "feed the animals" mode: pure state machine.
// Addition: basket starts with q.a carrots; child drops in q.b more from the pile.
// Subtraction: plate starts with q.a strawberries; child feeds q.b to the bear.
import { generateQuestion, makeOptions } from "./questions.js";
import { randInt } from "./rng.js";

export function makeHandsQuestion(settings, progress, rng = Math.random) {
  const q = generateQuestion(settings, progress, rng);
  // Keep hands-on counts easy to manipulate with fingers.
  if (q.op === "add" && q.b > 6) {
    const b = randInt(rng, 2, 6);
    const a = Math.max(1, Math.min(q.a, (settings.level === "easy" ? 10 : 20) - b));
    q.a = a; q.b = b; q.answer = a + b;
  }
  if (q.op === "sub" && q.b > 6) {
    q.b = Math.max(1, Math.min(q.a - 1, randInt(rng, 2, 6)));
    q.answer = q.a - q.b;
  }
  q.options = makeOptions(q.answer, rng, { max: 20 });
  q.equation = q.op === "add" ? `${q.a} + ${q.b} = ?` : `${q.a} − ${q.b} = ?`;
  return q;
}

export function createHandsState(q) {
  return {
    op: q.op,
    a: q.a,
    b: q.b,
    answer: q.answer,
    moved: 0,          // items the child has moved so far
    phase: "act",      // act -> choose -> done
    mistakes: 0,
  };
}

/** Child taps one item to move it (into basket / to the bear). */
export function moveItem(state) {
  if (state.phase !== "act") return state;
  if (state.moved >= state.b) return state;
  const moved = state.moved + 1;
  return { ...state, moved, phase: moved >= state.b ? "choose" : "act" };
}

export function remainingToMove(state) {
  return Math.max(0, state.b - state.moved);
}

/** Items currently in the basket (addition) or left on the plate (subtraction). */
export function visibleCount(state) {
  return state.op === "add" ? state.a + state.moved : state.a - state.moved;
}

export function answerHands(state, choice) {
  if (state.phase !== "choose") return { state, result: "not-ready" };
  if (choice === state.answer) return { state: { ...state, phase: "done" }, result: "correct" };
  return { state: { ...state, mistakes: state.mistakes + 1 }, result: "retry" };
}
