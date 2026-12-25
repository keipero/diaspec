{
const $ = id => document.getElementById(id), DPR = () => Math.min(window.devicePixelRatio || 1, 2);

/* ---- the sky: the light of each component, drawn from the data of the fit ---- */
const COL = { OH_AX: [255, 157, 66], N2p_FNS: [135, 144, 255], N2_SPS: [53, 224, 180] }, L0 = 302, L1 = 403;
const blur = (a, s) => {
  const r = Math.ceil(3 * s), k = [], n = a.length, o = new Float32Array(n); let t = 0;
  for (let i = -r; i <= r; i++) { const v = Math.exp(-i * i / 2 / s / s); k.push(v); t += v; }
  for (let i = 0; i < n; i++) { let v = 0; for (let j = -r; j <= r; j++) { const q = i + j; if (q >= 0 && q < n) v += a[q] * k[j + r]; } o[i] = v / t; }
  return o;
};
const noise = n => { let s = 7; return Float32Array.from({ length: n }, () => { s = s * 16807 % 2147483647; const u = s / 2147483647; s = s * 16807 % 2147483647; return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * s / 2147483647); }); };
const column = (a, W) => {                         /* highest value in each column of the picture */
  const o = new Float32Array(W), nm = (L1 - L0) / W;
  for (let i = 0; i < W; i++) {
    const p = (L0 + i * nm - FIT.x0) / FIT.dx, q = p + nm / FIT.dx, m = Math.floor(p);
    for (let j = Math.max(0, m); j <= Math.min(a.length - 1, Math.max(m, Math.floor(q))); j++) o[i] = Math.max(o[i], a[j]);
  }
  return o;
};
function sky() {
  const c = $("sky"), box = c.getBoundingClientRect(), plot = $("plot").getBoundingClientRect(), d = DPR();
  const W = Math.round(box.width), H = Math.round(box.height), narrow = getComputedStyle($("plot")).display === "grid";
  const top = plot.top - box.top, base = narrow ? top + 216 : top + plot.height - 46, amp = narrow ? 170 : (plot.height - 46) * .82;
  c.width = W * d; c.height = H * d;
  const g = c.getContext("2d"), w = Math.ceil(W / 2), h = Math.ceil(H / 2), im = new Float32Array(w * h * 3), mm = Math.max(w, 360) / 216, reach = Math.max(base * .24, 60) / 2, rnd = noise(w * 9);
  let turn = 0;
  for (const key in COL) {
    const I = column(FIT.c[key], w).map(v => Math.pow(v, .6));
    for (const [s, a, len] of [[.5, .5, .8], [2.2, .75, 1], [7, .95, 1.25]]) {
      const q = blur(I, s * mm), m = Math.max(...q), f = blur(rnd.slice(turn * w, ++turn * w), 1.2 * mm), k = .8 * Math.sqrt(1.2 * mm);
      for (let x = 0; x < w; x++) {
        const v = 1.9 * a * q[x] * Math.min(1.8, Math.max(.3, 1 + k * f[x])); if (v < .003) continue;
        const l = reach * len * (.35 + .9 * q[x] / m);
        for (let y = 0; y < h; y++) {
          const u = base / 2 - y, e = v * (u >= 0 ? Math.exp(-u / l) : .55 * Math.exp(u / (7 * mm))), p = (y * w + x) * 3;
          im[p] += e * COL[key][0]; im[p + 1] += e * COL[key][1]; im[p + 2] += e * COL[key][2];
        }
      }
    }
  }
  const t = document.createElement("canvas"); t.width = w; t.height = h;
  const tg = t.getContext("2d"), px = tg.createImageData(w, h), A = [3, 7, 18], B = [5, 26, 31];
  for (let y = 0, i = 0, o = 0; y < h; y++) for (let x = 0; x < w; x++, o++) {
    const n = Math.random() * 2 - 1;
    for (let j = 0; j < 3; j++) px.data[o * 4 + j] = 255 * (1 - Math.exp(-(A[j] + (B[j] - A[j]) * y / h + im[i++]) / 255 * 1.15)) + n;
    px.data[o * 4 + 3] = 255;
  }
  tg.putImageData(px, 0, 0); g.imageSmoothingQuality = "high"; g.drawImage(t, 0, 0, W * d, H * d); g.scale(d, d);
  const X = nm => (nm - L0) / (L1 - L0) * W, N = FIT.y.length, path = (a, close) => { g.beginPath(); if (close) g.moveTo(X(FIT.x0), base); for (let i = 0; i < N; i++) { const x = X(FIT.x0 + i * FIT.dx), y = base - a[i] * amp; i || close ? g.lineTo(x, y) : g.moveTo(x, y); } if (close) { g.lineTo(X(FIT.x0 + (N - 1) * FIT.dx), base); g.closePath(); } };
  for (const key in COL) { path(FIT.c[key], true); g.fillStyle = `rgba(${COL[key]},.85)`; g.fill(); }
  path(FIT.y); g.strokeStyle = "rgba(255,255,255,.85)"; g.lineWidth = narrow ? .8 : 1.1; g.lineJoin = "round"; g.stroke();
  g.strokeStyle = g.fillStyle = "#c9dad5"; g.lineWidth = 1; g.beginPath(); g.moveTo(0, base); g.lineTo(W, base);
  g.font = '13px "Noto Sans JP","Yu Gothic",sans-serif'; g.textAlign = "center";
  for (let v = 310; v <= 400; v += W < 700 ? 20 : 10) { g.moveTo(X(v), base); g.lineTo(X(v), base + 6); g.fillText(v === 310 ? "310 nm" : v, v === 310 ? Math.max(X(v), 26) : X(v), base + 24); }
  g.stroke();
}

/* ---- OH A-X: the strength of a line at temperature T is A exp(-E/T) ---- */
const BR = { R: "#5c62e6", Q: "#0f8a70", P: "#d06a10" }, X0 = 305.95, X1 = 311.6;
function oh() {
  const T = +$("T").value, fw = .01 * Math.pow(30, $("w").value / 100), s = fw / 2.354820045;
  $("To").textContent = T + " K"; $("wo").textContent = fw.toFixed(3) + " nm";
  const c = $("oh"), W = c.clientWidth, H = c.clientHeight, d = DPR(); c.width = W * d; c.height = H * d;
  const g = c.getContext("2d"); g.scale(d, d);
  const n = Math.max(1600, Math.round(W * 2)), y = new Float64Array(n), nm = (X1 - X0) / (n - 1), I = OH.map(l => l[1] * Math.exp(-l[2] / T)), top = Math.max(...I);
  OH.forEach((l, k) => { const m = (l[0] - X0) / nm, r = Math.ceil(5 * s / nm); for (let i = Math.max(0, Math.floor(m - r)); i <= Math.min(n - 1, m + r); i++) { const u = (X0 + i * nm - l[0]) / s; y[i] += I[k] * Math.exp(-u * u / 2); } });
  const m = Math.max(...y), X = v => 46 + (v - X0) / (X1 - X0) * (W - 50), rows = 34, axis = H - 28, base = axis - 3 * rows - 12;
  g.beginPath(); g.moveTo(X(X0), base); for (let i = 0; i < n; i++) g.lineTo(X(X0 + i * nm), base - y[i] / m * (base - 10)); g.lineTo(X(X1), base); g.closePath();
  g.fillStyle = "rgba(15,127,104,.16)"; g.fill(); g.strokeStyle = "#0b2a30"; g.lineWidth = 1.3; g.lineJoin = "round"; g.stroke();
  g.font = '700 14px "Noto Sans JP","Yu Gothic",sans-serif';
  ["R", "Q", "P"].forEach((b, r) => {
    const y0 = base + 12 + (r + 1) * rows - 4; g.strokeStyle = BR[b]; g.lineWidth = 1.4; g.beginPath();
    OH.forEach((l, k) => { if (l[3] === b && l[0] > X0 && l[0] < X1) { g.moveTo(X(l[0]), y0); g.lineTo(X(l[0]), y0 - 2 - 24 * Math.sqrt(I[k] / top)); } }); g.stroke();
    g.globalAlpha = .4; g.lineWidth = 1; g.beginPath(); g.moveTo(4, y0); g.lineTo(X(X1), y0); g.stroke(); g.globalAlpha = 1;
    g.fillStyle = BR[b]; g.textAlign = "left"; g.fillText(b + " 枝", 4, y0 - 7);
  });
  g.fillStyle = "#4a5d57"; g.font = '13px "Noto Sans JP","Yu Gothic",sans-serif'; g.strokeStyle = "#4a5d57"; g.lineWidth = 1; g.beginPath(); g.textAlign = "center";
  for (let v = 306; v <= 311; v++) { g.moveTo(X(v), axis); g.lineTo(X(v), axis + 6); g.fillText(v === 311 ? "311 nm" : v, Math.max(16, X(v)), axis + 22); }
  g.stroke();
}

/* ---- emission systems ---- */
const MOL = [
  ["窒素・空気の放電", [["N2", "第二正帯、第一正帯"], ["N2+", "第一負帯、Meinel"], ["NO", "γ、β"], ["NH", "A–X"], ["O2", "Schumann–Runge"], ["O2+", "第一負帯"]]],
  ["水や水素を含むプラズマ", [["OH", "A–X"], ["H2", "Fulcher-α（Q 枝）"]]],
  ["炭素を含むプラズマ", [["C2", "Swan、Phillips、Mulliken、Deslandres–d'Azambuja"], ["CH", "A–X、B–X、C–X"], ["CN", "violet、red"], ["CO", "Ångström、第三正帯、第四正帯"], ["CO+", "comet-tail、第一負帯"], ["CF", "A–X、B–X"]]],
  ["ケイ素・金属などの化合物", [["SiF", "A–X"], ["SiCl", "B–X、B′–X"], ["SiN", "B–X"], ["SiO", "A–X"], ["SiH", "A–X"], ["AlO", "B–X"], ["AlCl", "A–X"], ["MgO", "B–X"], ["BH", "A–X"], ["BCl", "A–X"], ["PN", "A–X"]]],
  ["原子・イオン（NIST の線）", "H He C N O Ne Na Ar Fe Cu Kr Xe W Hg C+ N+ O+ Ar+".split(" ")]];
const f = s => s.replace(/(\d)/g, "<sub>$1</sub>").replace("+", "<sup>+</sup>");
$("mol").innerHTML = MOL.map(([h, a]) => `<div class="grp"><h3>${h}</h3>${typeof a[0] === "string" ? `<ul class="atoms">${a.map(q => `<li><b><a href="references.html#el-${q.replace("+", "")}">${f(q)}</a></b></li>`).join("")}</ul>` : `<ul>${a.map(([q, t]) => `<li><b><a href="references.html#${q.replace("+", "p")}">${f(q)}</a></b><span>${t}</span></li>`).join("")}</ul>`}</div>`).join("");

$("T").oninput = $("w").oninput = oh;
let last = "", wait = 0;
const all = () => { const k = $("top").clientWidth + "x" + $("top").clientHeight; if (k !== last) { last = k; sky(); } oh(); };
new ResizeObserver(() => { clearTimeout(wait); wait = setTimeout(all, 60); }).observe($("top"));
all(); document.fonts.ready.then(() => { last = ""; all(); });
}
