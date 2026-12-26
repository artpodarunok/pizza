/* Donmigos Pizza — interactive builder */
(function () {
  const TOPPINGS = [
    { id: "cheese", name: "Pizza cheese", price: 0.45, tray: "assets/tray-cheese.png" },
    { id: "pepperoni", name: "Pepperoni", price: 0.55, tray: "assets/tray-pepperoni.png" },
    { id: "tomato", name: "Tomato", price: 0.35, tray: "assets/tray-tomato.png" },
    { id: "salmon", name: "Salmon", price: 0.85, tray: "assets/tray-salmon.png" },
    { id: "pineapple", name: "Pineapple", price: 0.4, tray: "assets/tray-pineapple.png" },
    { id: "chicken", name: "Chicken", price: 0.65, tray: "assets/tray-chicken.png" },
    { id: "olives", name: "Black olives", price: 0.35, tray: "assets/tray-olives.png" },
    { id: "mozzarella", name: "Fresh mozzarella", price: 0.55, tray: "assets/tray-mozzarella.png" },
    { id: "mushrooms", name: "Mushrooms", price: 0.4, tray: "assets/tray-mushrooms.png" },
    { id: "basil", name: "Basil", price: 0.25, tray: "assets/tray-basil.png" },
    { id: "onion", name: "Red onion", price: 0.3, tray: "assets/tray-onion.png" },
    { id: "jalapeno", name: "Jalapeño", price: 0.35, tray: "assets/tray-jalapeno.png" },
  ];
  const SAUCES = [
    { id: "ketchup", name: "Ketchup", price: 0.75, bottle: "assets/bottle-ketchup.png" },
    { id: "garlic", name: "Garlic oil", price: 0.6, bottle: "assets/bottle-garlic.png" },
    { id: "honey", name: "Hot honey", price: 0.85, bottle: "assets/bottle-honey.png" },
  ];
  const SIDES = [
    { id: "knots", name: "Garlic knots", price: 3.5 },
    { id: "salad", name: "House salad", price: 4.25 },
    { id: "fries", name: "Crispy fries", price: 3.25 },
    { id: "wings", name: "Buffalo wings", price: 5.5 },
  ];
  const DRINKS = [
    { id: "cola", name: "Cola", price: 2.5 },
    { id: "lager", name: "Lager beer", price: 4.5 },
  ];
  const EXTRAS = SIDES.concat(DRINKS);
  const SIZES = {
    10: { label: 'Small crust · 10"', price: 8, radius: 0.78 },
    12: { label: 'Medium crust · 12"', price: 11, radius: 0.86 },
    14: { label: 'Large crust · 14"', price: 14, radius: 0.94 },
  };
  const SAUCE_LOOK = {
    ketchup: { fill: "#c42832", dark: "#8a1620", gloss: "rgba(255,190,170,0.55)" },
    garlic: { fill: "#d4c15a", dark: "#9a8628", gloss: "rgba(255,248,190,0.5)" },
    honey: { fill: "#e09a22", dark: "#b06a10", gloss: "rgba(255,230,150,0.55)" },
  };
  const TABLE_SPOTS = {
    lager: { x: 760, y: 40, w: 150, h: 210 },
    cola: { x: 790, y: 70, w: 120, h: 150 },
    wings: { x: 700, y: 300, w: 250, h: 200 },
    fries: { x: 760, y: 300, w: 200, h: 140 },
    knots: { x: 770, y: 290, w: 190, h: 140 },
    salad: { x: 760, y: 280, w: 200, h: 150 },
  };

  const $ = (id) => document.getElementById(id);
  const money = (n) => "$" + n.toFixed(2);
  const stage = $("stage");
  const canvas = $("pizza-canvas");
  const ctx = canvas.getContext("2d");

  const state = {
    phase: "landing",
    size: 10,
    sauces: [],
    toppings: [],
    extras: {},
    addThree: false,
    removeMode: false,
    selectedSauce: "ketchup",
    lastAction: "No toppings",
    undo: [],
    bag: [],
    baked: false,
    sliced: false,
    hoverSlice: -1,
    sliceSpread: 0,
    painting: null,
    drag: null,
    focus: "pizza",
  };

  function hash(x, y) {
    const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453123;
    return n - Math.floor(n);
  }
  function noise(x, y) {
    const xi = Math.floor(x), yi = Math.floor(y);
    const xf = x - xi, yf = y - yi;
    const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
    const a = hash(xi, yi), b = hash(xi + 1, yi), c = hash(xi, yi + 1), d = hash(xi + 1, yi + 1);
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
  }
  function fbm(x, y) {
    let v = 0, amp = 0.5, f = 1;
    for (let i = 0; i < 5; i++) { v += amp * noise(x * f, y * f); amp *= 0.5; f *= 2; }
    return v;
  }

  function drawWood() {
    const c = $("wood");
    const g = c.getContext("2d");
    const w = c.width, h = c.height;
    const img = g.createImageData(w, h);
    const d = img.data;
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const grain = fbm(x * 0.012, y * 0.085);
        const fine = fbm(x * 0.04, y * 0.35);
        const plank = Math.floor(y / 168);
        const seam = (y % 168) < 3 ? 0.82 : 1;
        const wave = Math.sin(x * 0.01 + plank) * 8;
        const t = grain * 0.72 + fine * 0.28;
        let r = 176 + t * 62 + wave * 0.15;
        let gg = 112 + t * 48;
        let b = 48 + t * 22;
        r *= seam; gg *= seam; b *= seam;
        const vig = 1 - Math.hypot((x - w / 2) / w, (y - h / 2) / h) * 0.28;
        const i = (y * w + x) * 4;
        d[i] = Math.max(0, Math.min(255, r * vig));
        d[i + 1] = Math.max(0, Math.min(255, gg * vig));
        d[i + 2] = Math.max(0, Math.min(255, b * vig));
        d[i + 3] = 255;
      }
    }
    g.putImageData(img, 0, 0);
  }

  function fitStage() {
    const s = Math.min(window.innerWidth / 2014, window.innerHeight / 1296);
    stage.style.transform = "scale(" + s + ")";
    stage.style.left = (window.innerWidth - 2014 * s) / 2 + "px";
    stage.style.top = (window.innerHeight - 1296 * s) / 2 + "px";
  }

  function stagePoint(e) {
    const r = stage.getBoundingClientRect();
    const s = r.width / 2014;
    return { x: (e.clientX - r.left) / s, y: (e.clientY - r.top) / s };
  }

  function canvasPoint(e) {
    const r = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - r.left) / r.width) * canvas.width,
      y: ((e.clientY - r.top) / r.height) * canvas.height,
    };
  }

  function doughRadius() {
    return (canvas.width / 2) * SIZES[state.size].radius;
  }
  function doughCenter() {
    return { x: canvas.width / 2, y: canvas.height / 2 + 6 };
  }
  function toNorm(x, y) {
    const c = doughCenter();
    const r = doughRadius();
    return { x: (x - c.x) / r, y: (y - c.y) / r };
  }
  function hitDough(x, y) {
    const n = toNorm(x, y);
    return n.x * n.x + n.y * n.y <= 1.02;
  }
  function hitTopping(x, y) {
    const n = toNorm(x, y);
    let best = null, bestD = 0.14;
    for (let i = state.toppings.length - 1; i >= 0; i--) {
      const t = state.toppings[i];
      const d = Math.hypot(t.x - n.x, t.y - n.y);
      if (d < bestD) { bestD = d; best = t; }
    }
    return best;
  }
  function sliceIndex(x, y) {
    if (!state.sliced) return -1;
    const n = toNorm(x, y);
    if (n.x * n.x + n.y * n.y > 1.08) return -1;
    let a = Math.atan2(n.y, n.x);
    if (a < 0) a += Math.PI * 2;
    return Math.floor((a / (Math.PI * 2)) * 8);
  }

  function snapshot() {
    return JSON.stringify({
      size: state.size,
      sauces: state.sauces,
      toppings: state.toppings,
      extras: state.extras,
      lastAction: state.lastAction,
      baked: state.baked,
      sliced: state.sliced,
    });
  }
  function restore(raw) {
    const s = JSON.parse(raw);
    state.size = s.size;
    state.sauces = s.sauces;
    state.toppings = s.toppings;
    state.extras = s.extras;
    state.lastAction = s.lastAction;
    state.baked = s.baked;
    state.sliced = s.sliced;
    state.sliceSpread = state.sliced ? 1 : 0;
  }
  function pushUndo() {
    state.undo.push(snapshot());
    if (state.undo.length > 80) state.undo.shift();
  }

  function toppingCount(id) {
    return state.toppings.filter((t) => t.type === id).length;
  }
  function usedSauces() {
    const set = new Set(state.sauces.map((s) => s.type));
    return SAUCES.filter((s) => set.has(s.id));
  }
  function total() {
    let n = SIZES[state.size].price;
    usedSauces().forEach((s) => { n += s.price; });
    TOPPINGS.forEach((t) => { n += toppingCount(t.id) * t.price; });
    EXTRAS.forEach((x) => { if (state.extras[x.id]) n += x.price; });
    return n;
  }

  function showHint(text, ms) {
    const el = $("hint-pill");
    el.hidden = !text;
    el.textContent = text || "";
    clearTimeout(showHint._t);
    if (text && ms) {
      showHint._t = setTimeout(() => {
        if (state.phase === "build" && !state.baked) el.textContent = defaultHint();
        else if (state.baked) el.textContent = "Fresh out of the oven";
      }, ms);
    }
  }
  function defaultHint() {
    if (state.removeMode) return "Tap a piece on the dough to remove it";
    if (state.drag && state.drag.kind === "extra") return "Drop it beside the pizza box";
    return "Move the bottle across the dough";
  }

  function drawDoughBase(g, cx, cy, r, baked) {
    g.save();
    g.beginPath();
    g.ellipse(cx + 6, cy + 16, r * 1.02, r * 0.98, 0, 0, Math.PI * 2);
    g.fillStyle = "rgba(50, 24, 8, 0.22)";
    g.filter = "blur(8px)";
    g.fill();
    g.restore();

    g.save();
    g.beginPath();
    g.arc(cx, cy, r, 0, Math.PI * 2);
    g.clip();
    if (!baked) {
      const grd = g.createRadialGradient(cx - r * 0.18, cy - r * 0.22, r * 0.08, cx, cy, r);
      grd.addColorStop(0, "#f7f0de");
      grd.addColorStop(0.62, "#efe2c6");
      grd.addColorStop(0.86, "#e2d0ae");
      grd.addColorStop(1, "#cbb48c");
      g.fillStyle = grd;
      g.fillRect(cx - r, cy - r, r * 2, r * 2);
      for (let i = 0; i < 1400; i++) {
        const a = hash(i, 3) * Math.PI * 2;
        const rr = Math.sqrt(hash(i, 9)) * r * 0.98;
        const x = cx + Math.cos(a) * rr;
        const y = cy + Math.sin(a) * rr;
        const n = fbm(x * 0.035, y * 0.035);
        g.fillStyle = n > 0.55 ? "rgba(255,252,244," + (0.08 + n * 0.12) + ")" : "rgba(168,140,96," + (0.05 + (1 - n) * 0.08) + ")";
        g.beginPath();
        g.arc(x, y, 0.8 + n * 1.6, 0, Math.PI * 2);
        g.fill();
      }
      for (let i = 0; i < 28; i++) {
        const a = hash(i, 14) * Math.PI * 2;
        const rr = hash(i, 18) * r * 0.72;
        g.beginPath();
        g.ellipse(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr, 3 + hash(i, 2) * 5, 2 + hash(i, 4) * 3, a, 0, Math.PI * 2);
        g.fillStyle = "rgba(186, 158, 112, 0.18)";
        g.fill();
      }
      g.beginPath();
      g.arc(cx, cy, r * 0.92, 0, Math.PI * 2);
      g.strokeStyle = "rgba(186, 154, 108, 0.55)";
      g.lineWidth = r * 0.11;
      g.stroke();
      g.beginPath();
      g.arc(cx - r * 0.18, cy - r * 0.2, r * 0.55, 0, Math.PI * 2);
      g.strokeStyle = "rgba(255,255,255,0.16)";
      g.lineWidth = r * 0.08;
      g.stroke();
    } else {
      const cheese = g.createRadialGradient(cx - 20, cy - 24, 10, cx, cy, r * 0.78);
      cheese.addColorStop(0, "#f6e7b4");
      cheese.addColorStop(0.55, "#efd48a");
      cheese.addColorStop(1, "#e2bc62");
      g.fillStyle = cheese;
      g.fillRect(cx - r, cy - r, r * 2, r * 2);
      for (let i = 0; i < 40; i++) {
        const a = hash(i, 21) * Math.PI * 2;
        const rr = hash(i, 7) * r * 0.62;
        g.beginPath();
        g.ellipse(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr, 8 + hash(i, 2) * 16, 5 + hash(i, 4) * 8, a, 0, Math.PI * 2);
        g.fillStyle = "rgba(255, 236, 170, 0.35)";
        g.fill();
      }
      g.beginPath();
      g.arc(cx, cy, r, 0, Math.PI * 2);
      g.arc(cx, cy, r * 0.78, 0, Math.PI * 2, true);
      const crust = g.createRadialGradient(cx, cy, r * 0.78, cx, cy, r);
      crust.addColorStop(0, "#e0a24a");
      crust.addColorStop(0.45, "#c47a2c");
      crust.addColorStop(0.8, "#8a4518");
      crust.addColorStop(1, "#5a2a10");
      g.fillStyle = crust;
      g.fill("evenodd");
      for (let i = 0; i < 70; i++) {
        const a = (i / 70) * Math.PI * 2 + hash(i, 1) * 0.08;
        const rr = r * (0.84 + hash(i, 5) * 0.13);
        const blister = 5 + hash(i, 8) * 11;
        g.beginPath();
        g.ellipse(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr, blister, blister * 0.7, a, 0, Math.PI * 2);
        g.fillStyle = hash(i, 11) > 0.55 ? "rgba(40, 16, 6, 0.55)" : "rgba(255, 196, 90, 0.35)";
        g.fill();
      }
    }
    g.restore();
  }

  function drawSauceStroke(g, stroke, baked) {
    if (!stroke.points.length) return;
    const look = SAUCE_LOOK[stroke.type];
    const c = doughCenter();
    const r = doughRadius();
    g.save();
    g.beginPath();
    g.arc(c.x, c.y, r * 0.96, 0, Math.PI * 2);
    g.clip();
    g.lineCap = "round";
    g.lineJoin = "round";
    const width = baked ? 28 : 34;
    const pts = stroke.points.map((p) => ({ x: c.x + p.x * r, y: c.y + p.y * r, brk: !!p.brk }));
    function path() {
      g.beginPath();
      g.moveTo(pts[0].x, pts[0].y);
      for (let i = 1; i < pts.length; i++) {
        const prev = pts[i - 1];
        const cur = pts[i];
        if (cur.brk) g.moveTo(cur.x, cur.y);
        else g.quadraticCurveTo(prev.x, prev.y, (prev.x + cur.x) / 2, (prev.y + cur.y) / 2);
      }
      g.lineTo(pts[pts.length - 1].x, pts[pts.length - 1].y);
    }
    g.strokeStyle = look.dark;
    g.lineWidth = width + 6;
    path(); g.stroke();
    g.strokeStyle = baked ? shade(look.fill, -18) : look.fill;
    g.lineWidth = width;
    path(); g.stroke();
    g.strokeStyle = look.gloss;
    g.lineWidth = width * 0.28;
    g.translate(-2, -3);
    path(); g.stroke();
    g.restore();
  }

  function shade(hex, amt) {
    const n = parseInt(hex.slice(1), 16);
    const r = Math.max(0, Math.min(255, (n >> 16) + amt));
    const g = Math.max(0, Math.min(255, ((n >> 8) & 255) + amt));
    const b = Math.max(0, Math.min(255, (n & 255) + amt));
    return "rgb(" + r + "," + g + "," + b + ")";
  }

  function drawTopping(g, t, baked) {
    const c = doughCenter();
    const r = doughRadius();
    const x = c.x + t.x * r;
    const y = c.y + t.y * r;
    g.save();
    g.translate(x, y);
    g.rotate(t.rot);
    g.scale(t.scale * 1.35, t.scale * 1.35);
    const cook = baked ? 0.88 : 1;
    if (t.type === "cheese") {
      for (let i = 0; i < 7; i++) {
        g.save();
        g.rotate(hash(t.seed, i) * 1.4 - 0.7);
        g.fillStyle = baked ? "#f0d27a" : "#f6efd2";
        g.fillRect(-10, -1.4 + i * 0.2, 18 + hash(t.seed, i + 3) * 8, 2.4);
        g.restore();
      }
    } else if (t.type === "pepperoni") {
      g.beginPath(); g.arc(0, 0, 16, 0, Math.PI * 2);
      g.fillStyle = baked ? "#a32028" : "#c4333a"; g.fill();
      g.fillStyle = "rgba(90, 16, 18, 0.45)";
      for (let i = 0; i < 5; i++) { g.beginPath(); g.arc(-6 + i * 3, -4 + (i % 2) * 6, 1.6, 0, Math.PI * 2); g.fill(); }
    } else if (t.type === "tomato") {
      g.beginPath(); g.ellipse(0, 0, 15, 12, 0, 0, Math.PI * 2);
      g.fillStyle = baked ? "#b4332c" : "#d2453a"; g.fill();
      g.beginPath(); g.ellipse(0, 0, 7, 5, 0, 0, Math.PI * 2);
      g.fillStyle = "#f0c2a0"; g.fill();
    } else if (t.type === "salmon") {
      g.beginPath(); g.ellipse(0, 0, 16, 10, 0.3, 0, Math.PI * 2);
      g.fillStyle = baked ? "#d4784a" : "#e88962"; g.fill();
      g.strokeStyle = "rgba(255,220,190,0.7)"; g.lineWidth = 1.4;
      g.beginPath(); g.moveTo(-10, -2); g.quadraticCurveTo(0, 4, 10, -1); g.stroke();
    } else if (t.type === "pineapple") {
      g.fillStyle = baked ? "#e0b43a" : "#f0d15a";
      g.beginPath(); g.moveTo(-10, 6); g.lineTo(0, -10); g.lineTo(12, 4); g.lineTo(2, 10); g.closePath(); g.fill();
    } else if (t.type === "chicken") {
      g.fillStyle = baked ? "#c9844a" : "#e0b07a";
      g.beginPath(); g.ellipse(0, 0, 14, 9, 0.4, 0, Math.PI * 2); g.fill();
      g.strokeStyle = "rgba(120, 70, 30, 0.45)"; g.stroke();
    } else if (t.type === "olives") {
      g.beginPath(); g.ellipse(0, 0, 9, 7, 0, 0, Math.PI * 2);
      g.fillStyle = "#1c1a18"; g.fill();
      g.beginPath(); g.ellipse(0, 0, 4, 3, 0, 0, Math.PI * 2);
      g.fillStyle = baked ? "#3a3428" : "#cfc6b4"; g.fill();
    } else if (t.type === "mozzarella") {
      g.fillStyle = baked ? "#f4efe2" : "#fbfaf6";
      g.beginPath(); g.ellipse(0, 0, 13, 9, 0.2, 0, Math.PI * 2); g.fill();
      if (baked) { g.fillStyle = "rgba(210, 160, 70, 0.35)"; g.beginPath(); g.ellipse(3, 2, 6, 3, 0, 0, Math.PI * 2); g.fill(); }
    } else if (t.type === "mushrooms") {
      g.fillStyle = baked ? "#8a5a38" : "#c4a07a";
      g.beginPath(); g.ellipse(0, -2, 14, 8, 0, Math.PI, 0); g.fill();
      g.fillRect(-3, -2, 6, 10);
      g.fillStyle = "rgba(80, 46, 24, 0.35)";
      g.beginPath(); g.ellipse(0, -2, 8, 3, 0, 0, Math.PI * 2); g.fill();
    } else if (t.type === "basil") {
      g.fillStyle = baked ? "#2f6a32" : "#3f8a3c";
      g.beginPath(); g.ellipse(0, 0, 8, 14, 0.4, 0, Math.PI * 2); g.fill();
      g.strokeStyle = "rgba(220, 240, 180, 0.6)"; g.beginPath(); g.moveTo(0, -10); g.lineTo(0, 10); g.stroke();
    } else if (t.type === "onion") {
      g.strokeStyle = baked ? "#8a3d78" : "#c46ab0";
      g.lineWidth = 3.2;
      g.beginPath(); g.arc(0, 0, 12, 0.2, Math.PI * 1.5); g.stroke();
      g.beginPath(); g.arc(0, 0, 7, 0.4, Math.PI * 1.6); g.stroke();
    } else if (t.type === "jalapeno") {
      g.strokeStyle = baked ? "#2f6b28" : "#3f8f34";
      g.lineWidth = 4;
      g.beginPath(); g.ellipse(0, 0, 11, 8, 0.3, 0, Math.PI * 2); g.stroke();
      g.fillStyle = baked ? "#d7e7a0" : "#e7f0b4";
      g.beginPath(); g.ellipse(0, 0, 5, 3.4, 0.3, 0, Math.PI * 2); g.fill();
    }
    g.globalAlpha = cook;
    g.restore();
  }

  function renderPizza() {
    const g = ctx;
    g.clearRect(0, 0, canvas.width, canvas.height);
    const c = doughCenter();
    const r = doughRadius();
    const slices = state.sliced ? 8 : 1;
    for (let s = 0; s < slices; s++) {
      g.save();
      if (state.sliced) {
        const mid = ((s + 0.5) / 8) * Math.PI * 2;
        const spread = (state.hoverSlice === s ? 16 : 8) * state.sliceSpread;
        g.translate(Math.cos(mid) * spread, Math.sin(mid) * spread);
        g.beginPath();
        g.moveTo(c.x, c.y);
        g.arc(c.x, c.y, r + 8, (s / 8) * Math.PI * 2, ((s + 1) / 8) * Math.PI * 2);
        g.closePath();
        g.clip();
      }
      drawDoughBase(g, c.x, c.y, r, state.baked);
      state.sauces.forEach((stroke) => drawSauceStroke(g, stroke, state.baked));
      state.toppings.forEach((t) => drawTopping(g, t, state.baked));
      if (state.sliced) {
        g.strokeStyle = "rgba(90, 40, 16, 0.35)";
        g.lineWidth = 2;
        g.beginPath();
        g.moveTo(c.x, c.y);
        g.lineTo(c.x + Math.cos((s / 8) * Math.PI * 2) * r, c.y + Math.sin((s / 8) * Math.PI * 2) * r);
        g.stroke();
      }
      g.restore();
    }
  }

  function drawFoodIcon(cv, id) {
    const g = cv.getContext("2d");
    const w = cv.width, h = cv.height;
    g.clearRect(0, 0, w, h);
    if (id === "knots") {
      g.fillStyle = "#8d1d24";
      roundRect(g, 18, 28, 106, 52, 8); g.fill();
      g.fillStyle = "#d7a15a";
      [[40, 42], [62, 36], [84, 44], [52, 56], [76, 58]].forEach(([x, y]) => {
        g.beginPath(); g.ellipse(x, y, 14, 10, 0.4, 0, Math.PI * 2); g.fill();
      });
    } else if (id === "salad") {
      g.fillStyle = "#8d1d24";
      g.beginPath(); g.ellipse(71, 58, 48, 28, 0, 0, Math.PI * 2); g.fill();
      g.fillStyle = "#3f8a3c";
      g.beginPath(); g.ellipse(71, 46, 40, 22, 0, 0, Math.PI * 2); g.fill();
      g.fillStyle = "#d2453a";
      g.beginPath(); g.arc(58, 44, 6, 0, Math.PI * 2); g.arc(82, 50, 5, 0, Math.PI * 2); g.fill();
      g.fillStyle = "#f4efe2";
      g.fillRect(66, 38, 16, 8);
    } else if (id === "fries") {
      g.fillStyle = "#8d1d24";
      roundRect(g, 28, 40, 86, 42, 6); g.fill();
      g.fillStyle = "#f0d27a";
      for (let i = 0; i < 8; i++) g.fillRect(38 + i * 8, 18 + (i % 3) * 4, 5, 36);
      g.fillStyle = "#f4efe6";
      g.fillRect(28, 40, 86, 8);
    } else if (id === "wings") {
      g.fillStyle = "#8d1d24";
      roundRect(g, 16, 46, 110, 36, 6); g.fill();
      g.fillStyle = "#c4512a";
      [[40, 40], [62, 34], [84, 42], [54, 52], [76, 50]].forEach(([x, y]) => {
        g.beginPath(); g.ellipse(x, y, 16, 10, -0.4, 0, Math.PI * 2); g.fill();
      });
    } else if (id === "cola") {
      g.fillStyle = "rgba(255,255,255,0.35)";
      roundRect(g, 48, 16, 46, 68, 8); g.fill();
      g.fillStyle = "#3a2218";
      roundRect(g, 52, 28, 38, 52, 6); g.fill();
      g.fillStyle = "#d9e7ef";
      g.fillRect(58, 34, 8, 8); g.fillRect(72, 46, 7, 7);
    } else if (id === "lager") {
      g.fillStyle = "rgba(255,255,255,0.28)";
      roundRect(g, 46, 14, 50, 70, 8); g.fill();
      g.fillStyle = "#e0a423";
      roundRect(g, 50, 32, 42, 48, 6); g.fill();
      g.fillStyle = "#f7f3ea";
      g.beginPath(); g.ellipse(71, 32, 22, 10, 0, 0, Math.PI * 2); g.fill();
    }
  }

  function roundRect(g, x, y, w, h, r) {
    g.beginPath();
    g.moveTo(x + r, y);
    g.arcTo(x + w, y, x + w, y + h, r);
    g.arcTo(x + w, y + h, x, y + h, r);
    g.arcTo(x, y + h, x, y, r);
    g.arcTo(x, y, x + w, y, r);
    g.closePath();
  }

  function trayLooksSparse(img) {
    try {
      const c = document.createElement("canvas");
      c.width = 32; c.height = 24;
      const g = c.getContext("2d");
      g.drawImage(img, 0, 0, 32, 24);
      const data = g.getImageData(0, 0, 32, 24).data;
      let colorful = 0, opaque = 0;
      for (let i = 0; i < data.length; i += 4) {
        if (data[i + 3] < 40) continue;
        opaque++;
        const mx = Math.max(data[i], data[i + 1], data[i + 2]);
        const mn = Math.min(data[i], data[i + 1], data[i + 2]);
        if (mx - mn > 28 && mx > 50) colorful++;
      }
      return opaque < 40 || colorful < 18;
    } catch (err) {
      return true;
    }
  }

  function paintTrayFallback(pan, id) {
    const cv = document.createElement("canvas");
    cv.width = 118; cv.height = 78;
    const g = cv.getContext("2d");
    g.fillStyle = "#3a332c";
    g.fillRect(10, 10, 98, 58);
    for (let i = 0; i < 10; i++) {
      drawToppingOn(g, id, 24 + (i % 5) * 16, 22 + Math.floor(i / 5) * 24, i);
    }
    pan.appendChild(cv);
  }
  function drawToppingOn(g, type, x, y, seed) {
    const savedCenter = doughCenter;
    const savedRadius = doughRadius;
    doughCenter = () => ({ x, y });
    doughRadius = () => 28;
    g.save();
    drawTopping(g, { type, x: 0, y: 0, rot: seed * 0.4, scale: 0.72, seed }, false);
    g.restore();
    doughCenter = savedCenter;
    doughRadius = savedRadius;
  }

  function buildMenus() {
    const trayGrid = $("tray-grid");
    TOPPINGS.forEach((t) => {
      const btn = document.createElement("button");
      btn.className = "tray";
      btn.type = "button";
      btn.dataset.topping = t.id;
      btn.innerHTML = '<span class="tray-pan"></span><span class="pill">' + t.name + "<small>+" + money(t.price) + "</small></span>";
      const pan = btn.querySelector(".tray-pan");
      const img = new Image();
      img.alt = t.name;
      img.onload = () => {
      const weak = t.id === "olives" || t.id === "mozzarella" || t.id === "mushrooms" || trayLooksSparse(img);
      if (weak) paintTrayFallback(pan, t.id);
      else pan.appendChild(img);
      };
      img.onerror = () => paintTrayFallback(pan, t.id);
      img.src = t.tray;
      trayGrid.appendChild(btn);
    });

    const bottles = $("bottles");
    const pills = $("sauce-pills");
    SAUCES.forEach((s) => {
      const b = document.createElement("button");
      b.className = "bottle";
      b.type = "button";
      b.dataset.sauce = s.id;
      b.setAttribute("aria-label", s.name + " squeeze bottle");
      b.innerHTML = '<img src="' + s.bottle + '" alt="" />';
      bottles.appendChild(b);
      const p = document.createElement("button");
      p.className = "sauce-pill";
      p.type = "button";
      p.dataset.sauce = s.id;
      p.innerHTML = s.name + " <small>+" + money(s.price) + "</small>";
      pills.appendChild(p);
    });

    function fillGrid(el, items) {
      items.forEach((item) => {
        const btn = document.createElement("button");
        btn.className = "menu-card";
        btn.type = "button";
        btn.dataset.extra = item.id;
        const cv = document.createElement("canvas");
        cv.width = 142; cv.height = 92;
        drawFoodIcon(cv, item.id);
        btn.appendChild(cv);
        const pill = document.createElement("span");
        pill.className = "pill";
        pill.innerHTML = item.name + "<small>+" + money(item.price) + "</small>";
        btn.appendChild(pill);
        el.appendChild(btn);
      });
    }
    fillGrid($("side-grid"), SIDES);
    fillGrid($("drink-grid"), DRINKS);
  }

  function refreshChrome() {
    $("live-total").innerHTML = "Pizza total <strong>" + money(total()) + "</strong>";
    $("bag-count").textContent = String(state.bag.length);
    const landCount = $("land-bag-count");
    landCount.hidden = state.bag.length === 0;
    landCount.textContent = String(state.bag.length);
    $("bar-left").textContent = state.baked ? money(total()) : state.lastAction;
    $("undo-btn").disabled = state.undo.length === 0;
    $("add-three-btn").classList.toggle("on", state.addThree);
    $("remove-piece-btn").classList.toggle("on", state.removeMode);
    document.querySelectorAll(".size-btn").forEach((b) => b.classList.toggle("active", Number(b.dataset.size) === state.size));
    document.querySelectorAll(".nav-pill").forEach((b) => b.classList.toggle("active", b.dataset.nav === state.focus));
    document.querySelectorAll("[data-topping]").forEach((btn) => {
      const id = btn.dataset.topping;
      const n = toppingCount(id);
      const pill = btn.querySelector(".pill");
      const meta = TOPPINGS.find((t) => t.id === id);
      pill.classList.toggle("active", n > 0);
      pill.innerHTML = meta.name + (n ? " ×" + n : "") + "<small>+" + money(meta.price) + "</small>";
    });
    document.querySelectorAll(".sauce-pill").forEach((btn) => {
      btn.classList.toggle("active", state.sauces.some((s) => s.type === btn.dataset.sauce));
    });
    document.querySelectorAll(".bottle").forEach((btn) => btn.classList.toggle("selected", btn.dataset.sauce === state.selectedSauce));
    document.querySelectorAll(".menu-card[data-extra]").forEach((btn) => {
      const pill = btn.querySelector(".pill");
      if (pill) pill.classList.toggle("active", !!state.extras[btn.dataset.extra]);
    });
    $("builder").classList.toggle("baked", state.baked);
    $("toppings-panel").hidden = state.baked;
    $("receipt").hidden = !state.baked;
    $("preview-btn").hidden = state.baked;
    $("add-bag-btn").hidden = !state.baked;
    if (state.baked) renderReceipt();
    renderTable();
    renderPizza();
  }

  function renderReceipt() {
    const lines = [];
    lines.push([SIZES[state.size].label, SIZES[state.size].price]);
    usedSauces().forEach((s) => lines.push([s.name, s.price]));
    TOPPINGS.forEach((t) => {
      const n = toppingCount(t.id);
      if (n) lines.push([n + "× " + t.name, n * t.price]);
    });
    EXTRAS.forEach((x) => { if (state.extras[x.id]) lines.push([x.name, x.price]); });
    lines.push(["Total", total()]);
    $("receipt-lines").innerHTML = lines.map((row) => "<li><span>" + row[0] + "</span><strong>" + money(row[1]) + "</strong></li>").join("");
    $("slice-pizza-btn").textContent = state.sliced ? "Unsliced" : "Slice pizza";
  }

  function renderTable() {
    const host = $("table-items");
    host.innerHTML = "";
    const placed = EXTRAS.filter((x) => state.extras[x.id]);
    placed.forEach((item, i) => {
      const spot = TABLE_SPOTS[item.id] || { x: 760, y: 80 + i * 160, w: 160, h: 140 };
      const btn = document.createElement("button");
      btn.className = "table-item";
      btn.type = "button";
      btn.dataset.extra = item.id;
      btn.style.left = spot.x + "px";
      btn.style.top = (spot.y + (item.id === "lager" || item.id === "cola" ? 0 : 0)) + "px";
      btn.setAttribute("aria-label", "Remove " + item.name);
      if (item.id === "lager") {
        const img = document.createElement("img");
        img.src = "assets/table-lager.png";
        img.alt = item.name;
        img.width = spot.w;
        btn.appendChild(img);
      } else if (item.id === "wings") {
        const img = document.createElement("img");
        img.src = "assets/table-wings.png";
        img.alt = item.name;
        img.width = spot.w;
        btn.appendChild(img);
      } else {
        const cv = document.createElement("canvas");
        cv.width = 180; cv.height = 140;
        drawFoodIcon(cv, item.id);
        cv.style.width = spot.w + "px";
        cv.style.height = "auto";
        btn.appendChild(cv);
      }
      host.appendChild(btn);
    });
  }

  function placeToppings(type, count, origin) {
    const meta = TOPPINGS.find((t) => t.id === type);
    for (let i = 0; i < count; i++) {
      let x, y, tries = 0;
      do {
        const a = Math.random() * Math.PI * 2;
        const rr = 0.12 + Math.random() * 0.62;
        x = Math.cos(a) * rr;
        y = Math.sin(a) * rr;
        if (origin) {
          x = origin.x + (Math.random() - 0.5) * 0.18;
          y = origin.y + (Math.random() - 0.5) * 0.18;
          const m = Math.hypot(x, y);
          if (m > 0.78) { x *= 0.78 / m; y *= 0.78 / m; }
        }
        tries++;
      } while (tries < 8 && state.toppings.some((t) => Math.hypot(t.x - x, t.y - y) < 0.08));
      state.toppings.push({
        id: "t" + Date.now() + Math.random(),
        type,
        x, y,
        rot: Math.random() * Math.PI,
        scale: 0.85 + Math.random() * 0.35,
        seed: Math.floor(Math.random() * 1000),
      });
    }
    state.lastAction = meta.name;
    showHint(meta.name + " added · +" + money(meta.price * count), 1600);
  }

  function addSwirl(type) {
    const pts = [];
    for (let i = 0; i <= 48; i++) {
      const t = i / 48;
      const a = t * Math.PI * 4.2;
      const rr = 0.08 + t * 0.52;
      pts.push({ x: Math.cos(a) * rr, y: Math.sin(a) * rr * 0.92 });
    }
    state.sauces.push({ type, points: pts });
    const meta = SAUCES.find((s) => s.id === type);
    state.lastAction = meta.name;
    const already = state.sauces.filter((s) => s.type === type).length > 1;
    showHint(already ? meta.name + " swirl" : meta.name + " added · +" + money(meta.price), 1600);
  }

  function setExtra(id, on) {
    const meta = EXTRAS.find((x) => x.id === id);
    if (on) state.extras[id] = true;
    else delete state.extras[id];
    state.lastAction = meta.name;
    showHint(on ? meta.name + " added · +" + money(meta.price) : meta.name + " removed", 1500);
  }

  function openBuilder(focus) {
    state.phase = "build";
    state.focus = focus || "pizza";
    $("landing").hidden = true;
    $("builder").hidden = false;
    $("open-box").classList.add("opening");
    showHint(defaultHint());
    refreshChrome();
    focusSection(state.focus);
  }

  function goLanding() {
    state.phase = "landing";
    $("builder").hidden = true;
    $("landing").hidden = false;
    $("help-modal").hidden = true;
  }

  function resetPizza() {
    state.size = 10;
    state.sauces = [];
    state.toppings = [];
    state.extras = {};
    state.addThree = false;
    state.removeMode = false;
    state.selectedSauce = "ketchup";
    state.lastAction = "No toppings";
    state.undo = [];
    state.baked = false;
    state.sliced = false;
    state.hoverSlice = -1;
    state.sliceSpread = 0;
    state.focus = "pizza";
  }

  function focusSection(name) {
    state.focus = name;
    document.querySelectorAll(".nav-pill").forEach((b) => b.classList.toggle("active", b.dataset.nav === name));
    const map = { pizza: "size-block", toppings: "toppings-panel", sides: "sides-block", drinks: "drinks-block" };
    const el = $(map[name]);
    document.querySelectorAll(".focus-ring").forEach((n) => n.classList.remove("focus-ring"));
    if (el && !el.hidden) {
      el.classList.add("focus-ring");
      setTimeout(() => el.classList.remove("focus-ring"), 900);
    }
  }

  function renderBag() {
    const body = $("bag-body");
    if (!state.bag.length) {
      body.innerHTML = '<p class="bag-empty">Your bag is empty. Bake a pizza to get started.</p>';
      $("bag-foot").hidden = true;
      return;
    }
    body.innerHTML = state.bag.map((order, i) => {
      return '<article class="bag-item"><header><span>Pizza ' + (i + 1) + " · " + order.size + '″</span><strong>' + money(order.total) + "</strong></header><p>" + order.summary + "</p></article>";
    }).join("");
    const sum = state.bag.reduce((n, o) => n + o.total, 0);
    $("bag-total").textContent = money(sum);
    $("bag-foot").hidden = false;
  }

  function openBag() {
    renderBag();
    $("bag-drawer").hidden = false;
  }

  function bind() {
    window.addEventListener("resize", fitStage);
    window.addEventListener("dragstart", (e) => e.preventDefault());
    $("open-box-btn").addEventListener("click", () => openBuilder("pizza"));
    $("land-pizza").addEventListener("click", () => openBuilder("pizza"));
    $("land-toppings").addEventListener("click", () => openBuilder("toppings"));
    $("land-sides").addEventListener("click", () => openBuilder("sides"));
    $("land-drinks").addEventListener("click", () => openBuilder("drinks"));
    $("land-bag").addEventListener("click", openBag);
    $("land-help").addEventListener("click", () => { $("help-modal").hidden = false; });
    $("logo-home").addEventListener("click", goLanding);
    $("help-btn").addEventListener("click", () => { $("help-modal").hidden = false; });
    $("help-close").addEventListener("click", () => { $("help-modal").hidden = true; });
    $("help-modal").addEventListener("click", (e) => { if (e.target === $("help-modal")) $("help-modal").hidden = true; });
    $("bag-btn").addEventListener("click", openBag);
    $("bag-close").addEventListener("click", () => { $("bag-drawer").hidden = true; });
    $("another-pizza-btn").addEventListener("click", () => {
      $("bag-drawer").hidden = true;
      resetPizza();
      openBuilder("pizza");
      showHint("Fresh dough. Build another pizza.", 1600);
    });

    document.querySelectorAll(".nav-pill").forEach((btn) => {
      btn.addEventListener("click", () => focusSection(btn.dataset.nav));
    });
    document.querySelectorAll(".size-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        const size = Number(btn.dataset.size);
        if (size === state.size || state.baked) return;
        pushUndo();
        state.size = size;
        state.lastAction = size + "″ crust";
        showHint(size + "″ crust · " + money(SIZES[size].price), 1400);
        refreshChrome();
      });
    });

    $("add-three-btn").addEventListener("click", () => {
      state.addThree = !state.addThree;
      refreshChrome();
    });
    $("remove-piece-btn").addEventListener("click", () => {
      state.removeMode = !state.removeMode;
      showHint(defaultHint());
      refreshChrome();
    });
    $("add-swirl-btn").addEventListener("click", () => {
      if (state.baked) return;
      pushUndo();
      addSwirl(state.selectedSauce);
      refreshChrome();
    });
    $("undo-btn").addEventListener("click", () => {
      if (!state.undo.length) return;
      restore(state.undo.pop());
      showHint("Undone", 900);
      refreshChrome();
    });
    $("preview-btn").addEventListener("click", () => {
      if (state.baked) return;
      pushUndo();
      $("bake-overlay").hidden = false;
      setTimeout(() => {
        state.baked = true;
        state.sliced = false;
        state.sliceSpread = 0;
        state.lastAction = money(total());
        $("bake-overlay").hidden = true;
        showHint("Fresh out of the oven");
        refreshChrome();
      }, 1200);
    });
    $("edit-toppings-btn").addEventListener("click", () => {
      pushUndo();
      state.baked = false;
      state.sliced = false;
      state.sliceSpread = 0;
      showHint("Move the bottle across the dough");
      refreshChrome();
    });
    $("slice-pizza-btn").addEventListener("click", () => {
      if (!state.baked) return;
      pushUndo();
      state.sliced = !state.sliced;
      state.sliceSpread = 0;
      refreshChrome();
      if (state.sliced) {
        const start = performance.now();
        const tick = (now) => {
          state.sliceSpread = Math.min(1, (now - start) / 420);
          renderPizza();
          if (state.sliceSpread < 1) requestAnimationFrame(tick);
        };
        requestAnimationFrame(tick);
        showHint("Pizza sliced", 1200);
      }
    });
    $("add-bag-btn").addEventListener("click", () => {
      const bits = [];
      usedSauces().forEach((s) => bits.push(s.name));
      TOPPINGS.forEach((t) => { const n = toppingCount(t.id); if (n) bits.push(n + "× " + t.name); });
      EXTRAS.forEach((x) => { if (state.extras[x.id]) bits.push(x.name); });
      state.bag.push({
        size: state.size,
        total: total(),
        summary: bits.length ? bits.join(", ") : "Plain crust",
      });
      $("bag-btn").classList.remove("pulse");
      void $("bag-btn").offsetWidth;
      $("bag-btn").classList.add("pulse");
      refreshChrome();
      showHint("Added to bag", 1400);
    });

    $("tray-grid").addEventListener("pointerdown", (e) => {
      const tray = e.target.closest("[data-topping]");
      if (!tray || state.baked) return;
      state.drag = { kind: "topping", id: tray.dataset.topping, moved: false, x: e.clientX, y: e.clientY };
      tray.setPointerCapture(e.pointerId);
    });
    $("side-grid").addEventListener("pointerdown", startExtraDrag);
    $("drink-grid").addEventListener("pointerdown", startExtraDrag);
    $("table-items").addEventListener("click", (e) => {
      const item = e.target.closest("[data-extra]");
      if (!item) return;
      pushUndo();
      setExtra(item.dataset.extra, false);
      refreshChrome();
    });

    $("bottles").addEventListener("pointerdown", (e) => {
      const bottle = e.target.closest("[data-sauce]");
      if (!bottle || state.baked) return;
      state.selectedSauce = bottle.dataset.sauce;
      state.painting = { type: bottle.dataset.sauce, points: [], charged: state.sauces.some((s) => s.type === bottle.dataset.sauce) };
      const ghost = $("drag-bottle");
      ghost.src = SAUCES.find((s) => s.id === bottle.dataset.sauce).bottle;
      ghost.hidden = false;
      moveBottle(e);
      bottle.setPointerCapture(e.pointerId);
      refreshChrome();
    });

    window.addEventListener("pointermove", (e) => {
      if (state.painting) {
        moveBottle(e);
        const p = canvasPoint(e);
        if (hitDough(p.x, p.y)) {
          const n = toNorm(p.x, p.y);
          const pts = state.painting.points;
          const last = pts[pts.length - 1];
          if (last && Math.hypot(n.x - last.x, n.y - last.y) > 0.18) {
            pts.push({ x: n.x, y: n.y, brk: true });
          } else if (!last || Math.hypot(n.x - last.x, n.y - last.y) > 0.02) {
            pts.push(n);
            renderPizza();
            drawSauceStroke(ctx, state.painting, false);
          }
        }
      }
      if (state.drag) {
        const dx = e.clientX - state.drag.x;
        const dy = e.clientY - state.drag.y;
        if (Math.hypot(dx, dy) > 6) state.drag.moved = true;
        if (state.drag.moved) {
          const ghost = $("drag-ghost");
          ghost.hidden = false;
          const pt = stagePoint(e);
          ghost.style.left = pt.x - 28 + "px";
          ghost.style.top = pt.y - 28 + "px";
          if (state.drag.kind === "extra") {
            $("drop-zone").hidden = false;
            showHint("Drop it beside the pizza box");
          }
        }
      }
      if (state.sliced && !state.painting && !state.drag) {
        const p = canvasPoint(e);
        const idx = sliceIndex(p.x, p.y);
        if (idx !== state.hoverSlice) {
          state.hoverSlice = idx;
          renderPizza();
        }
      }
    });

    window.addEventListener("pointerup", (e) => {
      if (state.painting) {
        const stroke = state.painting;
        state.painting = null;
        $("drag-bottle").hidden = true;
        if (stroke.points.length > 1) {
          pushUndo();
          state.sauces.push({ type: stroke.type, points: stroke.points });
          const meta = SAUCES.find((s) => s.id === stroke.type);
          state.lastAction = meta.name;
          showHint(stroke.charged ? meta.name + " painted" : meta.name + " added · +" + money(meta.price), 1500);
        }
        refreshChrome();
      }
      if (state.drag) {
        const drag = state.drag;
        state.drag = null;
        $("drag-ghost").hidden = true;
        const zoneBox = $("drop-zone").getBoundingClientRect();
        $("drop-zone").hidden = true;
        if (drag.kind === "topping") {
          if (state.removeMode) {
            refreshChrome();
            return;
          }
          const p = canvasPoint(e);
          if (drag.moved && hitDough(p.x, p.y)) {
            pushUndo();
            placeToppings(drag.id, state.addThree ? 3 : 1, toNorm(p.x, p.y));
          } else if (!drag.moved) {
            pushUndo();
            placeToppings(drag.id, state.addThree ? 3 : 1);
          }
          refreshChrome();
        } else if (drag.kind === "extra") {
          const pt = stagePoint(e);
          const zone = zoneBox;
          const sr = stage.getBoundingClientRect();
          const scale = sr.width / 2014;
          const zx = (zone.left - sr.left) / scale;
          const zy = (zone.top - sr.top) / scale;
          const zw = zone.width / scale;
          const zh = zone.height / scale;
          const inZone = pt.x >= zx && pt.x <= zx + zw && pt.y >= zy && pt.y <= zy + zh;
          if (!drag.moved || inZone) {
            const on = drag.moved ? true : !state.extras[drag.id];
            if (!!state.extras[drag.id] !== on) {
              pushUndo();
              setExtra(drag.id, on);
            }
          }
          showHint(state.baked ? "Fresh out of the oven" : defaultHint());
          refreshChrome();
        }
      }
    });

    canvas.addEventListener("pointerdown", (e) => {
      if (state.baked && state.sliced) {
        const p = canvasPoint(e);
        state.hoverSlice = sliceIndex(p.x, p.y);
        renderPizza();
        return;
      }
      if (!state.removeMode || state.baked) return;
      const p = canvasPoint(e);
      const hit = hitTopping(p.x, p.y);
      if (!hit) return;
      pushUndo();
      state.toppings = state.toppings.filter((t) => t.id !== hit.id);
      const meta = TOPPINGS.find((t) => t.id === hit.type);
      state.lastAction = meta.name;
      showHint(meta.name + " removed", 1200);
      refreshChrome();
    });

    document.querySelectorAll(".sauce-pill").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.selectedSauce = btn.dataset.sauce;
        refreshChrome();
      });
    });
  }

  function startExtraDrag(e) {
    const card = e.target.closest("[data-extra]");
    if (!card) return;
    state.drag = { kind: "extra", id: card.dataset.extra, moved: false, x: e.clientX, y: e.clientY };
    card.setPointerCapture(e.pointerId);
  }

  function moveBottle(e) {
    const ghost = $("drag-bottle");
    const pt = stagePoint(e);
    ghost.style.left = pt.x - 18 + "px";
    ghost.style.top = pt.y - 150 + "px";
    ghost.style.transform = "rotate(-28deg)";
  }

  drawWood();
  fitStage();
  buildMenus();
  bind();
  refreshChrome();
})();
