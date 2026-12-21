export function speakKidLine(text: string, soundOn: boolean, voiced: boolean): void {
  if (!soundOn || !voiced) return;
  try {
    const synth = window.speechSynthesis;
    if (!synth || typeof SpeechSynthesisUtterance === "undefined") return;
    synth.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.pitch = 1.35;
    utterance.rate = 1.02;
    synth.speak(utterance);
  } catch {
    /* Headless browsers may not expose speech synthesis. */
  }
}
