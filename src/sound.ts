import { hapticise } from "./fx";
import { store } from "./store";

// Small synthesised blips. Nothing plays until the player has tapped once.
let ac: AudioContext | null = null;
let muted = store.get("muted", false);

export function unlockAudio() {
  if (ac) { if (ac.state === "suspended") void ac.resume(); return; }
  try {
    const Ctor = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    ac = new Ctor();
  } catch { ac = null; }
}
export const isMuted = () => muted;
export function setMuted(m: boolean) { muted = m; store.set("muted", m); }

function tone(freq: number, dur: number, type: OscillatorType = "sine", vol = 0.08, delay = 0, slide?: number) {
  if (!ac || muted) return;
  const t = ac.currentTime + Math.max(0, delay);
  const o = ac.createOscillator();
  const g = ac.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t);
  if (slide) o.frequency.exponentialRampToValueAtTime(slide, t + dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + 0.006);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(ac.destination);
  o.start(t);
  o.stop(t + dur + 0.02);
}

export const sfx = {
  click() { tone(220, 0.04, "square", 0.04); tone(110, 0.06, "square", 0.03, 0.03); },
  on() { tone(80, 0.45, "sawtooth", 0.03, 0, 1800); },
  knob() { tone(1200, 0.02, "square", 0.015); },
  tick() { tone(880, 0.12, "sine", 0.05); tone(1320, 0.15, "sine", 0.04, 0.08); },
  hiss() {
    if (!ac || muted) return;
    const len = ac.sampleRate * 0.25, buf = ac.createBuffer(1, len, ac.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ac.createBufferSource(), gn = ac.createGain();
    gn.gain.value = 0.05; src.buffer = buf; src.connect(gn).connect(ac.destination); src.start();
  },
};
hapticise(sfx as unknown as Record<string, unknown>);
