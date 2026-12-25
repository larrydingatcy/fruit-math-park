// Browser speech synthesis wrapper (zh-CN default, en-US optional).
let currentLang = "zh";

export function setSpeechLang(lang) { currentLang = lang; }

export function canSpeak() {
  return typeof window !== "undefined" && "speechSynthesis" in window;
}

export function stopSpeaking() {
  try { if (canSpeak()) window.speechSynthesis.cancel(); } catch { /* ignore */ }
}

export function speak(text, lang = currentLang) {
  if (!canSpeak() || !text) return;
  try {
    const synth = window.speechSynthesis;
    synth.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = lang === "en" ? "en-US" : "zh-CN";
    u.rate = lang === "en" ? 0.9 : 0.85;
    u.pitch = 1.15;
    const voices = synth.getVoices ? synth.getVoices() : [];
    const want = u.lang.toLowerCase();
    const v = voices.find((x) => x.lang && x.lang.toLowerCase().replace("_", "-") === want)
      || voices.find((x) => x.lang && x.lang.toLowerCase().startsWith(want.slice(0, 2)));
    if (v) u.voice = v;
    synth.speak(u);
  } catch { /* ignore */ }
}

/** Make math symbols readable by TTS. */
export function speakable(text, lang = currentLang) {
  if (lang === "en") {
    return text.replace(/\+/g, " plus ").replace(/[−-]/g, " minus ").replace(/=/g, " equals ").replace(/\?/g, " what ");
  }
  return text.replace(/\+/g, " 加 ").replace(/[−]/g, " 减 ").replace(/=/g, " 等于 ").replace(/？/g, "几");
}
