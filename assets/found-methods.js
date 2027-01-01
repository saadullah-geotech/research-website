/* Published foundation design methods: equations, tables, resistance factors and the texts that explain them.
   SI inside: m, kN, kPa. Used by found-calc.js and foundation.js. */
window.FoundM = (() => {
  const PA = 101.325, GW = 9.81, rad = Math.PI / 180, ok = Number.isFinite, { min, max, abs, sqrt, sin, cos, tan, exp, log, log10, atan, PI } = Math, clamp = (v, a, b) => max(a, min(b, v));
  const interp = (p, x) => { if (x <= p[0][0]) return p[0][1]; for (let i = 1; i < p.length; i++) if (x <= p[i][0]) return p[i - 1][1] + (p[i][1] - p[i - 1][1]) * (x - p[i - 1][0]) / (p[i][0] - p[i - 1][0]); return p[p.length - 1][1]; };
  const zip = (a, b) => a.map((v, i) => [v, b[i]]);

  /* ---------- design codes ---------- */
  /* gD, gL: load factors; m: partial factors on soil strength; r: how resistance is reduced */
  const CODES = { asd: 'ASD, one factor of safety', lfd: 'LFD, AASHTO Standard Specifications', lrfd98: 'LRFD, AASHTO early editions (1994 to 2004)', lrfd: 'LRFD, AASHTO current', ec7: 'Eurocode 7, partial factors' };
  const COMBO = { S1: ['Strength I: 1.25 dead + 1.75 live', 1.25, 1.75], S4: ['Strength IV: 1.50 dead', 1.5, 0], S5: ['Strength V: 1.25 dead + 1.35 live', 1.25, 1.35], E: ['Extreme event: 1.00 dead + 0.50 live', 1, .5], ACI: ['ASCE 7 and ACI 318: 1.2 dead + 1.6 live', 1.2, 1.6] };
  const DA = { 'DA1-1': 'Design approach 1, combination 1', 'DA1-2': 'Design approach 1, combination 2', DA2: 'Design approach 2', DA3: 'Design approach 3' };
  function code(R) {
    const m = R.mode || 'asd', one = { c: 1, su: 1, tan: 1 }; if (m === 'asd') return { m, lr: false, gD: 1, gL: 1, mat: one }; if (m === 'lfd') return { m, lr: true, old: true, gD: 1.3, gL: 2.17, mat: one };
    if (m === 'ec7') { const d = R.da || 'DA2', A1 = d !== 'DA1-2', M2 = d === 'DA3' || d === 'DA1-2'; return { m, lr: true, ec: d, gD: A1 ? 1.35 : 1, gL: A1 ? 1.5 : 1.3, mat: M2 ? { c: 1.25, su: 1.4, tan: 1.25 } : one, M2, Rv: d === 'DA2' ? 1.4 : 1, Rh: d === 'DA2' ? 1.1 : 1 }; }
    const c = COMBO[R.combo] || COMBO.S1; return { m, lr: true, old: m === 'lrfd98', gD: c[1], gL: c[2], mat: one };
  }
  /* bearing resistance factor for a footing. basis: where the strength comes from */
  const BASIS = { spt: 'SPT, laboratory or vane tests', cpt: 'Cone tests', plate: 'Plate load test on site' };
  function phiFoot(C, method, type, basis) {
    if (C.ec) return [1 / C.Rv, `1 / γ<sub>R;v</sub> = 1 / ${C.Rv}`]; const spt = method === 'mspt', cpt = method === 'mcpt'; if (basis === 'plate') return [.55, 'plate load test'];
    if (C.old) { if (type === 'rock') return [.6, 'footing on rock']; if (spt) return [.45, 'semi-empirical, SPT']; if (cpt) return [.55, 'semi-empirical, cone']; if (type === 'sand') return basis === 'cpt' ? [.45, 'rational method, φ′ from cone tests'] : [.35, 'rational method, φ′ from SPT']; return basis === 'cpt' ? [.5, 'rational method, s<sub>u</sub> from cone tests'] : [.6, 'rational method, s<sub>u</sub> from laboratory or vane tests']; }
    if (type === 'rock') return [.45, 'footing on rock']; if (spt || cpt) return [.45, 'semi-empirical methods, all soils']; if (type === 'sand') return basis === 'cpt' ? [.5, 'theoretical method, sand, cone tests'] : [.45, 'theoretical method, sand, SPT']; return [.5, 'theoretical method, clay'];
  }
  const phiSlide = (C, type) => C.ec ? 1 / C.Rh : type === 'sand' ? .8 : type === 'rock' ? .8 : .85;
  /* how the pile capacity is confirmed on site: [name, AASHTO factor, early factor, ASD factor of safety] */
  const FIELD = { static: ['Calculation only', null, null, 3.5], gates: ['Driving formula, FHWA Gates', .4, .4, 3.5], wave: ['Wave equation', .5, .55, 2.75], pda: ['Dynamic test with signal matching', .65, .7, 2.25], load: ['Static load test', .75, .8, 2], both: ['Static load test and dynamic tests', .8, .8, 1.9] };
  const CPTM = ['lcpc', 'dtb', 'schm'];
  /* resistance factors of a pile for static analysis */
  function phiPile(C, p, l, tip) {
    const sh = p.kind === 'shaft', t = l.type; if (C.ec) { const d = C.ec; if (d === 'DA3' || d === 'DA2') return 1 / (d === 'DA2' ? 1.1 : 1) / 1.4; if (d === 'DA1-1') return 1 / (sh && tip ? 1.25 : 1) / 1.4; return 1 / (sh && tip ? 1.6 : 1.3) / 1.4; }
    if (C.old) { if (sh) return t === 'rock' ? tip ? .5 : p.rockS === 'ck' ? .55 : .65 : t === 'clay' ? tip ? .55 : .65 : tip ? .5 : .55; if (t === 'rock') return .5; if (t === 'clay') return tip ? .7 : CPTM.includes(p.clay) ? .55 : p.clay === 'beta' ? .5 : p.clay === 'lam' ? .55 : .7; return CPTM.includes(p.sand) ? .55 : .45; }
    if (t === 'rock') return sh ? tip ? .5 : p.rockS === 'ck' ? .5 : .55 : tip ? .45 : .45; if (sh) return t === 'clay' ? tip ? .4 : .45 : tip ? .5 : .55; if (t === 'clay') return CPTM.includes(p.clay) ? .5 : p.clay === 'beta' ? .25 : p.clay === 'lam' ? .4 : .35; return CPTM.includes(p.sand) ? .5 : p.sand === 'spt' ? .3 : p.sand === 'beta' ? .25 : .45;
  }
  function phiUp(C, p, l) { const sh = p.kind === 'shaft', t = l.type; if (C.ec) return C.ec === 'DA2' ? 1 / 1.15 / 1.4 : C.ec === 'DA1-2' ? 1 / 1.6 / 1.4 : C.ec === 'DA1-1' ? 1 / 1.25 / 1.4 : 1 / 1.1 / 1.4; if (C.old) return sh ? t === 'rock' ? p.rockS === 'ck' ? .45 : .55 : .55 : t === 'clay' ? CPTM.includes(p.clay) ? .45 : p.clay === 'beta' ? .4 : p.clay === 'lam' ? .45 : .6 : CPTM.includes(p.sand) ? .45 : .35; if (sh) return t === 'rock' ? .4 : t === 'clay' ? .35 : .45; return t === 'clay' ? CPTM.includes(p.clay) ? .4 : p.clay === 'beta' ? .2 : p.clay === 'lam' ? .3 : .25 : CPTM.includes(p.sand) ? .4 : p.sand === 'spt' ? .25 : p.sand === 'beta' ? .2 : .35; }
  const phiBlock = (C, p) => C.ec ? 1 / (C.ec === 'DA2' ? 1.4 : 1) : C.old ? .65 : p.kind === 'shaft' ? .55 : .6;

  /* ---------- footings ---------- */
  /* Terzaghi's Nq and Nc from his equation; Ng follows his chart */
  const terzN = p => { const r = p * rad, Nq = exp(2 * (.75 * PI - r / 2) * tan(r)) / 2 / cos(PI / 4 + r / 2) ** 2; return [p < .01 ? 5.7 : (Nq - 1) / tan(r), p < .01 ? 1 : Nq]; };
  const SALG = [[.2, .19, .09], [.25, .172, .11], [.33, .159, .137], [.5, .156, .173], [1, .125, .219]];
  /* N1,60 from N60 (AASHTO 10.4.6.2.4) */
  const CN = sv => min(2, .77 * log10(1915 / max(sv, 1)));
  /* water correction of the direct methods: depth of water, base depth, width */
  const Cw = (zw, D, B) => [interp([[0, .5], [max(D, 1e-6), 1]], zw), interp([[D, .5], [D + 1.5 * B, 1]], zw)];
  const KSX = [0, .2, .4, 1], KSP = [zip([0, 20.08, 22.42, 25.08, 27.58, 30.08, 32.58, 34.92, 37.83, 40, 42.67, 45, 47, 49.75], [.93, .93, .93, .93, 1.01, 1.17, 1.32, 1.56, 1.87, 2.26, 2.72, 3.35, 3.81, 4.82]), zip([0, 20.08, 22.5, 25.08, 27.58, 30.08, 32.5, 35, 37.67, 40.17, 42.67, 45, 47.5, 50], [1.55, 1.55, 1.71, 1.86, 2.1, 2.33, 2.72, 3.11, 3.81, 4.43, 5.28, 6.14, 7.46, 9.24]), zip([0, 20, 22.51, 25.1, 27.69, 30.11, 32.45, 35.04, 37.88, 40.14, 42.65, 45.07, 47.33, 50.08], [2.49, 2.49, 2.64, 2.87, 3.34, 3.81, 4.43, 5.2, 6.29, 7.38, 9.01, 11.11, 14.29, 19.34]), zip([0, 20, 22.5, 25.08, 28, 30, 32.5, 34.92, 37.5, 40.17, 42.42, 45, 47.17, 50.08], [3.27, 3.27, 3.74, 4.44, 5.37, 6.07, 7.16, 8.33, 10.04, 12.3, 15.95, 21.17, 27.47, 40])], KSA = zip([0, .082, .206, .298, .404, .509, .598, .685, .772], [.627, .7, .794, .855, .912, .948, .968, .983, .997]);
  const hannaKs = (phi, q) => phi < 1 ? 0 : interp(KSX.map((x, i) => [x, interp(KSP[i], phi)]), clamp(q, 0, 1)), hannaCa = q => interp(KSA, q);
  /* rock under a footing or a pile tip. m and s of Hoek and Brown from GSI, undisturbed */
  const hoek = l => { const g = l.gsi ?? 70, mi = l.mi ?? 10; return { m: mi * exp((g - 100) / 28), s: exp((g - 100) / 9), a: .5 + (exp(-g / 15) - exp(-20 / 3)) / 6 }; };
  const ROCKF = { qu: 'Unconfined strength of the rock', good: 'Goodman (1989)', ck: 'Carter and Kulhawy (1988)' };
  const rockBase = (how, l) => { if (how === 'good') return l.qu * (tan((45 + (l.phi || 35) / 2) * rad) ** 2 + 1); if (how === 'ck') { const { m, s } = hoek(l); return (sqrt(s) + sqrt(m * sqrt(s) + s)) * l.qu; } return l.qu; };

  /* ---------- piles: shared tables ---------- */
  /* cone resistance: measured, or estimated from the blow count or the clay strength */
  const qcOf = (l, sv, su, u = 0) => ok(l.qc) && l.qc > 0 ? l.qc : l.type === 'clay' ? 14 * su + sv + u : l.N * PA * (l.silty ? 3.5 : l.grav ? 6.5 : 5);
  const TPM = zip([0, .1, .2, .3, .4, .6, .8, 1, 1.2, 1.4, 1.6, 1.8, 2, 2.4, 2.8], [1, 1, .92, .82, .74, .62, .54, .48, .42, .4, .38, .36, .35, .34, .34]), LAM = zip([0, 5, 10, 15, 20, 25, 30, 35, 40, 50, 60, 70, 80, 90], [.5, .336, .245, .2, .173, .15, .136, .132, .127, .118, .113, .11, .11, .11]);
  /* Tomlinson's adhesion in kPa, as in the FHWA program DRIVEN: [concrete L>40D, concrete L=10D, steel L>40D, steel L=10D] */
  const TOMX = [0, 11, 18.4, 23.9, 38.3, 47.9, 71.8, 81.4, 86.2, 95.8, 100.5, 105.3, 110.1, 114.9, 119.7, 129.3, 138.9, 143.6, 148.4, 153.2, 165.9], TOM = [zip(TOMX, [0, 11, 18.4, 23.9, 38.3, 47.9, 71.8, 77.6, 81.4, 86.4, 87.1, 87.1, 86.9, 86.2, 85.7, 80.4, 75.7, 72.1, 69.7, 68.2, 65.1]), zip(TOMX, [0, 11, 18.4, 23.9, 37.1, 45.5, 59.9, 63.4, 65.1, 65.6, 64.2, 62.7, 61.8, 58.4, 55.8, 50.3, 46, 44.1, 43.1, 41.2, 39.5]), zip(TOMX.slice(0, 19), [0, 11, 18.4, 23.9, 38.3, 45.5, 62, 67.3, 69.7, 72.5, 74.5, 75.7, 74.7, 74.5, 73, 69.9, 64.2, 62.2, 60.3]), zip(TOMX.slice(0, 19), [0, 11, 14.8, 19.6, 31.8, 38.3, 50.8, 53.6, 55.5, 55.8, 54.3, 53.6, 52.4, 50.3, 47.9, 43.1, 39, 37.8, 36.9])];
  const tomlinson = (su, LD, steel) => { const k = steel ? 2 : 0, t = clamp((LD - 10) / 30, 0, 1); return interp(TOM[k + 1], su) * (1 - t) + interp(TOM[k], su) * t; };
  /* Nordlund, tables of the FHWA program DRIVEN (FHWA-SA-98-074), piles without taper */
  const KD = [[25, [.7, .85, 1]], [30, [.85, 1.15, 1.45]], [35, [1.15, 1.75, 2.35]], [40, [1.7, 3, 4.3]]], KDV = [.0093, .093, .93], CFR = [.2, .4, .6, .8, 1, 1.2, 1.4], CFT = [[14, [.83, .9, .95, .99, 1, 1.01, 1.02]], [18, [.77, .85, .92, .98, 1, 1.02, 1.03]], [22, [.71, .8, .89, .97, 1, 1.02, 1.03]], [26, [.64, .74, .85, .95, 1, 1.02, 1.04]], [30, [.58, .69, .82, .94, 1, 1.03, 1.06]], [34, [.5, .63, .77, .92, 1, 1.05, 1.08]], [38, [.42, .56, .72, .9, 1, 1.07, 1.1]], [42, [.32, .49, .66, .87, 1, 1.09, 1.13]], [45, [.24, .43, .62, .84, 1, 1.12, 1.16]]];
  const DV = [0, .028, .037, .046, .056, .065, .074, .084, .093, .102, .111, .121, .13, .139, .149, .167, .177], DP = { pipe: [0, .342, .41, .466, .516, .559, .593, .627, .652, .673, .697, .717, .733, .749, .763, .788, .798], timber: [0, .404, .466, .519, .562, .602, .637, .665, .693, .712, .734, .751, .766, .781, .793, .816, .825], conc: [0, .466, .525, .581, .63, .671, .708, .739, .767, .789, .813, .832, .848, .864, .877, .904, .914] }, DH = [[0, .66], [.007, .727], [.009, .747], [.019, .827], [.028, .8875], [.037, .933]];
  const AT = zip([20, 22.5, 25, 27.5, 30, 32.5, 35, 36.5, 37.5, 40, 42.5, 45], [[.365, .256, .177], [.416, .319, .242], [.47, .389, .318], [.525, .46, .4], [.58, .52, .49], [.637, .605, .578], [.68, .67, .66], [.7, .7, .7], [.715, .715, .715], [.75, .75, .75], [.78, .78, .78], [.8, .8, .8]]), NQP = zip([15, 17.5, 20, 22.5, 25, 27.5, 30, 32.5, 35, 37.5, 40, 42.5, 45], [4.8, 6.2, 8.2, 12, 15, 21, 30, 43, 64, 98, 160, 265, 475]), QLN = zip([30, 31.25, 32.5, 33.75, 35, 36.25, 37.5, 38.75, 40, 41.25, 42.5, 43.75], [637.8, 1077.3, 1915.2, 3112.2, 5151.9, 7785.3, 11251.8, 15273.7, 19994.7, 25137, 30528.3, 35316.3]);
  const nordV = (p, s) => p.kind === 'H' || p.kind === 'pipeO' ? s.steel : s.tip, nordD = (p, V) => p.kind === 'H' ? interp(DH, V) : interp(zip(DV, DP[p.kind === 'conc' ? 'conc' : p.kind === 'timber' ? 'timber' : 'pipe']), V);
  const col = (T, x, f) => interp(T.map(([a, v]) => [a, f(v)]), x), logV = (v, V) => { const x = clamp(log10(V / .0093), 0, 2); return x <= 1 ? v[0] + (v[1] - v[0]) * x : v[1] + (v[2] - v[1]) * (x - 1); };
  const nordK = (phi, V) => col(KD, clamp(phi, 25, 40), v => logV(v, V)), nordCF = (phi, r) => col(CFT, phi, v => interp(zip(CFR, v), r)), nordA = (phi, LD) => col(AT, phi, v => interp([[20, v[0]], [30, v[1]], [45, v[2]]], LD));
  /* NAVFAC DM-7.2 */
  const DMN = zip([26, 28, 30, 31, 32, 33, 34, 35, 36, 37, 38, 39, 40], [10, 15, 21, 24, 29, 35, 42, 50, 62, 77, 86, 120, 145]), DMB = zip([26, 28, 30, 31, 32, 33, 34, 35, 36, 37, 38, 39, 40], [5, 8, 10, 12, 14, 17, 21, 25, 30, 38, 43, 60, 72]);
  /* LCPC, Bustamante and Gianeselli 1982: [alpha bored, alpha driven concrete, alpha driven steel, limit bored, limit driven, kc bored, kc driven] */
  const lcpc = (l, qc) => l.type === 'clay' ? qc < 1000 ? [30, 30, 30, 15, 15, .4, .5] : qc < 5000 ? [40, 40, 80, 35, 35, .35, .45] : [60, 60, 120, 35, 35, .45, .55] : qc < 5000 ? [60, 60, 120, 35, 35, .4, .5] : qc < 12000 ? [100, 100, 200, 80, 80, .4, .5] : [150, 150, 200, 120, 120, .3, .4];
  const lcA = (p, l, qc) => { const t = lcpc(l, qc), sh = p.kind === 'shaft', st = p.kind === 'H' || p.kind.startsWith('pipe'); return { a: t[sh ? 0 : st ? 2 : 1], lim: t[sh ? 3 : 4], kc: t[sh ? 5 : 6] }; };
  const CFC = { conc: .012, timber: .018, pipeC: .012, pipeO: .008, H: .012, shaft: .008 };
  /* rock sockets: reduction for broken rock */
  const aE = l => interp(l.open ? [[20, .45], [30, .5], [50, .55], [70, .55], [100, .85]] : [[20, .45], [30, .5], [50, .6], [70, .85], [100, 1]], l.rqd ?? 100);

  /* ---------- unit side resistance ---------- */
  /* x: P, p, s (section), l (layer), z, sv, su, L (embedded length), D, sm and cm (mean stress and strength in the clay along the pile) → { f, k, v: values to show } */
  const CLAY = {
    api: x => { const r = x.su / max(x.sv, 1e-6), a = min(1, r <= 1 ? .5 * r ** -.5 : .5 * r ** -.25); return { b: x.su, k: a, v: { 's<sub>u</sub> / σ′<sub>v</sub>': r, α: a } }; },
    tom: x => { const st = ['H', 'pipeC', 'pipeO'].includes(x.p.kind), c = tomlinson(x.su, x.L / x.D, st); return { b: x.su, k: c / max(x.su, 1e-9), v: { 'L / D': x.L / x.D, α: c / max(x.su, 1e-9) } }; },
    tpm: x => { const a = interp(TPM, x.su / PA); return { b: x.su, k: a, v: { 's<sub>u</sub> / p<sub>a</sub>': x.su / PA, α: a } }; },
    kolk: x => { const g = max(x.z1 - x.z, .5 * x.D) / x.D, a = min(1, .9 * g ** -.2 * (x.su / max(x.sv, 1e-6)) ** -.3); return { b: x.su, k: a, v: { '(L − z) / D': g, 's<sub>u</sub> / σ′<sub>v</sub>': x.su / max(x.sv, 1e-6), α: a } }; },
    lam: x => { const a = interp(LAM, x.z1); return { b: x.sm + 2 * x.cm, k: a, v: { 'mean σ′<sub>v</sub>, kPa': x.sm, 'mean s<sub>u</sub>, kPa': x.cm, λ: a } }; },
    beta: x => { const K = (1 - sin(x.l.phi * rad)) * sqrt(max(1, x.l.ocr || 1)), b = K * tan(x.l.phi * rad); return { b: x.sv, k: b, v: { K, β: b } }; },
    lcpc: x => { const q = qcOf(x.l, x.sv, x.su, x.u), t = lcA(x.p, x.l, q); return { f: min(q / t.a, t.lim), v: { 'q<sub>c</sub>, MPa': q / 1000, α: t.a, 'limit, kPa': t.lim } }; },
    dtb: x => { const a = (x.l.ocr || 1) > 1.5 ? .5 : 1; return { b: x.su, k: a, v: { OCR: x.l.ocr || 1, β: a } }; },
    fhwa: x => { const r = x.su / PA, a = r <= 1.5 ? .55 : max(.45, .55 - .1 * (r - 1.5)); return { b: x.su, k: a, v: { 's<sub>u</sub> / p<sub>a</sub>': r, α: a } }; },
    chen: x => { const r = x.su / PA, a = min(1, .3 + .17 / max(r, .05)); return { b: x.su, k: a, v: { 's<sub>u</sub> / p<sub>a</sub>': r, α: a } }; },
    kj: x => { const a = min(1, .21 + .25 * PA / max(x.su, 1)); return { b: x.su, k: a, v: { 'p<sub>a</sub> / s<sub>u</sub>': PA / x.su, α: a } }; },
    skem: x => ({ b: x.su, k: .45, f: min(.45 * x.su, 96), v: { α: .45 } })
  };
  const APIF = [[15, 47.8], [20, 67], [25, 81.3], [30, 95.7], [35, 114.8]];
  const SAND = {
    nord: x => { const V = nordV(x.p, x.s), r = nordD(x.p, V), K = nordK(x.l.phi, V), C = nordCF(x.l.phi, r), b = K * C * sin(r * x.l.phi * rad); return { b: x.sv, k: b, v: { 'V, m³/m': V, 'δ / φ': r, 'K<sub>δ</sub>': K, 'C<sub>F</sub>': C } }; },
    spt: x => ({ f: min((x.s.disp ? 2 : 1) * x.l.N, 100) * PA / 100, v: { 'N<sub>60</sub>': x.l.N, 'kPa per blow': (x.s.disp ? 2 : 1) * PA / 100 } }),
    api: x => { const d = clamp(x.l.phi - 5, 15, 35), K = x.s.disp || x.p.plug ? 1 : .8, b = K * tan(d * rad), lim = interp(APIF, d); return { b: x.sv, k: b, f: min(lim, b * x.sv), v: { 'δ, °': d, K, 'limit, kPa': lim } }; },
    dm7: x => { const sh = x.p.kind === 'shaft', K = sh ? .7 : x.s.disp ? 1.25 : .75, d = x.p.kind === 'H' || x.p.kind.startsWith('pipe') ? 20 : .75 * x.l.phi, s0 = x.P.sv(min(x.z, x.z0 + 20 * x.D)); return { b: s0, k: K * tan(d * rad), v: { K, 'δ, °': d, 'σ′<sub>v</sub> used, kPa': s0 } }; },
    beta: x => { const d = (x.p.del || .8) * x.l.phi, K = x.p.K || 1; return { b: x.sv, k: K * tan(d * rad), v: { K, 'δ, °': d } }; },
    lcpc: x => { const q = qcOf(x.l, x.sv, 0), t = lcA(x.p, x.l, q); return { f: min(q / t.a, t.lim), v: { 'q<sub>c</sub>, MPa': q / 1000, α: t.a, 'limit, kPa': t.lim } }; },
    dtb: x => { const q = qcOf(x.l, x.sv, 0); return { f: min(q / 300, 120), v: { 'q<sub>c</sub>, MPa': q / 1000, 'limit, kPa': 120 } }; },
    schm: x => { const q = qcOf(x.l, x.sv, 0), c = CFC[x.p.kind]; return { f: min(c * q, 115), v: { 'q<sub>c</sub>, MPa': q / 1000, 'C<sub>f</sub>': c, 'limit, kPa': 115 } }; },
    gec: x => { const l = x.l, sp = .47 * max(1, l.N) ** (l.silty ? .8 : .6) * PA, s0 = max(x.P.sv(max(x.z, 2.3)), 1), Kp = tan((45 + l.phi / 2) * rad) ** 2, t = tan(l.phi * rad), K = (1 - sin(l.phi * rad)) * max(1, sp / s0) ** sin(l.phi * rad), b = min(Kp * t, K * t); return { b: x.sv, k: b, v: { 'σ′<sub>p</sub>, kPa': sp, OCR: max(1, sp / s0), 'K<sub>0</sub>': K, β: b } }; },
    or: x => { const b0 = x.l.grav ? clamp(2 - .15 * x.z ** .75, .25, 1.8) : clamp(1.5 - .245 * sqrt(x.z), .25, 1.2), b = x.l.N < 15 ? x.l.N / 15 * b0 : b0; return { b: x.sv, k: b, f: min(200, b * x.sv), v: { 'N<sub>60</sub>': x.l.N, β: b } }; },
    ro: x => { const b = clamp(1.5 - .245 * sqrt(x.z), .25, 1.2); return { b: x.sv, k: b, f: min(200, b * x.sv), v: { β: b } }; }
  };
  const ROCKS = {
    hk: x => { const a = aE(x.l), q = min(x.l.qu, x.p.fc), f = .65 * a * PA * sqrt(q / PA); return { f, v: { 'q<sub>u</sub> used, MPa': q / 1000, 'α<sub>E</sub>': a } }; },
    kul: x => { const q = min(x.l.qu, x.p.fc); return { f: PA * sqrt(q / PA), v: { 'q<sub>u</sub> used, MPa': q / 1000, C: 1 } }; },
    ck: x => { const q = min(x.l.qu, x.p.fc); return { f: .63 * PA * sqrt(q / PA), v: { 'q<sub>u</sub> used, MPa': q / 1000, C: .63 } }; },
    rowe: x => { const q = min(x.l.qu, x.p.fc) / 1000; return { f: 450 * sqrt(q), v: { 'q<sub>u</sub> used, MPa': q } }; },
    rose: x => { const q = min(x.l.qu, x.p.fc) / 1000; return { f: 375 * q ** .515, v: { 'q<sub>u</sub> used, MPa': q } }; }
  };
  function side(x) {
    const { l, p } = x; let r; if (l.type === 'rock') return p.kind === 'shaft' ? { how: 'rock', ...(ROCKS[p.rockS] || ROCKS.kul)(x) } : { f: 0, how: 'rock', v: {} }; const T = l.type === 'clay' ? CLAY : SAND, id = l.type === 'clay' ? p.clay : p.sand; r = (T[id] || (l.type === 'clay' ? CLAY.api : SAND.beta))(x); const own = l.type === 'clay' ? p.ownC : p.ownS; if (ok(own) && own > 0 && r.b) { return { ...r, k: own, f: own * r.b, own: true, v: { ...r.v, 'your value': own } }; } return { ...r, f: r.f ?? r.k * r.b };
  }

  /* ---------- unit tip resistance ---------- */
  const NQM = [[20, 12.4], [21, 13.8], [22, 15.5], [23, 17.9], [24, 21.4], [25, 26], [26, 29.5], [27, 34], [28, 39.7], [29, 46.5], [30, 56.7], [31, 68.2], [32, 81], [33, 96], [34, 115], [35, 143], [36, 168], [37, 194], [38, 231], [39, 276], [40, 346], [41, 420], [42, 525], [43, 650], [44, 780], [45, 930]], APIN = [[15, 8], [20, 12], [25, 20], [30, 40], [35, 50]], APIQ = [[15, 1900], [20, 2900], [25, 4800], [30, 9600], [35, 12000]];
  const vesicNs = (phi, Irr) => { const t = tan(phi * rad), s = sin(phi * rad); return 3 / (3 - s) * exp((90 - phi) * rad * t) * tan((45 + phi / 2) * rad) ** 2 * Irr ** (4 * s / 3 / (1 + s)); };
  const TIPS = {
    nord: x => { const a = nordA(x.l.phi, x.L / x.D), N = interp(NQP, x.l.phi), s = min(x.sv, 150), lim = interp(QLN, x.l.phi); return { q: min(a * N * s, lim), v: { 'α<sub>t</sub>': a, 'N′<sub>q</sub>': N, 'σ′<sub>v</sub> used, kPa': s, 'limit, kPa': lim } }; },
    spt: x => { const c = x.p.kind === 'shaft' ? 1 / 3 : 1, lb = max(0, x.z - x.l.z0), k = x.l.silty ? 300 : 400; return { q: c * min(40 * x.l.N * max(1, lb / x.D), k * x.l.N) * PA / 100, v: { 'N<sub>60</sub>': x.l.N, 'depth in layer / D': lb / x.D, 'limit per blow, kPa': c * k } }; },
    api: x => { const d = clamp(x.l.phi - 5, 15, 35), N = interp(APIN, d), lim = interp(APIQ, d); return { q: min(N * x.sv, lim), v: { 'N<sub>q</sub>': N, 'limit, kPa': lim } }; },
    mey: x => { const N = interp(NQM, x.l.phi), lim = .5 * PA * N * tan(x.l.phi * rad); return { q: min(N * x.sv, lim), v: { 'N*<sub>q</sub>': N, 'limit, kPa': lim } }; },
    dm7: x => { const N = interp(x.p.kind === 'shaft' ? DMB : DMN, x.l.phi), s0 = x.P.sv(min(x.z, x.z0 + 20 * x.D)); return { q: N * s0, v: { 'N<sub>q</sub>': N, 'σ′<sub>v</sub> used, kPa': s0 } }; },
    vesic: x => { const ph = x.l.phi, nu = x.l.nu ?? .3, Ir = x.l.E / 2 / (1 + nu) / max(x.sv * tan(ph * rad), 1), dl = max(0, .005 * (1 - (ph - 25) / 20) * x.sv / PA), Irr = clamp(Ir / (1 + Ir * dl), 1, 300), Ns = vesicNs(ph, Irr), so = (1 + 2 * (1 - sin(ph * rad))) / 3 * x.sv; return { q: Ns * so, v: { 'I<sub>rr</sub>': Irr, 'N<sub>σ</sub>': Ns, 'mean stress, kPa': so } }; },
    janbu: x => { const t = tan(x.l.phi * rad), et = (x.l.phi < 32 ? 75 : x.l.phi < 37 ? 90 : 105), N = (t + sqrt(1 + t * t)) ** 2 * exp(2 * et * rad * t); return { q: N * x.sv, v: { 'η′, °': et, 'N*<sub>q</sub>': N } }; },
    lcpc: x => { const q = qcOf(x.l, x.sv, 0), t = lcA(x.p, x.l, q); return { q: t.kc * q, v: { 'q<sub>c</sub>, MPa': q / 1000, 'k<sub>c</sub>': t.kc } }; },
    dtb: x => { const q = qcOf(x.l, x.sv, 0); return { q: min(q, 15000), v: { 'q<sub>c</sub>, MPa': q / 1000, 'limit, kPa': 15000 } }; },
    schm: x => { const q = qcOf(x.l, x.sv, 0); return { q: min(q, 14400), v: { 'q<sub>c</sub>, MPa': q / 1000, 'limit, kPa': 14400 } }; },
    gec: x => ({ q: min(2873, 57.5 * x.l.N), v: { 'N<sub>60</sub>': x.l.N, 'limit, kPa': 2873 } }),
    ro: x => ({ q: min(4310, 57.5 * x.l.N), v: { 'N<sub>60</sub>': x.l.N, 'limit, kPa': 4310 } })
  }; TIPS.or = TIPS.gec; TIPS.beta = TIPS.mey;
  const ROCKT = {
    i25: x => ({ q: 2.5 * x.l.qu, v: { 'q<sub>u</sub>, MPa': x.l.qu / 1000, factor: 2.5 } }), ze: x => ({ q: 4830 * (x.l.qu / 1000) ** .51, v: { 'q<sub>u</sub>, MPa': x.l.qu / 1000 } }),
    ck: x => { const h = hoek(x.l); return { q: rockBase('ck', x.l), v: { GSI: x.l.gsi ?? 70, 'm<sub>b</sub>': h.m, s: h.s } }; }, good: x => { const N = tan((45 + (x.l.phi || 35) / 2) * rad) ** 2; return { q: x.l.qu / 5 * (N + 1), v: { 'q<sub>u</sub> / 5, MPa': x.l.qu / 5000, 'N<sub>φ</sub>': N } }; },
    cgs: x => { const sd = x.l.sd || .5, td = x.l.td ?? .001, K = (3 + sd / x.D) / 10 / sqrt(1 + 300 * td / sd), d = min(3.4, 1 + .4 * max(0, x.z - x.l.z0) / x.D); return { q: 3 * x.l.qu * K * d, v: { 'K<sub>sp</sub>': K, d, 's<sub>d</sub>, m': sd } }; }
  };
  function tip(x) {
    const { l, p } = x; if (l.type === 'rock') return (ROCKT[p.rockT] || ROCKT.i25)(x); if (l.type === 'clay') { const su = x.suT; if (p.clay === 'lcpc') { const q = qcOf(l, x.sv, su, x.u), t = lcA(p, l, q); return { q: t.kc * q, v: { 'q<sub>c</sub>, MPa': q / 1000, 'k<sub>c</sub>': t.kc } }; } if (p.kind === 'shaft') { const N = ok(p.ownN) && p.ownN > 0 ? p.ownN : (su < 24 ? .67 : 1) * min(9, 6 * (1 + .2 * x.z / x.D)); return { q: min(3830, N * su), v: { 'N<sub>c</sub>': N, 's<sub>u</sub>, kPa': su, 'limit, kPa': 3830 } }; } const N = ok(p.ownN) && p.ownN > 0 ? p.ownN : 9; return { q: N * su, v: { 'N<sub>c</sub>': N, 's<sub>u</sub>, kPa': su } }; }
    const id = p.tipS && p.tipS !== 'auto' ? p.tipS : p.sand; return (TIPS[id] || TIPS.mey)(x);
  }

  /* ---------- driving formulas: measured energy and blow count ---------- */
  /* E rated energy kJ, eff, n blows per m, W ram kN, Wp pile kN, rest, L, AE of the pile, ec elastic compression m → ultimate kN */
  function driving(o) {
    const S = 1 / max(o.n, 1e-6), e = o.eff ?? .7, En = e * o.E, hit = (o.W + o.rest * o.rest * o.Wp) / (o.W + o.Wp), Cd = .75 + .14 * o.Wp / o.W, lam = En * o.L / (o.AE * S * S), Ku = Cd * (1 + sqrt(1 + lam / Cd)), ft = o.E / 1.3558179e-3, b = o.n / 39.37007874;
    return [['fgates', max(0, 1.75 * sqrt(ft) * log10(10 * b) - 100) * 4.4482216, 3.5], ['gates', max(0, 104.5 * sqrt(En) * (2.4 - log10(S * 1000))), 3], ['enr', En / (S + .00254), 6], ['menr', En / (S + .00254) * hit, 5], ['hiley', En / (S + (o.ec ?? .0076) / 2) * hit, 3], ['janbu', En / (Ku * S), 4.5], ['danish', En / (S + sqrt(En * o.L / 2 / o.AE)), 4]];
  }

  /* ---------- groups ---------- */
  const EFF = { aashto: 'AASHTO, from soil and spacing', conv: 'Converse–Labarre', la: 'Los Angeles Group Action', sk: 'Seiler and Keeney (1944)', feld: 'Feld (1943)', one: 'No reduction, 1.0', own: 'My own value' };
  function groupEff(id, n1, n2, s, D, own) {
    if (n1 * n2 < 2) return 1; if (id === 'own') return own || 1; if (id === 'one') return 1; if (id === 'conv') return 1 - atan(D / s) / (PI / 2) * ((n1 - 1) * n2 + (n2 - 1) * n1) / n1 / n2;
    if (id === 'la') return 1 - D / (PI * s * n1 * n2) * (n1 * (n2 - 1) + n2 * (n1 - 1) + Math.SQRT2 * (n1 - 1) * (n2 - 1)); if (id === 'sk') { const f = s / .3048; return min(1, 1 - 11 * f / 7 / (f * f - 1) * (n1 + n2 - 2) / (n1 + n2 - 1) + .3 / (n1 + n2)); }
    let t = 0; for (let i = 0; i < n1; i++) for (let j = 0; j < n2; j++) { let k = 0; for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) if ((a || b) && i + a >= 0 && i + a < n1 && j + b >= 0 && j + b < n2) k++; t += 1 - k / 16; } return t / n1 / n2;
  }

  /* ---------- Broms (1964): side load on one pile ---------- */
  /* o: clay, su, gam (effective), phi, b, L, e (height of the load), My, EI, H, fixed, k (subgrade modulus of clay, kN/m3), nh (sand, kN/m3) */
  function broms(o) {
    const { b, L, My, EI, H } = o, e = o.e || 0, bis = (f, a, c) => { for (let i = 0; i < 80; i++) { const m = (a + c) / 2; f(m) > 0 ? c = m : a = m; } return (a + c) / 2; }; let Hu, mode; const cand = [];
    if (o.clay) { const p = 9 * o.su * b, d = 1.5 * b, f = h => h / p; if (L <= d) return { Hu: 0, mode: 'short', y: Infinity, M: 0 }; const short = bis(h => h * (e + d + .5 * f(h)) - 2.25 * o.su * b * max(0, L - d - f(h)) ** 2, 0, p * (L - d)), long = bis(h => h * (e + d + .5 * f(h)) - My, 0, p * L * 10); if (!o.fixed) cand.push(['short', short], ['long', long]); else { const inter = bis(h => h * (d + .5 * f(h)) - My - 2.25 * o.su * b * max(0, L - d - f(h)) ** 2, 0, p * (L - d)); cand.push(['short', p * (L - d)], ['intermediate', inter], ['long', bis(h => h * (d + .5 * f(h)) - 2 * My, 0, p * L * 10)]); } }
    else { const Kp = tan((45 + o.phi / 2) * rad) ** 2, g = o.gam * b * Kp, a = h => .544 * sqrt(h / g), long = bis(h => h * (e + a(h)) - My, 0, 1e7); if (!o.fixed) cand.push(['short', .5 * g * L ** 3 / (e + L)], ['long', long]); else cand.push(['short', 1.5 * g * L * L], ['intermediate', (.5 * g * L ** 3 + My) / (e + L)], ['long', bis(h => h * (e + a(h)) - 2 * My, 0, 1e7)]); }
    [mode, Hu] = cand.reduce((a, c) => c[1] < a[1] ? c : a); let y, M, n; if (o.clay) { const B = (o.k * b / 4 / EI) ** .25; n = B * L; y = o.fixed ? max(H / (o.k * b * L), H * B / (o.k * b)) : max(4 * H * (1 + 1.5 * e / L) / (o.k * b * L), 2 * H * B * (e * B + 1) / (o.k * b)); const f = H / 9 / o.su / b; M = o.fixed ? H * (1.5 * b + .5 * f) / 2 : H * (e + 1.5 * b + .5 * f); }
    else { const T = (EI / o.nh) ** .2; n = L / T; y = o.fixed ? max(2 * H / (L * L * o.nh), .93 * H * T ** 3 / EI) : max(18 * H * (1 + 1.33 * e / L) / (L * L * o.nh), 2.4 * H * T ** 3 / EI + 1.6 * H * e * T * T / EI); const Kp = tan((45 + o.phi / 2) * rad) ** 2, a = .544 * sqrt(H / (o.gam * b * Kp)); M = o.fixed ? H * (e + a) / 2 : H * (e + a); }
    return { Hu, mode, y, M, n, cand };
  }

  /* a live load factor for uplift and side load, when the combination has none */
  const upF = C => C.gL >= 1 ? C.gL : C.gL > 0 || !C.lr ? 1 : 1.75;

  return { PA, interp, upF, lcA, CODES, COMBO, DA, code, BASIS, phiFoot, phiSlide, FIELD, CPTM, phiPile, phiUp, phiBlock, terzN, SALG, CN, Cw, hannaKs, hannaCa, hoek, ROCKF, rockBase, qcOf, CLAY, SAND, ROCKS, ROCKT, TIPS, side, tip, tomlinson, nordV, nordD, nordK, nordCF, nordA, vesicNs, driving, EFF, groupEff, broms, aE };
})();
