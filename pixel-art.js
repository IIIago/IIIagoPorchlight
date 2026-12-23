// =========================================================
// PIXEL ART ENGINE
// Every picture in the game is drawn by code, pixel by pixel,
// on a tiny invisible <canvas>. Then the browser scales it up
// with sharp edges (image-rendering: pixelated in style.css).
//
// Why draw by code instead of using image files?
//   - colors stay customizable: we redraw with the player's colors
//   - no files to download, and easy to change
//
// The whole room is a 640 × 400 pixel world (16:10, like the screen).
// Style reference: cozy farm/life games like Stardew Valley:
// warm colors, 3-4 shades per color, soft dark outlines.
// =========================================================

// (view: how wide the scene on screen is. Only the back garden is wider, 760: scenes.js enterScene)
const WORLD = { width: 640, height: 400, view: 640, widest: 760 };

// Converts world pixels to % of the room, for CSS positions.
function worldX(x) { return (x / WORLD.view) * 100 + "%"; }
function worldY(y) { return (y / WORLD.height) * 100 + "%"; }

// ---------------------------------------------------------
// Colors
// ---------------------------------------------------------

// Makes a color lighter (amount > 0) or darker (amount < 0).
//   shade("#808080", 0.5) -> halfway to white
//   shade("#808080", -0.5) -> halfway to black
// Pixel art uses 2-4 shades of each color to fake light and depth.
function shade(hex, amount) {
  const n = parseInt(hex.slice(1), 16);    // "#ff8000" -> one number
  let r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
  const mix = (c) => amount >= 0 ? c + (255 - c) * amount : c * (1 + amount);
  r = Math.round(mix(r)); g = Math.round(mix(g)); b = Math.round(mix(b));
  return "#" + ((1 << 24) | (r << 16) | (g << 8) | b).toString(16).slice(1);
}

// ---------------------------------------------------------
// The painter: simple drawing tools on a tiny canvas
// ---------------------------------------------------------

// Creates a w × h picture. "draw" receives a painter "p" with tools:
//   p.px(x, y, color)            one pixel
//   p.rect(x, y, w, h, color)    a filled rectangle
//   p.clear(x, y, w, h)          see-through again
//   p.ellipse(cx, cy, rx, ry, color)  a filled oval
//   p.grid(rows, colors, x, y)   a picture from text (see below)
//   p.outline()                  a soft outline around everything drawn
// Returns the picture as an image address (a "data URL").
// The tools for one canvas (the character uses several, one per layer: sprites-character.js)
function newCanvas(w, h) {
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  return canvas;
}
function makePainter(canvas) {
  const w = canvas.width, h = canvas.height;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  return {
    px(x, y, color) {
      ctx.fillStyle = color;
      ctx.fillRect(x, y, 1, 1);
    },
    rect(x, y, rw, rh, color) {
      ctx.fillStyle = color;
      ctx.fillRect(x, y, rw, rh);
    },
    // Makes pixels see-through again (e.g. the corners of a round window)
    clear(x, y, rw, rh) {
      ctx.clearRect(x, y, rw, rh);
    },
    // Makes every pixel of one exact color ("#010203") see-through (the window's glass, cozy pass)
    clearColor(hex) {
      const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
      const image = ctx.getImageData(0, 0, w, h);
      const d = image.data;
      for (let i = 0; i < d.length; i += 4) if (d[i] === r && d[i + 1] === g && d[i + 2] === b) d[i + 3] = 0;
      ctx.putImageData(image, 0, 0);
    },
    // An oval, filled row by row so the edges stay pixel-sharp
    ellipse(cx, cy, rx, ry, color) {
      ctx.fillStyle = color;
      for (let dy = -ry; dy <= ry; dy++) {
        const half = Math.round(rx * Math.sqrt(1 - (dy * dy) / (ry * ry)));
        ctx.fillRect(cx - half, cy + dy, half * 2, 1);
      }
    },
    // Draws a picture written as text: each letter is a color,
    // "." is transparent. Example: [".oo.", "oSSo"] with { o: "#000", S: "#fc9" }
    grid(rows, colors, x = 0, y = 0) {
      rows.forEach((row, ry) => {
        for (let rx = 0; rx < row.length; rx++) {
          const color = colors[row[rx]];
          if (color) p.px(x + rx, y + ry, color);
        }
      });
    },
    // Fills a box pixel by pixel FAST (maps, art pass 4): color(x, y) gives "#rrggbb" or null (= leave it).
    // Much quicker than p.px for big areas like a whole lawn: it writes all the pixels at once.
    field(x0, y0, fw, fh, color) {
      const image = ctx.getImageData(x0, y0, fw, fh);
      const d = image.data;
      const parsed = new Map();
      for (let y = 0; y < fh; y++) {
        for (let x = 0; x < fw; x++) {
          const hex = color(x0 + x, y0 + y);
          if (!hex) continue;
          let rgb = parsed.get(hex);
          if (!rgb) { const n = parseInt(hex.slice(1), 16); rgb = [(n >> 16) & 255, (n >> 8) & 255, n & 255]; parsed.set(hex, rgb); }
          const i = (y * fw + x) * 4;
          d[i] = rgb[0]; d[i + 1] = rgb[1]; d[i + 2] = rgb[2]; d[i + 3] = 255;
        }
      }
      ctx.putImageData(image, x0, y0);
    },
    // Draws the GROUND UNDER what is already there (city buildings, art pass 4): what was drawn so far
    // is lifted off, drawGround() paints the lawn and shadows, then the drawing goes back on top.
    // So a building can get its outline first, and its lawn after.
    under(drawGround) {
      const top = document.createElement("canvas");
      top.width = w;
      top.height = h;
      top.getContext("2d").drawImage(canvas, 0, 0);
      ctx.clearRect(0, 0, w, h);
      drawGround();
      ctx.drawImage(top, 0, 0);
    },
    // A SOFT OUTLINE: every empty pixel touching a colored one becomes a
    // DARK version of that color. A red shirt gets a dark red edge, hair a
    // dark hair edge... softer than black lines (pixel artists call it "sel-out").
    // Call it after drawing the shapes, and before see-through shadows.
    outline(amount = -0.6) {
      const image = ctx.getImageData(0, 0, w, h);
      const d = image.data;                      // 4 numbers per pixel: red, green, blue, alpha
      const result = new Uint8ClampedArray(d);
      const solid = (x, y) => x >= 0 && y >= 0 && x < w && y < h && d[(y * w + x) * 4 + 3] > 200;
      for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
          if (d[(y * w + x) * 4 + 3] > 0) continue;   // already colored
          // A solid neighbor above, below, left or right?
          const n = [[x, y - 1], [x, y + 1], [x - 1, y], [x + 1, y]].find(([nx, ny]) => solid(nx, ny));
          if (!n) continue;
          const from = (n[1] * w + n[0]) * 4, to = (y * w + x) * 4;
          for (let i = 0; i < 3; i++) result[to + i] = d[from + i] * (1 + amount);   // darker
          result[to + 3] = 255;
        }
      }
      ctx.putImageData(new ImageData(result, w, h), 0, 0);
    },
  };
}

function makePicture(w, h, draw, smooth = 0) {
  const canvas = newCanvas(w, h);
  const ctx = canvas.getContext("2d");
  draw(makePainter(canvas));
  if (!smooth) return canvas.toDataURL();
  // SHARPER PIXELS (art pass 2, 2026-12-18): the picture is doubled with "Scale2x", a classic
  // pixel-art upscaler: each pixel becomes 4, and where two same-color pixels touch only at a
  // corner, the step is filled in. Stairs become smooth lines, round things get round, but it
  // still looks like pixel art. smooth = how many times (1: 2x, 2: 4x). Then "after" can
  // draw fine details at the new size (the eyes: sprites-character.js).
  let image = ctx.getImageData(0, 0, w, h);
  let size = [w, h];
  for (let i = 0; i < smooth; i++) { image = scale2x(image, size[0], size[1]); size = [size[0] * 2, size[1] * 2]; }
  const big = document.createElement("canvas");
  big.width = size[0];
  big.height = size[1];
  const bctx = big.getContext("2d");
  bctx.putImageData(image, 0, 0);
  if (typeof draw.after === "function") {
    const fine = { px: (x, y, color) => { bctx.fillStyle = color; bctx.fillRect(x, y, 1, 1); },
                   rect: (x, y, rw, rh, color) => { bctx.fillStyle = color; bctx.fillRect(x, y, rw, rh); } };
    draw.after(fine, 2 ** smooth);
  }
  return big.toDataURL();
}

// Scale2x (also called EPX): returns a picture twice as big. For each pixel P with neighbors
// A (above), B (right), C (left), D (below), its 4 new pixels copy a neighbor when two
// neighbors around that corner are the same color (and the other two are not).
function scale2x(image, w, h) {
  const src = new Uint32Array(image.data.buffer.slice(0));
  const out = new Uint32Array(w * h * 4);
  const at = (x, y) => src[Math.min(h - 1, Math.max(0, y)) * w + Math.min(w - 1, Math.max(0, x))];
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const P = at(x, y), A = at(x, y - 1), B = at(x + 1, y), C = at(x - 1, y), D = at(x, y + 1);
      let e0 = P, e1 = P, e2 = P, e3 = P;
      if (C === A && C !== D && A !== B) e0 = A;
      if (A === B && A !== C && B !== D) e1 = B;
      if (D === C && D !== B && C !== A) e2 = C;
      if (B === D && B !== A && D !== C) e3 = D;
      const o = y * 2 * w * 2 + x * 2;
      out[o] = e0; out[o + 1] = e1; out[o + w * 2] = e2; out[o + w * 2 + 1] = e3;
    }
  }
  return new ImageData(new Uint8ClampedArray(out.buffer), w * 2, h * 2);
}

// Drawing the same picture again and again is slow, so we remember
// every picture by a "key" (its name + colors) and reuse it.
const pictureCache = {};

function cachedPicture(key, w, h, draw, smooth = 0) {
  if (!pictureCache[key]) pictureCache[key] = makePicture(w, h, draw, smooth);
  return pictureCache[key];
}

// ---------------------------------------------------------
// DAY AND NIGHT (graphics pass G2, 2026-12-12)
// A picture can be drawn for a TIME of day: "dawn", "day", "dusk" or "night"
// (game-clock.js skyTime). At dusk and night the windows light up warm yellow.
// While such a picture is drawn, drawingTime says which time it is, and every
// lit window is remembered as a LIGHT, so room.js can add a soft glow on top.
// ---------------------------------------------------------
let drawingTime = "day";
let drawingLights = null;          // the lights found while drawing (or null)
const pictureLights = {};          // picture key -> [{ x, y, w, h }] (world pixels)
let lastPictureLights = [];        // the lights of the last timedPicture() asked for

// Are the lights on? (dusk and night)
function lightsOn() { return drawingTime === "dusk" || drawingTime === "night"; }

// The color of window glass: sky blue by day, warm lamplight at night. light = the top shine.
function glassColor(light = false) {
  if (lightsOn()) return light ? "#ffe9a8" : "#ffc95c";
  return light ? "#a8d8ee" : "#7fbfdc";
}

// A window lit at night: remember where it is, for the glow (in world pixels: x, y = its top-left)
function addLight(x, y, w, h) {
  if (drawingLights && lightsOn()) drawingLights.push({ x, y, w, h });
}

// Like cachedPicture, for a time of day. The lights are kept with the picture.
function timedPicture(key, w, h, time, draw) {
  const fullKey = key + "|" + time;
  if (!pictureCache[fullKey]) {
    drawingTime = time;
    drawingLights = [];
    try { pictureCache[fullKey] = makePicture(w, h, draw); }
    finally {
      pictureLights[fullKey] = drawingLights;
      drawingTime = "day";
      drawingLights = null;
    }
  }
  lastPictureLights = pictureLights[fullKey] || [];
  return pictureCache[fullKey];
}

// Smooth "value noise" from 0 to 1: soft blobs about "size" pixels big (grass patches, calico coats).
// The same (x, y, size, seed) always gives the same number.
function valueNoise(x, y, size, seed = 0) {
  const gx = x / size, gy = y / size, x0 = Math.floor(gx), y0 = Math.floor(gy);
  const smooth = (t) => t * t * (3 - 2 * t);
  const u = smooth(gx - x0), w = smooth(gy - y0);
  const v = (a, b) => hash(a * 12.9898 + b * 78.233 + seed);
  const a = v(x0, y0), b = v(x0 + 1, y0), c = v(x0, y0 + 1), d = v(x0 + 1, y0 + 1);
  return a + (b - a) * u + (c - a) * w + (a - b - c + d) * u * w;
}

// A 4 × 4 "ordered dither" pattern (0-15): pixel art mixes two colors with a checker-like pattern
// instead of a blur, so soft changes still look like pixels.
const BAYER4 = [[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]];

// A "random" number from 0 to 1 that is always the same for the same n.
// Used for natural-looking details (wood grain, grass) that don't
// change every time the picture is drawn.
function hash(n) {
  const x = Math.sin(n * 12.9898) * 43758.5453;
  return x - Math.floor(x);
}
