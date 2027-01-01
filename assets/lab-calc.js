/* Calculations for the lab data tools. No page code here, so the functions can be tested on their own.
   Units: g, cm³, mm, kPa, kN/m³, N, minutes, °C unless noted. */
(root => {
  const G = 9.80665, log10 = Math.log10, rad = Math.PI / 180, ok = Number.isFinite, sum = a => a.reduce((s, v) => s + v, 0), mean = a => sum(a) / a.length;
  /* straight line y = a + b x by least squares */
  const line = p => { const x = mean(p.map(q => q[0])), y = mean(p.map(q => q[1])), sxx = sum(p.map(q => (q[0] - x) ** 2)), sxy = sum(p.map(q => (q[0] - x) * (q[1] - y))), syy = sum(p.map(q => (q[1] - y) ** 2)), b = sxy / sxx; return { a: y - b * x, b, r2: syy ? sxy * sxy / sxx / syy : 1 }; };
  const solve = (A, b) => { const n = b.length, M = A.map((r, i) => [...r, b[i]]); for (let i = 0; i < n; i++) { let k = i; for (let j = i + 1; j < n; j++) if (Math.abs(M[j][i]) > Math.abs(M[k][i])) k = j; [M[i], M[k]] = [M[k], M[i]]; for (let j = i + 1; j < n; j++) { const f = M[j][i] / M[i][i]; for (let c = i; c <= n; c++) M[j][c] -= f * M[i][c]; } } const x = Array(n); for (let i = n - 1; i >= 0; i--) x[i] = (M[i][n] - sum(x.slice(i + 1).map((v, j) => v * M[i][i + 1 + j]))) / M[i][i]; return x; };
  /* polynomial of degree d by least squares, about the mean for accuracy */
  const poly = (p, d) => { const m = mean(p.map(q => q[0])), k = Math.max(...p.map(q => Math.abs(q[0] - m))) || 1, X = p.map(q => Array.from({ length: d + 1 }, (_, i) => ((q[0] - m) / k) ** i)), A = Array.from({ length: d + 1 }, (_, i) => Array.from({ length: d + 1 }, (_, j) => sum(X.map(r => r[i] * r[j])))), c = solve(A, Array.from({ length: d + 1 }, (_, i) => sum(X.map((r, t) => r[i] * p[t][1])))); return x => sum(c.map((v, i) => v * ((x - m) / k) ** i)); };
  /* natural cubic spline */
  const spline = p => { const n = p.length; if (n < 3) { const l = line(p); return x => l.a + l.b * x; } const x = p.map(q => q[0]), y = p.map(q => q[1]), h = x.slice(1).map((v, i) => v - x[i]), M = Array(n).fill(0), A = [], b = []; for (let i = 1; i < n - 1; i++) { const r = Array(n - 2).fill(0); if (i > 1) r[i - 2] = h[i - 1]; r[i - 1] = 2 * (h[i - 1] + h[i]); if (i < n - 2) r[i] = h[i]; A.push(r); b.push(6 * ((y[i + 1] - y[i]) / h[i] - (y[i] - y[i - 1]) / h[i - 1])); } solve(A, b).forEach((v, i) => M[i + 1] = v); return t => { let i = 0; while (i < n - 2 && t > x[i + 1]) i++; const a = x[i + 1] - t, c = t - x[i]; return (M[i] * a ** 3 + M[i + 1] * c ** 3) / (6 * h[i]) + (y[i] / h[i] - M[i] * h[i] / 6) * a + (y[i + 1] / h[i] - M[i + 1] * h[i] / 6) * c; }; };
  /* smooth curve through every point that never overshoots (Fritsch and Carlson), returned as 40 steps per interval */
  const smooth = p => { const n = p.length; if (n < 3) return p; const h = [], s = [], m = []; for (let i = 0; i < n - 1; i++) { h.push(p[i + 1][0] - p[i][0]); s.push((p[i + 1][1] - p[i][1]) / h[i]); } m.push(s[0]); for (let i = 1; i < n - 1; i++) m.push(s[i - 1] * s[i] <= 0 ? 0 : 3 * (h[i - 1] + h[i]) / ((2 * h[i] + h[i - 1]) / s[i - 1] + (h[i] + 2 * h[i - 1]) / s[i])); m.push(s[n - 2]); const o = []; for (let i = 0; i < n - 1; i++) for (let j = 0; j < 40; j++) { const u = j / 40, a = u * u; o.push([p[i][0] + u * h[i], (1 + 2 * u) * (1 - u) ** 2 * p[i][1] + u * (1 - u) ** 2 * h[i] * m[i] + a * (3 - 2 * u) * p[i + 1][1] + a * (u - 1) * h[i] * m[i + 1]]); } o.push(p[n - 1]); return o; };
  const interp = (p, x) => { for (let i = 1; i < p.length; i++) if (x >= p[i - 1][0] && x <= p[i][0]) return p[i - 1][1] + (p[i][1] - p[i - 1][1]) * (x - p[i - 1][0]) / (p[i][0] - p[i - 1][0] || 1); return NaN; };

  /* ----- water ----- */
  const rhoW = T => 1.00034038 - 7.77e-6 * T - 4.95e-6 * T * T;                                 // g/cm³, equation in ASTM D854
  const muW = T => .02414 * 10 ** (247.8 / (T + 133.15));                                       // mPa·s
  const waterContent = (can, wet, dry) => (wet - dry) / (dry - can) * 100;

  /* ----- specific gravity, water pycnometer ----- */
  const gs = ({ ms, mpw, mpws, T }) => { const vol = mpw + ms - mpws, at = ms / vol, k = rhoW(T) / .9982063; return { disp: vol, at, k, g20: at * k }; };                         // K as printed on the SIUE data sheet

  /* ----- grain size ----- */
  const SIEVES = { '3 in': 75, '2 in': 50, '1-1/2 in': 37.5, '1 in': 25, '3/4 in': 19, '1/2 in': 12.5, '3/8 in': 9.5, 'No. 4': 4.75, 'No. 8': 2.36, 'No. 10': 2, 'No. 16': 1.18, 'No. 20': .85, 'No. 30': .6, 'No. 40': .425, 'No. 50': .3, 'No. 60': .25, 'No. 70': .212, 'No. 80': .18, 'No. 100': .15, 'No. 120': .125, 'No. 140': .106, 'No. 170': .09, 'No. 200': .075, 'No. 230': .063, 'No. 270': .053, 'No. 325': .045 };
  const sieveSize = t => { const s = String(t ?? '').trim().toLowerCase(); if (!s) return NaN; if (/^pan/.test(s)) return 0; let m = s.match(/^(?:no\.?|#|n°|num\.?|number)\s*(\d+)/); if (m) return SIEVES['No. ' + m[1]] ?? NaN; m = s.match(/^([\d\s/.-]+?)\s*(?:in\.?|inch(?:es)?|"|”|″)$/); if (m) { const k = m[1].trim().replace(/\s+/g, '-'), v = SIEVES[k + ' in']; if (v) return v; const q = k.split('-').map(u => u.includes('/') ? u.split('/')[0] / u.split('/')[1] : +u); return sum(q) * 25.4; } m = s.match(/^([\d.]+)\s*(µm|μm|um|microns?)$/); if (m) return m[1] / 1000; m = s.match(/^([\d.]+)\s*(mm)?$/); return m ? +m[1] : NaN; };
  /* rows: {d, m} with d = 0 for the pan. Returns percent passing, coarse to fine */
  const sieve = (rows, total) => { const r = rows.filter(q => ok(q.d) && ok(q.m)).sort((a, b) => b.d - a.d), caught = sum(r.map(q => q.m)), M = total > 0 ? total : caught; let c = 0; const pts = r.map(q => { c += q.m; return { d: q.d, m: q.m, ret: q.m / M * 100, cum: c / M * 100, pass: 100 - c / M * 100 }; }); return { pts: pts.filter(q => q.d > 0), all: pts, caught, total: M, loss: (M - caught) / M * 100, pan: r.some(q => q.d === 0) }; };
  /* one hydrometer reading. type '152H' (g/L) or '151H' (specific gravity). ctrl = reading in the control cylinder, men = meniscus correction */
  const hydro = ({ t, R, T, type, ctrl, men, Gs, Ms, V = 1000 }) => {
    const is152 = type !== '151H', L = is152 ? 16.3 - .164 * (R + men) : 16.3 - 264.5 * (R + men - 1), K = Math.sqrt(18 * muW(T) * 1e-3 / (G * 1000 * (Gs * rhoW(20) - rhoW(T)) * 1) / 60 * 1e6 / 100), D = K * Math.sqrt(L / t);
    const a = Gs * 1.65 / ((Gs - 1) * 2.65), P = is152 ? (R - ctrl) * a / Ms * 100 * V / 1000 : V * 100 / Ms * Gs / (Gs - 1) * (R - ctrl); return { L, K, D, a, P };
  };
  /* size at p percent passing: straight lines on the semi-log plot. curve: [{d, pass}] coarse to fine */
  const dAt = (c, p) => { for (let i = 1; i < c.length; i++) { const u = c[i - 1], v = c[i]; if (u.pass >= p && v.pass <= p && u.pass !== v.pass) return 10 ** (log10(v.d) + (p - v.pass) / (u.pass - v.pass) * (log10(u.d) - log10(v.d))); } return NaN; };
  const passAt = (c, d) => { if (!c.length) return NaN; if (d >= c[0].d) return c[0].pass > 99.95 || d === c[0].d ? c[0].pass : NaN; for (let i = 1; i < c.length; i++) if (d <= c[i - 1].d && d >= c[i].d) return c[i].pass + (c[i - 1].pass - c[i].pass) * (log10(d) - log10(c[i].d)) / (log10(c[i - 1].d) - log10(c[i].d)); return NaN; };
  const grading = c => { const D10 = dAt(c, 10), D30 = dAt(c, 30), D50 = dAt(c, 50), D60 = dAt(c, 60); return { D10, D30, D50, D60, Cu: D60 / D10, Cc: D30 * D30 / (D10 * D60) }; };

  /* ----- plasticity and classification ----- */
  const aLine = LL => .73 * (LL - 20), uLine = LL => .9 * (LL - 8);
  const flow = p => { const l = line(p.map(q => [log10(q.N), q.w])); return { ...l, LL: l.a + l.b * log10(25) }; };
  const finesSymbol = ({ LL, PI, np, organic }) => { if (np) return 'ML'; const A = PI >= aLine(LL); if (LL < 50) return organic ? 'OL' : A && PI > 7 ? 'CL' : A && PI >= 4 ? 'CL-ML' : 'ML'; return organic ? 'OH' : A ? 'CH' : 'MH'; };
  /* grav, sand, fines in percent of the whole sample */
  const uscs = q => {
    const { grav, sand, fines, Cu, Cc } = q, NM = { CL: 'lean clay', ML: 'silt', 'CL-ML': 'silty clay', CH: 'fat clay', MH: 'elastic silt', OL: 'organic soil', OH: 'organic soil' }, cap = s => s[0].toUpperCase() + s.slice(1), pl = q.np || ok(q.LL) && ok(q.PI), f = pl ? finesSymbol(q) : null;
    if (fines >= 50) { if (!f) return { need: 'liquid and plastic limits' }; const plus = 100 - fines; let n = NM[f]; if (plus >= 30) n = sand >= grav ? 'sandy ' + n + (grav >= 15 ? ' with gravel' : '') : 'gravelly ' + n + (sand >= 15 ? ' with sand' : ''); else if (plus >= 15) n += sand >= grav ? ' with sand' : ' with gravel'; return { sym: f, name: cap(n) }; }
    const gr = grav > sand, X = gr ? 'G' : 'S', base = gr ? 'gravel' : 'sand', other = gr ? (sand >= 15 ? 'sand' : '') : grav >= 15 ? 'gravel' : '';
    if (fines <= 12) { if (!ok(Cu) || !ok(Cc)) return { need: 'D10, D30 and D60, so the curve must reach 10% passing' }; const well = Cu >= (gr ? 4 : 6) && Cc >= 1 && Cc <= 3, s = X + (well ? 'W' : 'P'), n = (well ? 'well-graded ' : 'poorly graded ') + base; if (fines < 5) return { sym: s, name: cap(n + (other ? ' with ' + other : '')) }; if (!f) return { need: 'liquid and plastic limits' }; const clay = !/^M|^O/.test(f), w = f === 'CL-ML' ? 'silty clay' : f[0] === 'O' ? 'organic fines' : clay ? 'clay' : 'silt'; return { sym: s + '-' + X + (clay ? 'C' : 'M'), name: cap(n + ' with ' + w + (other ? ' and ' + other : '')) }; }
    if (!f) return { need: 'liquid and plastic limits' }; const [sy, nm] = f === 'CL-ML' ? [`${X}C-${X}M`, 'silty, clayey '] : /^C/.test(f) ? [X + 'C', 'clayey '] : [X + 'M', 'silty ']; return { sym: sy, name: cap(nm + base + (other ? ' with ' + other : '')) };
  };
  const aashto = ({ p10, p40, p200, LL, PI, np }) => {
    if (np) { PI = 0; LL = ok(LL) ? LL : 0; } if (!ok(p200)) return { need: 'percent passing No. 200' }; let g;
    if (p200 <= 35) { if (!ok(p40) || !ok(p10)) return { need: 'percent passing No. 10 and No. 40' }; if (np && p40 >= 51 && p200 <= 10) g = 'A-3'; else { if (!ok(PI)) return { need: 'liquid and plastic limits' }; g = p10 <= 50 && p40 <= 30 && p200 <= 15 && PI <= 6 ? 'A-1-a' : p40 <= 50 && p200 <= 25 && PI <= 6 ? 'A-1-b' : PI <= 10 ? (LL <= 40 ? 'A-2-4' : 'A-2-5') : LL <= 40 ? 'A-2-6' : 'A-2-7'; } }
    else { if (!ok(PI)) return { need: 'liquid and plastic limits' }; g = PI <= 10 ? (LL <= 40 ? 'A-4' : 'A-5') : LL <= 40 ? 'A-6' : PI <= LL - 30 ? 'A-7-5' : 'A-7-6'; }
    const b = .01 * (p200 - 15) * (PI - 10), full = (p200 - 35) * (.2 + .005 * (LL - 40)) + b, GI = /^A-(1|3|2-4|2-5)/.test(g) ? 0 : Math.max(0, Math.round(/^A-2/.test(g) ? b : full)); return { sym: g, GI };
  };

  /* ----- compaction ----- */
  const zav = (w, Gs, S = 100, gw = G * rhoW(20)) => Gs * gw / (1 + w * Gs / S);                       // w and S in percent
  const compact = (pts, deg) => { const p = [...pts].sort((a, b) => a[0] - b[0]), f = poly(p, Math.min(deg, p.length - 1)), a = p[0][0], b = p[p.length - 1][0]; let best = [a, f(a)]; for (let i = 0; i <= 2000; i++) { const x = a + (b - a) * i / 2000, y = f(x); if (y > best[1]) best = [x, y]; } return { f, w: best[0], g: best[1], edge: best[0] - a < 1e-9 || b - best[0] < 1e-9 }; };

  /* correction for oversize particles, ASTM D4718: Pc percent oversize, Gm its bulk specific gravity, wc its water content */
  const oversize = ({ g, w, Pc, Gm, wc }) => ({ g: 100 * g * Gm * G / (g * Pc + Gm * G * (100 - Pc)), w: (w * (100 - Pc) + wc * Pc) / 100 });

  /* ----- permeability, cm/s ----- */
  const kConst = ({ V, L, A, h, t }) => V * L / (A * h * t), kFall = ({ a, L, A, t, h1, h2 }) => a * L / (A * t) * Math.log(h1 / h2), kT = (k, T) => k * muW(T) / muW(20);

  /* ----- one-dimensional consolidation ----- */
  const solids = ({ md, D, Gs }) => md / (Math.PI * D * D / 400 * Gs * rhoW(20)) * 10;                 // height of solids, mm; D in mm
  /* load: [[stress, e]...] increasing. Casagrande construction on the plot of e against log stress */
  const casagrande = (load, at) => {
    const p = load.map(q => [log10(q[0]), q[1]]), f = spline(p), a = p[0][0], b = p[p.length - 1][0], es = p.map(q => q[1]), ey = Math.max(...es) - Math.min(...es), sx = 1.5 / (b - a), sy = 1 / ey, h = (b - a) / 400;
    let k = 0; p.slice(1).forEach((q, i) => { const s = (p[i][1] - q[1]) / (q[0] - p[i][0]); if (s > k) k = s; }); let i = p.length - 1; p.slice(1).forEach((q, j) => { if ((p[j][1] - q[1]) / (q[0] - p[j][0]) === k) i = j + 1; }); const V = p[i], virgin = x => V[1] - k * (x - V[0]);
    const d1 = x => (f(x + h) - f(x - h)) / (2 * h), F = poly(p, Math.min(4, p.length - 2)), c1 = x => (F(x + h) - F(x - h)) / (2 * h), c2 = x => (F(x + h) - 2 * F(x) + F(x - h)) / (h * h), curv = x => -c2(x) * sy / sx / sx / (1 + (c1(x) * sy / sx) ** 2) ** 1.5;   // smooth fit, only to find the sharpest bend
    let X = at, best = -1; if (!ok(at)) for (let x = a + .2 * (b - a); x < Math.min(V[0], b - .12 * (b - a)); x += h) if (curv(x) > best) { best = curv(x); X = x; }
    const y = f(X), t = Math.atan(d1(X) * sy / sx), m = Math.tan(t / 2) * sx / sy, xp = (V[1] + k * V[0] - y + m * X) / (m + k); return { f, Cc: k, i, X, y, tan: d1(X), bis: m, xp, sp: 10 ** xp, ep: virgin(xp), virgin };
  };
  const U = Tv => { if (Tv <= 0) return 0; let s = 0; for (let m = 0; m < 60; m++) { const M = Math.PI / 2 * (2 * m + 1); s += 2 / M / M * Math.exp(-M * M * Tv); } return 1 - s; };
  /* p: [[minutes, reading]...], reading increases with compression */
  const cvRoot = p => { const q = p.map(v => [Math.sqrt(v[0]), v[1]]), end = q[q.length - 1][1], d00 = q[0][1]; let d0 = d00, d90 = d00 + .9 * (end - d00), l = null, r = null; for (let it = 0; it < 12; it++) { const lim = d0 + .62 * (d90 - d0) / .9; let u = q.filter(v => v[0] > 0 && v[1] <= lim); if (u.length < 3) u = q.filter(v => v[0] > 0).slice(0, 3); l = line(u); if (!(l.b > 0)) return null; const s = l.b / 1.15, w = smooth(q.filter(v => v[0] > 0)); r = null; for (let i = 1; i < w.length; i++) { const A = w[i - 1][1] - l.a - s * w[i - 1][0], B = w[i][1] - l.a - s * w[i][0]; if (A >= 0 && B < 0) { const k = A / (A - B); r = [w[i - 1][0] + k * (w[i][0] - w[i - 1][0]), w[i - 1][1] + k * (w[i][1] - w[i - 1][1])]; } } if (!r) return null; d0 = l.a; d90 = r[1]; } return { d0, slope: l.b, rt: r[0], t90: r[0] ** 2, d90, d100: d0 + (d90 - d0) / .9 }; };
  const cvLog = p => { const q = p.filter(v => v[0] > 0).map(v => [log10(v[0]), v[1]]); if (q.length < 6) return null; let st = 0, S = null; for (let i = 1; i < q.length - 1; i++) { const l = line(q.slice(i - 1, i + 2)); if (l.b > st) { st = l.b; S = l; } } const tail = line(q.slice(-3)); if (!S || tail.b > .3 * st) return null; const x = (S.a - tail.a) / (tail.b - S.b), d100 = S.a + S.b * x; let d0 = null, t1 = null; for (const v of q) { const d4 = interp(q, v[0] + log10(4)); if (ok(d4)) { d0 = 2 * v[1] - d4; t1 = 10 ** v[0]; break; } } if (d0 === null) return null; const d50 = (d0 + d100) / 2; let t50 = NaN; const f = smooth(q); for (let i = 1; i < f.length; i++) if (f[i - 1][1] <= d50 && f[i][1] >= d50) { t50 = 10 ** (f[i - 1][0] + (d50 - f[i - 1][1]) / (f[i][1] - f[i - 1][1] || 1) * (f[i][0] - f[i - 1][0])); break; } if (!ok(t50)) return null; return { d0, d50, d100, t50, t1, t100: 10 ** x, S, tail }; };

  /* ----- strength ----- */
  const ucs = (rows, L0, D0) => { const A0 = Math.PI * D0 * D0 / 4, pts = rows.map(r => { const e = r.dl / L0, A = A0 / (1 - e); return { e: e * 100, A, P: r.P, s: r.P / A * 1000 }; }), in15 = pts.filter(q => q.e <= 15); let q = in15.reduce((m, v) => v.s > m.s ? v : m, in15[0]), at15 = false; const c = pts.map(v => [v.e, v.s]).sort((a, b) => a[0] - b[0]), s15 = interp(c, 15); if (ok(s15) && s15 > q.s) { q = { e: 15, s: s15, A: A0 / .85, P: s15 * A0 / .85 / 1000 }; at15 = true; } let e50 = NaN; const h = q.s / 2; for (let i = 1; i < c.length; i++) if (c[i - 1][1] <= h && c[i][1] >= h) { e50 = c[i - 1][0] + (h - c[i - 1][1]) / (c[i][1] - c[i - 1][1]) * (c[i][0] - c[i - 1][0]); break; } return { A0, pts, qu: q.s, ef: q.e, peak: q, su: q.s / 2, at15, E50: h / (e50 / 100) / 1000 }; };
  const envelope = (p, zero) => { if (zero) { const b = sum(p.map(q => q[0] * q[1])) / sum(p.map(q => q[0] ** 2)); return { c: 0, phi: Math.atan(b) / rad, b }; } const l = line(p); return { c: l.a, phi: Math.atan(l.b) / rad, b: l.b, r2: l.r2 }; };
  /* circles: [[s3, s1]...] by least squares of the circle tops, t = a + s tan α */
  const circles = (p, zero) => { const q = p.map(([a, b]) => [(a + b) / 2, (b - a) / 2]); const l = zero ? { a: 0, b: sum(q.map(v => v[0] * v[1])) / sum(q.map(v => v[0] ** 2)) } : line(q), s = l.b; if (!(s > -1 && s < 1)) return null; const phi = Math.asin(s); return { c: l.a / Math.cos(phi), phi: phi / rad, a: l.a, b: l.b, r2: l.r2 }; };

  /* ----- concepts ----- */
  const phases = (k, v, gw = G) => { let { g, gd, w, Gs, S, e } = v; if (k === 'gw') { gd = g / (1 + w / 100); e = Gs * gw / gd - 1; S = w * Gs / e; } else if (k === 'dw') { e = Gs * gw / gd - 1; S = w * Gs / e; g = gd * (1 + w / 100); } else if (k === 'eS') { w = S * e / Gs; gd = Gs * gw / (1 + e); g = gd * (1 + w / 100); } else { S = w * Gs / e; gd = Gs * gw / (1 + e); g = gd * (1 + w / 100); } const n = e / (1 + e); return { g, gd, w, Gs, S, e, n: n * 100, sat: (Gs + e) * gw / (1 + e), Vs: 1, Vw: S / 100 * e, Va: e * (1 - S / 100), Ws: Gs * gw, Ww: w / 100 * Gs * gw }; };
  /* layers: [{h, g, sat}], water depth zw (NaN if none), surcharge q. Values at z */
  const vertical = (layers, zw, q, z, gw = G) => { let s = q, top = 0; for (const l of layers) { const b = top + l.h, lo = Math.min(z, b); if (lo > top) { const dry = ok(zw) ? Math.max(0, Math.min(lo, zw) - top) : lo - top; s += dry * l.g + (lo - top - dry) * l.sat; } top = b; if (z <= b) break; } if (ok(zw) && zw < 0) s += -zw * gw; const u = ok(zw) && z > zw ? (z - zw) * gw : 0; return { s, u, e: s - u }; };
  const corner = (B, L, z) => { if (z <= 0) return .25; const m = B / z, n = L / z, a = m * m + n * n + 1, b = m * m * n * n, r = 2 * m * n * Math.sqrt(a); let t = Math.atan(r / (a - b)); if (a - b < 0) t += Math.PI; if (a === b) t = Math.PI / 2; return (r / (a + b) * (a + 1) / a + t) / (4 * Math.PI); };
  const under = { centre: (B, L, z) => 4 * corner(B / 2, L / 2, z), corner, spread: (B, L, z) => B * L / ((B + z) * (L + z)) };
  const settle = ({ H, e0, Cc, Cr, s0, ds, sp }) => { const s1 = s0 + ds, k = H / (1 + e0); return s0 >= sp ? k * Cc * log10(s1 / s0) : s1 <= sp ? k * Cr * log10(s1 / s0) : k * (Cr * log10(sp / s0) + Cc * log10(s1 / sp)); };
  const infinite = ({ c, phi, g, H, beta, m }, gw = G) => { const b = beta * rad, s = g * H * Math.cos(b) ** 2, u = gw * m * H * Math.cos(b) ** 2, t = g * H * Math.sin(b) * Math.cos(b); return { sn: s, u, t, tf: c + (s - u) * Math.tan(phi * rad), FS: (c + (s - u) * Math.tan(phi * rad)) / t }; };

  const L = { G, rhoW, muW, waterContent, gs, SIEVES, sieveSize, sieve, hydro, dAt, passAt, grading, aLine, uLine, flow, finesSymbol, uscs, aashto, zav, compact, oversize, kConst, kFall, kT, solids, casagrande, U, cvRoot, cvLog, ucs, envelope, circles, phases, vertical, corner, under, settle, infinite, line, spline, smooth, interp, poly };
  root.LabCalc = L; if (typeof module !== 'undefined') module.exports = L;
})(typeof window !== 'undefined' ? window : globalThis);
