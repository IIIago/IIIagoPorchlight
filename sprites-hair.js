// =========================================================
// HAIR (pixel art, on the 64 × 96 character of sprites-character.js)
//
// Each style: { name, back?, draw? }
//   back(L, H, T)  drawn BEHIND the body (long hair, seen from the front)
//   draw(L, H, T)  drawn over the head
//     L = the layer to draw on (its tools: characterLayer in sprites-character.js)
//     H = { front, side, rear } (which way we look), c = the colors, b = the body
//     T = the 5 tones of the hair color
//
// Most styles are one MASS of hair (hairMass): a round top, and for every column "how far down
// does the hair go here?". So a fringe, a bob or a long mane are only different "how far" rules.
// New styles go at the END (made-up neighbors pick by place in the list).
// =========================================================

// A zigzag from 0 to "high" that repeats every "wide" columns: the pointed ends of strands
const zigzag = (x, wide, high) => Math.abs(((((x % wide) + wide) % wide) / wide) * 2 - 1) * high;

// A mass of hair.
//   top: first row    rx: half of its width    cx: the middle column (32 facing us, 31 from the side)
//   down(x, d): the last row of hair on column x (d = how far x is from the middle)
//   lock: how wide a strand is     wave: how much the strands bend
function hairMass(L, T, { top = 5, rx = 20, cx = 32, down, lock = 5, wave = 0, mid = 25, shine = true, narrow = 0 }) {
  for (let x = cx - rx - 2; x < cx + rx + 2; x++) {
    const d = Math.abs(x + 0.5 - cx), end = Math.round(down(x, d));
    for (let y = top; y <= end; y++) {
      const wide = y < mid ? rx * Math.pow(1 - Math.pow((mid - y) / (mid - top + 0.6), 2.3), 1 / 2.3) : rx - narrow * Math.max(0, y - mid - 8);
      const bend = wave * Math.sin(y / 2.6);
      if (d > wide + (y > mid ? bend * 0.6 : 0)) continue;
      const strand = (((x + Math.round(bend) - cx) % lock) + lock) % lock, right = (x - cx) / rx;
      let color = right > 0.62 ? T.d : T.m;                                // the right side is in the shadow
      if (strand === 0 && y > top + 3) color = right > 0.62 ? T.d2 : T.d;  // the line between two strands
      const band = top + 5 + Math.round((d * d) / 60);                     // the shiny arc on top of the head
      if (shine && strand !== 0 && right < 0.5 && y >= band && y < band + 3) color = y === band + 1 && right < 0.1 ? T.l2 : T.l;
      if (y >= end - 1 && y > top + 9) color = T.d;                        // the ends are darker
      L.px(x, y, color);
    }
  }
}

// A free lock of hair (a ponytail, a pigtail): from (x1, y1) to (x2, y2), w1 to w2 wide, bent sideways
function hairTail(L, T, x1, y1, x2, y2, w1, w2, bend = 0) {
  const steps = Math.max(Math.abs(y2 - y1), Math.abs(x2 - x1));
  for (let i = 0; i <= steps; i++) {
    const t = i / steps, y = Math.round(y1 + (y2 - y1) * t), mid = x1 + (x2 - x1) * t + bend * Math.sin(t * Math.PI);
    const w = Math.max(1, Math.round((w1 + (w2 - w1) * t) * (t > 0.85 ? 1 - (t - 0.85) * 4 : 1))), x = Math.round(mid - w / 2);
    L.span(y, x, x + w, T.m);
    L.span(y, x, x + Math.max(1, Math.round(w * 0.25)), T.l);
    L.span(y, x + Math.round(w * 0.7), x + w, T.d);
    if (w > 6) L.px(x + Math.round(w / 2), y, T.d);
  }
}

// A braid: little knots, one under the other
function hairBraid(L, T, x, y, count, w = 6, band = GOLD) {
  for (let i = 0; i < count; i++) {
    const top = y + i * 4;
    L.rect(x + 1, top, w - 2, 5, T.m); L.rect(x, top + 1, w, 3, T.m);
    L.line(x + 1, top + 1, x + w / 2, top + 3, T.l); L.rect(x + w - 2, top + 1, 2, 3, T.d); L.rect(x + 1, top + 4, w - 2, 1, T.d2);
  }
  L.rect(x + 1, y + count * 4, w - 2, 2, band);
  L.rect(x, y + count * 4 + 2, w, 3, T.m); L.rect(x + 1, y + count * 4 + 5, w - 2, 1, T.d);
}

// Round curls at a list of places [x, y, r]
function hairCurls(L, T, places) {
  for (const [x, y, r] of places) L.ellipse(x, y, r, r, T.d);
  for (const [x, y, r] of places) {
    L.ellipse(x, y - 1, r - 1, r - 1, x > 44 ? T.d : T.m);
    // a little swirl in each curl, so no two rows look the same
    const turn = hash(x * 3.1 + y * 7.7);
    if (turn < 0.55 && x <= 44) { L.rect(x - 2, y - 3, 3, 1, T.l); L.px(x - 3, y - 2, T.l); }
    L.line(x - 1, y + 1, x + (turn < 0.5 ? 1 : 2), y + (turn < 0.5 ? 2 : 0), T.d2);
  }
}

// The usual rules for "how far down": facing us, the fringe on the forehead and the sides
const fringeDown = (fringe, sides, inner = 15) => (x, d) => (d >= inner ? sides(x, d) : fringe(x, d));
// From the side: the back of the head (left), over the ear, and the fringe (right)
const sideDown = (back, ear, fringe) => (x) => (x < 24 ? back(x) : x < 31 ? ear(x) : x < 35 ? ear(x) + 3 : fringe(x));

// Short hair, the base of many styles (tied up hair too: "tight" = combed back, no fringe)
function shortHair(L, H, T, tight = false) {
  if (H.rear) return hairMass(L, T, { down: (x, d) => (d > 16 ? 29 : 35 + (tight ? 0 : zigzag(x, 5, 3))) });
  if (H.side) return hairMass(L, T, { cx: 31, rx: 18, down: sideDown((x) => 34 - Math.max(0, 18 - x), () => 21, (x) => (tight ? 13 + (x - 35) * 0.3 : 15 + zigzag(x, 6, 3))) });
  hairMass(L, T, { down: tight ? fringeDown((x, d) => 11 + d * d * 0.028, () => 24, 16) : fringeDown((x) => 14 + zigzag(x + 1, 7, 4) + (x < 26 ? 2 : 0), () => 25) });
}

const LONG_END = 60;
// Long hair: behind the body (front), over the back (side and rear)
const longBack = (end, wave = 0, rx = 21) => (L, H, T) => { if (H.front) hairMass(L, T, { top: 12, rx, down: (x, d) => end - (d > rx - 3 ? 4 : 0) + zigzag(x, 6, 3), wave, shine: false }); };
function longHair(L, H, T, { end = LONG_END, wave = 0, fringe = (x) => 13 + Math.abs(x - 27) * 0.35, sides = 44, rx = 20 } = {}) {
  if (H.rear) return hairMass(L, T, { rx: rx + 1, down: (x, d) => end - (d > rx - 2 ? 4 : 0) + zigzag(x, 6, 3), wave });
  if (H.side) return hairMass(L, T, { cx: 31, rx: 18, wave, down: (x) => (x < 27 ? end - Math.max(0, 17 - x) + zigzag(x, 6, 3) : x < 33 ? sides - (x - 27) * 2 : fringe(x - 4)) });
  hairMass(L, T, { rx, wave, down: fringeDown(fringe, (x) => sides + zigzag(x, 5, 3), 16) });
}

const HAIRS = {
  short: { name: "Short", draw: (L, H, T) => shortHair(L, H, T) },
  long: { name: "Long", back: longBack(LONG_END), draw: (L, H, T) => longHair(L, H, T) },
  bald: { name: "Bald" },
  buzz: { name: "Buzz cut", draw(L, H, T) {           // very short: the skin shows through
    const { c } = H, B = { l2: mixColor(c.skin, T.l, 0.6), l: mixColor(c.skin, T.m, 0.6), m: mixColor(c.skin, T.m, 0.75), d: mixColor(c.skin, T.d, 0.8), d2: T.d };
    const cut = { top: 8, rx: 18, lock: 2 };
    if (H.rear) hairMass(L, B, { ...cut, down: (x, d) => (d > 15 ? 26 : 33) });
    else if (H.side) hairMass(L, B, { ...cut, cx: 31, rx: 16, down: (x) => (x < 24 ? 31 - Math.max(0, 18 - x) : x < 34 ? 21 : 14) });
    else hairMass(L, B, { ...cut, down: fringeDown((x, d) => 12 + (d > 11 ? 2 : 0), () => 23, 15) });
  } },
  ponytail: { name: "Ponytail",
    back(L, H, T) { if (H.front) hairTail(L, T, 45, 14, 53, 44, 10, 5, 4); },
    draw(L, H, T) {
      if (H.side) hairTail(L, T, 15, 14, 8, 48, 11, 5, -3);
      shortHair(L, H, T, true);
      if (H.rear) { hairTail(L, T, 32, 13, 33, 54, 13, 6, 3); L.rect(27, 12, 11, 3, "#ef476f"); L.rect(27, 12, 4, 1, "#ff8fab"); }
      if (H.side) { L.rect(13, 11, 4, 8, "#ef476f"); L.rect(13, 11, 1, 4, "#ff8fab"); }
    } },
  bun: { name: "Bun", draw(L, H, T) {
    const x = H.side ? 22 : 32, y = H.rear ? 12 : 4;
    const ball = () => { L.ellipse(x, y + 1, 9, 7, T.d); L.ellipse(x - 1, y, 8, 6, T.m); L.ellipse(x - 3, y - 2, 4, 2, T.l); L.line(x - 6, y + 3, x + 4, y - 2, T.d); L.line(x - 2, y + 5, x + 6, y, T.d); };
    if (!H.rear) ball();
    shortHair(L, H, T, true);
    if (H.rear) ball();
    if (H.front) for (const s of [16, 46]) L.rect(s, 24, 2, 9, T.m);       // two loose strands
  } },
  afro: { name: "Afro",
    back(L, H, T) { if (H.front) { const all = []; for (let a = 0; a < 16; a++) all.push([32 + Math.round(21 * Math.cos((a / 16) * 6.283)), 22 + Math.round(16 * Math.sin((a / 16) * 6.283)), 7]); hairCurls(L, T, all); } },
    draw(L, H, T) {
      const all = [];
      for (let y = 5; y <= (H.rear ? 38 : H.side ? 36 : 12); y += 5) for (let x = 11; x <= 53; x += 5) {
        const inside = Math.hypot((x - 32) / 23, (y - 21) / 19) < 1;
        if (inside && !(H.side && x > 28 && y > 13)) all.push([x + Math.round(hash(x + y * 9) * 4) - 2, y + Math.round(hash(x * 5 + y) * 3) - 1, 5]);
      }
      if (H.front) all.push([15, 17, 5], [49, 17, 5], [13, 22, 4], [51, 22, 4], [12, 28, 4], [52, 28, 4]);
      hairCurls(L, T, all);
    } },
  mohawk: { name: "Mohawk", draw(L, H, T) {
    if (H.side) {
      for (let k = 0; k < 7; k++) { const a = 3.35 + k * 0.42, x = 31 + 15 * Math.cos(a), y = 24 + 15 * Math.sin(a), out = k === 0 || k === 6 ? 1.5 : 1.75; L.poly([[x - 5 * Math.sin(-a), y - 5 * Math.cos(a)], [31 + 15 * out * Math.cos(a - 0.1), Math.max(0, 25 + 15 * out * Math.sin(a - 0.1))], [x + 5 * Math.sin(-a), y + 5 * Math.cos(a)]], k % 2 ? T.m : T.l); }
      return;
    }
    const end = H.rear ? 34 : 15;
    for (let y = 0; y <= end; y++) { const w = y < 4 ? 2 + y : y > end - 3 ? 3 : 6; L.span(y, 32 - w, 32 + w, T.m); L.span(y, 32 - w, 34 - w, T.l); L.span(y, 30 + w, 32 + w, T.d); }
    for (let y = 1; y < end; y += 4) { L.line(28, y + 3, 31, y, T.l2); L.line(32, y, 36, y + 4, T.d); }
  } },
  bob: { name: "Bob",
    back(L, H, T) { if (H.front) hairMass(L, T, { top: 12, rx: 21, down: () => 39, shine: false }); },
    draw(L, H, T) {
      if (H.rear) hairMass(L, T, { rx: 21, down: () => 40 });
      else if (H.side) hairMass(L, T, { cx: 31, rx: 18, down: (x) => (x < 34 ? 40 - Math.max(0, 16 - x) : 17) });
      else hairMass(L, T, { rx: 21, lock: 4, down: fringeDown(() => 17, () => 40, 15) });
    } },
  spiky: { name: "Spiky", draw(L, H, T) {
    const spike = (x, y, tx, ty, color) => L.poly([[x - 5, y], [tx, ty], [x + 5, y]], color);
    const cx = H.side ? 31 : 32;
    [[-15, 16, -25, 9], [-11, 10, -18, 0], [-4, 8, -7, -3], [4, 8, 5, -4], [11, 10, 17, -1], [15, 16, 25, 8]].forEach(([x, y, tx, ty], i) => spike(cx + x, y + 3, cx + tx, Math.max(0, ty), i % 2 ? T.l : T.m));
    if (H.rear) return hairMass(L, T, { top: 6, down: (x, d) => (d > 16 ? 28 : 32 + zigzag(x, 8, 7)) });
    if (H.side) return hairMass(L, T, { top: 6, cx: 31, rx: 18, down: sideDown((x) => 30 + zigzag(x, 7, 6) - Math.max(0, 18 - x), () => 22, (x) => 13 + zigzag(x, 7, 7)) });
    hairMass(L, T, { top: 6, down: fringeDown((x) => 12 + zigzag(x + 3, 8, 8), () => 27) });
  } },

  // ---- New (2026-12-23)
  pigtails: { name: "Pigtails",
    back(L, H, T) { if (H.front) L.mirror(() => hairTail(L, T, 12, 20, 6, 50, 9, 4, -4)); },
    draw(L, H, T) {
      if (H.rear) L.mirror(() => hairTail(L, T, 12, 20, 6, 50, 9, 4, -4));
      if (H.rear) hairMass(L, T, { down: (x, d) => (d > 16 ? 26 : 33) });
      else if (H.side) shortHair(L, H, T, true);
      else hairMass(L, T, { down: fringeDown((x, d) => 17 - (d < 2 ? 4 : 0) - zigzag(x, 6, 2), () => 25) });
      if (H.side) { hairTail(L, T, 21, 21, 17, 52, 10, 4, -3); L.rect(19, 17, 7, 4, "#ef476f"); L.rect(19, 17, 3, 1, "#ff8fab"); }
      else L.mirror(() => { L.rect(10, 17, 5, 4, "#ef476f"); L.px(10, 17, "#ff8fab"); });
    } },
  braids: { name: "Two braids", draw(L, H, T) {
    if (H.rear) { hairMass(L, T, { down: (x, d) => (d > 16 ? 30 : 37 - (d < 2 ? 6 : 0)) }); L.line(32, 6, 32, 32, T.d2); L.mirror(() => hairBraid(L, T, 17, 36, 6)); return; }
    if (H.side) { hairMass(L, T, { cx: 31, rx: 18, down: sideDown((x) => 35 - Math.max(0, 18 - x), () => 30, (x) => 13 + (x - 34) * 0.4) }); hairBraid(L, T, 24, 30, 7); return; }
    hairMass(L, T, { down: fringeDown((x, d) => 10 + d * 0.55, () => 32, 15) });
    L.line(32, 5, 32, 10, T.d2);                       // the parting
    L.mirror(() => hairBraid(L, T, 12, 32, 6));
  } },
  curly: { name: "Curly",
    back(L, H, T) { if (H.front) hairCurls(L, T, [[12, 24, 6], [52, 24, 6], [11, 32, 6], [53, 32, 6], [13, 40, 6], [51, 40, 6], [18, 44, 5], [46, 44, 5]]); },
    draw(L, H, T) {
      if (H.front) return hairCurls(L, T, [[32, 6, 6], [24, 7, 6], [40, 7, 6], [17, 11, 6], [47, 11, 6], [13, 18, 5], [51, 18, 5], [21, 14, 5], [28, 13, 5], [36, 12, 5], [43, 14, 4], [13, 25, 4], [51, 25, 4], [14, 32, 4], [50, 32, 4]]);
      const all = [];
      for (let y = 7; y <= 43; y += 6) for (let x = 13; x <= 51; x += 6) if (Math.hypot((x - 31) / 21, (y - 25) / 22) < 1 && !(H.side && x > 28 && y > 14) && !(H.side && x > 46)) all.push([x + Math.round(hash(x + y * 9) * 4) - 2, y + Math.round(hash(x * 5 + y) * 3) - 1, 5]);
      hairCurls(L, T, all);
    } },
  wavy: { name: "Wavy", back: longBack(54, 2.4, 22), draw: (L, H, T) => longHair(L, H, T, { end: 54, wave: 2.4, sides: 42, rx: 21, fringe: (x) => 12 + Math.abs(x - 38) * 0.36 }) },
  hime: { name: "Princess cut", back: longBack(66), draw: (L, H, T) => {      // straight, with a flat fringe
    longHair(L, H, T, { end: 66, sides: 36, fringe: () => 17 });
    if (H.front) L.mirror(() => { L.rect(13, 35, 5, 2, T.d); });
  } },
  emo: { name: "Side-swept",
    back(L, H, T) { if (H.front) hairMass(L, T, { top: 12, rx: 20, down: (x) => 40 + zigzag(x, 6, 5), shine: false }); },
    draw(L, H, T) {                                    // a long fringe over one eye
      if (H.rear) return hairMass(L, T, { down: (x, d) => (d > 16 ? 34 : 39) + zigzag(x, 6, 5) });
      if (H.side) return hairMass(L, T, { cx: 31, rx: 18, down: (x) => (x < 27 ? 38 + zigzag(x, 6, 5) - Math.max(0, 17 - x) : x < 33 ? 32 : 17 + (x - 33) * 0.75 + zigzag(x, 5, 2)) });
      hairMass(L, T, { lock: 4, down: (x, d) => (x < 17 ? 36 + zigzag(x, 4, 4) : x > 47 ? 34 + zigzag(x, 4, 4) : x < 31 ? 30 - (x - 17) * 0.95 + zigzag(x, 5, 3) : 14 + (x - 31) * 0.15) });
      L.line(38, 7, 20, 22, T.l); L.line(39, 9, 24, 21, T.d);
    } },
  locs: { name: "Locs",
    back(L, H, T) { if (H.front) for (let x = 11; x < 53; x += 5) hairTail(L, T, x + 1, 24, x + 1, 52 + zigzag(x, 11, 4), 4, 4); },
    draw(L, H, T) {
      const locs = (from, to, y1, y2) => { for (let x = from; x < to; x += 5) { hairTail(L, T, x + 2, y1, x + 2, y2 + zigzag(x, 11, 5), 4, 4); for (let y = y1 + 3; y < y2; y += 4) L.rect(x, y, 4, 1, T.d); L.rect(x, y2 - 5, 4, 2, x % 2 ? GOLD : T.d2); } };
      if (H.rear) { hairMass(L, T, { rx: 21, down: () => 30 }); return locs(12, 50, 24, 54); }
      if (H.side) { hairMass(L, T, { cx: 31, rx: 18, down: (x) => (x < 32 ? 26 : 12 + (x - 32) * 0.2) }); return locs(13, 32, 22, 50); }
      hairMass(L, T, { rx: 21, lock: 4, down: fringeDown((x, d) => 11 + d * 0.3, () => 26, 15) });
      locs(11, 16, 22, 48); locs(48, 53, 22, 48);
    } },
  spaceBuns: { name: "Space buns", draw(L, H, T) {
    const ball = (x, y) => { L.ellipse(x, y, 7, 7, T.d); L.ellipse(x - 1, y - 1, 6, 6, T.m); L.ellipse(x - 2, y - 3, 3, 1, T.l2); L.line(x - 4, y + 2, x + 3, y - 2, T.d); L.line(x - 1, y + 4, x + 5, y, T.d); };
    if (H.side) ball(25, 7); else { ball(16, 8); ball(48, 8); }
    if (H.front) { hairMass(L, T, { down: fringeDown((x, d) => 16 - (d < 2 ? 3 : 0) - zigzag(x, 5, 2), () => 31) }); L.line(32, 5, 32, 11, T.d2); }
    else { shortHair(L, H, T, true); if (H.rear) L.line(32, 6, 32, 33, T.d2); }
  } },
  undercut: { name: "Undercut", draw(L, H, T) {
    HAIRS.buzz.draw(L, H, T);
    if (H.rear) return hairMass(L, T, { rx: 18, down: (x) => 21 + zigzag(x, 6, 2) });
    if (H.side) return hairMass(L, T, { top: 3, cx: 32, rx: 18, mid: 18, down: (x) => 15 + zigzag(x, 6, 2) });
    hairMass(L, T, { top: 3, rx: 19, mid: 17, lock: 4, down: (x) => (x < 14 ? 17 : x < 34 ? 19 - (x - 14) * 0.4 + zigzag(x, 5, 2) : 11 - (x - 34) * 0.05) });
    L.line(42, 6, 22, 14, T.l2); L.line(44, 8, 26, 15, T.d);
  } },
};
