// =========================================================
// HOUSE LOOK (2026-12-12): the OUTSIDE of a house grows with its house level
// (the number of rooms, house.js), so neighbors see your progress from afar.
//   1 Cottage      -> the little house you start with
//   2 Family house -> + a right wing (the living room's big window)
//   3 Big house    -> + a left wing (the kitchen, with a flower box)
//   4 Villa        -> + two studio dormers on the roof and a porch with columns
//   5 Mansion      -> + a round library tower, a balcony, climbing roses and a front garden
//   + second floor -> (upstairs rooms, mansion extras) the right wing gets a second story
// Its pieces (gables, tower, balcony, flower boxes) are in house-look-parts.js.
// The same levels show in your yard, when friends visit, on the neighborhood
// map (mini houses) and on the city map. Storms damage every part of it.
//
// A house's "look": { walls, roof, door, level, siding, roofStyle, building }
//   siding / roofStyle -> RULES.houseStyles (bigger houses open fancier ones)
//   building           -> true while a new room is being built: scaffolding!
//
// Saved: state.yard.style = { siding, roof } (checked on load: setupHouseLook)
// SECURITY NOTE: the save can be edited (a cheater could pick a locked style).
// It's only looks; setupHouseLook drops locked ones. Later the server checks it.
// =========================================================

// The style fields, in the order they show in Edit layout (yard)
const HOUSE_STYLE_FIELDS = { siding: "Walls", roof: "Roof" };

// A house style, or the first one if it's missing or not real
function cleanHouseStyle(style) {
  const saved = style && typeof style === "object" ? style : {};
  const clean = {};
  for (const field of Object.keys(HOUSE_STYLE_FIELDS)) {
    const styles = RULES.houseStyles[field];
    clean[field] = Object.hasOwn(styles, saved[field]) ? saved[field] : Object.keys(styles)[0];
  }
  return clean;
}

// The look of ANY house (yours or a neighbor's), for the drawing functions
function houseLook(player) {
  const style = cleanHouseStyle(player.houseStyle);
  return {
    walls: player.colors.walls, roof: player.colors.roof, door: player.colors.door,
    level: Math.max(1, Math.min(5, player.houseLevel || 1)),
    siding: style.siding, roofStyle: style.roof,
    building: !!player.building,
    secondFloor: !!player.secondFloor && (player.houseLevel || 1) >= 5,
  };
}

// A made-up neighbor's walls and roof: picked from the styles their house level allows,
// different for each one (some keep the simple ones, like real players)
function npcHouseStyle(player) {
  const style = {};
  for (const field of Object.keys(HOUSE_STYLE_FIELDS)) {
    const open = Object.entries(RULES.houseStyles[field]).filter(([, s]) => !s.need || s.need.house <= player.houseLevel).map(([id]) => id);
    style[field] = open[Math.floor(hash(player.playerId * (field === "roof" ? 1.9 : 3.3)) * open.length)];
  }
  return style;
}

// Your own house's look
function myHouseLook() {
  return houseLook(myPlayer());   // neighborhood.js
}

// Picks a style for your house. SECURITY: only real styles, and not locked ones.
function setHouseStyle(field, id) {
  if (currentScene !== "yard" || !Object.hasOwn(HOUSE_STYLE_FIELDS, field)) return;
  const style = Object.hasOwn(RULES.houseStyles[field], id) ? RULES.houseStyles[field][id] : null;   // not "__proto__"
  if (!style || whyLocked(style.need)) return;
  state.yard.style = { ...cleanHouseStyle(state.yard.style), [field]: id };
  saveState();
  drawRoom();
  playSound("pop");
}

// The chips of one house style in Edit layout (layout.js, the Walls / Roof tabs), in your yard
function houseStyleChips(field) {
  const chosen = cleanHouseStyle(state.yard.style);
  return Object.entries(RULES.houseStyles[field]).map(([id, style]) => {
    const locked = whyLocked(style.need);
    return `<button class="style-chip ${chosen[field] === id ? "chosen" : ""} ${locked ? "locked" : ""}"
      data-house-style="${field}" data-id="${id}" title="${locked ? "🔒 Needs: " + locked : style.name}" ${locked ? "disabled" : ""}>${locked ? "🔒 " : ""}${style.name}${isNewLook("house:" + field + ":" + id) ? ` <span class="new-tag">NEW</span>` : ""}</button>`;
  }).join("");
}

// ---------------------------------------------------------
// PAINT COLORS that open with the house level (RULES.house.paints)
// ---------------------------------------------------------
// Every color for a part of the house: [{ color, house }] (house = the level it needs, 1 = always)
function yardPaints(part) {
  const base = SCENE_COLOR_CHOICES.yard[part].map((color) => ({ color, house: 1 }));   // scenes.js
  return base.concat(RULES.house.paints[part] || []);
}

// The colors you can use now (setSceneColor checks this)
function openYardColors(part) {
  return yardPaints(part).filter((paint) => !whyLocked(paint.house > 1 ? { house: paint.house } : null)).map((paint) => paint.color);
}

// Setup (main.js, after setupHouse): keep only real, open styles
function setupHouseLook() {
  const style = cleanHouseStyle(state.yard.style);
  for (const field of Object.keys(HOUSE_STYLE_FIELDS)) {
    if (whyLocked(RULES.houseStyles[field][style[field]].need)) style[field] = Object.keys(RULES.houseStyles[field])[0];
  }
  state.yard.style = style;
  saveState();
}

// =========================================================
// DRAWING: walls and roofs in every style
// =========================================================

// A piece of wall (x, y, w, h) in the house's color and siding
function drawSiding(p, x, y, w, h, color, siding) {
  p.rect(x, y, w, h, color);
  if (siding === "brick") {
    const brick = shade(color, -0.12);
    for (let row = 0; y + row * 6 < y + h; row++) {
      const by = y + row * 6;
      for (let bx = x - (row % 2) * 8; bx < x + w; bx += 16) {
        const left = Math.max(x, bx), right = Math.min(x + w, bx + 15);
        if (right > left) p.rect(left, by, right - left, Math.min(5, y + h - by), shade(brick, (hash(row * 7 + bx) - 0.5) * 0.12));
      }
    }
  } else if (siding === "stone") {
    for (let row = 0; y + row * 10 < y + h; row++) {
      let bx = x - Math.floor(hash(row) * 12);
      while (bx < x + w) {
        const sw = 12 + Math.floor(hash(row * 13 + bx) * 12);
        const left = Math.max(x, bx + 1), right = Math.min(x + w, bx + sw - 1);
        const top = y + row * 10 + 1, bottom = Math.min(y + h, top + 8);
        if (right > left && bottom > top) {
          const stone = shade(color, (hash(row * 3 + bx * 0.7) - 0.5) * 0.25);
          p.rect(left, top, right - left, bottom - top, stone);
          p.rect(left, top, right - left, 1, shade(stone, 0.15));
        }
        bx += sw;
      }
    }
  } else if (siding === "stucco") {
    for (let i = 0; i < (w * h) / 18; i++) p.px(x + Math.floor(hash(i * 1.3 + x) * w), y + Math.floor(hash(i * 2.1 + y) * h), shade(color, (hash(i) - 0.5) * 0.12));
    for (const qx of [x, x + w - 8]) {                                   // corner stones (quoins)
      for (let qy = y; qy < y + h - 4; qy += 12) p.rect(qx + ((qy / 12) % 2 ? 0 : 1), qy, 7, 10, shade(color, 0.18));
    }
  } else if (siding === "grand") {
    for (let row = 0; y + row * 12 < y + h; row++) {                     // big smooth blocks
      const by = y + row * 12;
      p.rect(x, by, w, 1, shade(color, -0.12));
      for (let bx = x + (row % 2) * 20; bx < x + w; bx += 40) p.rect(bx, by, 1, Math.min(12, y + h - by), shade(color, -0.1));
    }
    for (let px = x + 4; px < x + w - 6; px += 64) {                     // pilasters
      p.rect(px, y, 6, h, shade(color, 0.12));
      p.rect(px + 5, y, 1, h, shade(color, -0.15));
    }
  } else if (siding === "blackwood") {                                   // dark standing boards, like an old mansion
    for (let bx = x; bx < x + w; bx += 10) {
      p.rect(bx, y, Math.min(10, x + w - bx), h, shade(color, (hash(bx * 1.7) - 0.5) * 0.12 - 0.12));
      p.rect(bx, y, 2, h, shade(color, -0.42)); p.rect(bx + 2, y, 1, h, shade(color, 0.14));
    }
    for (let bx = x + 6; bx < x + w - 6; bx += 20) {                     // a row of pointed arches at the top
      for (let k = 0; k < 6; k++) { p.rect(bx - k, y + 10 + k * 2, 1, 2, shade(color, -0.55)); p.rect(bx + k, y + 10 + k * 2, 1, 2, shade(color, -0.55)); }
    }
  } else if (siding === "timber") {                                      // a storybook house: dark beams on plaster
    const beam = "#6b4423", lit = "#8a5c34";
    for (let i = 0; i < (w * h) / 40; i++) p.px(x + Math.floor(hash(i * 1.3 + x) * w), y + Math.floor(hash(i * 2.1 + y) * h), shade(color, (hash(i) - 0.5) * 0.1));
    const plank = (bx, by, bw, bh) => { p.rect(bx, by, bw, bh, beam); p.rect(bx, by, bw > bh ? bw : 1, bw > bh ? 1 : bh, lit); };
    const mid = y + Math.round(h * 0.42);
    for (let bx = x, k = 0; bx < x + w - 6; bx += 44, k++) {
      const right = Math.min(x + w, bx + 44), wide = right - bx;
      plank(bx, y, 5, h);
      for (let i = 0; i < wide - 5; i++) {                                // a slanted beam in each lower part, turning
        const t = i / Math.max(1, wide - 5), by = Math.round(mid + 4 + (k % 2 ? t : 1 - t) * (y + h - mid - 10));
        p.rect(bx + 5 + i, by, 1, 5, beam); p.px(bx + 5 + i, by, lit);
      }
    }
    plank(x + w - 5, y, 5, h); plank(x, mid, w, 5); plank(x, y, w, 4); plank(x, y + h - 5, w, 5);
  } else if (siding === "gingerbread") {                                 // cookie walls, icing and candy
    const cookie = mixColor("#b9743a", color, 0.18);
    p.rect(x, y, w, h, cookie);
    for (let i = 0; i < (w * h) / 26; i++) p.px(x + Math.floor(hash(i * 1.3 + x) * w), y + Math.floor(hash(i * 2.1 + y) * h), shade(cookie, (hash(i) - 0.5) * 0.3));
    for (let bx = x; bx < x + w; bx++) p.rect(bx, y, 1, 6 + Math.round(4 * Math.abs(Math.sin(bx / 5))), "#fffaf2");           // icing dripping
    for (let bx = x + 9, k = 0; bx < x + w - 6; bx += 18, k++) {
      const by = y + 22 + (k % 2) * 6, candy = ["#ef476f", "#7fc8f8", "#ffd166", "#8fd694"][k % 4];
      p.rect(bx - 1, by - 2, 5, 7, candy); p.rect(bx - 2, by - 1, 7, 5, candy); p.rect(bx, by - 1, 2, 1, "#ffffff");
    }
    for (let bx = x; bx < x + w; bx += 2) p.px(bx, y + h - 22 + ((bx / 2) % 2), "#fffaf2");
    for (let bx = x + 4; bx < x + w - 4; bx += 14) { p.rect(bx, y + h - 16, 5, 5, "#fffaf2"); p.rect(bx + 1, y + h - 15, 3, 3, "#ef476f"); }
  } else if (siding === "castle") {                                      // big old blocks, with battlements on top
    for (let row = 0; y + row * 9 < y + h; row++) {
      for (let bx = x - (row % 2) * 11; bx < x + w; bx += 22) {
        const left = Math.max(x, bx), right = Math.min(x + w, bx + 21), by = y + row * 9, bh = Math.min(8, y + h - by);
        if (right <= left) continue;
        const block = shade(color, (hash(row * 7.1 + bx * 0.3) - 0.5) * 0.18 - 0.06);
        p.rect(left, by, right - left, bh, block); p.rect(left, by, right - left, 1, shade(block, 0.16)); p.rect(left, by + bh - 1, right - left, 1, shade(block, -0.18));
      }
    }
    for (let bx = x + 4; bx < x + w - 6; bx += 18) { p.rect(bx, y + 4, 10, 10, shade(color, -0.3)); p.rect(bx, y + 4, 10, 1, shade(color, 0.2)); }
    if (h > 60) for (const bx of [x + 12, x + w - 16]) { p.rect(bx, y + 30, 3, 14, "#2b2735"); p.rect(bx - 1, y + 36, 5, 2, "#2b2735"); }   // arrow slits
  } else {                                                               // boards: wood siding
    for (let by = y + 4; by < y + h; by += 6) {
      p.rect(x, by, w, 1, shade(color, -0.09));
      p.rect(x, by + 1, w, 1, shade(color, 0.05));
    }
  }
}

// Roofs that change the color you picked (copper turns green, straw is always golden)
const ROOF_BASE = {
  copper: () => "#4f9a83",
  slate: (color) => shade(color, -0.25),
  thatch: (color) => mixColor("#d2a650", color, 0.15),
};

// A gable roof in a style: shingles (drawRoof, sprites-yard.js), clay tiles, slate or copper
function drawStyledRoof(p, centerX, top, bottom, topHalf, bottomHalf, color, style) {
  if (style === "shingles" || !style) return drawRoof(p, centerX, top, bottom, topHalf, bottomHalf, color);
  const base = ROOF_BASE[style] ? ROOF_BASE[style](color) : color;
  for (let y = top; y < bottom; y++) {
    const t = (y - top) / (bottom - top);
    const half = Math.round(topHalf + t * (bottomHalf - topHalf));
    const left = centerX - half;
    p.rect(left, y, half * 2, 1, base);
    if (style === "tiles") {                                             // rounded clay tiles in rows
      const r = (y - top) % 7;
      if (r === 6) p.rect(left, y, half * 2, 1, shade(base, -0.3));
      for (let x = left + (Math.floor((y - top) / 7) % 2) * 4; x < centerX + half; x += 8) {
        p.px(x, y, shade(base, -0.22));
        if (r < 3) p.px(x + 4, y, shade(base, 0.18));
      }
    } else if (style === "slate") {                                      // flat stone plates
      if ((y - top) % 8 === 7) p.rect(left, y, half * 2, 1, shade(base, -0.35));
      for (let x = left + (Math.floor((y - top) / 8) % 2) * 7; x < centerX + half; x += 14) p.px(x, y, shade(base, -0.3));
      if ((y - top) % 8 === 0) p.rect(left, y, half * 2, 1, shade(base, 0.12));
    } else if (style === "copper") {                                     // standing seams
      for (let x = centerX - 1; x < centerX + half; x += 9) p.px(x, y, shade(base, 0.25));
      for (let x = centerX - 10; x > left; x -= 9) p.px(x, y, shade(base, 0.25));
      if (hash(y * 3.7) > 0.8) p.px(left + Math.floor(hash(y) * half * 2), y, shade(base, -0.2));
    } else if (style === "spikes") {                                     // thin dark slates, pointed
      const row = Math.floor((y - top) / 9), r = (y - top) % 9;
      for (let x = left + (row % 2) * 5; x < centerX + half; x += 10) {
        p.px(x, y, shade(base, -0.4));
        if (r > 5) { p.rect(Math.max(left, x - (r - 5)), y, 1, 1, shade(base, -0.45)); p.rect(Math.min(centerX + half - 1, x + (r - 5)), y, 1, 1, shade(base, -0.45)); }
        if (r < 2 && x + 3 < centerX + half) p.rect(x + 2, y, 3, 1, shade(base, 0.2));
      }
    } else if (style === "scallops") {                                   // round scales, like a fairy's (or a fish's)
      const row = Math.floor((y - top) / 8), r = (y - top) % 8;
      for (let x = left - 12 + (row % 2) * 6; x < centerX + half; x += 12) {
        const tone = shade(base, [0.1, -0.06, 0.22][Math.abs(Math.round((x - centerX) / 12) + row) % 3]), w = r < 4 ? 12 : 12 - (r - 3) * 2;
        const a = Math.max(left, x + (12 - w) / 2), b = Math.min(centerX + half, x + (12 + w) / 2);
        if (b > a) { p.rect(a, y, b - a, 1, tone); p.px(a, y, shade(base, -0.28)); if (b - 1 > a) p.px(b - 1, y, shade(base, -0.28)); }
      }
    } else if (style === "thatch") {                                     // bundles of straw
      for (let x = left; x < centerX + half; x += 2) p.px(x + (y % 2), y, shade(base, (hash(x * 0.7 + Math.floor(y / 5) * 13) - 0.5) * 0.4));
      const wave = (y - top) % 22;
      if (wave > 18) for (let x = left; x < centerX + half; x++) if ((x + wave) % 6 < 4) p.px(x, y, shade(base, -0.3));
    } else if (style === "mushroom") {                                   // a toadstool: soft light on top, white spots
      p.rect(left, y, half * 2, 1, shade(base, 0.12 - t * 0.24));
      for (let k = 0; k < 40; k++) {
        const sy = top + 8 + Math.floor(hash(k * 5.3) * (bottom - top - 14)), size = 3 + Math.floor(hash(k * 2.7) * 4), sx = centerX + Math.round((hash(k * 9.1 + centerX) - 0.5) * 2 * (topHalf + ((sy - top) / (bottom - top)) * (bottomHalf - topHalf) - 10));
        const dy = y - sy; if (k % Math.max(1, Math.round(260 / bottomHalf)) || Math.abs(dy) > size * 0.7) continue;
        const wide = Math.round(size * Math.sqrt(1 - (dy / (size * 0.75)) ** 2)) * 2;
        p.rect(sx - wide / 2, y, wide, 1, dy > size * 0.3 ? "#e9dccf" : "#fff8ee");
      }
    }
    p.rect(left, y, 2, 1, shade(base, -0.45));                           // edges
    p.rect(centerX + half - 2, y, 2, 1, shade(base, -0.45));
  }
  p.rect(centerX - topHalf, top - 2, topHalf * 2, 3, shade(base, -0.3));   // ridge cap
  p.rect(centerX - bottomHalf, bottom, bottomHalf * 2, 3, shade(base, -0.45));
  p.rect(centerX - bottomHalf + 4, bottom + 3, bottomHalf * 2 - 8, 2, style === "copper" ? "#d4a017" : style === "spikes" ? "#2b2735" : style === "mushroom" ? "#ffe9d2" : "#f4f1ea");   // trim
  if (style === "spikes") {                                              // an iron fence along the ridge
    const iron = "#26222f";
    p.rect(centerX - topHalf, top - 5, topHalf * 2, 1, iron);
    for (let x = centerX - topHalf + 1; x < centerX + topHalf; x += 6) { p.rect(x, top - 9, 1, 8, iron); p.rect(x - 1, top - 8, 3, 1, iron); p.px(x, top - 10, iron); }
  } else if (style === "scallops") {                                     // a lace edge under the eave
    for (let x = centerX - bottomHalf + 5; x < centerX + bottomHalf - 6; x += 7) { p.rect(x, bottom + 5, 5, 2, "#f4f1ea"); p.rect(x + 1, bottom + 7, 3, 1, "#e6d6dd"); }
  } else if (style === "thatch") {                                       // straw hanging over the edge
    for (let x = centerX - bottomHalf; x < centerX + bottomHalf; x += 2) p.rect(x, bottom, 2, 3 + Math.floor(hash(x * 1.9) * 5), shade(base, (hash(x) - 0.6) * 0.35));
  }
}

// =========================================================
// THE HOUSE IN THE YARD (640 × 400 world; the door is always at x 294-346)
// =========================================================

// Where each part of the house is (also used by storm damage and scaffolding)
const YARD_HOUSE_PARTS = {
  main:   { x: 184, y: 104, w: 272, h: 124 },
  right:  { x: 456, y: 136, w: 96,  h: 92 },    // level 2: living room wing
  left:   { x: 88,  y: 140, w: 96,  h: 88 },    // level 3: kitchen wing (a mansion: the tower is there)
  dormer: { x: 236, y: 52,  w: 50,  h: 52 },    // level 4: studio dormer on the roof (and another on the right)
  tower:  { x: 92,  y: 62,  w: 80,  h: 166 },   // level 5: library tower, round
};

// The left and right edge of the whole house (flood water, the shadow)
function yardHouseSpan(level) {
  return { left: level >= 3 ? 88 : 184, right: level >= 2 ? 552 : 456 };
}

// Draws the whole house (sprites-yard.js calls this). look = houseLook(...)
function drawYardHouse(p, look, snow, seasonId = "summer") {
  const level = look.level;
  const parts = YARD_HOUSE_PARTS;
  drawHouseGroundShadow(p, level);   // the house sits ON the lawn (art pass)

  // ---------- WINGS (behind the main house): two stories with a second floor ----------
  // A mansion has the round tower instead of the left wing (drawn after the main house)
  if (level >= 2) drawYardWing(p, look.secondFloor ? { ...parts.right, y: parts.right.y - 46, h: parts.right.h + 46 } : parts.right, look, "living", snow, seasonId);
  if (level === 3 || level === 4) drawYardWing(p, parts.left, look, "kitchen", snow, seasonId);
  if (level >= 5) drawSiding(p, 166, 112, 20, 116, look.walls, look.siding);   // a bit of wall up to the tower

  // ---------- MAIN HOUSE ----------
  const m = parts.main;
  drawSiding(p, m.x, m.y, m.w, m.h, look.walls, look.siding);
  wallLight(p, m.x, m.y, m.w, m.h);                              // light and shadow on the wall (art pass)
  if (!["blackwood", "timber", "castle"].includes(look.siding)) {   // corner trims (these three have their own corners)
    p.rect(m.x, m.y, 6, m.h, "#f4f1ea");
    p.rect(m.x + 5, m.y, 1, m.h, "#d9d2c3");
    p.rect(m.x + m.w - 6, m.y, 6, m.h, "#e3ddd0");
    p.rect(m.x + m.w - 6, m.y, 1, m.h, "#f4f1ea");
  }
  drawFoundation(p, m.x, m.w, look.walls);

  // Chimney with bricks (drawn before the roof, so the roof covers its bottom)
  // (bigger houses: further right, the dormers need the middle. A mansion has two.)
  drawChimney(p, level >= 4 ? 412 : 390);
  if (level >= 5) drawChimney(p, 206);
  drawStyledRoof(p, 320, 32, 106, 44, 156, look.roof, look.roofStyle);
  eaveShadow(p, 184, 112, 272);                                 // the roof's shadow on the wall
  if (snow) drawRoofSnow(p, level);                                    // sprites-yard.js

  // Level 4: the studio's dormers, two little windows on the roof
  if (level === 4) for (const x of [parts.dormer.x, 640 - parts.dormer.x - parts.dormer.w]) drawYardDormer(p, { ...parts.dormer, x }, look, snow);

  if (level >= 4) {                                              // narrower windows: the porch needs the middle
    const out = level >= 5 ? 6 : 0;
    drawHouseWindow(p, 204 - out, 136, 50, 46, look.door);
    drawHouseWindow(p, 386 + out, 136, 50, 46, look.door);
    for (const x of [200 - out, 382 + out]) drawFlowerBox(p, x, 189, 58, seasonId);
  } else {
    drawHouseWindow(p, 210, 132, 60, 48, look.door);
    drawHouseWindow(p, 370, 132, 60, 48, look.door);
  }
  if (level === 2 || level === 3) for (const x of [206, 366]) drawFlowerBox(p, x, 187, 68, seasonId);
  if (level >= 5) drawBalcony(p, look, snow, seasonId);          // upstairs, over the porch
  drawYardDoor(p, look);
  if (level >= 4) drawYardPorch(p, look, level >= 5, snow, seasonId);
  if (level === 3 || level === 4) drawClimber(p, 187, 124, 4, seasonId, 2);   // roses climbing on the corner
  // Level 5: the library tower, with roses climbing on it
  if (level >= 5) {
    drawYardTower(p, parts.tower, look, snow, seasonId);
    drawClimber(p, 176, 84, 6, seasonId, 4);
    drawClimber(p, 97, 146, 3, seasonId, 9);
    drawClimber(p, 452, 112, 5, seasonId, 6);
  }

  // Front steps (wider for a villa): stone, light on top, a shadow under each step
  const steps = level >= 4 ? 20 : 0;
  p.rect(286 - steps, 228, 68 + steps * 2, 6, "#c4beb3");
  p.rect(286 - steps, 228, 68 + steps * 2, 1, "#e2dcd1");
  for (let x = 286 - steps + 11; x < 354 + steps; x += 17) p.rect(x, 229, 1, 5, "#ada69a");
  p.rect(292 - steps, 234, 56 + steps * 2, 4, "#b0a99d");
  p.rect(292 - steps, 234, 56 + steps * 2, 1, "#cfc8bc");
  p.rect(290 - steps, 238, 60 + steps * 2, 2, "rgba(40, 50, 25, 0.22)");

  // Cozy details (art pass): flowers and bushes along the house, pots and lanterns by the door
  if (level >= 5) { drawFrontGarden(p, [[96, 250], [392, 548]], seasonId); drawPathLights(p); }
  else drawFoundationPlants(p, level, seasonId, steps);
  drawDoorPots(p, steps, seasonId);

  if (look.building) drawScaffolding(p, level);
}

// A brick chimney (x = its left side). The roof is drawn after it and covers its bottom.
function drawChimney(p, x) {
  p.rect(x, 40, 24, 56, "#a65a3c");
  for (let y = 42; y < 96; y += 4) {
    p.rect(x, y + 3, 24, 1, "#7d4029");
    for (let bx = x + ((y / 4) % 2) * 4; bx < x + 24; bx += 8) p.rect(bx, y, 1, 3, "#7d4029");
  }
  p.rect(x + 20, 40, 4, 56, "rgba(50, 20, 40, 0.2)");
  p.rect(x - 2, 36, 28, 5, "#6d3d28");
}

// A wing: lower walls, its own roof, and its room's window.
//   the living room (right): a gable facing the street, over a big window with flowers
//   the kitchen (left): a low roof, a stove pipe, a smaller window with a striped awning
function drawYardWing(p, part, look, kind, snow, seasonId) {
  const { x, y, w, h } = part, cx = x + w / 2;
  if (kind === "kitchen") {
    p.rect(x + 22, y - 44, 7, 24, "#8a8a8a"); p.rect(x + 22, y - 44, 2, 24, "#a8a8a8");   // the stove pipe
    p.rect(x + 20, y - 47, 11, 3, "#5f5f66");
  }
  drawSiding(p, x, y, w, h, look.walls, look.siding);
  wallLight(p, x, y, w, h);
  drawFoundation(p, x, w, look.walls);
  p.rect(kind === "living" ? x + w - 5 : x, y, 5, h, kind === "living" ? "#e3ddd0" : TRIM);
  if (kind === "kitchen") {
    drawStyledRoof(p, cx + 4, y - 34, y + 4, 30, 58, look.roof, look.roofStyle);
    eaveShadow(p, x, y + 10, w);
    if (snow) p.rect(cx - 26, y - 36, 60, 5, "#f4f8fb");
    drawHouseWindow(p, x + 26, 164, 44, 30, look.door);
    drawAwning(p, x + 20, 153, 56, look.door);
    drawFlowerBox(p, x + 22, 200, 52, seasonId);
    return;
  }
  drawGable(p, cx, y - 42, y + 4, w / 2, look, snow);
  drawRoundWindow(p, cx, y - 12, 7);
  eaveShadow(p, x, y + 9, w - 5);
  if (h > 110) {                                                       // the second story: two windows over a white band
    drawHouseWindow(p, x + 20, y + 18, 22, 26, look.door);
    drawHouseWindow(p, x + 56, y + 18, 22, 26, look.door);
    p.rect(x, y + 52, w, 3, TRIM); p.rect(x, y + 55, w, 2, "rgba(40, 20, 50, 0.2)");
  }
  drawHouseWindow(p, x + 18, 158, 60, 40);                             // the living room's big window
  drawFlowerBox(p, x + 14, 205, 68, seasonId);
}

// A striped cloth over a window, in the door's color
function drawAwning(p, x, y, w, color) {
  for (let i = 0; i < w; i++) {
    const tone = Math.floor(i / 7) % 2 ? TRIM : color;
    p.rect(x + i, y, 1, 10, tone);
    p.rect(x + i, y + 10, 1, [2, 3, 3, 4, 3, 3, 2][i % 7], shade(tone, -0.08));   // a wavy edge
    p.rect(x + i, y + 14, 1, 3, "rgba(40, 20, 50, 0.16)");
  }
  p.rect(x, y, w, 2, shade(color, -0.3));
}

// The front door: trim, panels, a little window, a knob, a porch light
function drawYardDoor(p, look) {
  const door = look.door;
  p.rect(294, 150, 52, 78, "#f4f1ea");
  p.rect(294, 150, 52, 2, "#ffffff");
  p.rect(298, 154, 44, 74, shade(door, -0.45));
  p.rect(300, 156, 40, 72, door);
  p.rect(300, 156, 2, 72, shade(door, 0.15));
  p.rect(338, 156, 2, 72, shade(door, -0.2));
  p.rect(306, 162, 28, 18, shade(door, -0.2));                // little window
  p.rect(308, 164, 24, 14, "#9fd4ec");
  p.rect(308, 164, 24, 4, "#c9ecfa");
  p.rect(319, 164, 2, 14, shade(door, -0.2));
  for (const py of [188, 208]) {                              // panels
    p.rect(306, py, 28, 14, shade(door, -0.12));
    p.rect(306, py + 13, 28, 1, shade(door, 0.15));
  }
  for (let i = 0; i < 9; i++) p.rect(303 + Math.floor(hash(i * 3.3) * 30), 183 + Math.floor(hash(i * 1.7) * 40), 3 + Math.floor(hash(i) * 4), 1, shade(door, -0.08));   // wood grain
  p.ellipse(333, 196, 2, 2, "#d4a017");
  p.px(332, 195, "#ffe29a");
  p.rect(296, 228, 48, 1, shade(door, -0.5));                 // the threshold's shadow
  // The porch lights (the game's name!): two little iron lanterns, glowing at night
  for (const lx of [282, 352]) drawWallLantern(p, lx, 160);
}

// A little iron lantern on the wall (x, y = its top-left). At night it glows (pixel-art.js addLight).
function drawWallLantern(p, x, y) {
  const iron = "#2f2a33", lit = lightsOn();
  p.rect(x + 2, y, 4, 2, iron);                               // the cap
  p.rect(x, y + 2, 8, 2, iron);
  p.rect(x + 1, y + 4, 6, 9, iron);                           // the cage
  p.rect(x + 2, y + 5, 4, 7, lit ? "#ffe9a8" : "#f3e3b5");    // the glass
  p.rect(x + 2, y + 5, 1, 7, lit ? "#fff6d6" : "#fff8e6");
  if (lit) p.rect(x + 3, y + 8, 2, 3, "#ffb347");             // the flame
  p.rect(x + 1, y + 13, 6, 2, iron);
  p.rect(x + 3, y + 15, 2, 2, iron);
  p.rect(x + 9, y + 7, 2, 7, "rgba(40, 24, 48, 0.16)");       // its shadow on the wall (by day)
  addLight(x - 2, y + 2, 12, 12);
}

// ---------------------------------------------------------
// COZY DETAILS (art pass, 2026-12-18). Why the reference picture felt cozy and ours felt
// "flat": light and shadow (a house sits ON the ground, a roof throws a shadow on the wall),
// texture (no big flat color), and little lived-in details (flowers, pots, warm lanterns).
// ---------------------------------------------------------

// A soft shadow on the lawn under the whole house
function drawHouseGroundShadow(p, level) {
  const span = yardHouseSpan(level);
  for (let i = 0; i < 6; i++) {
    p.rect(span.left - 6 + i * 2, 226 + i * 2, span.right - span.left + 14 - i * 4, 2, `rgba(30, 45, 20, ${0.2 - i * 0.03})`);
  }
}

// Light on a wall: the sun comes from the upper left, so the right side is a bit darker,
// and the wall gets a little darker near the ground. Shadows lean to purple, not grey (warmer).
function wallLight(p, x, y, w, h) {
  const step = Math.max(2, Math.floor(w / 40));                      // a smooth fade, in thin steps
  for (let i = 1; i <= 8; i++) p.rect(x + w - step * i, y, step, h, `rgba(60, 30, 80, ${0.012 * (9 - i)})`);
  p.rect(x, y + h - 22, w, 8, "rgba(60, 30, 80, 0.04)");
  p.rect(x, y + h - 14, w, 6, "rgba(60, 30, 80, 0.07)");
}

// The roof's shadow on the wall just under it: dark at the top, fading down
function eaveShadow(p, x, y, w) {
  for (let i = 0; i < 7; i++) p.rect(x, y + i, w, 1, `rgba(40, 20, 50, ${0.3 - i * 0.04})`);
}

// A stone foundation under the wall (y 220-228)
function drawFoundation(p, x, w, walls) {
  const stone = "#9d978c";
  p.rect(x, 219, w, 9, shade(stone, -0.3));
  for (let row = 0; row < 2; row++) {
    for (let bx = x - (row ? 7 : 0); bx < x + w; bx += 14) {
      const a = Math.max(x, bx + 1), b = Math.min(x + w, bx + 13);
      if (b > a) {
        const tone = shade(stone, (hash(bx * 0.37 + row * 5) - 0.5) * 0.2);
        p.rect(a, 220 + row * 4, b - a, 3, tone);
        p.rect(a, 220 + row * 4, b - a, 1, shade(tone, 0.15));
      }
    }
  }
  p.rect(x, 219, w, 1, shade(walls, -0.35));
}

// The plants' colors in each season (fall: orange leaves; winter: dark green with snow)
const SEASON_PLANTS = {
  spring: { leaf: "#4f8a3c", flowers: ["#ff9ec4", "#ffd93d", "#ffffff", "#c79bff"] },
  summer: { leaf: "#4a8238", flowers: ["#e63946", "#ffd93d", "#ff7eb6", "#ffffff"] },
  fall:   { leaf: "#7a7a32", flowers: ["#e07a2e", "#c0392b", "#f2b134"] },
  winter: { leaf: "#3f6b4a", flowers: [], snow: true },
};

// One round bush with flowers (cx = middle, by = the bottom)
function drawBush(p, cx, by, r, seasonId, seed) {
  const plant = SEASON_PLANTS[seasonId] || SEASON_PLANTS.summer;
  const leaf = plant.leaf;
  p.ellipse(cx, by - r + 1, r + 1, r, shade(leaf, -0.4));            // outline / shadow side
  p.ellipse(cx, by - r, r, r - 1, leaf);
  p.ellipse(cx - 2, by - r - 2, r - 3, r - 3, shade(leaf, 0.12));    // lit from the upper left
  p.ellipse(cx - 3, by - r - 3, Math.max(1, r - 6), Math.max(1, r - 6), shade(leaf, 0.24));
  for (let i = 0; i < r * 2; i++) {                                  // leaf texture
    const lx = cx - r + Math.floor(hash(seed + i * 1.7) * r * 2), ly = by - r * 2 + 2 + Math.floor(hash(seed + i * 2.9) * (r * 2 - 3));
    if ((lx - cx) ** 2 + (ly - (by - r)) ** 2 < (r - 1) ** 2) p.px(lx, ly, shade(leaf, hash(i + seed) > 0.5 ? 0.2 : -0.2));
  }
  plant.flowers.forEach((color, k) => {                              // flowers
    for (let i = 0; i < 3; i++) {
      const fx = cx - r + 2 + Math.floor(hash(seed * 3 + k * 7 + i) * (r * 2 - 4)), fy = by - r * 2 + 3 + Math.floor(hash(seed * 5 + k * 3 + i) * (r * 2 - 6));
      if ((fx - cx) ** 2 + (fy - (by - r)) ** 2 >= (r - 2) ** 2) continue;
      p.px(fx, fy, color); p.px(fx + 1, fy, shade(color, -0.2)); p.px(fx, fy + 1, shade(color, -0.25));
    }
  });
  if (plant.snow) p.ellipse(cx - 1, by - r * 2 + 2, r - 2, 2, "#f4f8fb");
}

// Bushes and flowers along the front of the house (not in front of the door and steps)
function drawFoundationPlants(p, level, seasonId, steps) {
  const spots = [[202, 9], [230, 7], [254, 8], [386, 8], [410, 7], [438, 9]]
    .filter(([x, r]) => x + r < 274 - steps || x - r > 366 + steps);   // not on the steps or the pots
  if (level >= 2) spots.push([478, 8], [508, 6], [534, 8]);
  if (level >= 3) spots.push([104, 8], [128, 6], [166, 7]);
  spots.forEach(([x, r], i) => drawBush(p, x, 232, r, seasonId, x * 0.13 + i));
}

// Two clay pots on the sides of the steps, with a little round plant
function drawDoorPots(p, steps, seasonId) {
  const plant = SEASON_PLANTS[seasonId] || SEASON_PLANTS.summer;
  for (const x of [276 - steps, 356 + steps]) {
    p.rect(x, 222, 12, 2, "#b5603a");                          // the rim
    p.rect(x + 1, 224, 10, 9, "#c8714a");                      // the pot
    p.rect(x + 1, 224, 3, 9, "#dc8a60");
    p.rect(x + 8, 224, 3, 9, "#a5532f");
    p.rect(x + 2, 233, 8, 1, "#8c4426");
    p.rect(x, 234, 13, 2, "rgba(30, 45, 20, 0.22)");           // its shadow
    p.ellipse(x + 6, 216, 7, 6, shade(plant.leaf, -0.35));     // a round little tree
    p.ellipse(x + 6, 215, 6, 5, plant.leaf);
    p.ellipse(x + 4, 213, 3, 3, shade(plant.leaf, 0.2));
    if (plant.snow) p.rect(x + 2, 209, 8, 2, "#f4f8fb");
    else if (plant.flowers[0]) { p.px(x + 8, 214, plant.flowers[0]); p.px(x + 4, 217, plant.flowers[1] || plant.flowers[0]); }
  }
}

// While a room is being built: wooden scaffolding where the house will grow
function drawScaffolding(p, level) {
  const spots = { 1: YARD_HOUSE_PARTS.right, 2: YARD_HOUSE_PARTS.left, 3: YARD_HOUSE_PARTS.dormer, 4: YARD_HOUSE_PARTS.tower };
  const s = spots[level];
  if (!s) return;
  const wood = "#b08355";
  for (let x = s.x; x <= s.x + s.w; x += Math.max(24, Math.floor(s.w / 3))) p.rect(x, s.y - 10, 3, 228 - s.y + 10, wood);   // poles
  for (let y = s.y; y < 228; y += 30) {                                  // planks
    p.rect(s.x - 4, y, s.w + 8, 4, "#c99a62");
    p.rect(s.x - 4, y + 4, s.w + 8, 1, "#7d5a36");
  }
  for (let i = 0; i < s.w; i += 2) p.px(s.x + i, s.y - 10 + Math.floor(i * 0.6) % (228 - s.y), "#8b6a45");   // a brace
  p.rect(s.x + 6, s.y + 8, 22, 14, "#ffd93d");                           // a "building" sign
  p.rect(s.x + 8, s.y + 12, 18, 2, "#2b2d42");
  p.rect(s.x + 8, s.y + 16, 12, 2, "#2b2d42");
}

// Storm damage on the bigger parts (sprites-yard.js draws the main house's)
function drawYardDamageExtra(p, look, damage) {
  const level = look.level;
  if (damage === "hurricane") {
    for (const part of [level >= 2 && YARD_HOUSE_PARTS.right, [3, 4].includes(level) && YARD_HOUSE_PARTS.left]) {
      if (!part) continue;
      p.rect(part.x + 30, part.y - 18, 22, 10, "#2b1d14");               // a hole in the wing's roof
      for (let bx = part.x + 33; bx < part.x + 52; bx += 7) p.rect(bx, part.y - 18, 2, 10, "#8b5a2b");
      for (let i = 0; i < 40; i++) p.rect(part.x + 26 + i, 158 + Math.floor(i * 0.9), 6, 3, i % 9 ? "#b08355" : "#8b5a2b");   // a board
    }
    if (level === 4) {
      const d = YARD_HOUSE_PARTS.dormer;                                 // the dormer's window cracked
      for (let i = 0; i < 16; i++) p.px(d.x + 16 + i, d.y + 24 + Math.floor(hash(i) * 14), "#2b2d42");
      p.rect(276, 124, 18, 8, "#2b1d14");                                // a piece of the porch roof gone
    }
    if (level >= 5) {
      const t = YARD_HOUSE_PARTS.tower;                                  // a hole in the tower's roof
      p.rect(t.x + 44, 38, 18, 12, "#2b1d14");
      for (let bx = t.x + 47; bx < t.x + 62; bx += 6) p.rect(bx, 38, 2, 12, "#8b5a2b");
      for (let i = 0; i < 34; i++) p.rect(t.x + 22 + i, 88 + Math.floor(i * 0.8), 5, 3, i % 9 ? "#b08355" : "#8b5a2b");   // a board on the library
    }
  }
  if (damage === "flood" && level >= 2) {
    const span = yardHouseSpan(level);
    p.rect(span.left, 192, span.right - span.left, 36, "rgba(40, 55, 80, 0.35)");   // soaked walls, the whole house
    p.rect(span.left, 192, span.right - span.left, 2, "rgba(120, 100, 70, 0.8)");
  }
}

// =========================================================
// THE MINI HOUSE on the neighborhood map: 116 × 96 (sprites-neighborhood.js
// draws the lawn, decorations, leaves). The cottage sits in the middle (x 20-96);
// wings grow to the sides, so you can tell a mansion from afar.
// =========================================================
const MINI_OFFSET = 14;   // the cottage is drawn 14 pixels in from the left

// A tiny gable: the roof's edge, a white line, the wall
function miniGable(p, cx, top, bottom, half, walls, roof) {
  for (let y = top; y <= bottom; y++) {
    const outer = Math.round(((y - top) / (bottom - top)) * half) + 1, inner = outer - 4;
    p.rect(cx - outer, y, outer, 1, shade(roof, 0.1));
    p.rect(cx, y, outer, 1, shade(roof, -0.12));
    if (inner > 0) { p.rect(cx - inner - 1, y, inner * 2 + 2, 1, "#f4f1ea"); p.rect(cx - inner, y, inner * 2, 1, shade(walls, (y - top) % 3 === 2 ? -0.1 : 0.04)); }
  }
}

// A tiny window with a white frame (flowers = a box of flowers under it)
function miniWindow(p, x, y, w, h, flowers) {
  p.rect(x - 1, y - 1, w + 2, h + 2, "#f4f1ea");
  p.rect(x, y, w, h, glassColor());
  p.rect(x, y, w, 2, glassColor(true));
  p.rect(x + Math.floor(w / 2), y, 1, h, "#f4f1ea");
  addLight(x, y, w, h);
  if (!flowers) return;
  p.rect(x - 1, y + h + 1, w + 2, 2, "#8a5a33");
  for (let i = 0; i < w + 2; i++) p.px(x - 1 + i, y + h, i % 2 ? "#4a8238" : ["#e63946", "#ffd93d", "#ff7eb6"][(i / 2) % 3]);
}

// The mansion's round tower, tiny (cx = its middle): shaded from left to right, a curved pointed roof, roses
function drawMiniTower(p, cx, look, roof, wall) {
  const r = 10;
  wall(cx - r, 28, r * 2, 46);
  for (let i = 0; i < r * 2; i++) {
    const nx = (i + 0.5 - r) / r, light = Math.cos(Math.asin(nx) + 0.55), low = Math.round(2 * Math.sqrt(1 - nx * nx));
    p.rect(cx - r + i, 28, 1, 46, `rgba(52, 26, 72, ${(Math.max(0, 1 - light) * 0.5).toFixed(3)})`);
    p.rect(cx - r + i, 28 + low, 1, 2, "rgba(40, 20, 50, 0.3)");
    p.rect(cx - r + i, 48 + low, 1, 2, shade("#f4f1ea", -Math.max(0, 1 - light) * 0.35));
  }
  miniWindow(p, cx - 4, 34, 8, 11);
  p.rect(cx - 3, 40, 2, 4, "#b5452f"); p.rect(cx + 2, 39, 2, 5, "#3f6f8f");   // books
  miniWindow(p, cx - 4, 55, 8, 9, true);
  for (let y = 6; y <= 28; y++) {                                         // the roof: like a bell, darker to the right
    const half = Math.max(1, Math.round(13 * Math.pow((y - 6) / 22, 1.2)));
    for (let k = -half; k < half; k++) {
      const row = (y - Math.round(2 * Math.sqrt(1 - (k / half) ** 2))) % 4;
      p.px(cx + k, y, shade(roof, 0.14 - ((k + half) / (half * 2)) * 0.34 - (row === 3 ? 0.18 : 0)));
    }
  }
  p.rect(cx - 12, 29, 24, 1, shade(roof, -0.45));
  p.rect(cx - 1, 0, 1, 6, "#3d3d3d"); p.rect(cx, 0, 5, 2, look.door); p.rect(cx, 2, 3, 1, look.door);   // a little flag
  for (let y = 72; y > 40; y -= 2) {                                      // climbing roses
    const x = cx + r - 2 + Math.round(Math.sin(y / 5) * 1.5);
    p.rect(x, y, 2, 2, y % 4 ? "#4a8238" : "#3c6b2e");
    if (y % 6 === 0) p.px(x + 1, y, "#e63946");
  }
}

function drawMiniHouseBody(p, look) {
  const o = MINI_OFFSET, level = look.level;
  const wall = (x, y, w, h) => {
    p.rect(x, y, w, h, look.walls);
    if (look.siding === "brick") for (let yy = y + 2; yy < y + h; yy += 3) p.rect(x, yy, w, 1, shade(look.walls, -0.12));
    else if (look.siding === "stone") for (let i = 0; i < (w * h) / 10; i++) p.px(x + Math.floor(hash(i + x) * w), y + Math.floor(hash(i * 2 + y) * h), shade(look.walls, -0.15));
    else if (look.siding === "grand") for (let xx = x + 3; xx < x + w; xx += 12) p.rect(xx, y, 2, h, shade(look.walls, 0.12));
    else if (look.siding === "boards") for (let yy = y + 3; yy < y + h; yy += 4) p.rect(x, yy, w, 1, shade(look.walls, -0.1));
    else if (look.siding === "blackwood") { for (let xx = x; xx < x + w; xx += 4) p.rect(xx, y, 1, h, shade(look.walls, -0.4)); }
    else if (look.siding === "timber") { for (let xx = x; xx < x + w; xx += 12) p.rect(xx, y, 2, h, "#6b4423"); p.rect(x, y + Math.round(h * 0.45), w, 2, "#6b4423"); p.rect(x + w - 2, y, 2, h, "#6b4423"); }
    else if (look.siding === "gingerbread") { p.rect(x, y, w, h, mixColor("#b9743a", look.walls, 0.18)); for (let xx = x; xx < x + w; xx++) p.rect(xx, y, 1, 2 + (xx % 4 < 2 ? 1 : 0), "#fffaf2"); for (let xx = x + 3; xx < x + w - 2; xx += 7) p.rect(xx, y + 6, 2, 2, ["#ef476f", "#7fc8f8", "#ffd166"][(xx >> 1) % 3]); }
    else if (look.siding === "castle") { for (let yy = y + 3; yy < y + h; yy += 4) { p.rect(x, yy, w, 1, shade(look.walls, -0.2)); for (let xx = x + (yy % 8 < 4 ? 3 : 7); xx < x + w; xx += 8) p.rect(xx, yy - 3, 1, 3, shade(look.walls, -0.2)); } }
  };
  const roofColor = ROOF_BASE[look.roofStyle] ? ROOF_BASE[look.roofStyle](look.roof) : look.roof;
  // Wings behind the main house: the living room's gable, the kitchen's low roof
  const up = look.secondFloor ? 14 : 0;   // a second floor: a taller right wing
  if (level >= 2) {
    wall(o + 78, 50 - up, 22, 24 + up);
    miniGable(p, o + 88, 34 - up, 51 - up, 13, look.walls, roofColor);
    p.rect(o + 87, 44 - up, 3, 3, glassColor());
    if (up) miniWindow(p, o + 84, 42, 9, 7);
    miniWindow(p, o + 83, 56, 12, 9, true);
    p.rect(o + 98, 51 - up, 2, 22 + up, "#e3ddd0");
  }
  if (level === 3 || level === 4) {
    p.rect(o - 8, 34, 3, 8, "#8a8a8a");                                 // the stove pipe
    wall(o - 11, 50, 19, 24);
    drawRoof(p, o - 1, 39, 50, 8, 13, roofColor);
    miniWindow(p, o - 8, 57, 11, 8, true);
    for (let x = 0; x < 13; x++) p.rect(o - 9 + x, 54, 1, 3, Math.floor(x / 3) % 2 ? "#f4f1ea" : look.door);   // the awning
  }
  // Chimney, then the roof over it
  if (level >= 5) { p.rect(o + 20, 6, 8, 16, "#a65a3c"); p.rect(o + 19, 4, 10, 3, "#6d3d28"); }   // a mansion has two
  p.rect(o + 60, 4, 8, 16, "#a65a3c");
  p.rect(o + 59, 2, 10, 3, "#6d3d28");
  drawRoof(p, o + 44, 8, 34, 12, 42, roofColor);
  if (look.roofStyle === "tiles" || look.roofStyle === "slate") {
    for (let y = 12; y < 34; y += 4) p.rect(o + 44 - Math.round(12 + ((y - 8) / 26) * 30), y, Math.round(12 + ((y - 8) / 26) * 30) * 2, 1, shade(roofColor, -0.3));
  }
  if (look.roofStyle === "spikes") for (let x = o + 33; x < o + 56; x += 3) { p.rect(x, 3, 1, 4, "#26222f"); p.px(x, 2, "#26222f"); }
  if (look.roofStyle === "mushroom") for (const [x, y, s] of [[30, 16, 3], [44, 12, 4], [58, 18, 3], [22, 27, 4], [38, 24, 3], [52, 27, 4], [68, 28, 3]]) { p.rect(o + x, y, s + 1, s, "#fff8ee"); }
  if (look.roofStyle === "scallops") for (let y = 12; y < 33; y += 4) for (let x = -Math.round(12 + ((y - 8) / 26) * 30) + 3 + (y % 8 ? 2 : 0); x < 12 + ((y - 8) / 26) * 30 - 3; x += 5) p.rect(o + 44 + x, y, 3, 1, shade(roofColor, 0.3));
  // Walls, corner trims, foundation
  wall(o + 6, 37, 76, 36);
  p.rect(o + 6, 37, 2, 36, "#f4f1ea");
  p.rect(o + 80, 37, 2, 36, "#e3ddd0");
  p.rect(o + 6, 71, 76, 3, shade(look.walls, -0.35));
  if (level >= 2) p.rect(o + 76, 71, 22, 3, shade(look.walls, -0.35));
  if (level >= 3) p.rect(o - 11, 71, 19, 3, shade(look.walls, -0.35));
  // Level 4: the studio's dormers
  if (level === 4) for (const x of [o + 25, o + 63]) {
    p.rect(x - 5, 22, 10, 10, shade(look.walls, 0.05));
    miniGable(p, x, 14, 23, 6, look.walls, roofColor);
    miniWindow(p, x - 3, 24, 6, 6);
  }
  // Two windows and the door
  for (const x of [12, 62]) {
    p.rect(o + x, 44, 14, 12, "#f4f1ea");
    p.rect(o + x + 2, 46, 10, 8, glassColor());
    p.rect(o + x + 2, 46, 10, 2, glassColor(true));
    addLight(o + x + 2, 46, 10, 8);
    p.rect(o + x + 6, 44, 2, 12, "#f4f1ea");
  }
  p.rect(o + 37, 50, 14, 24, "#f4f1ea");
  p.rect(o + 39, 52, 10, 22, look.door);
  p.rect(o + 39, 52, 2, 22, shade(look.door, 0.15));
  p.px(o + 47, 63, "#d4a017");
  // Level 4: a porch with its little gable. Level 5: the balcony in its place, and the round tower
  if (level >= 4) {
    for (const x of [o + 32, o + 54]) { p.rect(x, 48, 3, 26, "#f4f1ea"); p.rect(x + 2, 48, 1, 26, "#d6d0c4"); }
    p.rect(o + 31, 46, 27, 3, "#f4f1ea");
    if (level === 4) miniGable(p, o + 44, 35, 45, 14, look.walls, roofColor);
  }
  if (level >= 5) {
    p.rect(o + 30, 26, 28, 20, look.walls);
    miniGable(p, o + 44, 9, 26, 15, look.walls, roofColor);
    p.ellipse(o + 44, 20, 2, 2, glassColor());
    miniWindow(p, o + 40, 30, 8, 12);                                     // the balcony's door
    p.rect(o + 34, 33, 3, 7, glassColor()); p.rect(o + 51, 33, 3, 7, glassColor());
    p.rect(o + 30, 40, 28, 1, "#ffffff");
    for (let x = o + 30; x < o + 58; x += 3) p.rect(x, 41, 1, 5, "#f4f1ea");
    for (let x = o + 32; x < o + 56; x += 2) if (x !== o + 44) { p.px(x, 39, "#4a8238"); p.px(x + 1, 39, ["#e63946", "#ffd93d", "#ff7eb6"][x % 3]); }
    drawMiniTower(p, o - 2, look, roofColor, wall);
  }
  // Scaffolding while a room is being built
  if (look.building && level < 5) {
    const spot = [null, [o + 76, 44, 22], [o - 10, 44, 18], [o + 18, 14, 16], [o - 13, 24, 22]][level];
    for (let x = spot[0]; x <= spot[0] + spot[2]; x += 6) p.rect(x, spot[1], 1, 74 - spot[1], "#b08355");
    for (let y = spot[1] + 4; y < 74; y += 8) p.rect(spot[0] - 1, y, spot[2] + 2, 1, "#c99a62");
  }
}

// =========================================================
// NEW YARD DECORATIONS for bigger houses (RULES.decorations: need: { house })
// =========================================================
Object.assign(FURNITURE_SPRITES, {
  // A porch swing: a white frame with a cushioned bench on chains
  porchSwing: {
    w: 72, h: 84,
    draw(p, c) {
      p.rect(4, 4, 64, 5, c.wood);                                        // the top beam
      for (const [x1, x2] of [[6, 2], [64, 68]]) {                        // A-frame legs
        for (let y = 8; y < 84; y++) p.rect(Math.round(x1 + ((x2 - x1) * (y - 8)) / 76), y, 4, 1, c.wood);
      }
      for (const x of [16, 54]) p.rect(x, 9, 1, 40, "#8a8a8a");           // chains
      p.rect(12, 48, 48, 6, shade(c.wood, -0.1));                         // the seat
      p.rect(12, 34, 48, 4, shade(c.wood, -0.1));                         // the back
      p.rect(14, 42, 44, 6, c.cushion);                                   // cushions
      p.rect(14, 38, 20, 5, shade(c.cushion, 0.15));
      p.rect(38, 38, 20, 5, shade(c.cushion, 0.15));
      p.outline();
      p.ellipse(36, 82, 30, 3, "rgba(0,0,0,0.18)");
    },
  },
  // A topiary: two clipped leafy balls in a stone pot
  topiary: {
    w: 34, h: 60,
    draw(p, c) {
      p.rect(16, 20, 3, 26, "#6d4c33");
      p.ellipse(17, 14, 12, 12, c.leaves);
      p.ellipse(14, 10, 5, 4, shade(c.leaves, 0.18));
      p.ellipse(17, 36, 9, 8, c.leaves);
      p.ellipse(15, 33, 4, 3, shade(c.leaves, 0.18));
      p.rect(7, 46, 20, 12, c.pot);
      p.rect(5, 44, 24, 4, shade(c.pot, 0.12));
      p.rect(7, 56, 20, 2, shade(c.pot, -0.25));
      p.outline();
    },
  },
  // A gazebo: a round pavilion with a pointed roof and railings
  gazebo: {
    w: 120, h: 120,
    // ART PASS 2: a shingled roof in two tiers with a gold finial, posts with light and shade,
    // a lacy trim, a railing with turned spindles, climbing roses, a stone floor.
    draw(p, c) {
      const wood = c.wood, roof = c.roof;
      p.ellipse(60, 110, 56, 9, "#b0a99d");                               // the stone floor
      p.ellipse(60, 108, 53, 7, "#dcd6cb");
      for (let i = 0; i < 14; i++) p.rect(14 + i * 7, 104 + (i % 2) * 3, 1, 4, "#c4beb3");
      for (let y = 4; y < 40; y++) {                                       // the roof, shingle rows
        const half = Math.round(4 + ((y - 4) / 36) * 54);
        const r = (y - 4) % 5;
        p.rect(60 - half, y, half * 2, 1, r === 4 ? shade(roof, -0.3) : shade(roof, r === 0 ? 0.12 : 0));
        for (let x = 60 - half + ((y >> 2) % 2) * 4; x < 60 + half; x += 8) if (r < 4) p.px(x, y, shade(roof, -0.2));
        p.rect(60 - half, y, 3, 1, shade(roof, 0.18));                    // the lit left edge
        p.rect(60 + half - 3, y, 3, 1, shade(roof, -0.35));
      }
      p.rect(4, 40, 112, 4, shade(roof, -0.45));
      p.rect(57, 0, 6, 5, "#d4a017"); p.rect(59, -2, 2, 3, "#f0c75e"); p.px(58, 1, "#ffe9a0");   // finial
      for (let x = 8; x < 112; x += 8) { p.ellipse(x + 4, 45, 4, 3, wood); p.ellipse(x + 4, 46, 2, 1, shade(wood, -0.35)); }   // lacy trim
      for (const x of [10, 38, 78, 106]) {                                // posts
        p.rect(x, 44, 5, 64, wood);
        p.rect(x, 44, 1, 64, shade(wood, 0.25));
        p.rect(x + 4, 44, 1, 64, shade(wood, -0.25));
        p.rect(x - 1, 104, 7, 4, shade(wood, -0.1));
      }
      p.rect(10, 84, 101, 3, wood); p.rect(10, 84, 101, 1, shade(wood, 0.2)); p.rect(10, 86, 101, 1, shade(wood, -0.2));   // railing
      for (let x = 14; x < 108; x += 6) { p.rect(x, 87, 2, 18, wood); p.rect(x - 1, 92, 4, 2, wood); p.px(x + 1, 87, shade(wood, -0.2)); }   // spindles
      for (const x of [10, 106]) for (let y = 50; y < 104; y += 3) {     // climbing roses on the front posts
        const dx = Math.round(Math.sin(y / 5) * 3);
        p.px(x + 2 + dx, y, "#4f8a3c"); p.px(x + 3 + dx, y + 1, "#5e9444");
        if (hash(y + x) > 0.6) { p.px(x + 1 + dx, y, "#e63946"); p.px(x + 2 + dx, y - 1, "#ff7b84"); }
      }
      p.outline();
    },
  },
  // A statue on a pedestal: someone reading a book (it's a mansion with a library!)
  statue: {
    w: 40, h: 80,
    // ART PASS 2: a person reading, with a draped robe in folds, light from the left, a carved
    // pedestal with a plaque, and a bit of moss.
    draw(p, c) {
      const s = c.stone, lt = shade(s, 0.18), dk = shade(s, -0.2);
      p.rect(6, 58, 28, 20, s); p.rect(6, 58, 3, 20, lt); p.rect(31, 58, 3, 20, dk);   // the pedestal
      p.rect(4, 55, 32, 4, lt); p.rect(4, 55, 32, 1, shade(s, 0.3));
      p.rect(4, 76, 32, 4, dk);
      p.rect(12, 63, 16, 8, shade(s, -0.1)); p.rect(12, 63, 16, 1, dk); p.rect(13, 66, 14, 1, shade(s, -0.25)); p.rect(13, 68, 10, 1, shade(s, -0.25));   // the plaque
      p.ellipse(20, 9, 6, 7, s); p.ellipse(18, 7, 3, 3, lt);              // head, lit
      p.rect(17, 2, 7, 3, dk);                                            // carved hair
      p.rect(18, 15, 5, 3, dk);                                           // neck
      p.rect(12, 18, 16, 22, s); p.rect(12, 18, 4, 22, lt); p.rect(25, 18, 3, 22, dk);   // body
      for (let y = 40; y < 56; y++) {                                     // the robe, wider at the bottom, in folds
        const half = 9 + Math.round((y - 40) / 4);
        p.rect(20 - half, y, half * 2, 1, s);
        for (let x = 20 - half + 3; x < 20 + half; x += 4) p.px(x, y, dk);
        p.px(20 - half, y, lt);
      }
      p.rect(12, 23, 16, 9, lt); p.rect(19, 23, 2, 9, dk); p.rect(13, 24, 5, 1, s); p.rect(22, 24, 5, 1, s);   // the open book
      p.rect(10, 26, 4, 8, s); p.rect(26, 26, 4, 8, dk);                  // hands holding it
      for (const [x, y] of [[7, 76], [8, 75], [31, 77], [33, 76], [10, 57]]) p.px(x, y, "#6f8f4a");   // moss
      p.outline();
    },
  },
  // A grand fountain: three tiers, lots of water
  grandFountain: {
    w: 110, h: 72,
    draw(p, c) {
      p.ellipse(55, 58, 53, 13, c.stone);                                 // the big basin
      p.ellipse(55, 55, 48, 9, c.water);
      p.rect(20, 52, 18, 1, shade(c.water, 0.3));
      p.rect(70, 58, 14, 1, shade(c.water, 0.3));
      p.rect(51, 26, 8, 30, c.stone);
      p.ellipse(55, 30, 24, 6, c.stone); p.ellipse(55, 29, 20, 4, c.water);   // middle tier
      p.rect(53, 12, 4, 18, c.stone);
      p.ellipse(55, 14, 12, 4, c.stone); p.ellipse(55, 13, 9, 2, c.water);     // top tier
      p.rect(54, 0, 2, 12, shade(c.water, 0.35));                         // the jet
      for (const [x, y] of [[46, 6], [63, 6], [42, 14], [67, 14], [34, 30], [76, 30], [30, 40], [80, 40]]) p.rect(x, y, 2, 3, shade(c.water, 0.35));
      p.outline();
    },
  },
});
