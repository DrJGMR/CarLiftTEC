// Placa/Viga — Equilibrio en p5.js
// Up (+), Down (−). ΣF = 0, ΣM(x_ref) = 0. "Resolver reacciones" calcula Fa y Fb.

let ui = {
  fa: null, wf: null, wp: null, wr: null, fb: null,
  xfa: null, xwf: null, xwp: null, xwr: null, xfb: null,
  L: null, xref: null,
  solveBtn: null, resetBtn: null,
  warn: ""
};

let marginL = 80;
let marginR = 40;
let yBeam;

function setup() {
  const c = createCanvas(1000, 1000);
  c.parent('wrap');
  yBeam = height * 0.56;

  // Entradas numéricas
  ui.fa  = addInput("Fa (N, + arriba)", "0.0",           20,  20, 160);
  ui.wf  = addInput("Wf (N, - abajo)",  "-4672.0125",    20,  70, 160);
  ui.wp  = addInput("Wp (N, - abajo)",  "-1128.15",      20, 120, 160);
  ui.wr  = addInput("Wr (N, - abajo)",  "-1557.3375",    20, 170, 160);
  ui.fb  = addInput("Fb (N, + arriba)", "0.0",           20, 220, 160);

  ui.xfa = addInput("x_Fa (m)", "0.00",                   200,  20, 110);
  ui.xwf = addInput("x_Wf (m)", "0.75",                   200,  70, 110);
  ui.xwp = addInput("x_Wp (m)", "1.55",                   200, 120, 110);
  ui.xwr = addInput("x_Wr (m)", "2.95",                   200, 170, 110);
  ui.xfb = addInput("x_Fb (m)", "3.75",                   200, 220, 110);

  ui.L    = addInput("Longitud L (m)",            "3.75", 330,  20, 120);
  ui.xref = addInput("x_ref p/ momentos (m)",     "0.00", 330,  70, 180);

  // Botones
  ui.solveBtn = addButton("Resolver reacciones (Fa, Fb)", 20, 260, 290, () => onSolve());
  ui.resetBtn = addButton("Reset",                        320, 260,  90, () => onReset());

  document.title = "Placa/Viga — ΣF=0, ΣM=0 (p5.js)";
  textFont('Arial');
}

function draw() {
  background(250);
  drawTitle();
  drawBeam();
  drawForcesAndResults();
  drawLegend();
}

// ---------- UI helpers ----------
function addInput(label, def, x, y, w) {
  const lbl = createDiv(label);
  lbl.addClass('lbl'); lbl.position(x, y - 16); lbl.parent('wrap');

  const inp = createInput(def);
  inp.addClass('box'); inp.position(x, y); inp.size(w, 26); inp.parent('wrap');
  inp.elt.addEventListener('input', () => { ui.warn = ""; });
  return inp;
}

function addButton(text, x, y, w, onClick) {
  const btn = createButton(text);
  btn.addClass('btn'); btn.position(x, y); btn.size(w, 34); btn.parent('wrap');
  btn.mousePressed(onClick);
  return btn;
}

// ---------- Num utils ----------
function val(inp) {
  const raw = (inp?.value() ?? "0").trim();
  // Asegura punto decimal, sin comas
  const normalized = raw.replace(/,/g, '');
  const n = parseFloat(normalized);
  return Number.isFinite(n) ? n : 0;
}

function valsX() {
  return [val(ui.xfa), val(ui.xwf), val(ui.xwp), val(ui.xwr), val(ui.xfb), val(ui.xref)];
}

function xToPx(x) {
  const L = Math.max(val(ui.L), 0.01);
  const xmax = Math.max(L, getMaxX(), val(ui.xref));
  const w = width - marginL - marginR;
  return marginL + map(x, 0, xmax, 0, w);
}

function getMaxX() {
  const xs = valsX();
  return xs.reduce((m, v) => Math.max(m, v), 0);
}

// ---------- Drawing ----------
function drawTitle() {
  fill(20); textSize(16);
  text("Placa/Viga: edita magnitudes (N) y posiciones (m). Arriba=+, Abajo=−", 20, height - 185);
  textSize(14); fill(60);
  text("Objetivo: ΣF = 0 y ΣM(x_ref) = 0", 20, height - 165);

  if (ui.warn) {
    fill(200, 40, 40); textSize(13);
    text("⚠ " + ui.warn, 20, height - 145);
  }
}

function drawBeam() {
  stroke(80); strokeWeight(6);
  const x0 = xToPx(0);
  const xL = xToPx(Math.max(val(ui.L), getMaxX(), val(ui.xref)));
  line(x0, yBeam, xL, yBeam);

  // Tics 0.25 m
  strokeWeight(1.5); stroke(140);
  const Lvis = Math.max(val(ui.L), getMaxX(), val(ui.xref));
  for (let x = 0; x <= Lvis + 1e-4; x += 0.25) {
    const px = xToPx(x);
    line(px, yBeam - 8, px, yBeam + 8);
  }

  // Etiquetas 0.5 m
  fill(50); noStroke(); textAlign(CENTER, TOP);
  for (let x = 0; x <= Lvis + 1e-4; x += 0.5) {
    const px = xToPx(x);
    text(nf(x, 1, 2) + " m", px, yBeam + 12);
  }
  textAlign(LEFT, BASELINE);

  // x_ref
  const xr = val(ui.xref);
  stroke(30, 120, 255); strokeWeight(2);
  const pxr = xToPx(xr);
  line(pxr, yBeam - 50, pxr, yBeam + 50);
  noStroke(); fill(30, 120, 255); textAlign(CENTER, BOTTOM);
  text("x_ref", pxr, yBeam - 55);
  textAlign(LEFT, BASELINE);
}

function drawArrow(x_m, F, label) {
  const px = xToPx(x_m);

  // Escala según magnitud mayor
  const maxMag = Math.max(
    10.0,
    Math.abs(val(ui.fa)), Math.abs(val(ui.fb)),
    Math.abs(val(ui.wf)), Math.abs(val(ui.wp)), Math.abs(val(ui.wr))
  );
  const scale = 140.0 / maxMag; // px por N
  const len = constrain(Math.abs(F) * scale, 10, 160);

  stroke(0); strokeWeight(2); fill(0);
  if (F >= 0) {
    line(px, yBeam, px, yBeam - len);
    push();
    translate(px, yBeam - len);
    triangle(-6, 0, 6, 0, 0, -12);
    pop();
    fill(20); textAlign(CENTER, BOTTOM);
    text(label + " = " + nf(F, 1, 3) + " N", px, yBeam - len - 20);
  } else {
    line(px, yBeam, px, yBeam + len);
    push();
    translate(px, yBeam + len);
    triangle(-6, 0, 6, 0, 0, 12);
    pop();
    fill(20); textAlign(CENTER, TOP);
    text(label + " = " + nf(F, 1, 3) + " N", px, yBeam + len + 20);
  }
  textAlign(LEFT, BASELINE);
}

function drawForcesAndResults() {
  const Fa = val(ui.fa);
  const Wf = val(ui.wf);
  const Wp = val(ui.wp);
  const Wr = val(ui.wr);
  const Fb = val(ui.fb);

  const xFa = val(ui.xfa);
  const xWf = val(ui.xwf);
  const xWp = val(ui.xwp);
  const xWr = val(ui.xwr);
  const xFb = val(ui.xfb);

  const xref = val(ui.xref);

  // Fuerzas
  drawArrow(xFa, Fa, "Fa");
  drawArrow(xWf, Wf, "Wf");
  drawArrow(xWp, Wp, "Wp");
  drawArrow(xWr, Wr, "Wr");
  drawArrow(xFb, Fb, "Fb");

  // Equilibrio
  const sumF = Fa + Fb + Wf + Wp + Wr;
  const sumM = Fa*(xFa - xref) + Fb*(xFb - xref) +
               Wf*(xWf - xref) + Wp*(xWp - xref) + Wr*(xWr - xref);

  // Resultados
  const y0 = height - 125;
  textSize(15); fill(0);
  text("Equilibrio (en vivo):", 20, y0);
  textSize(14);

  fill(Math.abs(sumF) < 1e-4 ? color(0,140,0) : color(180,30,30));
  text("ΣF = " + nf(sumF, 1, 6) + " N", 40, y0 + 24);

  fill(Math.abs(sumM) < 1e-4 ? color(0,140,0) : color(180,30,30));
  text("ΣM(x_ref) = " + nf(sumM, 1, 6) + " N·m", 40, y0 + 46);

  fill(60); textSize(13);
  text("Tip: Cargas hacia abajo como valores negativos. Ajusta x_ref para el cálculo de momentos.", 20, y0 + 72);
}

function drawLegend() {
  fill(40); textSize(13);
  text("Notas:", 20, height - 30);
  fill(70);
  text("• Arriba = +, Abajo = −.  • Posiciones en m.  • Las flechas se escalan automáticamente.", 20, height - 12);
}

// ---------- Lógica ----------
function onSolve() {
  const Wf = val(ui.wf);
  const Wp = val(ui.wp);
  const Wr = val(ui.wr);

  const xFa = val(ui.xfa);
  const xWf = val(ui.xwf);
  const xWp = val(ui.xwp);
  const xWr = val(ui.xwr);
  const xFb = val(ui.xfb);
  const xref = val(ui.xref);

  const A = (xFa - xref);
  const B = (xFb - xref);
  const S  = Wf*(xWf - xref) + Wp*(xWp - xref) + Wr*(xWr - xref);
  const SW = (Wf + Wp + Wr);

  if (Math.abs(B - A) < 1e-9) {
    ui.warn = "x_Fa y x_Fb demasiado cercanos. Mueve alguna posición.";
    return;
  }

  const Fb = (A*SW - S) / (B - A);
  const Fa = -(Fb + SW);

  // nf sin comas para no romper parseFloat al reusar
  ui.fa.value(nf(Fa, 1, 6));
  ui.fb.value(nf(Fb, 1, 6));
  ui.warn = "";
}

function onReset() {
  ui.fa.value("0.0");
  ui.wf.value("-4672.0125");
  ui.wp.value("-1128.15");
  ui.wr.value("-1557.3375");
  ui.fb.value("0.0");

  ui.xfa.value("0.00");
  ui.xwf.value("0.75");
  ui.xwp.value("1.55");
  ui.xwr.value("2.95");
  ui.xfb.value("3.75");

  ui.L.value("3.75");
  ui.xref.value("0.00");
  ui.warn = "";
}
