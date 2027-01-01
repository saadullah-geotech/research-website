/* Small line-chart helper: axes, grid, log x, hover readout. No libraries.
   Options for the lab tools: flipx (large values on the left), flipy (depth downwards), half (upper half of a Mohr circle), fine (every line of a log grid), bands. */
/* Marker shapes, so that models can be told apart without colour. */
window.markPath = (shape, x, y, r) => {
  const poly = (n, a0, k = 1) => 'M' + Array.from({ length: n }, (_, i) => { const a = a0 + i * 2 * Math.PI / n; return (x + r * k * Math.cos(a)).toFixed(1) + ' ' + (y + r * k * Math.sin(a)).toFixed(1); }).join('L') + 'Z';
  return { square: () => poly(4, Math.PI / 4, 1.25), diamond: () => poly(4, 0, 1.3), up: () => poly(3, -Math.PI / 2, 1.35), down: () => poly(3, Math.PI / 2, 1.35), hex: () => poly(6, 0, 1.1), penta: () => poly(5, -Math.PI / 2, 1.2) }[shape]?.() ||
    `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z`;
};
window.Plot = function (box, title) {
  box.classList.add('plot');
  box.innerHTML = `<h4></h4><svg role="img"></svg><div class="tip"></div>`;
  box.querySelector('h4').textContent = title;
  const svg = box.querySelector('svg'), tip = box.querySelector('.tip');
  let o = null, g = null;
  const nice = (lo, hi, n) => {
    const raw = (hi - lo) / n || 1, m = 10 ** Math.floor(Math.log10(raw)), f = raw / m;
    const s = (f < 1.5 ? 1 : f < 3.5 ? 2 : f < 7.5 ? 5 : 10) * m, t = [];
    for (let v = Math.ceil(lo / s - 1e-9) * s; v <= hi + s * 1e-9; v += s) t.push(Math.abs(v) < s * 1e-9 ? 0 : v);
    return { t, s };
  };
  const num = v => { const a = Math.abs(v); return a >= 1000 ? Math.round(v).toLocaleString('en-US') : a >= 100 ? v.toFixed(0) : a >= 10 ? v.toFixed(1) : a >= 1 ? v.toFixed(2) : v.toFixed(3); };
  const tickText = (v, s) => (Math.abs(v) >= 1000 ? v.toLocaleString('en-US') : v.toFixed(Math.max(0, -Math.floor(Math.log10(s) + 1e-9)))).replace('-', '−');

  function draw() {
    if (!o) return;
    const W = Math.max(220, svg.clientWidth), H = o.height || Math.round(Math.min(330, Math.max(230, W * .66)));
    const L = o.left || (Math.max(Math.abs(o.y[0]), Math.abs(o.y[1])) >= 1000 ? 66 : 54), R = 14, T = 10, B = 44;
    let [x0, x1] = o.x, [y0, y1] = o.y;
    if (o.equal) {                                          // same scale on both axes, y centred on zero
      let span = (x1 - x0) * (H - T - B) / (W - L - R);
      if (span < o.equal) { const k = o.equal / span, c = (x0 + x1) / 2, h = (x1 - x0) / 2 * k; x0 = c - h; x1 = c + h; span = o.equal; }
      if (o.half) { y0 = 0; y1 = span; } else { y0 = -span / 2; y1 = span / 2; }
    }
    const X_ = o.logx ? v => L + (Math.log(v) - Math.log(x0)) / (Math.log(x1) - Math.log(x0)) * (W - L - R) : v => L + (v - x0) / (x1 - x0) * (W - L - R);
    const X = o.flipx ? v => L + W - R - X_(v) : X_, Y = o.flipy ? v => T + (v - y0) / (y1 - y0) * (H - T - B) : v => H - B - (v - y0) / (y1 - y0) * (H - T - B);
    g = { X, Y, W, H, L, R, T, B };
    let s = '', yt = nice(y0, y1, Math.max(3, H / 62)), xt;
    if (o.logx) {
      const all = []; for (let d = 10 ** Math.floor(Math.log10(x0)); d <= x1; d *= 10) for (const k of [1, 2, 5]) if (d * k >= x0 * .999 && d * k <= x1 * 1.001) all.push(d * k);
      const few = o.fine || all.length > W / 58 ? all.filter(v => /^1/.test(String(+v.toPrecision(1)).replace(/^0\.0*/, ''))) : all;
      xt = { t: few.length > 1 ? few : all, s: 1 };
    } else xt = nice(x0, x1, Math.max(3, W / 85));
    for (const b of o.bands || []) { const a = X(Math.max(x0, Math.min(x1, b.x0))), c = X(Math.max(x0, Math.min(x1, b.x1))), l = Math.min(a, c), w = Math.abs(a - c); s += `<rect x="${l}" y="${T}" width="${w}" height="${H - T - B}" fill="${b.fill}"/>`; if (w > b.label.length * 7.2) s += `<text x="${l + w / 2}" y="${T + 14}" text-anchor="middle">${b.label}</text>`; }
    if (o.fine && o.logx) for (let d = 10 ** Math.floor(Math.log10(x0)); d <= x1; d *= 10) for (let k = 2; k < 10; k++) if (d * k > x0 && d * k < x1) s += `<line x1="${X(d * k)}" x2="${X(d * k)}" y1="${T}" y2="${H - B}" stroke="#e2e4e3" stroke-width=".7"/>`;
    for (const v of yt.t) s += `<line x1="${L}" x2="${W - R}" y1="${Y(v)}" y2="${Y(v)}" stroke="${v === 0 ? '#85898a' : '#e6e8e7'}"/><text x="${L - 8}" y="${Y(v) + 4.5}" text-anchor="end">${tickText(v, yt.s)}</text>`;
    for (const v of xt.t) s += `<line x1="${X(v)}" x2="${X(v)}" y1="${T}" y2="${H - B}" stroke="#e6e8e7"/><text x="${X(v) > W - R - 6 && (v >= 1000 || v < .01) ? W - 2 : X(v)}" y="${H - B + 18}" text-anchor="${X(v) > W - R - 6 && (v >= 1000 || v < .01) ? 'end' : 'middle'}">${o.logx ? (+v.toPrecision(2)).toLocaleString('en-US', { maximumFractionDigits: 6 }) : tickText(v, xt.s)}</text>`;
    s += `<line x1="${L}" x2="${L}" y1="${T}" y2="${H - B}" stroke="#85898a"/>`;
    if (y0 >= 0 || o.flipy) s += `<line x1="${L}" x2="${W - R}" y1="${H - B}" y2="${H - B}" stroke="#85898a"/>`;
    s += `<text class="lab" x="${(L + W - R) / 2}" y="${H - 5}" text-anchor="middle">${o.xlabel}</text><text class="lab" transform="translate(13 ${(T + H - B) / 2}) rotate(-90)" text-anchor="middle">${o.ylabel}</text>`;
    const id = 'c' + Math.random().toString(36).slice(2, 8);
    s += `<clipPath id="${id}"><rect x="${L}" y="${T - 4}" width="${W - L - R + 4}" height="${H - T - B + 8}"/></clipPath><g clip-path="url(#${id})">`;
    for (const c of o.series) {
      const d = c.pts.filter(p => Number.isFinite(X(p.x)) && Number.isFinite(Y(p.y))).map((p, i) => (i ? 'L' : 'M') + X(p.x).toFixed(1) + ' ' + Y(p.y).toFixed(1)).join('');
      if (d) s += `<path d="${d}" fill="none" stroke="${c.color}" stroke-width="${c.w || 2.5}" stroke-linejoin="round" ${c.dash ? `stroke-dasharray="${c.dash}"` : ''} ${c.fade ? `opacity="${c.fade}"` : ''}/>`;
    }
    for (const m of o.marks || []) s += `<path d="${markPath(m.shape, X(m.x), Y(m.y), m.r || 5.5)}" fill="${m.hollow ? '#fff' : m.color}" stroke="${m.hollow ? m.color : '#fff'}" stroke-width="2"/>`;
    s += '</g>';
    for (const t of o.notes || []) s += `<text class="lab" x="${X(t.x) + (t.dx || 0)}" y="${Y(t.y) + (t.dy || 0)}" text-anchor="${t.anchor || 'start'}" style="paint-order:stroke;stroke:#fff;stroke-width:4px">${t.text}</text>`;
    s += `<g class="hov"></g>`;
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`); svg.style.height = H + 'px'; svg.innerHTML = s;
    svg.setAttribute('aria-label', o.alt || box.querySelector('h4').textContent);
  }
  function hover(e) {
    if (!g) return;
    const b = svg.getBoundingClientRect(), mx = (e.clientX - b.left) * g.W / b.width, my = (e.clientY - b.top) * g.H / b.height;
    let best = null;
    for (const c of o.series) if (c.hover) for (const p of c.pts) {
      const d = Math.hypot(g.X(p.x) - mx, (g.Y(p.y) - my));
      if (!best || d < best.d) best = { d, p, c };
    }
    const h = svg.querySelector('.hov');
    if (!best || best.d > 60) return leave();
    const px = g.X(best.p.x), py = g.Y(best.p.y);
    h.innerHTML = `<circle cx="${px}" cy="${py}" r="5" fill="${best.c.color}" stroke="#fff" stroke-width="2"/>`;
    tip.innerHTML = `<b>${esc(best.c.name)}</b><br>${o.xshort} = ${num(best.p.x)}${o.xunit}<br>${o.yshort} = ${num(best.p.y)}${o.yunit}`;
    tip.style.display = 'block';
    const sx = px * b.width / g.W, top = svg.offsetTop + py * b.height / g.H;
    tip.style.left = Math.max(0, Math.min(b.width - tip.offsetWidth, sx + (sx > b.width / 2 ? -tip.offsetWidth - 14 : 14))) + 'px';
    tip.style.top = Math.max(0, top - tip.offsetHeight - 10) + 'px';
  }
  function leave() { tip.style.display = 'none'; const h = svg.querySelector('.hov'); if (h) h.innerHTML = ''; }
  svg.addEventListener('pointermove', hover); svg.addEventListener('pointerdown', hover); svg.addEventListener('pointerleave', leave);
  let lastW = 0; const ro = new ResizeObserver(() => { if (svg.clientWidth !== lastW) { lastW = svg.clientWidth; draw(); } }); ro.observe(svg);
  return { set(opts) { o = opts; leave(); draw(); } };
};
