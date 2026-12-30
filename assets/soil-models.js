/* Seven soil models for one element in triaxial compression, strain-controlled.
   Stresses in kPa (effective), compression positive, natural strains.
   Works in the browser (window.SoilModels) and in Node (module.exports) for testing.

   Every model supplies, at a state x = {p, q, v, h}:
     f(x)      yield function (negative inside, zero on the surface); omitted if there is no elastic range
     t(x)      K, G3 = 3G, and for plastic loading:
               fp dp' + fq dq + fv deps_v = H L      (consistency)
               deps_v^p = L gp,   deps_q^p = L gq    (flow rule)
               dh = L h' (dhL)                       (hidden variable, if any)          */
(function (root) {
  'use strict';
  const PA = 100;                                            // reference pressure, kPa
  const { exp, log, sin, cos, sqrt, abs, max, min, PI } = Math;
  const bulkToG3 = (K, nu) => 4.5 * (1 - 2 * nu) / (1 + nu) * K;

  /* ---- Cam Clay family: v = N - lam ln p' on the normal compression line ---- */
  const pcOf = (p, v, s) => exp((s.N - v - s.kap * log(p)) / (s.lam - s.kap));
  const camInit = s => ({ p: s.p0, q: 0, v: s.N - s.lam * log(s.p0 * s.OCR) + s.kap * log(s.OCR), h: 0 });
  const cam = (name, r, f, d, surface) => ({
    name, r, cam: true, surface, init: camInit,
    f: (x, s) => f(x.p, x.q, pcOf(x.p, x.v, s), s),
    size: (x, s) => pcOf(x.p, x.v, s),
    t(x, s) {
      const K = x.v * x.p / s.kap, g = d(x.p, x.q, s);
      return { K, G3: bulkToG3(K, s.nu), ...g, fv: 0, H: x.v / (s.lam - s.kap) * g.gp };
    },
    ecs: (p, s) => s.N - (s.lam - s.kap) * log(r(s)) - s.lam * log(p) - 1,
    pcs: (e, s) => exp((s.N - (s.lam - s.kap) * log(r(s)) - 1 - e) / s.lam)
  });

  const OCC = cam('Original Cam Clay', () => Math.E,
    (p, q, pc, s) => q / (s.M * p) + log(p / pc),
    (p, q, s) => ({ fp: (1 - q / p / s.M) / p, fq: 1 / (s.M * p), gp: s.M - q / p, gq: 1 }),
    (p, h, s) => s.M * p * log(h / p));

  const MCC = cam('Modified Cam Clay', () => 2,
    (p, q, pc, s) => log(p / pc) + log(1 + (q / p) ** 2 / s.M ** 2),
    (p, q, s) => { const e = q / p, a = s.M ** 2 + e * e; return { fp: 1 / p - 2 * e * e / (p * a), fq: 2 * e / (p * a), gp: s.M ** 2 - e * e, gq: 2 * e }; },
    (p, h, s) => s.M * sqrt(max(0, p * (h - p))));

  const CASM = cam('CASM', s => s.r,
    (p, q, pc, s) => log(s.r) * (max(q, 0) / (s.M * p)) ** s.n + log(p / pc),
    (p, q, s) => {
      const e = max(q, 0) / p, L = log(s.r), t = (e / s.M) ** s.n;
      return {
        fp: 1 / p - s.n * t * L / p,
        fq: e > 0 ? s.n * t * L / (e * p) : (s.n === 1 ? L / (s.M * p) : 0),
        ...(s.flow === 'rowe'
          // Yu (1998): Rowe's stress-dilatancy, triaxial compression
          ? { gp: 9 * (s.M - e) / (9 + 3 * s.M - 2 * s.M * e), gq: 1 }
          // Arroyo and Gens (2021): d = (m-1)(M^m - eta^m) / (m eta^(m-1)); m = 2 gives the MCC flow rule
          : { gp: (s.m - 1) * (s.M ** s.m - e ** s.m), gq: s.m * e ** (s.m - 1) })
      };
    },
    (p, h, s) => s.M * p * max(0, -log(p / h) / log(s.r)) ** (1 / s.n));
  CASM.valid = (x, s) => s.flow !== 'rowe' || x.q < 2.999 * x.p;               // Rowe's rule is undefined for eta >= 3

  /* ---- NorSand (Jefferies 1993; Jefferies and Been 2015), outer yield surface ----
     hidden variable h = image stress p_i                                             */
  const nsMi = (e, pi, s) => {
    const k = s.nsChi * s.nsLam / s.M, chi = k > 0.2 ? 1.25 * s.nsChi : s.nsChi / (1 - k);
    const psi = e - (s.nsGam - s.nsLam * log(pi));
    return { chi, psi, Mi: s.M - s.nsN * chi * abs(psi), sg: psi < 0 ? -1 : 1 };
  };
  const NOR = {
    name: 'NorSand', init: s => ({ p: s.p0, q: 0, v: 1 + s.e0, h: s.p0 / Math.E * s.nsR }),
    // very loose states can make M_i or H non-positive, where the model has no meaning
    valid: (x, s) => nsMi(x.v - 1, x.h, s).Mi > 0.1 * s.M && s.nsH0 - s.nsHy * (x.v - 1 - NOR.ecs(x.p, s)) > 0,
    // an image stress already above its limiting value cannot carry the
    // initial isotropic stress in a stress-controlled test that starts on the yield surface
    start: (x, s) => { const { chi, psi, Mi } = nsMi(x.v - 1, x.h, s); return exp(-chi * psi / Mi) > x.h / x.p; },
    f: (x, s) => x.q / x.p - nsMi(x.v - 1, x.h, s).Mi * (1 + log(x.h / x.p)),
    size: x => x.h * Math.E,
    surface: (p, h, s, x) => nsMi(x.v - 1, x.h, s).Mi * p * (1 + log(x.h / p)),
    t(x, s) {
      const { chi, psi, Mi, sg } = nsMi(x.v - 1, x.h, s), eta = x.q / x.p, L = 1 + log(x.h / x.p);
      const G = s.nsG * 1000 * (x.p / PA) ** s.nsGe, K = 2 * (1 + s.nu) / (3 * (1 - 2 * s.nu)) * G;
      const Hm = s.nsH0 - s.nsHy * (x.v - 1 - NOR.ecs(x.p, s));
      const A = Hm * (x.p / x.h) ** 2 * (exp(-chi * psi / Mi) - x.h / x.p);       // (dp_i/p_i) / deps_q^p
      const c = L * s.nsN * chi * sg;
      return { K, G3: 3 * G, fp: (Mi - eta) / x.p, fq: 1 / x.p, fv: -c * x.v, H: A * (Mi - c * s.nsLam), gp: Mi - eta, gq: 1, dhL: x.h * A };
    },
    ecs: (p, s) => s.nsGam - s.nsLam * log(p), pcs: (e, s) => exp((s.nsGam - e) / s.nsLam)
  };

  /* ---- SANISAND, Dafalias and Manzari (2004), monotonic loading from isotropic stress ----
     The fabric tensor stays zero and the initial back-stress ratio is zero in this case.     */
  const DM = {
    name: 'SANISAND (2004)', init: s => ({ p: s.p0, q: 0, v: 1 + s.e0, h: 0 }),
    valid: (x, s) => s.dmch * (x.v - 1) < 1 && x.v < 3.97,                     // h and G lose their meaning outside this range
    f: (x, s) => x.q / x.p - s.dmm,
    t(x, s) {
      const e = x.v - 1, eta = x.q / x.p, G = s.dmG * PA * (2.97 - e) ** 2 / (1 + e) * sqrt(x.p / PA);
      const K = 2 * (1 + s.dmnu) / (3 * (1 - 2 * s.dmnu)) * G, psi = e - DM.ecs(x.p, s);
      const b0 = s.dmG * s.dmh * (1 - s.dmch * e) * sqrt(PA / x.p), h = b0 / max(eta - s.dmm, 1e-7);
      return { K, G3: 3 * G, fp: -eta / x.p, fq: 1 / x.p, fv: 0, H: h * (s.M * exp(-s.dmnb * psi) - eta), gp: s.dmA * (s.M * exp(s.dmnd * psi) - eta), gq: 1 };
    },
    ecs: (p, s) => s.dme - s.dml * (p / PA) ** s.dmxi, pcs: (e, s) => e >= s.dme ? 0 : PA * ((s.dme - e) / s.dml) ** (1 / s.dmxi)
  };

  /* ---- Mohr-Coulomb: linear elastic, perfectly plastic, dilation angle psi ---- */
  const slope = a => 6 * sin(a * PI / 180) / (3 - sin(a * PI / 180));
  const mcC = s => 6 * s.mcc * cos(s.mcphi * PI / 180) / (3 - sin(s.mcphi * PI / 180));
  const MC = {
    name: 'Mohr–Coulomb', init: s => ({ p: s.p0, q: 0, v: 1 + s.e0, h: 0 }),
    f: (x, s) => (x.q - slope(s.mcphi) * x.p - mcC(s)) / s.p0,
    t(x, s) {
      const E = s.mcE * 1000, K = E / (3 * (1 - 2 * s.nu));
      return { K, G3: 1.5 * E / (1 + s.nu), fp: -slope(s.mcphi), fq: 1, fv: 0, H: 0, gp: -slope(s.mcpsi), gq: 1 };
    }
  };

  /* ---- Duncan-Chang hyperbolic, E-B form (Duncan et al. 1980), drained loading only ---- */
  const dcQf = (x, s) => { const a = s.dcphi * PI / 180, s3 = max(x.p - x.q / 3, 0.1); return (2 * s.dcc * cos(a) + 2 * s3 * sin(a)) / (1 - sin(a)); };
  const DC = {
    name: 'Duncan–Chang', only: ['CD'], init: s => ({ p: s.p0, q: 0, v: 1 + s.e0, h: 0 }),
    f: (x, s) => x.q / dcQf(x, s) - 1,                         // marks the point where the strength is reached
    t(x, s) {
      const s3 = max(x.p - x.q / 3, 0.1), S = x.q / dcQf(x, s), Ei = s.dcK * PA * (s3 / PA) ** s.dcn;
      const E = S >= 1 - 1e-9 ? 1e-9 * Ei : (1 - s.dcRf * S) ** 2 * Ei, B = max(s.dcKb * PA * (s3 / PA) ** s.dcm, E / 3);  // nu >= 0
      return { K: B, G3: 9 * B * E / (9 * B - E), elastic: true };
    }
  };

  const models = { mcc: MCC, casm: CASM, occ: OCC, nor: NOR, dm: DM, mc: MC, dc: DC };

  /* s: all parameters; opt: {drainage:'CD'|'CU'|'CP', eMax, steps} */
  function run(key, s, opt) {
    const m = models[key], path = opt.drainage, steps = opt.steps || 6000, eMax = opt.eMax || 0.25;
    let x = { ...m.init(s), ea: 0, ev: 0 };
    const x0 = { ...x }, e0 = x.v - 1, size0 = m.size ? m.size(x, s) : 0, out = [];
    const push = () => out.push({ ...x, u: path === 'CU' ? s.p0 + x.q / 3 - x.p : 0 });
    const a = path === 'CD' ? -3 : 1, b = path === 'CD' ? 1 : 0;            // a dp' + b dq = 0 when drained
    let yielded = !!m.f && m.f(x, s) > -1e-9, reason = 'end';
    const refuse = m.valid && !m.valid(x, s) ? 'invalid' : m.start && path !== 'CU' && yielded && !m.start(x, s) ? 'unstable' : '';
    if (refuse) { push(); return { key, name: m.name, data: out, v0: 1 + e0, size0: 0, x0, peak: out[0], last: out[0], cs: null, psi: e0 - m.ecs(s.p0, s), reason: refuse, drift: 0 }; }

    const coef = t => ({
      den: t.H + t.fp * t.K * t.gp + t.fq * t.G3 * t.gq, k: t.fp * t.K - t.fq * t.G3 / 3 + t.fv, A2: a * t.K * t.gp + b * t.G3 * t.gq
    });
    // return to the yield surface at constant axial strain, removing the small drift of the step
    const back = x => {
      for (let i = 0; i < 6; i++) {
        const f = m.f(x, s); if (abs(f) < 1e-10) break;
        const t = m.t(x, s), { den, k, A2 } = coef(t), A1 = a * t.K - b * t.G3 / 3;
        const L = path === 'CU' ? f / den : f / (den - k * A2 / A1), dev = path === 'CU' ? 0 : A2 * L / A1;
        const y = { ...x, p: x.p + t.K * (dev - L * t.gp), q: x.q + t.G3 * (-dev / 3 - L * t.gq), v: x.v * exp(-dev), h: x.h + (t.dhL || 0) * L, ev: x.ev + dev };
        if (!ok(y) || !(abs(m.f(y, s)) < abs(f))) break;
        x = y;
      }
      return x;
    };
    const drifts = !['dm', 'mc', 'dc'].includes(key);
    // rates for unit axial strain
    const rate = (x, plastic) => {
      if (plastic && m.valid && !m.valid(x, s)) return 'invalid';
      const t = m.t(x, s), { K, G3 } = t, A1 = a * K - b * G3 / 3;
      const gp = t.gp || 0, gq = t.gq || 0;
      let dev = 0, L = 0;                                                   // volumetric strain, plastic multiplier
      if (!plastic || t.elastic) { if (path !== 'CU') dev = -b * G3 / A1; }
      else {
        const { den, k, A2 } = coef(t), c = t.fq * G3;                      // den L = k dev + c
        if (path === 'CU') { if (den <= 0) return 'snapback'; L = c / den; }
        else {                                                              // A1 dev - A2 L + b G3 = 0
          const det = A2 * k - A1 * den;
          if (path === 'CD' ? det <= 0 : det >= 0) return 'snapback';       // axial strain would have to reverse
          dev = (b * G3 * den - A2 * c) / det; L = (k * b * G3 - A1 * c) / det;
        }
      }
      if (plastic && !t.elastic && L < -1e-9) return 'unload';
      return { p: K * (dev - L * gp), q: G3 * (1 - dev / 3 - L * gq), dev, h: (t.dhL || 0) * L };
    };
    const go = (x, r, h) => ({ p: x.p + r.p * h, q: x.q + r.q * h, v: x.v * exp(-r.dev * h), h: x.h + r.h * h, ev: x.ev + r.dev * h, ea: x.ea + h });
    const ok = y => [y.p, y.q, y.v].every(Number.isFinite) && y.p > 0.01 && y.q >= -1e-9;
    // midpoint rule; the step is halved wherever the rates change quickly
    const step = (h, plastic, x, depth = 0) => {
      const split = () => { const y = step(h / 2, plastic, x, depth + 1); return typeof y === 'string' ? y : step(h / 2, plastic, y, depth + 1); };
      const r = rate(x, plastic); if (typeof r === 'string') return r;
      const y = go(x, r, h / 2), r2 = ok(y) ? rate(y, plastic) : 'stopped';
      const z = typeof r2 === 'string' ? r2 : go(x, r2, h);
      if (typeof z === 'string' || !ok(z)) return depth < 10 ? split() : typeof z === 'string' ? z : 'stopped';
      const err = max(abs(r2.p - r.p), abs(r2.q - r.q)) * h / (x.p + x.q) + (x.h ? abs(r2.h - r.h) * h / abs(x.h) : 0);
      return err > 1e-3 && depth < 10 ? split() : z;
    };

    push();
    for (let i = 1; i <= steps; i++) {
      let h = eMax * ((i / steps) ** 2 - ((i - 1) / steps) ** 2);           // finer steps at small strain
      if (m.f && !yielded) {
        let y = step(h, false, x);
        if (typeof y === 'string') { reason = y; break; }
        if (m.f(y, s) > 0) {                                                // find the yield point inside this step
          let lo = 0, hi = h;
          for (let k = 0; k < 50; k++) { const c = (lo + hi) / 2; m.f(step(c, false, x), s) > 0 ? hi = c : lo = c; }
          x = step(lo, false, x); yielded = true; push(); h -= lo;
        } else { x = y; push(); continue; }
      }
      const y = step(h, yielded, x);
      if (typeof y === 'string') { reason = y; break; }
      x = drifts ? back(y) : y;
      if (drifts && abs(m.f(x, s)) > 1e-3) { reason = 'lost'; break; }
      if (m.valid && !m.valid(x, s)) { reason = 'invalid'; break; }
      if (x.v <= 1) { reason = 'void'; break; }
      push();
    }

    const last = out[out.length - 1], peak = out.reduce((a, b) => b.q > a.q ? b : a);
    let cs = null, psi = null;
    if (m.ecs) {
      const pf = path === 'CU' ? m.pcs(e0, s) : path === 'CD' ? 3 * s.p0 / (3 - s.M) : s.p0;
      cs = { p: pf, q: s.M * pf, e: m.ecs(max(pf, 1e-9), s) }; psi = e0 - m.ecs(s.p0, s);
    }
    return { key, name: m.name, data: out, v0: 1 + e0, size0, x0, peak, last, cs, psi, reason, tension: out.some(d => d.q > 3 * d.p), drift: yielded && drifts ? abs(m.f(last, s)) : 0 };
  }

  /* Exponent m of the 2021 CASM flow rule for which one-dimensional compression of normally
     consolidated soil keeps the ratio K0 (elastic strains included). NaN if none exists. */
  function mFromK0(K0, s) {
    const e = 3 * (1 - K0) / (1 + 2 * K0);
    const den = 6 * s.lam * (1 - 2 * s.nu) - 2 * s.kap * (1 + s.nu) * e;
    const target = 9 * (s.lam - s.kap) * (1 - 2 * s.nu) / den;
    if (!(e > 0 && e < s.M && den > 0)) return NaN;
    const d = m => (m - 1) / m * (s.M ** m * e ** (1 - m) - e);
    let lo = 1.0001, hi = 50; if (d(hi) < target) return NaN;
    for (let i = 0; i < 80; i++) { const c = (lo + hi) / 2; d(c) > target ? hi = c : lo = c; }
    return (lo + hi) / 2;
  }
  /* OCR that gives the Cam Clay family the void ratio e0 at p0. */
  const ocrFromE = s => pcOf(s.p0, 1 + s.e0, s) / s.p0;

  /* Points on the yield surface through state x, for plotting. Empty for models drawn without one. */
  function surface(key, x, s, count) {
    const m = models[key]; if (!m.surface) return [];
    const top = m.size(x, s), pts = [], k = count || 160;
    for (let i = 0; i <= k; i++) {
      const p = top * (0.5 - 0.5 * cos(PI * i / k));
      pts.push({ x: p, y: p <= 0 || p >= top ? 0 : max(0, m.surface(p, top, s, x)) });
    }
    return pts;
  }

  const api = { run, surface, mFromK0, ocrFromE, models };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.SoilModels = api;
})(this);
