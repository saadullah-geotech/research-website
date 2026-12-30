/* Home page drawing: road, truck, bridge and river, with one label per research topic.
   Also the transitional soil sketch, which the Research page uses on its own. Nothing here is test data. */
window.SoilSketch = function (x, y, w, h, stacked) {          // two close-ups of one soil and a compression sketch, drawn inside a box
  let seed = 23; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647, f = n => n.toFixed(1);
  const fs = stacked ? 24 : 15, r = Math.min(h - fs * 2.6, w * .27) / 2, cy = y + r + 4;
  const lens = (cx, gap, name, id) => {                       // same grain sizes, packed with wide or narrow gaps
    const g = []; for (let k = 0; k < 5200; k++) {
      const a = rnd() * 6.283, d = Math.sqrt(rnd()) * (r + 8), R = r * (k < 1700 ? .17 + rnd() * .07 : .07 + rnd() * .05), px = Math.cos(a) * d, py = Math.sin(a) * d;
      if (g.every(o => Math.hypot(o.x - px, o.y - py) > o.R + R + gap * r)) g.push({ x: px, y: py, R });
    }
    let s = `<clipPath id="${id}"><circle cx="${f(cx)}" cy="${f(cy)}" r="${f(r)}"/></clipPath><circle cx="${f(cx)}" cy="${f(cy)}" r="${f(r)}" fill="${gap > .03 ? '#e4eff5' : '#c9a873'}"/><g clip-path="url(#${id})">`;
    for (let k = 0; k < 420; k++) {                           // clay and silt around the grains
      const o = g[Math.floor(rnd() * g.length)], a = rnd() * 6.283, d = o.R + rnd() * gap * r * 1.1 + r * .012, px = cx + o.x + Math.cos(a) * d, py = cy + o.y + Math.sin(a) * d, t = a + 1.57 + (rnd() - .5), l = r * .05;
      s += `<path d="M${f(px - Math.cos(t) * l)} ${f(py - Math.sin(t) * l)}L${f(px + Math.cos(t) * l)} ${f(py + Math.sin(t) * l)}" stroke="#8a5a2b" stroke-width="${f(r * .03)}" stroke-linecap="round"/>`;
    }
    for (const o of g) { const n = 9, a0 = rnd() * 6; let p = ''; for (let i = 0; i < n; i++) { const a = a0 + i / n * 6.283, q = o.R * (.9 + rnd() * .14); p += f(cx + o.x + Math.cos(a) * q) + ',' + f(cy + o.y + Math.sin(a) * q) + ' '; } s += `<polygon points="${p}" fill="${o.R > r * .13 ? '#ecd9ad' : '#d2bd95'}" stroke="#5d4522" stroke-width="${f(r * .018)}" stroke-linejoin="round"/>`; }
    return s + `</g><circle cx="${f(cx)}" cy="${f(cy)}" r="${f(r)}" fill="none" stroke="#000" stroke-width="3"/><text x="${f(cx)}" y="${f(cy + r + fs * 1.35)}" text-anchor="middle" style="font:650 ${fs}px var(--font);fill:#000">${name}</text>`;
  };
  const x1 = x + r + 2, x2 = x1 + 2 * r + w * .035, px = x2 + r + w * .085, pw = x + w - px - 4, top = y + 4, bot = cy + r, X = t => px + t * pw, Y = e => top + e * (bot - top);
  // both curves steepen to the same slope and never meet
  const line = (e0, k) => { let p = ''; for (let i = 0; i <= 40; i++) { const t = i / 40, e = e0 + .1 * t + .46 * Math.log(1 + Math.exp((t - k) * 14)) / 14; p += (i ? 'L' : 'M') + f(X(.03 + t * .94)) + ' ' + f(Y(e)); } return p; };
  const txt = (tx, ty, t, extra = '') => `<text x="${f(tx)}" y="${f(ty)}" style="font:500 ${fs}px var(--font);fill:#000" ${extra}>${t}</text>`;
  return lens(x1, .075, 'Loose', 'ln1' + (stacked ? 's' : 'w')) + lens(x2, .012, 'Dense', 'ln2' + (stacked ? 's' : 'w')) +
    `<path d="M${f(px)} ${f(top)}V${f(bot)}H${f(px + pw)}" fill="none" stroke="#000" stroke-width="2"/><path d="${line(.1, .35)}" fill="none" stroke="#1f63a8" stroke-width="${stacked ? 6 : 4}"/><path d="${line(.46, .62)}" fill="none" stroke="#c0142c" stroke-width="${stacked ? 6 : 4}"/>` +
    txt(X(.12), Y(.09) - 1, 'Loose') + txt(X(.12), Y(.46) - 3, 'Dense') + txt(px + pw / 2, bot + fs * 1.35, stacked ? 'Stress' : 'Stress (log scale)', 'text-anchor="middle"') + txt(0, 0, 'Void ratio', `text-anchor="middle" transform="translate(${f(px - fs * .55)} ${f((top + bot) / 2)}) rotate(-90)"`);
};

window.Ground = function (G) {
  let last = 0, park = 0, W = 0, wide = true, run = 0, wasSeen = false;
  const f = n => n.toFixed(1), still = matchMedia('(prefers-reduced-motion:reduce)').matches;
  const TRUCK = `<g class="body"><path d="M4 -78H142L132 -26H12Z" fill="#c8102e" stroke="#000" stroke-width="2.5" stroke-linejoin="round"/><path d="M34 -77 40 -28M66 -77 69 -28M98 -77 98 -28" stroke="#8f0a1f" stroke-width="4"/><path d="M12 -79Q30 -98 48 -91Q66 -106 86 -94Q108 -102 136 -79Z" fill="#33302c"/><g fill="#6f675a"><circle cx="36" cy="-87" r="3"/><circle cx="60" cy="-92" r="3.4"/><circle cx="82" cy="-87" r="2.6"/><circle cx="106" cy="-88" r="3.2"/></g>
      <path d="M0 -26H206V-17H0Z" fill="#222"/><path d="M152 -26V-84H180Q190 -84 193 -76L200 -54 212 -50Q217 -48 217 -42V-20H152Z" fill="#fff" stroke="#000" stroke-width="2.5" stroke-linejoin="round"/><path d="M161 -76H179Q184 -76 186 -71L191 -54H161Z" fill="#a9cfe4" stroke="#000" stroke-width="2"/><path d="M152 -40H217" stroke="#c8102e" stroke-width="5"/><path d="M161 -48h11" stroke="#000" stroke-width="2.5"/><rect x="211" y="-36" width="7" height="9" fill="#f6c445" stroke="#000" stroke-width="1.5"/><path d="M147 -88V-28" stroke="#555" stroke-width="5"/></g>` +
    [34, 68, 188].map(x => `<g transform="translate(${x} -15)"><g class="wheel"><circle r="15" fill="#1b1b1b"/><circle r="7.5" fill="#cdd0cf"/><path d="M-6 0H6M0 -6V6" stroke="#444" stroke-width="2"/></g></g>`).join('');

  function draw() {
    const cw = G.clientWidth; if (!cw) return; wide = cw >= 980; const nw = wide ? Math.min(cw, 2200) : 720; if (nw === last) return; last = nw; W = nw;
    let seed = 7; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647, pick = a => () => a[Math.floor(rnd() * a.length)];
    const H = wide ? 640 : 860, top = 150, crest = W * (wide ? .57 : .56), toe = crest + 118, A = top + 22, B = A + 66, D = B + 74, water = wide ? 268 : 262, bed = wide ? 392 : 372, pier = W * (wide ? .8 : .84), hole = wide ? 128 : 84, deep = bed + (wide ? 74 : 58);
    const slope = y => crest + (y - top) * (toe - crest) / (bed - top), has = k => RESEARCH.find(r => r.spot === k);
    const stones = (x0, x1, y0, y1, d, col) => {
      let o = ''; const rows = Math.max(1, Math.round((y1 - y0) / (d * .86))), st = (y1 - y0) / rows;
      for (let r = 0; r < rows; r++) for (let x = x0 + (r % 2 ? 0 : d / 2); x < x1 + d; x += d) {
        const n = 6 + Math.floor(rnd() * 3), a0 = rnd() * 6, cx = x + (rnd() - .5) * d * .16, cy = y0 + (r + .5) * st; let p = '';
        for (let i = 0; i < n; i++) { const a = a0 + i / n * 6.283, q = d * (.46 + rnd() * .1); p += f(cx + Math.cos(a) * q) + ',' + f(cy + Math.sin(a) * q * st / d * 1.08) + ' '; }
        o += `<polygon points="${p}" fill="${col()}"/>`;
      } return o;
    };
    let s = `<defs><linearGradient id="sky" x2="0" y2="1"><stop stop-color="#dfe9ee"/><stop offset="1" stop-color="#fbfcfc"/></linearGradient><linearGradient id="wat" x2="0" y2="1"><stop stop-color="#9cc8df"/><stop offset="1" stop-color="#5e9dbf"/></linearGradient><linearGradient id="blb" x2="0" y2="1"><stop stop-color="#c8102e" stop-opacity=".5"/><stop offset="1" stop-color="#c8102e" stop-opacity="0"/></linearGradient>
      <clipPath id="emb"><path d="M0 ${top}H${f(crest)}L${f(toe)} ${bed}C${f(toe + 46)} ${bed + 70} ${f(toe - 70)} ${bed + 130} ${f(toe - 26)} ${H}H0Z"/></clipPath></defs><rect width="${W}" height="${water + 6}" fill="url(#sky)"/>`;
    // far bank
    let hill = `M0 ${top + 4}`; for (let x = 0; x <= W; x += 46) hill += `Q${x + 23} ${f(104 + rnd() * 26)} ${x + 46} ${f(122 + rnd() * 14)}`; s += `<path d="${hill}V${water + 4}H0Z" fill="#c3cfc9"/>`;
    for (let x = crest + 30; x < W; x += 26 + rnd() * 34) { const h = 20 + rnd() * 26; s += `<ellipse cx="${f(x)}" cy="${f(water - 16 - h / 2)}" rx="${f(h * .46)}" ry="${f(h * .62)}" fill="${pick(['#8fa79a', '#9db3a6', '#82998d'])()}"/>`; }
    s += `<rect x="${f(crest)}" y="${water - 18}" width="${f(W - crest)}" height="20" fill="#a7b9ae"/>`;
    // river
    s += `<rect x="${f(crest)}" y="${water}" width="${f(W - crest)}" height="${deep - water + 10}" fill="url(#wat)"/><path d="M${f(crest)} ${water}H${W}" stroke="#1f63a8" stroke-width="3"/>`;
    for (let i = 0; i < (wide ? 12 : 6); i++) { const x = toe + 6 + rnd() * (W - toe - 60), y = water + 18 + rnd() * (bed - water - 40); if (Math.abs(x + 24 - pier) > 52) s += `<path d="M${f(x)} ${f(y)}q12 -7 24 0t24 0" fill="none" stroke="#fff" stroke-width="2.5" stroke-linecap="round" opacity=".85"/>`; }
    // river bed with the scour hole
    const bedPath = `M${f(toe - 60)} ${bed}H${f(pier - hole)}C${f(pier - hole * .55)} ${bed} ${f(pier - 62)} ${deep} ${f(pier - 24)} ${deep}H${f(pier + 26)}C${f(pier + 66)} ${deep} ${f(pier + hole * .8)} ${bed - 10} ${f(pier + hole * 1.25)} ${bed - 6}Q${f(pier + hole * 1.6)} ${bed} ${W + 4} ${bed}V${H}H${f(toe - 60)}Z`;
    s += `<clipPath id="bd"><path d="${bedPath}"/></clipPath><path d="${bedPath}" fill="#a5835a"/><g clip-path="url(#bd)">`;
    for (let i = 0; i < W * .32; i++) { const x = toe - 60 + rnd() * (W - toe + 60), y = bed + rnd() * (H - bed); s += `<path d="M${f(x)} ${f(y)}h${f(8 + rnd() * 10)}" stroke="#6d5030" stroke-width="2" opacity=".75"/>`; }
    s += `<path d="M${f(toe - 60)} ${bed + 126}Q${f(pier - 60)} ${bed + 148} ${W} ${bed + 118}V${H}H${f(toe - 60)}Z" fill="#8d6d48"/></g><path d="${bedPath}" fill="none" stroke="#3c2a14" stroke-width="3"/>`;
    // embankment: natural ground, lightweight fill, base course, asphalt
    s += `<g clip-path="url(#emb)"><rect width="${f(toe + 60)}" height="${H}" fill="#d3b784"/>`;
    for (let i = 0; i < W * .95; i++) { const x = rnd() * (toe + 40), y = D + 6 + rnd() * (H - D); s += i % 4 ? `<circle cx="${f(x)}" cy="${f(y)}" r="${f(1.2 + rnd() * 1.8)}" fill="${pick(['#8a6a35', '#f0e0bb', '#a98546'])()}"/>` : `<path d="M${f(x)} ${f(y)}l9 ${f(rnd() * 4 - 2)}" stroke="#8a5a2b" stroke-width="2"/>`; }
    s += `<rect y="${B + 4}" width="${f(toe)}" height="${D - B - 4}" fill="#59666a"/>` + stones(-10, toe, B + 5, D - 1, 26, pick(['#cbd7d8', '#b4c3c5', '#dfe7e6', '#a5b7ba']));
    s += `<rect y="${A}" width="${f(toe)}" height="${B - A}" fill="#5d5546"/>` + stones(-10, crest / 2, A + 1, B - 3, 16, pick(['#c9bfa8', '#26231f', '#26231f', '#b3a78c', '#3a352e'])) + stones(crest / 2 + 8, toe, A + 1, B - 3, 16, pick(['#d3c9b2', '#e4dcca', '#b9ad92']));
    s += `<path d="M0 ${B}H${f(toe)}" stroke="#fff" stroke-width="9"/><path d="M0 ${B}H${f(toe)}" stroke="#c0142c" stroke-width="7" stroke-dasharray="15 5"/>`;
    s += `<g id="bulb" opacity="0">${[1, .68, .4].map(k => `<path d="M${f(-50 * k)} 0C${f(-190 * k)} ${f(110 * k)} ${f(-120 * k)} ${f(235 * k)} 0 ${f(235 * k)}S${f(190 * k)} ${f(110 * k)} ${f(50 * k)} 0Z" fill="url(#blb)" stroke="#c8102e" stroke-opacity=".55" stroke-width="1.5"/>`).join('')}</g>`;
    s += `<rect y="${top}" width="${f(toe)}" height="12" fill="#1d1d1d"/><rect y="${top + 12}" width="${f(toe)}" height="10" fill="#45423e"/></g><path d="M0 ${D}H${f(slope(D))}" stroke="#3c2a14" stroke-width="2"/>`;
    // grass and riprap on the slope
    for (let y = top + 24; y < water - 6; y += 9) { const x = slope(y); s += `<path d="M${f(x)} ${y}l5 -10M${f(x + 1)} ${y + 1}l11 -6" stroke="#5f7f5a" stroke-width="2.5" stroke-linecap="round"/>`; }
    for (let y = water; y < bed; y += 13) { const x = slope(y); s += `<ellipse cx="${f(x + 5)}" cy="${f(y + 4)}" rx="${f(9 + rnd() * 4)}" ry="${f(7 + rnd() * 2)}" fill="${pick(['#9a9d9c', '#b7bab9', '#83878a'])()}" stroke="#333" stroke-width="1.5"/>`; }
    s += `<path d="M0 ${top}H${f(crest)}L${f(toe)} ${bed}" fill="none" stroke="#000" stroke-width="2.5"/><path d="M${f(toe)} ${bed}C${f(toe + 46)} ${bed + 70} ${f(toe - 70)} ${bed + 130} ${f(toe - 26)} ${H}" fill="none" stroke="#3c2a14" stroke-width="2.5"/>`;
    // bridge: pile, pier, cap, girders, deck
    const con = 'fill="#e6e5e0" stroke="#000" stroke-width="2.5" stroke-linejoin="round"', girder = top + 40;
    s += `<path d="M${f(crest - 10)} ${top}V${top + 66}H${f(crest + 26)}V${girder + 4}" ${con}/>`;
    for (const c of wide && W - pier > 330 ? [pier, pier + 300] : [pier]) {
      const main = c === pier, base = main ? deep + 26 : bed + 30;
      s += `<rect x="${f(c - 32)}" y="${base}" width="64" height="22" ${con}/>${[-20, 0, 20].map(d => `<rect x="${f(c + d - 4)}" y="${base + 22}" width="8" height="${H - base}" fill="#8b8f90" stroke="#000" stroke-width="1.5"/>`).join('')}<path d="M${f(c - 15)} ${girder + 22}H${f(c + 15)}V${base}H${f(c - 15)}Z" ${con}/><path d="M${f(c + 7)} ${girder + 24}V${base - 2}" stroke="#bdbcb5" stroke-width="9"/><path d="M${f(c - 52)} ${girder}H${f(c + 52)}L${f(c + 34)} ${girder + 24}H${f(c - 34)}Z" ${con}/>`;
    }
    s += `<rect x="${f(crest - 2)}" y="${top + 14}" width="${f(W - crest + 8)}" height="26" fill="#7d8486" stroke="#000" stroke-width="2.5"/><path d="M${f(crest)} ${top + 33}H${W}" stroke="#596063" stroke-width="5"/>`; for (let x = crest + 34; x < W; x += 58) s += `<path d="M${f(x)} ${top + 16}v22" stroke="#4c5254" stroke-width="3"/>`;
    s += `<rect x="${f(crest - 6)}" y="${top}" width="${f(W - crest + 12)}" height="14" fill="#d5d4ce" stroke="#000" stroke-width="2.5"/><path d="M${f(crest - 4)} ${top + 3}H${W}" stroke="#1d1d1d" stroke-width="6"/>`;
    // flow and the vortex that digs the hole
    const arrow = (d, w = 4) => `<path d="${d}" fill="none" stroke="#fff" stroke-width="${w + 4}" stroke-linecap="round" opacity=".55"/><path d="${d}" fill="none" stroke="#0f4675" stroke-width="${w}" stroke-linecap="round" marker-end="url(#ah)"/>`;
    s += `<defs><marker id="ah" viewBox="0 0 10 10" refX="6" refY="5" markerWidth="4" markerHeight="4" orient="auto-start-reverse"><path d="M0 0 10 5 0 10Z" fill="#0f4675"/></marker></defs>` + arrow(`M${f(Math.max(pier - hole - 26, slope(water + 52) + 24))} ${water + 52}H${f(pier - 48)}`) + arrow(`M${f(pier - 32)} ${water + 62}V${deep - 30}`) + arrow(`M${f(pier - 34)} ${deep - 14}C${f(pier - 62)} ${deep - 14} ${f(pier - 74)} ${deep - 44} ${f(pier - 52)} ${deep - 48}`, 3.5);
    // transitional soil close-up
    const soil = has('soil');
    if (soil) {
      const st = !wide, bw = wide ? Math.min(560, crest - 60) : W - 48, bh = wide ? 262 : 352, bx = wide ? 30 : 24, by = H - bh - (wide ? 22 : 20), tx = wide ? bx + bw * .5 : W * .28;
      s += `<path d="M${f(tx - 14)} ${D + 26}L${f(bx + 26)} ${by}H${f(bx + bw - 26)}L${f(tx + 14)} ${D + 26}Z" fill="#fff" opacity=".45"/><circle cx="${f(tx)}" cy="${D + 20}" r="13" fill="#fff" fill-opacity=".6" stroke="#000" stroke-width="3"/>`;
      s += `<a href="research.html#${esc(soil.key)}" class="lnk"${E('research.' + soil.i)}><title>${esc(soil.title)}</title><rect class="box" x="${bx}" y="${by}" width="${f(bw)}" height="${bh}" rx="5" fill="#fff" stroke="#000" stroke-width="2.5"/>
        <circle class="dot" cx="${bx + (st ? 38 : 26)}" cy="${by + (st ? 38 : 26)}" r="${st ? 23 : 15}"/><text class="let2" x="${bx + (st ? 38 : 26)}" y="${by + (st ? 47 : 32)}" style="font-size:${st ? 26 : 17}px">${soil.letter}</text><text x="${bx + (st ? 74 : 50)}" y="${by + (st ? 47 : 32)}" style="font:750 ${st ? 29 : 18}px var(--font);fill:#000">${esc(soil.title)}</text>
        <text x="${bx + 16}" y="${by + (st ? 88 : 58)}" style="font:400 ${st ? 23 : 15}px var(--font);fill:#333">${st ? 'Same soil, two densities: they stay apart. Sketch, not data.' : 'The same soil, loose and dense, stays apart under load. Sketch, not data.'}</text>${SoilSketch(bx + 16, by + (st ? 108 : 74), bw - 32, bh - (st ? 122 : 84), st)}</a>`;
    }
    // truck, then the guard rail in front of it
    s += `<g id="truck" tabindex="0" role="button" aria-label="Drive the truck across the bridge"><title>Click to drive the truck across the bridge</title><rect x="-6" y="-112" width="234" height="114" fill="transparent"/>${TRUCK}</g>`;
    s += `<g pointer-events="none"><path d="M${f(crest)} ${top - 20}H${W}M${f(crest)} ${top - 11}H${W}" stroke="#4c5254" stroke-width="3"/>`; for (let x = crest + 4; x < W; x += 44) s += `<path d="M${f(x)} ${top - 24}V${top}" stroke="#4c5254" stroke-width="4"/>`; s += '</g>';
    // topic labels
    const at = { 'base-left': [16, A + 25, crest / 2 - 20], 'base-right': [crest / 2 + 16, A + 25, crest / 2 - 60], geotextile: [wide ? crest * .3 : crest * .3, B, crest * .4], fill: [16, B + (wide ? 44 : 46), crest * .55], river: [wide ? pier + 50 : W - 62, wide ? deep + 46 : bed + 12, W - pier - 56] };
    s += RESEARCH.filter(k => at[k.spot]).map(k => {
      const [x, y, room] = at[k.spot], name = k.label || k.title, tw = name.length * 8.3 + 52, full = wide && tw <= room, R = wide ? 15 : 25;
      return `<a href="research.html#${esc(k.key)}" class="lnk"${E('research.' + k.i)}><title>${esc(k.title)}</title>${full ? `<rect class="box" x="${f(x)}" y="${f(y - 17)}" width="${f(tw)}" height="34" rx="17" fill="#fff" stroke="#000" stroke-width="2"/><text x="${f(x + 38)}" y="${f(y + 5.5)}" style="font:650 16px var(--font);fill:#000">${esc(name)}</text>` : `<circle cx="${f(x + 17)}" cy="${f(y)}" r="${R + 3}" fill="#fff"/>`}<circle class="dot" cx="${f(x + 17)}" cy="${f(y)}" r="${full ? 13 : R}"/><text class="let2" x="${f(x + 17)}" y="${f(y + (wide ? 5.5 : 9))}" style="font-size:${wide ? 16 : 27}px">${k.letter}</text></a>`;
    }).join('');
    G.setAttribute('viewBox', `0 0 ${W} ${H}`); G.innerHTML = s; park = crest * (wide ? .6 : .34); place(still || wasSeen ? park : -260);
    const t = G.querySelector('#truck'); t.onclick = () => drive(true); t.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); drive(true); } };
  }
  let pos = 0;
  function place(x) {
    pos = x; const crest = W * (wide ? .57 : .56), t = G.querySelector('#truck'), b = G.querySelector('#bulb'); if (!t) return;
    t.setAttribute('transform', `translate(${f(x)} 150)`); G.querySelectorAll('.wheel').forEach(w => w.setAttribute('transform', `rotate(${f(x / 15 * 57.3 % 360)})`));
    const c = x + 51; b.setAttribute('transform', `translate(${f(c)} 172)`); b.setAttribute('opacity', f(Math.max(0, Math.min(1, (c + 60) / 120, (crest - 40 - c) / 90))));
  }
  function go(to, ms, then) { cancelAnimationFrame(run); const from = pos; let t0 = null; const step = t => { t0 ??= t; const k = Math.min(1, (t - t0) / ms), e = then ? k * k * (1.6 - .6 * k) : 1 - (1 - k) ** 2.4; place(from + (to - from) * e); if (k < 1) run = requestAnimationFrame(step); else if (then) then(); }; run = requestAnimationFrame(step); }
  function drive() { if (still) return; go(W + 60, (W + 60 - pos) * (wide ? 3.6 : 5), () => { place(-260); go(park, 2200); }); }   // over the bridge, then back in from the left
  const ro = new ResizeObserver(draw); ro.observe(G); draw();
  const io = new IntersectionObserver(e => { if (e.some(x => x.isIntersecting)) { io.disconnect(); wasSeen = true; if (!still) go(park, 2400); } }, { threshold: .25 }); io.observe(G);
};
