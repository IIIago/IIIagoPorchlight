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

const WORLD = { width: 640, height: 400 };

// Converts world pixels to % of the room, for CSS positions.
function worldX(x) { return (x / WORLD.width) * 100 + "%"; }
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
function makePicture(w, h, draw) {
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");

  const p = {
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

  draw(p);
  return canvas.toDataURL();
}

// Drawing the same picture again and again is slow, so we remember
// every picture by a "key" (its name + colors) and reuse it.
const pictureCache = {};

function cachedPicture(key, w, h, draw) {
  if (!pictureCache[key]) pictureCache[key] = makePicture(w, h, draw);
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

// A "random" number from 0 to 1 that is always the same for the same n.
// Used for natural-looking details (wood grain, grass) that don't
// change every time the picture is drawn.
function hash(n) {
  const x = Math.sin(n * 12.9898) * 43758.5453;
  return x - Math.floor(x);
}
