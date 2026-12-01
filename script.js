/* =========================================================
   Einstellungen – hier kannst du alles anpassen
   ========================================================= */

// Abfahrt zum Trip (Jahr, Monat-1, Tag, Stunde, Minute) – Monat 0 = Jänner
const TRIP_DATE = new Date(2027, 0, 8, 0, 0, 0);

// Ab wann das Geschenk geöffnet werden darf (Monat 11 = Dezember)
const GIFT_DATE = new Date(2026, 11, 24, 0, 0, 0);

// Die geheime Nachricht im Geschenk (Base64, damit sie im Quelltext nicht sofort lesbar ist)
// "Schau in den großen Aufzug"
const GIFT_MESSAGE_B64 = "U2NoYXUgaW4gZGVuIGdyb8OfZW4gQXVmenVn";

// Packliste: Gruppen und Dinge
const PACK_LIST = {
  "Zum Anziehen 👗": ["Pyjama", "Kleid fürs Abendessen", "Kuschelpulli", "Jeans / Hose", "Unterwäsche & Socken", "Warme Jacke", "Haube, Schal & Handschuhe", "Bequeme Schuhe"],
  "Für Pool & Sauna 🧖‍♀️": ["Badesachen", "Badeschlapfen", "Haargummi / Haarklammer"],
  "Beauty & Pflege 💄": ["Zahnbürste", "Hautpflege & Creme", "Schminke", "Haarbürste", "Parfum"],
  "Kleinigkeiten ✨": ["Handy-Ladekabel", "Kopfhörer", "Lieblingsbuch", "Gute Laune 🐰"]
};

/* =========================================================
   Test-Modus: an die URL "?jetzt=2026-12-24T10:00" anhängen,
   um so zu tun, als wäre es ein anderer Zeitpunkt.
   ========================================================= */
const params = new URLSearchParams(location.search);
let timeOffset = 0;
if (params.get("jetzt")) {
  const fake = new Date(params.get("jetzt"));
  if (!isNaN(fake)) timeOffset = fake.getTime() - Date.now();
}
const now = () => new Date(Date.now() + timeOffset);

const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/* ---------- small storage helper (never crashes) ---------- */
const store = {
  get(key, fallback) {
    try { const v = localStorage.getItem(key); return v ? JSON.parse(v) : fallback; } catch { return fallback; }
  },
  set(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* ignore */ }
  }
};

/* =========================================================
   Schnee & Herzen
   ========================================================= */
function makeSky() {
  if (reduceMotion) return;
  const sky = document.querySelector(".sky");
  const count = window.innerWidth < 600 ? 18 : 32;
  for (let i = 0; i < count; i++) {
    const f = document.createElement("span");
    const isHeart = Math.random() < 0.3;
    f.className = "flake" + (isHeart ? " heart" : "");
    f.textContent = isHeart ? "♥" : (Math.random() < 0.5 ? "❄" : "•");
    f.style.left = Math.random() * 100 + "vw";
    f.style.fontSize = (isHeart ? 10 + Math.random() * 10 : 8 + Math.random() * 14) + "px";
    f.style.opacity = (0.4 + Math.random() * 0.6).toFixed(2);
    f.style.animationDuration = (9 + Math.random() * 12) + "s";
    f.style.animationDelay = (-Math.random() * 20) + "s";
    f.style.setProperty("--drift", (Math.random() * 80 - 40) + "px");
    sky.appendChild(f);
  }
}

/* =========================================================
   Countdowns
   ========================================================= */
const pad = (n) => String(n).padStart(2, "0");

function splitTime(ms) {
  const s = Math.max(0, Math.floor(ms / 1000));
  return { d: Math.floor(s / 86400), h: Math.floor((s % 86400) / 3600), m: Math.floor((s % 3600) / 60), s: s % 60 };
}

function renderTimer(el, ms) {
  const t = splitTime(ms);
  for (const u of ["d", "h", "m", "s"]) {
    const span = el.querySelector(`[data-u="${u}"]`);
    const val = u === "d" ? String(t[u]) : pad(t[u]);
    if (span.textContent !== val) span.textContent = val;
  }
}

const tripTimer = document.getElementById("trip-timer");
const tripDone = document.getElementById("trip-done");
const giftTimer = document.getElementById("gift-timer");
const giftBtn = document.getElementById("gift-btn");
const giftHint = document.getElementById("gift-hint");
const giftSub = document.getElementById("gift-sub");
const giftMsg = document.getElementById("gift-message");
const giftSecret = document.getElementById("gift-secret");

let giftUnlocked = false;
let giftOpened = false;

function tick() {
  const n = now();

  // Trip
  const tripLeft = TRIP_DATE - n;
  if (tripLeft <= 0) {
    tripTimer.hidden = true;
    tripDone.hidden = false;
  } else {
    renderTimer(tripTimer, tripLeft);
  }

  // Gift
  const giftLeft = GIFT_DATE - n;
  if (giftLeft <= 0) {
    if (!giftUnlocked) unlockGift();
  } else {
    renderTimer(giftTimer, giftLeft);
  }
}

/* =========================================================
   Geschenk
   ========================================================= */
const lockedLines = [
  "Na na na, Hasi! Noch nicht 😄",
  "Geduld, mein Schatz … 🐰",
  "Nicht schummeln! 🙈",
  "Am 24. darfst du – versprochen! 💕",
  "Hihi, netter Versuch 😘"
];
let lockedIdx = 0;

function unlockGift() {
  giftUnlocked = true;
  giftTimer.hidden = true;
  giftSub.innerHTML = "Es ist <strong>Heiliger Abend</strong>! Jetzt darfst du dein Geschenk aufmachen. 🎄";
  giftBtn.classList.remove("locked");
  if (store.get("hasi-gift-opened", false)) {
    showGiftMessage(false);
  } else {
    giftBtn.classList.add("ready");
    giftHint.textContent = "🎁 Tippe auf das Geschenk!";
  }
}

function decodeMessage() {
  try {
    const bytes = Uint8Array.from(atob(GIFT_MESSAGE_B64), (c) => c.charCodeAt(0));
    return new TextDecoder().decode(bytes);
  } catch {
    return "Schau in den großen Aufzug";
  }
}

function showGiftMessage(withParty) {
  giftOpened = true;
  giftBtn.classList.remove("ready");
  giftBtn.classList.add("open");
  giftBtn.setAttribute("aria-label", "Geschenk ist offen");
  giftHint.textContent = "";
  giftSecret.textContent = decodeMessage() + " 💝";
  giftMsg.hidden = false;
  store.set("hasi-gift-opened", true);
  if (withParty) confetti(giftBtn);
}

giftBtn.addEventListener("click", () => {
  if (giftOpened) { confetti(giftBtn); return; }
  if (!giftUnlocked) {
    giftHint.textContent = lockedLines[lockedIdx++ % lockedLines.length];
    giftBtn.classList.remove("nope");
    void giftBtn.offsetWidth; // restart animation
    giftBtn.classList.add("nope");
    return;
  }
  showGiftMessage(true);
});

function confetti(origin, amount = 36) {
  if (reduceMotion) return;
  const r = origin.getBoundingClientRect();
  const cx = r.left + r.width / 2;
  const cy = r.top + r.height / 3;
  const symbols = ["♥", "💕", "✨", "🐰", "❄", "💖", "🎀"];
  for (let i = 0; i < amount; i++) {
    const c = document.createElement("span");
    c.className = "confetti";
    c.textContent = symbols[Math.floor(Math.random() * symbols.length)];
    const angle = Math.random() * Math.PI * 2;
    const dist = 90 + Math.random() * 180;
    c.style.left = cx + "px";
    c.style.top = cy + "px";
    c.style.color = Math.random() < 0.5 ? "#e86a8a" : "#e9b44c";
    c.style.setProperty("--x", Math.cos(angle) * dist + "px");
    c.style.setProperty("--y", Math.sin(angle) * dist - 60 + "px");
    c.style.setProperty("--r", (Math.random() * 360 - 180) + "deg");
    document.body.appendChild(c);
    setTimeout(() => c.remove(), 1900);
  }
}

/* =========================================================
   Packliste
   ========================================================= */
const groupsEl = document.getElementById("pack-groups");
const barEl = document.getElementById("pack-bar");
const countEl = document.getElementById("pack-count");
const addForm = document.getElementById("add-form");
const addInput = document.getElementById("add-input");
const resetBtn = document.getElementById("reset-btn");

let checked = new Set(store.get("hasi-pack-checked", []));
let custom = store.get("hasi-pack-custom", []);
const CUSTOM_GROUP = "Eigene Sachen 💝";

function slug(text) {
  return text.toLowerCase().replace(/[^a-z0-9äöüß]+/g, "-");
}

function buildList() {
  groupsEl.innerHTML = "";
  const groups = { ...PACK_LIST };
  if (custom.length) groups[CUSTOM_GROUP] = custom;

  for (const [title, items] of Object.entries(groups)) {
    const g = document.createElement("div");
    g.className = "group";
    const h = document.createElement("h3");
    h.textContent = title;
    const ul = document.createElement("ul");

    items.forEach((name) => {
      const id = (title === CUSTOM_GROUP ? "c-" : "p-") + slug(name);
      const li = document.createElement("li");
      li.className = "item";
      const label = document.createElement("label");
      const input = document.createElement("input");
      input.type = "checkbox";
      input.checked = checked.has(id);
      input.addEventListener("change", () => {
        input.checked ? checked.add(id) : checked.delete(id);
        store.set("hasi-pack-checked", [...checked]);
        updateProgress();
      });
      const box = document.createElement("span");
      box.className = "box-ui";
      box.setAttribute("aria-hidden", "true");
      const txt = document.createElement("span");
      txt.className = "txt";
      txt.textContent = name;
      label.append(input, box, txt);

      if (title === CUSTOM_GROUP) {
        const rm = document.createElement("button");
        rm.type = "button";
        rm.className = "remove";
        rm.textContent = "×";
        rm.setAttribute("aria-label", `${name} entfernen`);
        rm.addEventListener("click", (e) => {
          e.preventDefault();
          custom = custom.filter((c) => c !== name);
          checked.delete(id);
          store.set("hasi-pack-custom", custom);
          store.set("hasi-pack-checked", [...checked]);
          buildList();
        });
        label.append(rm);
      }
      li.append(label);
      ul.append(li);
    });
    g.append(h, ul);
    groupsEl.append(g);
  }
  updateProgress();
}

let wasComplete = null;
function updateProgress() {
  const boxes = groupsEl.querySelectorAll("input[type=checkbox]");
  const total = boxes.length;
  const done = [...boxes].filter((b) => b.checked).length;
  barEl.style.width = total ? (done / total) * 100 + "%" : "0%";
  const complete = total > 0 && done === total;
  countEl.textContent = complete
    ? `Alles eingepackt! Du bist die Beste, Hasi 🐰💕`
    : `${done} von ${total} eingepackt`;
  countEl.classList.toggle("all", complete);
  if (complete && wasComplete === false) confetti(countEl, 28);
  wasComplete = complete;
}

addForm.addEventListener("submit", (e) => {
  e.preventDefault();
  const val = addInput.value.trim();
  if (!val || custom.includes(val)) { addInput.value = ""; return; }
  custom.push(val);
  store.set("hasi-pack-custom", custom);
  addInput.value = "";
  buildList();
});

resetBtn.addEventListener("click", () => {
  checked.clear();
  store.set("hasi-pack-checked", []);
  buildList();
});

/* ---------- los geht's ---------- */
makeSky();
buildList();
tick();
setInterval(tick, 1000);
