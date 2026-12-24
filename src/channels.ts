// Ten illusions, one per channel. Each draws into a 640 x 480 picture.
// `k` is the knob from 0 to 1: at 1 the illusion is at full strength, and turning it down weakens it.
export const W = 640, H = 480;

export type Channel = {
  name: string;
  try: string; // what to do
  knob: string; // what the knob changes
  why: string; // the science, for kids
  motion: boolean; // moves or flickers
  draw(g: CanvasRenderingContext2D, t: number, k: number, slow: boolean): void;
  reset?(): void;
};

const TAU = Math.PI * 2;
const fix = (g: CanvasRenderingContext2D, x = W / 2, y = H / 2, col = "#000") => {
  g.strokeStyle = col; g.lineWidth = 3;
  g.beginPath(); g.moveTo(x - 9, y); g.lineTo(x + 9, y); g.moveTo(x, y - 9); g.lineTo(x, y + 9); g.stroke();
};

// ---------- 1. Afterimage ----------
let afterStart = 0;
const afterimage: Channel = {
  name: "Ghost Colours",
  try: "Stare at the white dot until the picture turns grey. Keep looking! You'll see colours that aren't there.",
  knob: "How long the colour picture stays before it turns grey",
  why: "Staring tires out the colour cells in your eyes. When the picture goes grey, the tired cells respond less, so you see the opposite colours for a few seconds.",
  motion: false,
  reset() { afterStart = 0; },
  draw(g, t, k) {
    if (!afterStart) afterStart = t;
    const stare = 4 + k * 16; // seconds
    const el = t - afterStart;
    const grey = el > stare;
    if (el > stare + 8) afterStart = t; // loop round again
    // a sunset scene drawn in opposite colours, then the same scene in grey
    const sky = g.createLinearGradient(0, 0, 0, H);
    if (!grey) { sky.addColorStop(0, "#00a8ff"); sky.addColorStop(1, "#00ffd0"); }
    else { sky.addColorStop(0, "#9a9a9a"); sky.addColorStop(1, "#c9c9c9"); }
    g.fillStyle = sky; g.fillRect(0, 0, W, H);
    g.fillStyle = grey ? "#d8d8d8" : "#1048ff"; g.beginPath(); g.arc(470, 170, 70, 0, TAU); g.fill(); // sun
    g.fillStyle = grey ? "#6b6b6b" : "#ff40c0"; // hills
    g.beginPath(); g.moveTo(0, H); g.quadraticCurveTo(160, 260, 330, 360); g.quadraticCurveTo(480, 300, W, 380); g.lineTo(W, H); g.fill();
    g.fillStyle = grey ? "#8a8a8a" : "#ff8a00"; // sea
    g.fillRect(0, 400, W, 80);
    g.fillStyle = "#fff"; g.beginPath(); g.arc(W / 2, H / 2, 5, 0, TAU); g.fill();
    g.fillStyle = "rgba(0,0,0,0.55)"; g.fillRect(0, H - 34, W, 34);
    g.fillStyle = "#fff"; g.font = "600 18px ui-monospace, monospace"; g.textAlign = "center";
    g.fillText(grey ? "Now it's grey. Keep staring at the dot!" : `Stare at the dot... ${Math.ceil(stare - el)}`, W / 2, H - 11);
  },
};

// ---------- 2. Motion-induced blindness ----------
const vanishing: Channel = {
  name: "Vanishing Dots",
  try: "Stare at the flashing centre. After a few seconds the yellow dots blink out of existence, even though they never move.",
  knob: "How fast the blue pattern spins",
  why: "Your brain decides the still yellow dots are unimportant next to all that movement, and quietly deletes them from what you see.",
  motion: true,
  draw(g, t, k, slow) {
    g.fillStyle = "#000"; g.fillRect(0, 0, W, H);
    g.save(); g.translate(W / 2, H / 2); g.rotate(t * (0.2 + k * 1.8) * (slow ? 0.3 : 1));
    g.fillStyle = "#2e5cff";
    for (let x = -360; x <= 360; x += 60) for (let y = -360; y <= 360; y += 60) {
      g.fillRect(x - 12, y - 2, 24, 4); g.fillRect(x - 2, y - 12, 4, 24);
    }
    g.restore();
    g.fillStyle = "#ffe600";
    for (const [x, y] of [[W / 2, H / 2 - 150], [W / 2 - 160, H / 2 + 100], [W / 2 + 160, H / 2 + 100]]) { g.beginPath(); g.arc(x, y, 9, 0, TAU); g.fill(); }
    g.fillStyle = Math.floor(t * 2) % 2 ? "#3fff7b" : "#ffffff";
    g.beginPath(); g.arc(W / 2, H / 2, 6, 0, TAU); g.fill();
  },
};

// ---------- 3. Drifting rings (peripheral drift) ----------
const drifting: Channel = {
  name: "Spinning Wheels",
  try: "Look around the picture, not at one wheel. The wheels seem to turn, but nothing here moves at all.",
  knob: "How strong the light-to-dark steps are",
  why: "Each wheel is made of black, dark grey, white and light grey steps. Your eyes process the strong contrasts a little faster than the weak ones, and that tiny delay feels like motion.",
  motion: false,
  draw(g, _t, k) {
    g.fillStyle = "#6e8f3a"; g.fillRect(0, 0, W, H);
    const shades = ["#000", lerpCol([90, 90, 90], [128, 128, 128], 1 - k), "#fff", lerpCol([190, 190, 190], [128, 128, 128], 1 - k)];
    const wheel = (cx: number, cy: number, R: number, dir: number) => {
      for (let ring = 4; ring >= 1; ring--) {
        const r1 = (R * ring) / 4, n = 8 + ring * 6;
        for (let i = 0; i < n; i++) {
          for (let s = 0; s < 4; s++) {
            const a0 = ((i + s / 4) / n) * TAU * dir + ring * 0.3, a1 = ((i + (s + 1) / 4) / n) * TAU * dir + ring * 0.3;
            g.fillStyle = s === 0 || s === 2 ? (s === 0 ? shades[0] : shades[2]) : shades[s];
            g.beginPath(); g.moveTo(cx, cy); g.arc(cx, cy, r1, Math.min(a0, a1), Math.max(a0, a1)); g.closePath(); g.fill();
          }
        }
        g.fillStyle = ring % 2 ? "#3c5ea8" : "#a8562e"; g.beginPath(); g.arc(cx, cy, r1 * 0.72, 0, TAU); g.fill();
      }
    };
    wheel(170, 130, 120, 1); wheel(470, 130, 120, -1); wheel(170, 370, 120, -1); wheel(470, 370, 120, 1);
  },
};
function lerpCol(a: number[], b: number[], t: number) { return `rgb(${a.map((v, i) => Math.round(v + (b[i] - v) * t)).join(",")})`; }

// ---------- 4. Grey spots (Hermann grid) ----------
const hermann: Channel = {
  name: "Ghost Spots",
  try: "Look at the white crossings. Grey smudges appear at every crossing except the one you're looking straight at.",
  knob: "How bold the black squares are",
  why: "Cells in your eye compare each spot with its surroundings. A crossing has more white around it than a street, so it seems a little darker. The middle of your vision is sharper, so the spot you look at stays white.",
  motion: false,
  draw(g, _t, k) {
    g.fillStyle = "#fff"; g.fillRect(0, 0, W, H);
    const v = Math.round(255 - k * 255);
    g.fillStyle = `rgb(${v},${v},${v})`;
    const s = 64, gap = 14;
    for (let x = 12; x < W; x += s + gap) for (let y = 8; y < H; y += s + gap) g.fillRect(x, y, s, s);
  },
};

// ---------- 5. Sparkling grid (scintillating) ----------
const sparkle: Channel = {
  name: "Sparkle Grid",
  try: "Let your eyes wander over the grid. Black dots flash inside the white circles, then vanish when you look at them.",
  knob: "How bright the grey lines are",
  why: "It's a stronger cousin of the ghost spots. The white discs at the crossings, against grey streets, make your eye's contrast cells misfire as you move your gaze.",
  motion: false,
  draw(g, _t, k) {
    g.fillStyle = "#000"; g.fillRect(0, 0, W, H);
    const v = Math.round(40 + k * 90);
    g.strokeStyle = `rgb(${v},${v},${v})`; g.lineWidth = 9;
    const s = 70;
    for (let x = 30; x < W; x += s) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, H); g.stroke(); }
    for (let y = 30; y < H; y += s) { g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); }
    g.fillStyle = "#fff";
    for (let x = 30; x < W; x += s) for (let y = 30; y < H; y += s) { g.beginPath(); g.arc(x, y, 6.5, 0, TAU); g.fill(); }
  },
};

// ---------- 6. Pink chaser (lilac chaser) ----------
const chaser: Channel = {
  name: "Green Chaser",
  try: "Stare at the cross for 20 seconds. A green dot starts running round the circle, and the pink dots disappear.",
  knob: "How soft and blurry the dots are",
  why: "Each gap leaves a green afterimage, the opposite of pink. Because you're staring, your brain fades the blurry pink dots away, and all that's left is the green ghost chasing round.",
  motion: true,
  draw(g, t, k, slow) {
    g.fillStyle = "#c4c4c4"; g.fillRect(0, 0, W, H);
    const n = 12, step = Math.floor(t * (slow ? 3 : 8)) % n;
    const blur = 2 + k * 18;
    for (let i = 0; i < n; i++) {
      if (i === step) continue;
      const a = (i / n) * TAU, x = W / 2 + Math.cos(a) * 160, y = H / 2 + Math.sin(a) * 160;
      const rg = g.createRadialGradient(x, y, 0, x, y, 22 + blur);
      rg.addColorStop(0, "rgba(220,60,200,1)"); rg.addColorStop(Math.max(0.05, 1 - blur / 26), "rgba(220,60,200,0.85)"); rg.addColorStop(1, "rgba(220,60,200,0)");
      g.fillStyle = rg; g.beginPath(); g.arc(x, y, 22 + blur, 0, TAU); g.fill();
    }
    fix(g);
  },
};

// ---------- 7. Stepping feet ----------
const stepping: Channel = {
  name: "Stepping Feet",
  try: "Watch the yellow and blue blocks. They seem to take turns stepping forward, like feet walking. Now turn the knob down.",
  knob: "How strong the stripes are",
  why: "Both blocks move at exactly the same steady speed. Against the stripes, each block's edges keep switching between strong and weak contrast, and strong contrast looks faster.",
  motion: true,
  draw(g, t, k, slow) {
    const v1 = Math.round(128 - k * 128), v2 = Math.round(128 + k * 127);
    for (let x = 0; x < W; x += 16) { g.fillStyle = `rgb(${(x / 16) % 2 ? v1 : v2},${(x / 16) % 2 ? v1 : v2},${(x / 16) % 2 ? v1 : v2})`; g.fillRect(x, 0, 16, H); }
    const x = ((t * (slow ? 25 : 60)) % (W + 120)) - 120;
    g.fillStyle = "#ffe600"; g.fillRect(x, 170, 96, 34);
    g.fillStyle = "#1c2bd6"; g.fillRect(x, 276, 96, 34);
  },
};

// ---------- 8. Fading blobs (Troxler) ----------
const fading: Channel = {
  name: "Fading Colours",
  try: "Stare at the cross without moving your eyes. After a while the coloured blobs fade into the grey.",
  knob: "How blurry the blobs are",
  why: "Your eyes stop reporting things that never change, so the world doesn't feel full of clutter. Fuzzy shapes at the edge of your vision are the first to go. Blink and they come back.",
  motion: false,
  draw(g, _t, k) {
    g.fillStyle = "#9a9a9a"; g.fillRect(0, 0, W, H);
    const blobs = [[140, 120, "255,80,80"], [500, 110, "80,200,255"], [120, 370, "255,220,60"], [520, 360, "120,255,120"], [320, 70, "200,120,255"], [330, 420, "255,150,60"]] as const;
    const blur = 0.15 + k * 0.85;
    for (const [x, y, c] of blobs) {
      const rg = g.createRadialGradient(x, y, 0, x, y, 90);
      rg.addColorStop(0, `rgba(${c},0.95)`); rg.addColorStop(1 - blur * 0.85, `rgba(${c},0.9)`); rg.addColorStop(1, `rgba(${c},0)`);
      g.fillStyle = rg; g.beginPath(); g.arc(x, y, 90, 0, TAU); g.fill();
    }
    fix(g);
  },
};

// ---------- 9. The triangle that isn't (Kanizsa) ----------
const kanizsa: Channel = {
  name: "Invisible Triangle",
  try: "You can see a bright white triangle sitting on top. Can you find its edges? There aren't any!",
  knob: "How well the pac-man shapes line up",
  why: "Your brain hates gaps. When shapes line up as if something were covering them, it fills in the missing edges, and even makes the triangle look brighter than the background.",
  motion: false,
  draw(g, _t, k) {
    g.fillStyle = "#fff"; g.fillRect(0, 0, W, H);
    const cx = W / 2, cy = 262, R = 168;
    const at = (deg: number, r: number) => [cx + Math.cos((deg * Math.PI) / 180) * r, cy + Math.sin((deg * Math.PI) / 180) * r];
    // outline triangle behind, pointing down: only its corners show, unless the knob is turned down
    const inv = [90, 210, 330].map((d) => at(d, R * 0.92));
    const f = 0.2 + (1 - k) * 0.3;
    g.strokeStyle = "#111"; g.lineWidth = 4; g.lineJoin = "miter";
    inv.forEach(([x, y], i) => {
      const [px, py] = inv[(i + 2) % 3], [nx, ny] = inv[(i + 1) % 3];
      g.beginPath(); g.moveTo(x + (px - x) * f, y + (py - y) * f); g.lineTo(x, y); g.lineTo(x + (nx - x) * f, y + (ny - y) * f); g.stroke();
    });
    // three pac-men whose mouths line up into a bright triangle pointing up
    [270, 30, 150].forEach((d, i) => {
      const [x, y] = at(d, R);
      const toC = Math.atan2(cy - y, cx - x) + (1 - k) * (i + 1) * 0.8;
      g.fillStyle = "#111";
      g.beginPath(); g.moveTo(x, y); g.arc(x, y, 58, toC + Math.PI / 6, toC - Math.PI / 6 + Math.PI * 2); g.closePath(); g.fill();
    });
  },
};

// ---------- 10. Floating disc (Ouchi) ----------
const ouchi: Channel = {
  name: "Floating Disc",
  try: "Move your eyes or wiggle the screen a little. The circle in the middle seems to slide around on its own.",
  knob: "How long and thin the bricks are",
  why: "The bricks inside the circle run the other way from the bricks outside. When your eyes jiggle, your brain gets confused about which way each part moved, so the middle seems to float.",
  motion: false,
  draw(g, _t, k) {
    const bw = 8 + (1 - k) * 16, bh = 32 - (1 - k) * 16;
    const pattern = (vert: boolean) => {
      for (let x = 0; x < W; x += vert ? bw : bh) for (let y = 0; y < H; y += vert ? bh : bw) {
        const i = Math.floor(x / (vert ? bw : bh)), j = Math.floor(y / (vert ? bh : bw));
        g.fillStyle = (i + j) % 2 ? "#000" : "#fff";
        g.fillRect(x, y, vert ? bw : bh, vert ? bh : bw);
      }
    };
    pattern(false);
    g.save(); g.beginPath(); g.arc(W / 2, H / 2, 120, 0, TAU); g.clip(); pattern(true); g.restore();
  },
};

export const CHANNELS: Channel[] = [afterimage, vanishing, drifting, hermann, sparkle, chaser, stepping, fading, kanizsa, ouchi];
