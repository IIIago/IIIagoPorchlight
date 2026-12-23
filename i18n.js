// =========================================================
// LANGUAGES (2026-12-12): English 🇺🇸 or Brazilian Portuguese 🇧🇷
//
// The game's code writes its texts in English. When you pick Portuguese,
// this file translates what appears ON SCREEN, without changing that code:
//   - a "MutationObserver" (like ui-polish.js) tells us when new text appears,
//   - we look the text up in the dictionary (i18n-pt.js) and swap it.
// Numbers are kept: the dictionary writes them as "#" ("+# gold" -> "+# ouro").
// Names and other filled-in parts are kept too: "{0} is visiting your yard!"
// -> "{0} está visitando seu quintal!" ({0} = Maya).
// Text with no translation stays in English (nothing breaks).
//
// SECURITY: we only ever change TEXT (nodeValue, attributes), never HTML,
// so a player's name or message can never become code on someone's screen.
// =========================================================

const LANG_KEY = "porchlight-lang";
const LANGUAGES = {
  en: { name: "English", flag: "flagUS" },
  pt: { name: "Português", flag: "flagBR" },
};

// The language: chosen on the title screen (saved in this browser), or the browser's own
let LANG = (() => {
  const saved = localStorage.getItem(LANG_KEY);
  if (Object.hasOwn(LANGUAGES, saved)) return saved;
  return (navigator.language || "").toLowerCase().startsWith("pt") ? "pt" : "en";
})();

// Change the language: saved, then the page reloads (every text gets drawn again)
function setLanguage(lang) {
  if (!Object.hasOwn(LANGUAGES, lang) || lang === LANG) return;
  localStorage.setItem(LANG_KEY, lang);
  if (typeof saveState === "function") saveState();   // state.js: keep the game before reloading
  location.reload();
}

// The two flag buttons (title screen and Me › Profile). The chosen one is lit.
// data-no-translate: "English" / "Português" are always written in their own language.
function languagePickerHtml() {
  return `<div class="lang-picker" data-no-translate>` + Object.entries(LANGUAGES).map(([id, lang]) =>
    `<button type="button" class="lang-button ${id === LANG ? "chosen" : ""}" data-lang="${id}" title="${lang.name}">` +
    `${pixelIcon(lang.flag, "lang-flag")}<span>${lang.name}</span></button>`).join("") + `</div>`;
}

// ---------------------------------------------------------
// Looking a text up
// ---------------------------------------------------------
// Emoji, dots and spaces at the start and end are kept as they are, not translated
const EDGE = "[\\s:\"\u201c\u201d\\p{Extended_Pictographic}\\uFE0F\\u200d\\u00b7\\u2022\\u203a\\u00bb\\u00ab|\\u2013\\u2014\\-\\u2026\\u00d7\\u2190-\\u21ff\\u2b00-\\u2bff\\u2300-\\u23ff\\u25a0-\\u25ff]";
const EDGE_START = new RegExp("^" + EDGE + "+", "u");
const EDGE_END = new RegExp(EDGE + "+$", "u");
const NUMBER = /\d+(?:[.,:]\d+)*/g;

let I18N_EXACT = new Map();   // "Open the Board" -> "Abrir o Mural"
let I18N_PATTERNS = [];       // [{ regex, text, optionalStart, optionalEnd }]
let I18N_LOWER = new Map();   // short names in small letters: "desk with computer" -> "mesa com computador"
let I18N_TERMS = new Map();   // single words inside filled-in parts: "wood" -> "madeira"
const i18nCache = new Map();  // every text we looked up (most texts come back again and again)

// "  : Hello!" -> "Hello!" (the edges stay as they are on screen; only the middle is translated)
function trimEdges(text) {
  return text.replace(EDGE_START, "").replace(EDGE_END, "").replace(/\s+/g, " ");
}

// i18n-pt.js calls this with its dictionary
function loadDictionary(entries, terms) {
  I18N_EXACT = new Map();
  I18N_PATTERNS = [];
  for (const [rawKey, rawText] of entries) {
    // The same cleaning as the screen's text gets in tr(): no spaces, emoji or quotes at the edges
    let key = trimEdges(rawKey), text = trimEdges(rawText);
    // A number written in a key would never match (the screen's numbers become "#"): "8+ letters" -> "#+ letters"
    if (/\d/.test(key.replace(/\{\d+\}/g, ""))) [key, text] = [key, text].map((t) => t.replace(/\{\d+\}|\d+(?:[.,:]\d+)*/g, (n) => (n[0] === "{" ? n : "#")));
    if (!key) continue;
    if (!/\{\d+\}/.test(key)) { I18N_EXACT.set(key, text); continue; }
    // "{0} is visiting {1}!" -> /^(.+?) is visiting (.+?)!$/  (an emoji at the very start may be missing)
    const optionalStart = /^\{\d+\} /.test(key), optionalEnd = / \{\d+\}$/.test(key);
    let body = key.replace(/[.*+?^$()|[\]\\]/g, "\\$&").replace(/\\?\{(\d+)\\?\}/g, "{$1}");
    if (optionalStart) body = body.replace(/^\{(\d+)\} /, "(?:{$1} )?");
    if (optionalEnd) body = body.replace(/ \{(\d+)\}$/, "(?: {$1})?");
    const order = [];
    // may be empty ("pet{0}" -> "pet" or "pets"). Glued to a word it is ONLY its ending, never the rest of a sentence
    // (friends' feedback 2026-12-23: "first step{0}" took "s to go" and wrote "8 primeiros para terminar, passos...")
    body = body.replace(/([A-Za-z]?)\{(\d+)\}/g, (m, letter, n) => { order.push(Number(n)); return letter + (letter ? "([a-z]*?|[^A-Za-z].*?)" : "(.*?)"); });
    // "greedy" splits "{0} {1}" at the other end: "Urban farming #" is not "Urban" + "farming #"
    I18N_PATTERNS.push({ regex: new RegExp("^" + body + "$", "s"), greedy: new RegExp("^" + body.replaceAll("(.*?)", "(.*)") + "$", "s"), text, order, weight: key.replace(/\{\d+\}/g, "").length });
  }
  I18N_PATTERNS.sort((a, b) => b.weight - a.weight);   // the most specific first
  I18N_TERMS = new Map(Object.entries(terms || {}));
  I18N_LOWER = new Map();
  for (const [key, text] of I18N_EXACT) {
    if (key.split(" ").length <= 4 && !I18N_LOWER.has(key.toLowerCase())) I18N_LOWER.set(key.toLowerCase(), text.toLowerCase());
  }
  i18nCache.clear();
}

// The translation of one text (or the text itself)
function tr(text) {
  if (LANG === "en" || typeof text !== "string" || !/[A-Za-z]/.test(text)) return text;
  if (i18nCache.has(text)) return i18nCache.get(text);
  const lead = (text.match(EDGE_START) || [""])[0];
  const rest = text.slice(lead.length);
  const trail = (rest.match(EDGE_END) || [""])[0];
  const core = rest.slice(0, rest.length - trail.length);
  let result = text;
  if (/[A-Za-z]/.test(core)) {
    const numbers = [];
    const key = core.replace(/\s+/g, " ").replace(NUMBER, (n) => { numbers.push(n); return "#"; });
    // a sentence we know, else its pieces ("Golden · Dog"), else known words ("40 wood")
    const found = translateKey(key, 0) ?? translatePieces(key, 0) ?? translateWords(key);
    if (found !== null) {
      let i = 0;
      result = lead + found.replace(/#/g, () => (i < numbers.length ? decimalComma(numbers[i++]) : "#")) + trail;
    }
  }
  if (i18nCache.size > 20000) i18nCache.clear();   // never grows forever
  i18nCache.set(text, result);
  return result;
}

// key = the text with "#" for numbers. Returns the translation, or null.
function translateKey(key, depth) {
  if (I18N_EXACT.has(key)) return I18N_EXACT.get(key);
  for (const end of [".", "!"]) if (I18N_EXACT.has(key + end)) return I18N_EXACT.get(key + end).replace(/[.!]$/, "");   // a title without its end mark
  if (depth > 2) return null;
  for (const p of I18N_PATTERNS) {
    const m = key.match(p.regex);
    if (!m) continue;
    // The filled-in parts are translated too ("6 wood" -> "6 madeira"), names stay.
    // A part still in English? Try the other split, else this pattern was the wrong one: try the next.
    const fill = (match) => p.order.map((n, i) => (match[i + 1] === undefined ? "" : translatePart(match[i + 1], depth + 1)));
    let parts = fill(m);
    if (parts.includes(null) && p.order.length > 1) parts = fill(key.match(p.greedy) || m);
    if (parts.includes(null)) continue;
    return p.text.replace(/\{(\d+)\}/g, (x, n) => parts[p.order.indexOf(Number(n))] ?? "")
      .replace(/\s{2,}/g, " ").trim();
  }
  return null;
}

// One filled-in part: a whole text we know, else word by word. null = still has English in it.
function translatePart(part, depth) {
  const lead = (part.match(EDGE_START) || [""])[0], rest = part.slice(lead.length);
  const trail = (rest.match(EDGE_END) || [""])[0], core = rest.slice(0, rest.length - trail.length);
  if (!/[A-Za-z]/.test(core)) return part;
  if (isPlayerName(core)) return part;   // "Nice to meet you, test!": a name, not an English word
  const whole = translateKey(core, depth);
  if (whole !== null && whole !== "") return lead + whole + trail;
  // A sentence used inside another one lost its "!" or ".": "It starts to pour" -> "It starts to pour!"
  for (const end of ["!", "."]) {
    const found = I18N_EXACT.get(core + end);
    if (found !== undefined) return lead + found.replace(/[.!]$/, "") + trail;
  }
  // In the middle of a sentence names are small: "my desk with computer" -> look up "Desk with computer"
  if (/^[a-z]/.test(core) && I18N_LOWER.has(core)) return lead + I18N_LOWER.get(core) + trail;
  const pieces = translatePieces(core, depth);
  if (pieces !== null) return lead + pieces + trail;
  const words = translateWords(core, true);
  return words === null ? null : lead + words + trail;
}

// Player names stay as they are. Bug (playtest 2b): a player called "test" made Ana's whole
// welcome stay in English: "test" looked like an English word we couldn't translate.
// (i18n.js loads before the game: "typeof" checks the game's parts exist yet.)
// Bug (playtest 2c): numbers become "#" before the lookup, so "tes2" arrives here as "tes#".
// We compare both ways (the "2" comes back later, with the other numbers).
function isPlayerName(text) {
  if (typeof state === "undefined" || !state) return false;
  const same = (name) => typeof name === "string" && (text === name || text === name.replace(NUMBER, "#"));
  if (same(state.name)) return state.name !== "Player";
  if (typeof myCustomStreetName === "function" && same(myCustomStreetName())) return true;   // your street's name (real-neighbors.js)   // the default name is translated ("Jogador")
  if (typeof guestStreet !== "undefined" && guestStreet && (same(guestStreet.name) || guestStreet.houses.some((h) => same(h.name)))) return true;   // street-visit.js
  const friends = [...(typeof street !== "undefined" ? street.friends : []), ...(typeof realFriends !== "undefined" ? realFriends.friends : [])];
  if (typeof streetInvites !== "undefined" && streetInvites.some((invite) => same(invite.street))) return true;   // street-visit.js
  // Everybody else we met (the bots, other streets' players) and the pets: "iago" in small letters stopped a whole sentence
  const met = [...(typeof PLAYERS !== "undefined" ? PLAYERS : []), ...(typeof realFriends !== "undefined" ? Object.values(realFriends.people || {}) : []), ...(state.pets || [])];
  return [...friends, ...met].some((one) => one && same(one.name));
}

// "Golden · Dog", "Dec 1 – Dec 26": each piece on its own. null unless every piece worked.
function translatePieces(key, depth) {
  if (depth > 2) return null;
  // First the sentences ("Back home with 6 wood! +50 XP."), then lists ("Golden · Dog", "Oct 17 – Nov 2", "a, b")
  for (const split of [/(?<=[.!?])( +)(?=\S)/, /( · | – | \/ |, )/]) {
    const pieces = key.split(split);
    if (pieces.length < 3) continue;
    let changed = false, missing = false;
    const done = pieces.map((piece, i) => {
      if (i % 2 || !/[A-Za-z]/.test(piece)) return piece;   // the separators, numbers
      const found = translatePart(piece, depth + 1);
      if (found === null) missing = true;
      else if (found !== piece) changed = true;
      return found ?? piece;
    });
    if (changed && !missing) return done.join("");
  }
  return null;
}

// Word by word with the terms list ("40 wood, 10 cloth" -> "40 madeira, 10 tecido").
// Unknown words with a capital stay (names like "Maya"); an unknown small word means
// it's an English sentence we don't know: null (better English than half-and-half).
function translateWords(text, namesOk = true) {
  let unknown = false, changed = false, strange = false;
  // \p{L} = any letter, also accented ones: "Vizinhança" is ONE word. (With A-Z only, a text that
  // was already Portuguese split at the "ç", and its last "a" became "um": "Vizinhançum".)
  const result = text.replace(/\p{L}[\p{L}' ]*\p{L}|\p{L}/gu, (run, at) => {
    if (run === "a" && text.slice(at - 1, at + 2) === "(a)") return run;   // already Portuguese: "Professor(a)", not "Professor(um)"
    if (run === "gold" && /[\d#] $/.test(text.slice(0, at))) { changed = true; return "de ouro"; }   // "100 gold" -> "100 de ouro"
    // A name with a capital letter can be a thing we know: "Snowflakes" -> "Flocos de neve"
    const whole = lookUpWord(run) ?? (/^[A-Z]/.test(run) ? I18N_EXACT.get(run) ?? null : null);
    if (whole !== null) { changed = true; return whole; }
    // Names of 2 to 4 words inside the run first ("oak planks and" -> "tábuas de carvalho e")
    let left = run, done = "";
    while (left) {
      const words = left.match(/^[\p{L}']+(?: [\p{L}']+){0,3}/u);
      let taken = null;
      for (let part = words && words[0]; part && part.includes(" "); part = part.slice(0, part.lastIndexOf(" "))) {
        const found = lookUpWord(part) ?? (/^[A-Z]/.test(part) ? I18N_EXACT.get(part) ?? null : null);
        if (found !== null) { taken = part; done += found; changed = true; break; }
      }
      if (taken === null) { taken = left.match(/^[\p{L}']*[^\p{L}']*/u)[0] || left; done += oneByOne(taken); }
      left = left.slice(taken.length);
    }
    return done;
  });
  // Tags and a word we don't know: half a translation ("<b>Lucky dia!</b>") is worse than text by text
  if (text.includes("<") && strange) return null;
  return unknown || (!changed && !namesOk) ? null : result;

  function oneByOne(run) {
    return run.replace(/[\p{L}']+/gu, (w) => {
      const found = lookUpWord(w);
      if (found !== null) { changed = true; return found; }
      if (/^[a-z]/.test(w) && w.length > 1) unknown = true;   // "makes", "for": not a name
      else if (w.length > 1 && !isPlayerName(w)) strange = true;
      return w;
    });
  }
}

// One word or name from the terms list: "wood" -> "madeira"
function lookUpWord(word) {
  const found = I18N_TERMS.get(word) ?? I18N_TERMS.get(word.toLowerCase());
  if (found === undefined) return null;
  return /^[A-Z]/.test(word) ? found[0].toUpperCase() + found.slice(1) : found;   // "Carpentry" -> "Marcenaria"
}

// ---------------------------------------------------------
// Translating the page
// ---------------------------------------------------------
const SKIP_I18N = "script, style, input, textarea, select option[data-no-translate], .emo-text, [data-no-translate]";
const I18N_ATTRIBUTES = ["title", "placeholder", "aria-label", "alt"];

// Portuguese we already wrote must not be translated again: when ui-polish.js swaps an emoji for an icon the
// text is cut in pieces, and the piece "A " (the article) became "Um" ("Um Cidade abriu!").
const written = new WeakMap();   // element -> the Portuguese we wrote in it
function remember(el, text) {
  written.set(el, ((written.get(el) || "") + "\n" + text).slice(-4000));
}
function alreadyWritten(node) {
  const text = node.nodeValue.trim();
  for (let el = node.parentElement, up = 0; el && up < 3; el = el.parentElement, up++) {
    if (written.has(el) && written.get(el).includes(text)) return !I18N_EXACT.has(trimEdges(text));
  }
  return false;
}

// Brazil writes 0,5 and not 0.5 (a version like 2026-12-23.2 stays)
const decimalComma = (text) => text.replace(/(?<![\d.\-])(\d+)\.(\d{1,2})(?![\d.])/g, "$1,$2");

function translateTextNode(node) {
  const text = node.nodeValue;
  if (text && /\d\.\d/.test(text) && !/[A-Za-z]/.test(text) && node.parentElement && !node.parentElement.closest(SKIP_I18N)) {
    const comma = decimalComma(text);
    if (comma !== text) node.nodeValue = comma;
    return;
  }
  if (!text || !/[A-Za-z]/.test(text)) return;
  const parent = node.parentElement;
  if (!parent || parent.closest(SKIP_I18N)) return;
  if (alreadyWritten(node)) return;
  const done = tr(text);
  if (done !== text) { node.nodeValue = done; remember(parent, done); }
}

function translateAttributes(el) {
  for (const name of I18N_ATTRIBUTES) {
    const value = el.getAttribute(name);
    if (value && /[A-Za-z]/.test(value)) {
      const done = tr(value);
      if (done !== value) el.setAttribute(name, done);
    }
  }
}

// An element like <p>Click your <b>door</b> to go out.</p>: only text and these simple tags
// (no attributes), so its HTML can be looked up whole. The new HTML is our dictionary's text
// plus pieces of the OLD HTML (already safe): a player's text can't become code.
const RICH_TAGS = "b, i, strong, em, br";
const RICH_PARENT = ":has(> b, > i, > strong, > em, > br)";
const richDone = new WeakMap();
function translateRichElement(el) {
  if (el.closest(SKIP_I18N) || !/[A-Za-z]/.test(el.textContent)) return;
  for (const child of el.querySelectorAll("*")) {
    if (!child.matches(RICH_TAGS) || child.attributes.length) return;   // something else inside: text by text
  }
  const html = el.innerHTML.trim();
  if (richDone.get(el) === html) return;   // we just wrote this one
  const done = tr(html);
  if (done !== html) { el.innerHTML = done; richDone.set(el, el.innerHTML.trim()); remember(el, el.textContent); }
}

function translateTree(root) {
  if (root.nodeType === Node.TEXT_NODE) return translateTextNode(root);
  if (root.nodeType !== Node.ELEMENT_NODE || root.closest("[data-no-translate]")) return;
  translateAttributes(root);                     // a text box's hint too (never what you typed in it)
  if (root.closest(SKIP_I18N)) return;
  root.querySelectorAll("[title], [placeholder], [aria-label], [alt]").forEach(translateAttributes);
  // Sentences with <b>bold</b> words in them: translated whole (word order changes between languages)
  const rich = new Set();
  if (root.matches(RICH_PARENT)) rich.add(root);
  root.querySelectorAll(RICH_TAGS).forEach((b) => b.parentElement && rich.add(b.parentElement));
  rich.forEach(translateRichElement);
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  const nodes = [];
  while (walker.nextNode()) nodes.push(walker.currentNode);
  nodes.forEach(translateTextNode);
}

// main.js calls this FIRST (before ui-polish.js swaps emoji for icons, which would cut
// sentences in pieces): translate what's there, then everything that appears later
function setupI18n() {
  document.documentElement.lang = LANG === "pt" ? "pt-BR" : "en";
  // A click on a flag button, wherever it is
  document.addEventListener("click", (event) => {
    const button = event.target.closest("[data-lang]");
    if (button) setLanguage(button.dataset.lang);
  });
  if (LANG === "en") return;
  translateTree(document.body);
  document.title = tr(document.title);
  new MutationObserver((changes) => {
    for (const change of changes) {
      if (change.type === "characterData") translateTextNode(change.target);
      else if (change.type === "attributes") translateAttributes(change.target);
      else change.addedNodes.forEach(translateTree);
    }
  }).observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: I18N_ATTRIBUTES });
  // The browser's own little windows
  const nativeConfirm = window.confirm.bind(window), nativeAlert = window.alert.bind(window);
  window.confirm = (message) => nativeConfirm(tr(String(message)));
  window.alert = (message) => nativeAlert(tr(String(message)));
}
