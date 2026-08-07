let speakingUtterance: SpeechSynthesisUtterance | null = null;
let voicesLoaded = false;

function ensureVoices(): void {
  if (!("speechSynthesis" in window)) return;
  const synth = window.speechSynthesis;
  synth.getVoices();
  if (!voicesLoaded) {
    synth.onvoiceschanged = () => {
      voicesLoaded = true;
      synth.onvoiceschanged = null;
    };
  }
}

function pickVoice(langCode: string): SpeechSynthesisVoice | null {
  const voices = window.speechSynthesis.getVoices();
  if (!voices.length) return null;
  const needle = langCode.toLowerCase();
  const exact = voices.find((v) => v.lang.toLowerCase() === needle);
  if (exact) return exact;
  const prefix = voices.find((v) => v.lang.toLowerCase().startsWith(needle));
  if (prefix) return prefix;
  return voices.find((v) => v.lang.toLowerCase().startsWith("en")) ?? null;
}

function isTransientError(error?: string): boolean {
  return error === "interrupted" || error === "canceled" || error === "request-interrupted";
}

export function speakText(text: string, langCode: string, onState?: (speaking: boolean) => void): boolean {
  if (!("speechSynthesis" in window) || !text) return false;
  const synth = window.speechSynthesis;

  ensureVoices();

  if (speakingUtterance || synth.speaking || synth.pending) {
    synth.cancel();
    speakingUtterance = null;
  }
  synth.resume();

  const u = new SpeechSynthesisUtterance(text);
  const voice = pickVoice(langCode);
  if (voice) {
    u.voice = voice;
    u.lang = voice.lang;
  } else {
    u.lang = langCode === "en" ? "en-IN" : langCode;
  }
  u.rate = 0.95;
  u.pitch = 1;

  let finished = false;
  const finish = (error?: string) => {
    if (finished) return;
    finished = true;
    speakingUtterance = null;
    onState?.(false);
    void error;
  };
  u.onend = () => finish();
  u.onerror = (event) => {
    if (isTransientError(event.error)) {
      // Superseded by a newer speak/cancel — treat as a normal stop.
      finish(event.error);
    } else {
      finish(event.error);
    }
  };
  u.onpause = () => finish("paused");

  speakingUtterance = u;

  // Chrome race: a speak() issued immediately after cancel() is dropped.
  const start = () => {
    if (speakingUtterance !== u) return;
    try {
      synth.speak(u);
      onState?.(true);
    } catch {
      finish("not-allowed");
    }
  };

  window.setTimeout(start, 120);
  return true;
}

export function stopSpeaking(): void {
  if ("speechSynthesis" in window) {
    const synth = window.speechSynthesis;
    if (speakingUtterance || synth.speaking || synth.pending) {
      synth.cancel();
    }
  }
  speakingUtterance = null;
}

export function isSpeaking(): boolean {
  return speakingUtterance !== null;
}
