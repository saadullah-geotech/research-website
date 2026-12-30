/* Triaxial simulator (seven models) and Mohr circle. Model equations are in soil-models.js. */
{
  const $ = i => document.getElementById(i), BLUE = '#1f63a8', RED = '#c0142c', INK = '#17150f';
  const framed = window.top !== window.self, i = x => `<span class="m">${x}</span>`;
  const LOOK = {
    occ: ['#b56a00', 'down'], mcc: [BLUE, 'circle'], casm: [RED, 'square'], nor: ['#00836b', 'diamond'],
    dm: ['#8b3fd1', 'up'], mc: ['#d6408c', 'hex'], dc: ['#6f685a', 'penta']
  }, KEYS = Object.keys(LOOK), CAM = ['occ', 'mcc', 'casm'], VOID = ['nor', 'dm', 'mc', 'dc'];
  const glyph = k => `<svg viewBox="0 0 18 18" aria-hidden="true"><path d="${markPath(LOOK[k][1], 9, 9, 6)}" fill="${LOOK[k][0]}"/></svg>`;

  /* ---- parameters: id, label, plain name, min, max, step; "for" lists the models that use the group ---- */
  const P = (id, label, name, min, max, step) => ({ id, label, name, min, max, step });
  const GROUPS = [
    { box: 'g-test', items: [P('p0', `Initial ${i('p′')}, kPa`, 'Initial p′', 1, 20000, 10), P('eMax', 'Axial strain, %', 'Axial strain', 1, 60, 1), P('OCR', `OCR, ${i('p′<sub>c</sub>/p′<sub>0</sub>')}`, 'OCR', 1, 100000, 0.1), P('e0', `Void ratio, ${i('e')}`, 'Void ratio', 0.1, 4, 0.01)] },
    { title: 'Shared by the models', for: ['occ', 'mcc', 'casm', 'nor', 'dm', 'mc'], items: [P('M', `Critical stress ratio, ${i('M')}`, 'M', 0.1, 2.5, 0.01), P('nu', `Poisson's ratio, ${i('ν′')}`, "Poisson's ratio", 0, 0.49, 0.01)] },
    { title: 'Cam Clay models and CASM', for: CAM, items: [P('lam', `Compression, ${i('λ')}`, 'λ', 0.001, 1, 0.001), P('kap', `Swelling, ${i('κ')}`, 'κ', 0.0005, 0.5, 0.001), P('N', `Specific volume on NCL at ${i('p′')} = 1 kPa, ${i('N')}`, 'N', 1.05, 10, 0.01)] },
    { title: 'CASM', for: ['casm'], id: 'casm', items: [P('n', `Shape, ${i('n')}`, 'n', 1, 10, 0.1), P('r', `Spacing ratio, ${i('r')}`, 'r', 1.3, 5000, 0.1)] },
    { title: 'NorSand', for: ['nor'], items: [P('nsGam', `CSL at 1 kPa, ${i('Γ')}`, 'NorSand Γ', 0.3, 4, 0.01), P('nsLam', `CSL slope, ${i('λ')} (natural log)`, 'NorSand λ', 0.001, 0.5, 0.001), P('nsN', `Coupling, ${i('N')}`, 'NorSand N', 0, 0.9, 0.05), P('nsChi', `Dilatancy, ${i('χ<sub>tc</sub>')}`, 'NorSand χ', 0.5, 10, 0.1), P('nsH0', `Hardening, ${i('H<sub>0</sub>')}`, 'NorSand H₀', 1, 2000, 10), P('nsHy', `Hardening, ${i('H<sub>ψ</sub>')}`, 'NorSand Hψ', 0, 5000, 10), P('nsG', `${i('G<sub>ref</sub>')} at 100 kPa, MPa`, 'NorSand G', 0.5, 1000, 5), P('nsGe', `Exponent of ${i('G')}, ${i('b')}`, 'NorSand b', 0, 1, 0.05), P('nsR', 'Overconsolidation of yield surface', 'NorSand overconsolidation', 1, 20, 0.1)] },
    { title: 'SANISAND', for: ['dm'], items: [P('dmG', `Shear modulus, ${i('G<sub>0</sub>')}`, 'SANISAND G₀', 5, 1000, 5), P('dmnu', `Poisson's ratio, ${i('ν')}`, 'SANISAND ν', 0, 0.45, 0.01), P('dme', `CSL, ${i('e<sub>0</sub>')} at ${i('p′')} = 0`, 'SANISAND e₀', 0.3, 3, 0.001), P('dml', `CSL, ${i('λ<sub>c</sub>')}`, 'SANISAND λc', 0.001, 0.5, 0.001), P('dmxi', `CSL, ${i('ξ')}`, 'SANISAND ξ', 0.1, 1.5, 0.05), P('dmm', `Yield size, ${i('m')}`, 'SANISAND m', 0.001, 0.1, 0.005), P('dmh', `Hardening, ${i('h<sub>0</sub>')}`, 'SANISAND h₀', 0.1, 50, 0.1), P('dmch', `Hardening, ${i('c<sub>h</sub>')}`, 'SANISAND ch', 0, 1.5, 0.01), P('dmnb', `Bounding, ${i('n<sup>b</sup>')}`, 'SANISAND nb', 0, 10, 0.1), P('dmA', `Dilatancy, ${i('A<sub>0</sub>')}`, 'SANISAND A₀', 0, 5, 0.05), P('dmnd', `Dilatancy, ${i('n<sup>d</sup>')}`, 'SANISAND nd', 0, 10, 0.1)] },
    { title: 'Mohr–Coulomb', for: ['mc'], items: [P('mcphi', `Friction angle ${i('φ′')}, °`, 'Mohr–Coulomb φ′', 1, 55, 1), P('mccoh', `Cohesion ${i('c′')}, kPa`, 'Mohr–Coulomb c′', 0, 5000, 1), P('mcpsi', 'Dilation angle, °', 'Mohr–Coulomb dilation angle', 0, 30, 1), P('mcE', `Young's modulus ${i('E')}, MPa`, "Mohr–Coulomb E", 0.1, 5000, 1)] },
    { title: 'Duncan–Chang', for: ['dc'], items: [P('dcK', `Modulus number, ${i('K')}`, 'Duncan–Chang K', 1, 5000, 10), P('dcn', `Exponent, ${i('n')}`, 'Duncan–Chang n', 0, 1.5, 0.05), P('dcRf', `Failure ratio, ${i('R<sub>f</sub>')}`, 'Duncan–Chang Rf', 0.3, 0.99, 0.05), P('dcphi', `Friction angle ${i('φ′')}, °`, 'Duncan–Chang φ′', 1, 55, 1), P('dcc', `Cohesion ${i('c′')}, kPa`, 'Duncan–Chang c′', 0, 5000, 1), P('dcKb', `Bulk number, ${i('K<sub>b</sub>')}`, 'Duncan–Chang Kb', 1, 5000, 10), P('dcm', `Bulk exponent, ${i('m')}`, 'Duncan–Chang m', 0, 1.5, 0.05)] }
  ];
  const cell = p => `<div data-p="${p.id}"><label for="${p.id}">${p.label}</label><input type="number" id="${p.id}" min="${p.min}" max="${p.max}" step="any" data-s="${p.step}"></div>`;
  const CASMX = `<label class="lab" for="flow" style="display:block;margin:14px 0 4px">Flow rule</label><select id="flow"><option value="ag">Arroyo and Gens (2021)</option><option value="rowe">Rowe, as in Yu (1998)</option></select>
    <div id="mbox" style="margin-top:12px"><div class="g t3">${cell(P('m', `Flow exponent, ${i('m')}`, 'm', 1.01, 10, 0.1))}<div><label for="K0">At-rest coefficient, ${i('K<sub>0</sub>')}</label><input type="number" id="K0" value="0.57" min="0.05" max="0.99" step="0.01"></div></div><button type="button" id="setm" style="margin-top:10px;width:100%;justify-content:center"><span>Set ${i('m')} from ${i('K<sub>0</sub>')}</span></button><p class="small mute" id="mnote" style="margin-top:8px;line-height:1.4" role="status"></p></div>`;
  $('g-test').innerHTML = GROUPS[0].items.map(cell).join('') + `<p class="note" id="enote"></p><button type="button" id="match" class="wide">Match OCR to void ratio</button>`;
  $('groups').innerHTML = GROUPS.slice(1).map((g, j) => `<details class="grp" data-g="${j + 1}"${j < 1 ? ' open' : ''}><summary>${g.title}</summary><div class="g t3">${g.items.map(cell).join('')}</div>${g.id === 'casm' ? CASMX : ''}</details>`).join('');
  $('models').innerHTML = KEYS.map(k => `<label class="chip"><input type="checkbox" id="x-${k}" value="${k}"><span>${glyph(k)}${SoilModels.models[k].name}</span></label>`).join('');
  const ITEMS = [...GROUPS.flatMap(g => g.items.map(p => ({ ...p, for: g.for }))), { ...P('m', '', 'm', 1.01, 10, 0.1), for: ['casm'] }];
  for (const p of ITEMS) { const e = $(p.id), dec = (String(p.step).split('.')[1] || '').length;   // arrow keys move by a sensible step, any value may be typed
    e.addEventListener('keydown', v => { const d = v.key === 'ArrowUp' ? 1 : v.key === 'ArrowDown' ? -1 : 0; if (!d) return; v.preventDefault(); e.value = Math.min(p.max, Math.max(p.min, (parseFloat(e.value) || 0) + d * p.step)).toFixed(Math.max(dec, (e.value.split('.')[1] || '').length)); e.dispatchEvent(new Event('input', { bubbles: true })); }); }

  const SAND = { M: 1.25, nu: .2, lam: .033, kap: .005, N: 2.13, n: 3, r: 10, m: 2.9, nsGam: 1.067, nsLam: .033, nsN: .3, nsChi: 4, nsH0: 100, nsHy: 300, nsG: 50, nsGe: .5, nsR: 1, dmG: 125, dmnu: .05, dme: .934, dml: .019, dmxi: .7, dmm: .01, dmh: 7.05, dmch: .968, dmnb: 1.1, dmA: .704, dmnd: 3.5, mccoh: 0, dcn: .5, dcRf: .85, dcc: 0, dcm: .3, p0: 200, eMax: 25 };
  const CLAY = { ...SAND, mcpsi: 0, dcn: .7, dcRf: .8, dcm: .5, nsGam: 1.9, nsLam: .16, nsH0: 50, nsHy: 0, nsG: 8, nsChi: 1, dme: 1.4, dml: .16, dmG: 30 };
  const PRESETS = {
    'Soft clay, normally consolidated': { ...CLAY, OCR: 1, e0: 1.152, M: 1, nu: .3, lam: .16, kap: .04, N: 3, n: 2, r: 2.5, mcphi: 25, mcE: 5, dcK: 60, dcphi: 25, dcKb: 40, show: ['mcc', 'casm'] },
    'Stiff clay, overconsolidated': { ...CLAY, p0: 60, OCR: 8, e0: .835, M: .9, nu: .3, lam: .1, kap: .025, N: 2.4, n: 3, r: 2.7, mcphi: 23, mccoh: 10, mcE: 8, dcK: 150, dcphi: 23, dcc: 10, dcKb: 100, show: ['occ', 'mcc', 'casm'] },
    'Loose sand': { ...SAND, OCR: 3.5, e0: .92, mcphi: 31, mcpsi: 0, mcE: 20, dcK: 300, dcphi: 31, dcKb: 200, show: ['casm', 'nor', 'dm'] },
    'Dense sand': { ...SAND, OCR: 254, e0: .8, mcphi: 38, mcpsi: 8, mcE: 50, dcK: 900, dcphi: 38, dcKb: 500, show: ['casm', 'nor', 'dm'] }
  };
  $('preset').innerHTML = Object.keys(PRESETS).map(k => `<option>${k}</option>`).join('') + '<option value="own">Your own values</option>';
  const A = Plot($('pa'), 'Stress path'), B = Plot($('pb'), 'Stress–strain'), C = Plot($('pc'), 'Void ratio'), D = Plot($('pd'), 'Pore pressure');
  let R = [], s = null, drain = 'CU', timer = 0;
  const picked = () => KEYS.filter(k => $('x-' + k).checked);

  // sample points, closer together at small strain where the response changes fastest
  const picks = (end, k) => { const o = new Set(); for (let j = 0; j <= k; j++) o.add(Math.round(end * (j / k) ** 1.5)); return [...o]; };
  const pts = (r, end, fx, fy) => picks(end, 260).map(j => ({ x: fx(r.data[j]), y: fy(r.data[j]) }));
  const col = r => LOOK[r.key][0], shape = r => LOOK[r.key][1];
  const range = (a, b, zero) => { const lo = Math.min(...a), hi = Math.max(...a), pad = (hi - lo || Math.abs(hi) || 1) * b; return [zero && lo >= -1e-9 ? 0 : lo - pad, hi + pad]; };

  function check(show) {
    const v = {}, cam = show.some(k => CAM.includes(k));
    for (const p of ITEMS) {
      const x = parseFloat($(p.id).value), used = p.id === 'OCR' ? cam : p.id === 'e0' ? show.some(k => VOID.includes(k)) : !p.for || p.for.some(k => show.includes(k));
      if (used && (!Number.isFinite(x) || x < p.min || x > p.max)) { const box = $(p.id).closest('details'); if (box) box.open = true; return [null, `${p.name} must be between ${p.min.toLocaleString('en-US')} and ${p.max.toLocaleString('en-US')}.`]; }
      v[p.id] = x;
    }
    v.mcc = v.mccoh; v.flow = $('flow').value;
    if (cam) {
      if (v.kap > .95 * v.lam) return [null, 'κ must be below 0.95λ. Swelling lines are flatter than the normal compression line.'];
      if (v.N - v.lam * Math.log(v.p0 * v.OCR) + v.kap * Math.log(v.OCR) <= 1) return [null, 'The Cam Clay values give a void ratio below zero. Increase N, or reduce λ, the initial stress or the OCR.'];
    }
    return [v, ''];
  }
  const stale = on => document.querySelector('#triaxial .tool > div').classList.toggle('stale', on);   // fade results that no longer match the inputs
  const say = t => { $('msg').hidden = !t; $('msg').textContent = t; };
  function layout(show) {
    document.querySelectorAll('[data-g]').forEach(f => { f.hidden = !GROUPS[f.dataset.g].for.some(k => show.includes(k)); });
    const cam = show.filter(k => CAM.includes(k)), oth = show.filter(k => VOID.includes(k));
    document.querySelector('[data-p=OCR]').hidden = !cam.length; document.querySelector('[data-p=e0]').hidden = !oth.length;
    $('match').hidden = $('enote').hidden = !(cam.length && oth.length); $('mbox').hidden = $('flow').value === 'rowe';
    $('key').innerHTML = R.map(r => `<span>${glyph(r.key)}<b style="font-weight:600">${r.name}</b></span>`).join('') + (R.some(r => r.size0) ? '<span><i class="d"></i>Yield surface at the strain shown</span>' : '');
  }
  function solve() {
    cancelAnimationFrame(timer); $('play').textContent = 'Play test';
    drain = document.querySelector('[name=dr]:checked').value;
    const show = picked(), [v, err] = check(show), skip = show.includes('dc') && drain !== 'CD'; s = v;
    stale(!!err || !show.length);
    if (err || !show.length) { layout(show); return say(err || 'Turn on at least one model.'); }
    s.eMax /= 100;
    const run = show.filter(k => k !== 'dc' || !skip);
    const all = run.map(k => SoilModels.run(k, s, { drainage: drain, eMax: s.eMax, steps: 2500 }));
    R = all.filter(r => r.data.length > 1); layout(show);
    const notes = []; if (skip) notes.push('Duncan–Chang is only for drained tests, so it is not shown.');
    for (const r of all) if (r.reason !== 'end') notes.push((r.data.length < 2 ? `${r.name} could not run. ` : `${r.name} stopped at ${+(r.last.ea * 100).toFixed(2)}% axial strain. `) + ({ snapback: 'Beyond this point the axial strain would have to reverse, so a strain-controlled test cannot continue.', stopped: 'The mean effective stress fell almost to zero.', unload: 'It began to unload, which this simulator does not cover.', lost: 'The calculation could not stay on the yield surface.', void: 'The void ratio reached zero.', unstable: 'The soil is too loose for NorSand to carry the initial stress with these values. Lower the void ratio, the initial stress or χtc.', invalid: { casm: 'Rowe’s flow rule is not defined at q/p′ of 3 or more. Use the 2021 flow rule or a lower OCR.', nor: 'Mᵢ or the hardening modulus is not positive at this state. Change the void ratio, N, χtc or Hψ.', dm: s.dmch * s.e0 >= 1 ? 'Its hardening term 1 − ch e is not positive at this void ratio. Lower ch or the void ratio.' : 'The void ratio is outside the range of the model.' }[r.key] }[r.reason]));
    const pull = R.filter(r => r.tension).map(r => r.name); if (pull.length) notes.push(`${pull.join(', ')}: part of the test has a radial effective stress below zero (tension), which most soils cannot carry.`);
    if (/clay/.test($('preset').value) && run.some(k => k === 'nor' || k === 'dm')) notes.push('NorSand and SANISAND are sand models. Their values in the clay examples are placeholders, so calibrate them before using the result.');
    if (s.mcpsi > 0 && run.includes('mc') && drain === 'CU') notes.push('Mohr–Coulomb with a dilation angle above zero gains undrained strength without limit. Set the dilation angle to zero for undrained tests.');
    say(notes.join(' '));
    const cam = R.find(r => CAM.includes(r.key)), oth = R.find(r => VOID.includes(r.key));
    if (cam && oth) { const same = Math.abs(cam.v0 - 1 - s.e0) < .003; $('enote').textContent = same ? '' : `OCR sets the Cam Clay models and CASM to a void ratio of ${(cam.v0 - 1).toFixed(3)}. The other models start at ${s.e0}.`; $('match').hidden = same; }
    $('phi').innerHTML = show.some(k => !['mc', 'dc'].includes(k)) ? `M = ${s.M} corresponds to a critical state friction angle of ${(Math.asin(3 * s.M / (6 + s.M)) * 180 / Math.PI).toFixed(1)}° in triaxial compression.` : '';
    if (!R.length) return stale(true); draw(); table();
    if (!framed) { const used = ITEMS.filter(p => !p.for || p.for.some(k => show.includes(k))); history.replaceState(null, '', location.pathname + '?' + new URLSearchParams([...used.map(p => [p.id, $(p.id).value]), ['flow', s.flow], ['test', drain], ['show', show.join('-')]]) + location.hash); }
  }
  function draw() {
    if (!s || !R.length) return;
    const ea = $('at').value / 1000 * s.eMax, idx = r => { const j = r.data.findIndex(d => d.ea >= ea - 1e-9); return Math.max(1, j < 0 ? r.data.length - 1 : j); };
    $('atv').textContent = (ea * 100).toFixed(1) + '% strain';
    const all = f => R.flatMap(r => picks(r.data.length - 1, 260).map(j => f(r.data[j])));
    const mk = (fx, fy) => R.map(r => ({ pts: pts(r, idx(r), fx, fy), color: col(r), w: 3, name: r.name, hover: true }));
    const dots = (fx, fy) => R.map(r => { const d = r.data[idx(r)]; return { x: fx(d), y: fy(d), color: col(r), shape: shape(r) }; });
    const Pm = d => d.p, Q = d => d.q, E = d => d.ea * 100, kPa = { xunit: ' kPa', yunit: ' kPa' };
    // stress path: zoom to the test when the yield surface is far larger
    const pMax = Math.max(...all(Pm), s.p0) * 1.12, big = Math.max(0, ...R.map(r => r.size0));
    const xm = big && big < 2 * pMax ? Math.max(pMax, big * 1.04) : pMax * 1.15, ym = Math.max(...all(Q)) * 1.22;
    const surf = R.map(r => ({ pts: SoilModels.surface(r.key, r.data[idx(r)], s, 400), color: col(r), w: 1.8, dash: '6 5' })).filter(c => c.pts.length);
    const crit = R.some(r => r.cs), yl = Math.min(ym * .96, xm * .95 * s.M);
    A.set({ x: [0, xm], y: [0, ym], series: [...(crit ? [{ pts: [{ x: 0, y: 0 }, { x: xm, y: xm * s.M }], color: INK, w: 1.6 }] : []), ...surf, ...mk(Pm, Q)], marks: dots(Pm, Q), notes: crit ? [{ x: yl / s.M, y: yl, dx: -8, dy: 4, anchor: 'end', text: 'Critical state' }] : [], xlabel: 'p′ (kPa)', ylabel: 'q (kPa)', xshort: 'p′', yshort: 'q', ...kPa });
    B.set({ x: [0, s.eMax * 100], y: [0, ym], series: mk(E, Q), marks: dots(E, Q), xlabel: 'Axial strain (%)', ylabel: 'q (kPa)', xshort: 'Strain', yshort: 'q', xunit: '%', yunit: ' kPa' });
    // void ratio against ln p' with the normal compression line and each critical state line
    const V = d => d.v - 1, lo = Math.max(.02, Math.min(...all(Pm), s.p0) / 1.6), hi = Math.max(...all(Pm), s.p0) * 1.6, near = R.filter(r => r.cs && r.cs.p > lo).map(r => r.cs.e);
    const vs = [...all(V), ...near], v1 = Math.min(...vs), v2 = Math.max(...vs), half = Math.max((v2 - v1) * .75, .02), vr = [(v1 + v2) / 2 - half, (v1 + v2) / 2 + half];
    const curve = f => Array.from({ length: 61 }, (_, j) => { const p = lo * (hi / lo) ** (j / 60); return { x: p, y: f(p) }; });
    C.set({ x: [lo, hi], y: vr, logx: true, series: [...(R.some(r => CAM.includes(r.key)) ? [{ pts: curve(p => s.N - s.lam * Math.log(p) - 1), color: INK, w: 1.8, name: 'Normal compression line', hover: true }] : []), ...R.filter(r => r.cs).map(r => ({ pts: curve(p => SoilModels.models[r.key].ecs(p, s)), color: col(r), w: 1.6, dash: '3 4', name: r.name + ' critical state line', hover: true })), ...mk(Pm, V)], marks: dots(Pm, V), xlabel: 'p′ (kPa, log scale)', ylabel: 'Void ratio, e', xshort: 'p′', yshort: 'e', xunit: ' kPa', yunit: '' });
    const Y = drain === 'CU' ? d => d.u : d => d.ev * 100, yr = range([0, ...all(Y)], .1, true);
    $('pd').querySelector('h4').textContent = drain === 'CU' ? 'Excess pore pressure' : 'Volumetric strain (compression positive)';
    D.set({ x: [0, s.eMax * 100], y: yr[1] - yr[0] < 1e-6 ? [-1, 1] : yr, series: mk(E, Y), marks: dots(E, Y), xlabel: 'Axial strain (%)', ylabel: drain === 'CU' ? 'Δu (kPa)' : 'Volumetric strain (%)', xshort: 'Strain', yshort: drain === 'CU' ? 'Δu' : 'εv', xunit: '%', yunit: drain === 'CU' ? ' kPa' : '%' });
  }
  function table() {
    const f = (x, d = 1) => (Math.abs(x) < .5 * 10 ** -d ? 0 : x).toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d }).replace('-', '−');
    const end = `at ${+(s.eMax * 100).toFixed(1)}% strain`, at = g => r => r.reason === 'end' ? g(r) : 'not reached';
    const rows = [
      [`Peak ${i('q')}, kPa`, r => f(r.peak.q)], ['Axial strain at peak, %', r => r.last.q > .999 * r.peak.q ? 'no peak' : f(r.peak.ea * 100)],
      [`${i('q')} ${end}, kPa`, at(r => f(r.last.q))], [`${i('p′')} ${end}, kPa`, at(r => f(r.last.p))],
      drain === 'CU' ? [`Excess pore pressure ${end}, kPa`, at(r => f(r.last.u))] : [`Volumetric strain ${end}, %`, at(r => f(r.last.ev * 100, 2))],
      drain === 'CU' && [`Undrained strength ${i('s<sub>u</sub>')} from peak ${i('q')}, kPa`, r => f(r.peak.q / 2)],
      [`${i('q')} at critical state, kPa`, r => r.cs ? f(r.cs.q) : 'none'], [`Initial void ratio ${i('e')}`, r => f(r.v0 - 1, 3)], [`Initial state parameter ${i('ψ<sub>0</sub>')}`, r => r.cs ? f(r.psi, 3) : 'none']
    ].filter(Boolean);
    $('res').innerHTML = `<table><thead><tr><th class="name"></th>${R.map(r => `<th scope="col">${r.name}</th>`).join('')}</tr></thead><tbody>${rows.map(([t, g]) => `<tr><th scope="row" class="name">${t}</th>${R.map(r => `<td>${g(r)}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
  }
  const sheet = sep => {
    const out = [['Model', 'Axial strain (%)', 'Volumetric strain (%)', "p' (kPa)", 'q (kPa)', 'Void ratio', 'Excess pore pressure (kPa)'].join(sep)];
    for (const r of R) picks(r.data.length - 1, 300).forEach(j => { const d = r.data[j]; out.push([r.name, (d.ea * 100).toFixed(4), (d.ev * 100).toFixed(4), d.p.toFixed(3), d.q.toFixed(3), (d.v - 1).toFixed(5), d.u.toFixed(3)].join(sep)); });
    return out.join('\n');
  };
  const copy = async (b, text) => { const was = b.textContent; try { await navigator.clipboard.writeText(text); b.textContent = 'Copied'; } catch { b.textContent = 'Copying is blocked in this browser'; } setTimeout(() => b.textContent = was, 1600); };
  $('cp').onclick = e => R.length && copy(e.target, sheet('\t'));
  $('ln').onclick = e => copy(e.target, location.href.split('#')[0] + '#triaxial');
  $('dl').onclick = () => { if (!R.length) return; const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(['\ufeff' + sheet(',')], { type: 'text/csv' })); a.download = 'triaxial-simulation.csv'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000); };
  if (framed) $('dl').style.display = $('ln').style.display = 'none';
  const load = (p, show) => { for (const x of ITEMS) $(x.id).value = p[x.id]; if (show) KEYS.forEach(k => { $('x-' + k).checked = show.includes(k); }); };
  $('preset').onchange = e => { const p = PRESETS[e.target.value]; if (!p) return; load(p, p.show); $('at').value = 1000; $('mnote').textContent = ''; solve(); };
  $('f').addEventListener('input', e => { if (e.target.id === 'preset' || e.target.id === 'K0') return; if (e.target.type === 'number') $('preset').value = 'own'; if (e.target.id === 'm') $('mnote').textContent = ''; solve(); });
  $('models').addEventListener('change', e => { if (picked().length > 4) { e.target.checked = false; return say('You can compare four models at once. Turn one off first.'); } solve(); });
  $('match').onclick = () => { const [v] = check(picked()), x = v ? SoilModels.ocrFromE(v) : NaN; if (!(x >= 1 && x <= 1e5)) { $('enote').textContent = 'No OCR of 1 or more gives this void ratio with these λ, κ and N values. This soil would be looser than its normal compression line.'; return; } $('OCR').value = +x.toPrecision(4); $('preset').value = 'own'; solve(); };
  $('setm').onclick = () => {
    const [v] = check(picked()), K0 = parseFloat($('K0').value), x = v ? SoilModels.mFromK0(K0, v) : NaN;
    if (!(x >= 1.01 && x <= 10)) { $('mnote').textContent = 'No value of m gives this K₀ with these soil values. Try a K₀ closer to 1 − sin φ′.'; return; }
    $('m').value = x.toFixed(3); $('preset').value = 'own'; solve(); $('mnote').textContent = `m = ${x.toFixed(3)} keeps K₀ = ${K0} in one-dimensional compression.`;
  };
  $('at').oninput = () => { cancelAnimationFrame(timer); $('play').textContent = 'Play test'; draw(); };
  $('play').onclick = () => {
    if ($('play').textContent === 'Pause') { cancelAnimationFrame(timer); $('play').textContent = 'Play test'; return; }
    const from = +$('at').value >= 1000 ? 0 : +$('at').value; let t0 = null; $('play').textContent = 'Pause';
    const f = t => { t0 ??= t; const v = Math.min(1000, from + (t - t0) / 5); $('at').value = v; draw(); if (v < 1000) timer = requestAnimationFrame(f); else $('play').textContent = 'Play test'; };
    timer = requestAnimationFrame(f);
  };
  // first example, then anything given by a shared link
  const u = new URLSearchParams(location.search), first = PRESETS[$('preset').value === 'own' ? Object.keys(PRESETS)[0] : $('preset').value];
  load(first, first.show);
  if (u.has('show')) {
    for (const p of ITEMS) if (u.has(p.id) && Number.isFinite(parseFloat(u.get(p.id)))) $(p.id).value = parseFloat(u.get(p.id));
    const want = u.get('show').split('-').filter(k => KEYS.includes(k)).slice(0, 4); if (want.length) KEYS.forEach(k => { $('x-' + k).checked = want.includes(k); });
    const t = ['CU', 'CD', 'CP'].includes(u.get('test')) && $('dr' + u.get('test')); if (t) t.checked = true;
    if (['ag', 'rowe'].includes(u.get('flow'))) $('flow').value = u.get('flow'); $('preset').value = 'own';
  }
  solve();

  /* ---------------------------------------------------------------- Mohr circle */
  const Mo = Plot($('mp'), 'Mohr circle'), mf = ['sz', 'sx', 'tx', 'co', 'ph', 'th'];
  function mohr() {
    const v = Object.fromEntries(mf.map(k => [k, parseFloat($(k).value)]));
    $('thv').textContent = v.th + '°';
    if (Object.values(v).some(x => !Number.isFinite(x)) || v.co < 0 || v.ph < 0 || v.ph > 60) { $('mm').textContent = 'Enter a number in every box. The friction angle must be between 0 and 60 degrees and cohesion cannot be negative.'; return; }
    const rad = Math.PI / 180, c = (v.sz + v.sx) / 2, h = (v.sz - v.sx) / 2, Rr = Math.hypot(h, v.tx), a = 2 * v.th * rad;
    const sn = c + h * Math.cos(a) + v.tx * Math.sin(a), tn = h * Math.sin(a) - v.tx * Math.cos(a), tp = (Math.atan2(v.tx, h) / 2 / rad + 180) % 180;
    const sp = Math.sin(v.ph * rad), cap = v.co * Math.cos(v.ph * rad) + c * sp, use = cap > 0 ? Rr / cap : Infinity;
    const circ = Array.from({ length: 121 }, (_, i) => ({ x: c + Rr * Math.cos(i * Math.PI / 60), y: Rr * Math.sin(i * Math.PI / 60) }));
    const lo = Math.min(0, c - Rr * 1.12), hi = Math.max(c + Rr * 1.15, Rr * 2, 10), t = Math.tan(v.ph * rad), x0 = t > 0 ? Math.max(lo - hi, -v.co / t) : lo - hi, env = k => [{ x: x0, y: k * (v.co + x0 * t) }, { x: hi * 2, y: k * (v.co + hi * 2 * t) }];
    Mo.set({ equal: Rr * 2.5 || 10, x: [lo, hi], y: [-1, 1], height: Math.min(400, Math.max(270, $('mp').clientWidth * .72)), series: [{ pts: env(1), color: RED, w: 2.5 }, { pts: env(-1), color: RED, w: 2.5 }, { pts: circ, color: BLUE, w: 3, name: 'Mohr circle', hover: true }, { pts: [{ x: c, y: 0 }, { x: sn, y: tn }], color: INK, w: 1.6 }], marks: [{ x: v.sz, y: -v.tx, color: BLUE, hollow: true, r: 5 }, { x: v.sx, y: v.tx, color: BLUE, hollow: true, r: 5 }, { x: sn, y: tn, color: INK, r: 7 }], xlabel: 'Normal stress, σ (kPa)', ylabel: 'Shear stress, τ (kPa)', xshort: 'σ', yshort: 'τ', xunit: ' kPa', yunit: ' kPa' });
    const f = x => (Math.abs(x) < .05 ? 0 : x).toFixed(1).replace('-', '−'), i = x => `<span class="m">${x}</span>`;
    $('mm').style.borderColor = use >= .9995 ? 'var(--red)' : 'var(--ink)';
    $('mm').innerHTML = use >= 1.0005 ? '<b>The circle crosses the strength envelope.</b> The soil cannot carry this stress state.' : use >= .9995 ? '<b>The circle touches the envelope.</b> The element is at failure.' : `<b>Below failure.</b> The circle is ${(use * 100).toFixed(0)}% of the largest one this strength allows at the same mean stress.`;
    $('mr').innerHTML = `<table><tbody>${[[`Major principal stress ${i('σ<sub>1</sub>')}, kPa`, f(c + Rr)], [`Minor principal stress ${i('σ<sub>3</sub>')}, kPa`, f(c - Rr)], ['Largest shear stress, kPa', f(Rr)], ['Plane carrying the major principal stress, degrees from horizontal', Rr < 1e-9 ? 'any' : f(tp)], [`Normal stress on the ${v.th}° plane, kPa`, f(sn)], [`Shear stress on the ${v.th}° plane, kPa`, f(tn)]].map(([a, b]) => `<tr><th scope="row">${a}</th><td>${b}</td></tr>`).join('')}</tbody></table>`;
    // element sketch
    const th = v.th * rad, dx = Math.cos(th), dy = -Math.sin(th), k = 45 / Math.max(Math.abs(dx), Math.abs(dy)), T = Math.sign(v.tx);
    const arr = (x1, y1, x2, y2, col) => { const an = Math.atan2(y2 - y1, x2 - x1), q = d => `${x2 - 10 * Math.cos(an + d)},${y2 - 10 * Math.sin(an + d)}`; return `<path d="M${x1} ${y1}L${x2} ${y2}" stroke="${col}" stroke-width="2.5"/><polygon points="${x2},${y2} ${q(.45)} ${q(-.45)}" fill="${col}"/>`; };
    const N = (val, x1, y1, x2, y2) => val === 0 ? '' : val > 0 ? arr(x1, y1, x2, y2, BLUE) : arr(x2, y2, x1, y1, BLUE);
    let g = `<rect x="85" y="80" width="90" height="90" fill="#d3b784" stroke="${INK}" stroke-width="2"/><path d="M${130 - dx * k} ${125 - dy * k}L${130 + dx * k} ${125 + dy * k}" stroke="${INK}" stroke-width="4"/>`;
    g += N(v.sz, 130, 28, 130, 66) + N(v.sz, 130, 222, 130, 184) + N(v.sx, 32, 125, 71, 125) + N(v.sx, 228, 125, 189, 125);
    if (T) g += arr(130 - 34 * T, 73, 130 + 34 * T, 73, RED) + arr(130 + 34 * T, 177, 130 - 34 * T, 177, RED) + arr(182, 125 + 34 * T, 182, 125 - 34 * T, RED) + arr(78, 125 - 34 * T, 78, 125 + 34 * T, RED);
    const tx = (x, y, t, an = 'middle') => `<text x="${x}" y="${y}" text-anchor="${an}" style="font:15px var(--font);fill:${INK}">${t}</text>`;
    $('el').innerHTML = g + tx(130, 20, `${f(v.sz)} kPa`) + tx(34, 112, f(v.sx)) + tx(226, 112, f(v.sx)) + tx(208, 70, T ? `τ ${f(Math.abs(v.tx))}` : '');
  }
  mf.forEach(k => $(k).addEventListener('input', mohr)); mohr();
  if (location.hash && $(location.hash.slice(1))) $(location.hash.slice(1)).scrollIntoView();
}
