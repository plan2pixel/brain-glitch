import { CHANNELS } from "./channels";
import { store } from "./store";
import { sfx, unlockAudio, isMuted, setMuted } from "./sound";

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const cv = $("cv") as HTMLCanvasElement;
const g = cv.getContext("2d")!;
const knob = $("knob") as HTMLInputElement;
const calm = $("calm") as HTMLInputElement;

type Mode = "menu" | "watch" | "paused" | "done";
let mode: Mode = "menu";
let ch = 0;
let answers: (boolean | null)[] = CHANNELS.map(() => null);
let clock = 0; // seconds of watching, stops while paused
let last = 0;
let best: number = store.get("best", -1); // most channels that fooled you
calm.checked = store.get("calm", false);

function show(id: "start" | "game") { $("start").hidden = id !== "start"; $("game").hidden = id !== "game"; }

function tune(i: number, fromStatic = true) {
  ch = (i + CHANNELS.length) % CHANNELS.length;
  const c = CHANNELS[ch];
  c.reset?.();
  knob.value = "100";
  $("ch-name").textContent = c.name;
  $("ch-try").textContent = c.try;
  $("ch-knob").textContent = `Knob: ${c.knob}`;
  $("ch-why").textContent = c.why;
  $("ch-num").textContent = `CH ${String(ch + 1).padStart(2, "0")}/${CHANNELS.length}`;
  $("btn-next").textContent = ch === CHANNELS.length - 1 ? "Finish ▶" : "Next channel ▶";
  const answered = answers[ch] !== null;
  $("ask").hidden = answered;
  $("why").hidden = !answered;
  const osd = $("osd");
  osd.textContent = `CH ${ch + 1}`;
  osd.classList.add("on");
  setTimeout(() => osd.classList.remove("on"), 1400);
  if (fromStatic && !calm.checked) {
    $("static").hidden = false; sfx.hiss();
    setTimeout(() => ($("static").hidden = true), 260);
  }
}

function start() {
  unlockAudio(); sfx.on();
  answers = CHANNELS.map(() => null);
  clock = 0; mode = "watch";
  $("pause").hidden = true; $("done").hidden = true;
  show("game");
  tune(0);
}

function pause(on: boolean) {
  if (on && mode === "watch") { mode = "paused"; $("pause").hidden = false; }
  else if (!on && mode === "paused") { mode = "watch"; $("pause").hidden = true; last = performance.now(); }
}

function finish() {
  mode = "done";
  $("pause").hidden = true;
  const fooled = answers.filter((a) => a === true).length;
  const seen = answers.filter((a) => a !== null).length;
  const isBest = fooled > best;
  if (isBest) { best = fooled; store.set("best", best); }
  $("d-title").textContent = seen === 0 ? "You switched off early" : `Fooled by ${fooled} of ${seen}`;
  $("d-line").textContent =
    seen === 0 ? "Watch a channel and tell the TV if it fooled you." :
    fooled >= 8 ? "Your brain is a brilliant guesser. That's exactly why illusions work so well on it!" :
    fooled >= 4 ? "A normal, healthy, easily-tricked brain. Perfect." :
    "Tough crowd! Try again on a bigger screen, closer up.";
  const list = $("d-list"); list.innerHTML = "";
  CHANNELS.forEach((c, i) => {
    const li = document.createElement("li");
    li.textContent = `${answers[i] === true ? "🌀" : answers[i] === false ? "🙂" : "·"} ${c.name}`;
    list.appendChild(li);
  });
  $("done").hidden = false;
  sfx.tick();
}

function frame(now: number) {
  const dt = Math.min(0.1, (now - last) / 1000); last = now;
  if (mode === "watch") clock += dt;
  if (mode !== "menu") {
    const c = CHANNELS[ch];
    g.save();
    c.draw(g, clock, Number(knob.value) / 100, calm.checked);
    g.restore();
  }
  requestAnimationFrame(frame);
}

$("btn-play").onclick = start;
$("btn-next").onclick = () => { unlockAudio(); sfx.click(); if (ch === CHANNELS.length - 1) finish(); else tune(ch + 1); };
$("btn-prev").onclick = () => { unlockAudio(); sfx.click(); tune(ch - 1); };
$("btn-pause").onclick = () => pause(true);
$("btn-resume").onclick = () => pause(false);
$("btn-restart").onclick = start;
$("btn-end").onclick = finish;
$("btn-again").onclick = start;
$("btn-home").onclick = () => { mode = "menu"; $("done").hidden = true; show("start"); note(); };
document.querySelectorAll<HTMLButtonElement>("[data-fooled]").forEach((b) => (b.onclick = () => {
  unlockAudio(); sfx.tick();
  answers[ch] = b.dataset.fooled === "1";
  $("ask").hidden = true; $("why").hidden = false;
}));
let lastKnob = 0;
knob.oninput = () => { const now = performance.now(); if (now - lastKnob > 60) { sfx.knob(); lastKnob = now; } };
calm.onchange = () => store.set("calm", calm.checked);

const mutes = document.querySelectorAll<HTMLButtonElement>(".mute");
const paintMute = () => mutes.forEach((m) => { m.textContent = isMuted() ? "🔇" : "🔊"; m.setAttribute("aria-label", isMuted() ? "Sound off" : "Sound on"); });
mutes.forEach((m) => (m.onclick = () => { unlockAudio(); setMuted(!isMuted()); paintMute(); }));
paintMute();

addEventListener("keydown", (e) => {
  if (e.key === "p" || e.key === "P" || e.key === "Escape") { if (mode === "watch") pause(true); else if (mode === "paused") pause(false); }
  else if (mode === "watch" && e.key === "ArrowRight") $("btn-next").click();
  else if (mode === "watch" && e.key === "ArrowLeft") $("btn-prev").click();
});
addEventListener("blur", () => pause(true));
document.addEventListener("visibilitychange", () => { if (document.hidden) pause(true); });

function note() { $("start-note").textContent = best >= 0 ? `Most channels that fooled you: ${best} of ${CHANNELS.length}` : ""; }
note();
(window as unknown as { __game: unknown }).__game = { get mode() { return mode; }, get ch() { return ch; }, answers: () => answers };
requestAnimationFrame((t) => { last = t; frame(t); });
