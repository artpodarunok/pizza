/* Donmigos Pizza — interactive builder */
(function () {
  const TOPPINGS = [
    { id: "cheese", name: "Pizza cheese", price: 0.45, tray: "assets/tray-cheese-photo.png" },
    { id: "pepperoni", name: "Pepperoni", price: 0.55, tray: "assets/tray-pepperoni-photo.png" },
    { id: "tomato", name: "Tomato", price: 0.35, tray: "assets/tray-tomato-photo.png" },
    { id: "salmon", name: "Salmon", price: 0.85, tray: "assets/tray-salmon-photo.png" },
    { id: "pineapple", name: "Pineapple", price: 0.4, tray: "assets/tray-pineapple-photo.png" },
    { id: "chicken", name: "Chicken", price: 0.65, tray: "assets/tray-chicken-photo.png" },
    { id: "olives", name: "Black olives", price: 0.35, tray: "assets/tray-olives-photo.png" },
    { id: "mozzarella", name: "Fresh mozzarella", price: 0.55, tray: "assets/tray-mozzarella-photo.png" },
    { id: "mushrooms", name: "Mushrooms", price: 0.4, tray: "assets/tray-mushrooms-photo.png" },
    { id: "basil", name: "Basil", price: 0.25, tray: "assets/tray-basil-photo.png" },
    { id: "onion", name: "Red onion", price: 0.3, tray: "assets/tray-onion-photo.png" },
    { id: "jalapeno", name: "Jalapeño", price: 0.35, tray: "assets/tray-jalapeno-photo.png" },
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
    // Existing photographic wood image is styled directly; no multi-million-pixel startup loop.
    $("wood").classList.add("photo-wood");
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

  // Cache the physically shaded dough once per state and size, not per pointer event.
  const doughTextures = new Map();
  const clamp01 = (x) => Math.max(0, Math.min(1, x));
  function doughEdge(a) { return 0.983 + .012*Math.sin(a*5+.8)+.008*Math.sin(a*11-1)+.005*Math.sin(a*19); }
  function doughTexture(baked) {
    if (doughTextures.has(baked)) return doughTextures.get(baked);
    const cv = document.createElement("canvas");
    cv.width = cv.height = 620;
    const g = cv.getContext("2d"), im = g.createImageData(620,620);
    const d = im.data, R=300;
    for(let y=0;y<620;y++) for(let x=0;x<620;x++) {
      const nx=(x-310)/R, ny=(y-310)/R, a=Math.atan2(ny,nx);
      const q=Math.hypot(nx,ny)/doughEdge(a);
      if(q>1.004) continue;
      const coarse=noise(x*.025,y*.025), detail=noise(x*.12,y*.12), grain=hash(x,y);
      const rim=clamp01((q-.77-.018*Math.sin(a*9))/ .18);
      const rise=Math.exp(-Math.pow((q-.89)/.088,2));
      const edge=clamp01((q-.94)/.065);
      const light=(-nx*.42-ny*.58)*7;
      const fine=(detail-.5)*14+(grain-.5)*7+(coarse-.5)*19;
      let rr,gg,bb;
      if(baked) {
        // Open, flour-dusted crumb on the rim and irregular toasted high points.
        const toast=clamp01((coarse*.64+detail*.36-.45)*2.1);
        const char=clamp01((coarse*.7+detail*.3-.72)*5)*rise;
        const amber=rim*(.53+.45*toast);
        rr=237-21*amber-97*char-40*edge+light+fine;
        gg=208-80*amber-92*char-40*edge+light+fine;
        bb=156-91*amber-64*char-30*edge+light+fine;
        rr+=rise*15; gg+=rise*10; bb+=rise*5;
      } else {
        rr=235+light+fine+rise*9-edge*31;
        gg=221+light+fine+rise*8-edge*35;
        bb=193+light+fine+rise*10-edge*41;
      }
      const i=(y*620+x)*4;
      d[i]=rr; d[i+1]=gg; d[i+2]=bb; d[i+3]=255*clamp01((1.004-q)*300);
    }
    g.putImageData(im,0,0);
    // Pores and fermentation bubbles: softly shaded, non-uniform, integrated into the crumb.
    for(let i=0;i<(baked?260:180);i++){
      const a=hash(i,23)*Math.PI*2, rr=baked?(i<150?.80+.15*hash(i,52):Math.sqrt(hash(i,52))*.75):Math.sqrt(hash(i,52))*.92;
      const x=310+Math.cos(a)*rr*R, y=310+Math.sin(a)*rr*R;
      const s=(baked?1.4:1)+Math.pow(hash(i,80),3)*(baked?10:5);
      const grad=g.createRadialGradient(x-s*.3,y-s*.35,0,x,y,s);
      grad.addColorStop(0,baked?"rgba(69,29,10,.42)":"rgba(126,101,65,.22)");
      grad.addColorStop(.55,baked?"rgba(160,76,19,.26)":"rgba(155,129,93,.13)");
      grad.addColorStop(1,"rgba(140,92,32,0)");
      g.fillStyle=grad;g.beginPath();g.ellipse(x,y,s,s*.66,a,0,Math.PI*2);g.fill();
      g.beginPath();g.ellipse(x+s*.15,y+s*.45,s*.7,s*.17,a,0,Math.PI*2);
      g.fillStyle=baked?"rgba(255,219,146,.24)":"rgba(255,249,230,.35)";g.fill();
    }
    doughTextures.set(baked,cv);
    return cv;
  }
  function drawDoughBase(g,cx,cy,r,baked) {
    g.save();
    g.shadowColor="rgba(55,31,11,.43)";g.shadowBlur=16;g.shadowOffsetY=9;
    const texture=doughTexture(baked), size=r*620/300;
    g.drawImage(texture,cx-size/2,cy-size/2,size,size);g.restore();
  }

  function drawSauceStroke(g, stroke, baked) {
    if (!stroke.points.length) return;
    const look=SAUCE_LOOK[stroke.type], c=doughCenter(), r=doughRadius();
    const pts=stroke.points.map(p=>({x:c.x+p.x*r,y:c.y+p.y*r,brk:p.brk}));
    const width=(baked?26:30)*r/260;
    g.save();g.beginPath();g.arc(c.x,c.y,r*.84,0,Math.PI*2);g.clip();
    g.lineCap="round";g.lineJoin="round";
    function path(){g.beginPath();g.moveTo(pts[0].x,pts[0].y);for(let i=1;i<pts.length;i++){
      const p=pts[i];if(p.brk)g.moveTo(p.x,p.y);else g.lineTo(p.x,p.y);
    }}
    g.shadowColor="rgba(88,32,13,.18)";g.shadowBlur=3;g.shadowOffsetY=1;
    g.strokeStyle=look.dark;g.lineWidth=width+1;path();g.stroke();
    g.shadowColor="transparent";g.strokeStyle=baked?shade(look.fill,-14):look.fill;g.lineWidth=width*.83;path();g.stroke();
    // Vary the edge along the same continuous stroke instead of a factory-perfect spiral.
    for(let i=0;i<pts.length;i++){
      const p=pts[i], last=pts[i-1]||p;if(p.brk)continue;
      const len=Math.hypot(p.x-last.x,p.y-last.y),steps=Math.max(1,Math.ceil(len/4));
      for(let k=0;k<steps;k++){
        const j=i*19+k,x=last.x+(p.x-last.x)*k/steps,y=last.y+(p.y-last.y)*k/steps;
        const rr=width*(.42+.1*hash(j,31));
        const grad=g.createRadialGradient(x-rr*.22,y-rr*.2,rr*.12,x,y,rr);
        grad.addColorStop(0,baked?shade(look.fill,2):shade(look.fill,9));grad.addColorStop(.72,baked?shade(look.fill,-9):look.fill);grad.addColorStop(1,baked?shade(look.fill,-18):shade(look.fill,-12));
        g.fillStyle=grad;g.beginPath();g.arc(x,y,rr,0,Math.PI*2);g.fill();
      }
    }
    // Broken, irregular highlights, flecks of tomato and oil, not a plastic-looking stripe.
    for(let i=0;i<pts.length;i++){
      const p=pts[i], last=pts[i-1]||p; if(p.brk)continue;
      const dist=Math.hypot(p.x-last.x,p.y-last.y), steps=Math.max(1,Math.ceil(dist/5));
      for(let k=0;k<steps;k++){
        const xx=last.x+(p.x-last.x)*k/steps, yy=last.y+(p.y-last.y)*k/steps;
        const j=i*17+k, a=hash(j,2)*Math.PI*2, v=Math.sqrt(hash(j,9))*width*.44;
        g.fillStyle=hash(j,17)>.52?(baked?"rgba(255,197,129,.15)":look.gloss):"rgba(94,32,7,.16)";
        g.beginPath();g.ellipse(xx+Math.cos(a)*v,yy+Math.sin(a)*v,1+hash(j,6)*2.1,.7+hash(j,8)*1.2,a,0,Math.PI*2);g.fill();
      }
    }
    g.restore();
  }

  function shade(hex, amt) {
    const n = parseInt(hex.slice(1), 16);
    const r = Math.max(0, Math.min(255, (n >> 16) + amt));
    const g = Math.max(0, Math.min(255, ((n >> 8) & 255) + amt));
    const b = Math.max(0, Math.min(255, (n & 255) + amt));
    return "rgb(" + r + "," + g + "," + b + ")";
  }

  // Each source crop is sampled from the matching photograph in this repository.
  // Masks isolate the food from surrounding metal tray and wood.
  const foodPhotos = {};
  const pieces = {
    cheese: [[34,25,36,34,"oval"],[57,25,35,34,"oval"]],
    pepperoni: [[40,42,56,39,"oval"],[25,9,49,36,"oval"]],
    tomato: [[13,39,51,37,"oval"],[53,13,55,36,"oval"]],
    salmon: [[48,13,29,25,"chunk"],[66,40,32,27,"chunk"],[39,38,24,28,"chunk"]],
    pineapple: [[37,34,31,29,"chunk"],[63,36,34,32,"chunk"]],
    chicken: [[47,28,41,28,"chunk"],[67,51,43,25,"chunk"]],
    olives: [[49,26,23,21,"ring"],[45,47,24,22,"ring"],[76,45,24,23,"ring"]],
    mozzarella: [[48,32,37,35,"chunk"],[80,48,34,27,"chunk"]],
    mushrooms: [[39,16,38,34,"oval"],[62,41,44,35,"oval"]],
    basil: [[27,44,55,29,"leaf"],[44,16,48,30,"leaf"]],
    onion: [[15,15,50,25,"ring"],[36,34,63,37,"ring"]],
    jalapeno: [[44,26,29,25,"oval"],[61,47,33,31,"oval"]]
  };
  function preloadFood() {
    TOPPINGS.forEach(t=>{
      const img=new Image();img.onload=()=>{foodPhotos[t.id]=img;if(t.id==="basil"||t.id==="tomato"||t.id==="mozzarella"){document.querySelectorAll(".menu-card[data-extra=salad] canvas").forEach(cv=>drawFoodIcon(cv,"salad"));}if(state.phase==="build"){renderPizza();if(state.extras.salad)renderTable();}};img.src=t.tray;
    });
    ["cola","lager","wings"].forEach(id=>{
      const img=new Image();img.onload=()=>{foodPhotos[id]=img;document.querySelectorAll(".menu-card[data-extra='"+id+"'] canvas").forEach(cv=>drawFoodIcon(cv,id));if(state.phase==="build")renderTable();};img.src="assets/table-"+id+".png";
    });
  }
  function piecePath(g, kind,w,h) {
    g.beginPath();
    if(kind==="chunk"){
      g.moveTo(-w*.39,-h*.39);g.quadraticCurveTo(-w*.06,-h*.57,w*.35,-h*.41);
      g.quadraticCurveTo(w*.54,-h*.20,w*.43,h*.25);g.quadraticCurveTo(w*.25,h*.52,-w*.15,h*.43);
      g.quadraticCurveTo(-w*.52,h*.26,-w*.47,-h*.12);g.closePath();
    }else if(kind==="leaf"){
      g.moveTo(-w*.48,0);g.bezierCurveTo(-w*.20,-h*.56,w*.27,-h*.55,w*.5,-h*.11);
      g.bezierCurveTo(w*.18,h*.53,-w*.19,h*.54,-w*.48,0);g.closePath();
    }else{
      g.ellipse(0,0,w*.48,h*.48,0,0,Math.PI*2);
      if(kind==="ring")g.ellipse(0,0,w*.21,h*.21,0,0,Math.PI*2,true);
    }
  }
  function drawPhotoPiece(g,type,seed,baked,scale=1){
    const image=foodPhotos[type], variants=pieces[type];
    if(!image || !variants)return false;
    const [sx,sy,sw,sh,kind]=variants[Math.floor(hash(seed,14)*variants.length)];
    const max=({cheese:29,pepperoni:46,tomato:48,salmon:34,pineapple:37,chicken:40,olives:24,mozzarella:37,mushrooms:44,basil:45,onion:48,jalapeno:30})[type];
    const w=max*scale, h=w*sh/sw*(baked&&type==="mozzarella"?.85:1);
    g.save();g.shadowColor="rgba(65,31,13,.4)";g.shadowBlur=3.3;g.shadowOffsetY=2;
    piecePath(g,kind,w,h);g.fillStyle=type==="basil"?"#48652b":"#825635";g.fill("evenodd");
    g.shadowColor="transparent";piecePath(g,kind,w,h);g.clip("evenodd");
    if(baked)g.filter=type==="basil"?"brightness(.76) saturate(.82)":"brightness(.93) saturate(1.08) contrast(1.08)";
    g.drawImage(image,sx,sy,sw,sh,-w/2,-h/2,w,h);g.filter="none";
    const glow=g.createLinearGradient(-w/2,-h/2,w/2,h/2);
    glow.addColorStop(0,"rgba(255,245,209,.12)");glow.addColorStop(.52,"rgba(255,224,164,0)");glow.addColorStop(1,"rgba(57,24,7,.20)");
    g.fillStyle=glow;g.fillRect(-w/2,-h/2,w,h);
    if(baked&&(type==="cheese"||type==="mozzarella"||type==="chicken")){
      for(let j=0;j<8;j++){
        g.fillStyle="rgba(132,59,13,.23)";g.beginPath();g.arc((hash(seed,j)-.5)*w,(hash(seed,j+15)-.5)*h,.6+hash(seed,j+20)*1.7,0,Math.PI*2);g.fill();
      }
    }
    g.restore();return true;
  }
  function drawTopping(g,t,baked){
    const c=doughCenter(),r=doughRadius(),x=c.x+t.x*r,y=c.y+t.y*r;
    g.save();g.translate(x,y);g.rotate(t.rot);g.scale(t.scale*1.28,t.scale*1.28);
    const amount=({cheese:6,pepperoni:2,tomato:2,olives:3,jalapeno:2,salmon:2,pineapple:3,chicken:2,mozzarella:3,onion:2,mushrooms:2,basil:2})[t.type]||1;
    for(let i=0;i<amount;i++){
      g.save();
      const a=hash(t.seed,i+11)*Math.PI*2, distance=i===0?0:15+hash(t.seed,i+27)*19;
      g.translate(Math.cos(a)*distance,Math.sin(a)*distance);g.rotate(hash(t.seed,i+43)*1.7-.85);
      if(!drawPhotoPiece(g,t.type,t.seed+i*17,baked,amount>1?.86:1)){
        const colors={cheese:"#ead8a5",pepperoni:"#ad302b",tomato:"#db5740",salmon:"#e88b61",pineapple:"#e6c04e",chicken:"#b88153",olives:"#292520",mozzarella:"#f2e9d7",mushrooms:"#bda17d",basil:"#497c36",onion:"#ab6ba0",jalapeno:"#538238"};
        const grad=g.createRadialGradient(-5,-7,1,0,0,16);grad.addColorStop(0,shade(colors[t.type],25));grad.addColorStop(1,colors[t.type]);
        g.shadowColor="rgba(64,28,9,.35)";g.shadowBlur=3;g.shadowOffsetY=2;piecePath(g,(pieces[t.type]||[[0,0,0,0,"oval"]])[0][4],33,24);g.fillStyle=grad;g.fill("evenodd");
      }
      g.restore();
    }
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
      g.save();g.beginPath();g.arc(c.x,c.y,r*.91,0,Math.PI*2);g.clip();
      state.toppings.forEach((t) => drawTopping(g, t, state.baked));g.restore();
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
    // Keep the complete photographed item; its crop has no embedded label.
    if(foodPhotos[id]){
      const photo=foodPhotos[id];
      const scale=Math.min(w/photo.width,h/photo.height);
      const dw=photo.width*scale, dh=photo.height*scale;
      g.save();roundRect(g,(w-dw)/2,(h-dh)/2,dw,dh,7);g.clip();
      g.drawImage(photo,(w-dw)/2,(h-dh)/2,dw,dh);g.restore();return;
    }
    g.save();g.scale(w/142,h/92);
    if (id === "knots" || id === "fries" || id === "salad") {
      // The original menu crops include a price label and omit part of the dish.
      // Use detailed food rendering instead of misrepresenting a cropped photograph.
      const plate=g.createLinearGradient(0,31,0,88);
      plate.addColorStop(0,"#c13c34");plate.addColorStop(.42,"#952a24");plate.addColorStop(1,"#5f161a");
      g.shadowColor="rgba(42,19,7,.35)";g.shadowBlur=5;g.shadowOffsetY=4;
      if(id==="salad"){
        g.fillStyle=plate;g.beginPath();g.ellipse(71,58,48,31,0,0,Math.PI*2);g.fill();
        g.shadowColor="transparent";g.fillStyle="#5c2d1b";g.beginPath();g.ellipse(71,43,47,27,0,0,Math.PI*2);g.fill();
        for(let i=0;i<40;i++){
          const a=hash(i,14)*Math.PI*2,r=Math.sqrt(hash(i,33));
          g.save();g.translate(71+Math.cos(a)*r*40,43+Math.sin(a)*r*21);g.rotate(a);
          if(!drawPhotoPiece(g,i%8===0?"tomato":"basil",i,false,i%8===0?.34:.50)){
            g.fillStyle=i%8===0?"#db6b42":"#6a963c";piecePath(g,"leaf",18,10);g.fill();
          }g.restore();
        }
        for(let i=0;i<7;i++){g.save();g.translate(48+hash(i,66)*48,30+hash(i,74)*25);g.rotate(i);drawPhotoPiece(g,"mozzarella",i,false,.3);g.restore();}
      }else{
        g.fillStyle=plate;roundRect(g,18,36,106,46,8);g.fill();g.shadowColor="transparent";
        g.fillStyle="#f2e5ce";roundRect(g,22,36,98,30,4);g.fill();
        for(let i=0;i<9;i++)for(let j=0;j<3;j++){if((i+j)%2===0){g.fillStyle="#b63c36";g.fillRect(23+i*10,37+j*9,10,9);}}
        if(id==="fries"){
          for(let i=0;i<28;i++){
            const x=35+hash(i,4)*72,y=25+hash(i,14)*31, len=20+hash(i,25)*27;
            g.save();g.translate(x,y);g.rotate((hash(i,9)-.5)*1.3);
            const grad=g.createLinearGradient(-3,0,4,0);grad.addColorStop(0,"#c98227");grad.addColorStop(.32,"#ffdf8c");grad.addColorStop(.7,"#edb748");grad.addColorStop(1,"#b97123");
            g.shadowColor="rgba(83,38,8,.24)";g.shadowBlur=2;g.shadowOffsetY=1;g.fillStyle=grad;roundRect(g,-3,-len/2,6.3,len,1.5);g.fill();
            g.restore();
          }
        }else{
          for(let i=0;i<7;i++){
            const x=35+(i%4)*23+hash(i,3)*5,y=35+Math.floor(i/4)*20;
            g.save();g.translate(x,y);g.rotate(hash(i,14)*2);
            g.lineCap="round";g.lineJoin="round";g.beginPath();g.moveTo(-10,5);g.bezierCurveTo(-18,-13,15,-14,12,2);g.bezierCurveTo(7,15,-9,13,1,-1);g.lineWidth=12;
            g.shadowColor="#6c411c70";g.shadowBlur=3;g.strokeStyle="#a75b25";g.stroke();
            g.shadowColor="transparent";g.translate(-.8,-1.7);g.lineWidth=9;g.strokeStyle="#e2a45a";g.stroke();
            g.translate(-1,-1);g.lineWidth=3.5;g.strokeStyle="#fbd292";g.stroke();
            for(let j=0;j<9;j++){g.fillStyle=j%3?"#567837":"#f5e0b2";g.fillRect((hash(i,j)-.5)*24,(hash(i,j+23)-.5)*16,1.8,1.2);}
            g.restore();
          }
        }
        g.fillStyle=plate;g.beginPath();g.moveTo(20,62);g.lineTo(122,62);g.lineTo(115,80);g.quadraticCurveTo(71,88,27,80);g.closePath();g.fill();
      }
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
    g.restore();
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
      img.onload = () => pan.appendChild(img);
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
      const cv = document.createElement("canvas");
      cv.width = 260; cv.height = 210;
      drawFoodIcon(cv,item.id);
      cv.style.width = spot.w + "px";
      cv.style.height = "auto";
      btn.appendChild(cv);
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
  preloadFood();
  bind();
  refreshChrome();
})();
