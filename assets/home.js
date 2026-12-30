/* Home page: live stress path, ground cross-section, topic list, latest papers and news. */
{
  const $ = i => document.getElementById(i), BLUE = '#1f63a8', RED = '#c0142c';
  $('tag').textContent = SITE.tagline; if (DRAFT) $('tag').dataset.e = 'site.tagline';

  /* ---- stress path panel ---- */
  const plot = Plot($('hp'), 'Triaxial compression of a soft clay: effective stress path');
  const s = { M: 1, lam: .16, kap: .04, N: 3, nu: .3, n: 2, r: 2.5, flow: 'ag', m: 2.9, p0: 200, OCR: 1 };
  let timer = 0;
  const thin = (d, end) => { const o = []; for (let j = 0; j < 140; j++) { const i = Math.round(end * (j / 140) ** 2.5); o.push({ x: d[i].p, y: d[i].q }); } o.push({ x: d[end].p, y: d[end].q }); return o; };
  const show = part => {
    const dr = document.querySelector('[name=dr]:checked').value;
    s.OCR = +$('ocr').value; s.p0 = 200 / s.OCR; $('ocrv').textContent = s.OCR.toFixed(1).replace('.0', '');
    const R = ['mcc', 'casm'].map(k => SoilModels.run(k, s, { drainage: dr, eMax: .3, steps: 1500 }));
    const series = [], marks = [];
    R.forEach((r, i) => {
      const c = i ? RED : BLUE, end = Math.max(1, Math.round((r.data.length - 1) * part)), z = r.data[end];
      series.push({ pts: SoilModels.surface(r.key, r.x0, s), color: c, w: 1.8, dash: '6 5' }, { pts: thin(r.data, end), color: c, w: 3.5, name: r.name, hover: true });
      marks.push({ x: z.p, y: z.q, color: c });
    });
    const xm = Math.max(220, ...R.map(r => r.last.p * 1.05)), ym = Math.max(135, ...R.map(r => r.peak.q * 1.08));
    series.unshift({ pts: [{ x: 0, y: 0 }, { x: xm, y: xm * s.M }], color: '#17150f', w: 1.8 });
    const yl = Math.min(ym * .93, xm * .93);
    plot.set({ x: [0, xm], y: [0, ym], series, marks, notes: [{ x: yl / s.M, y: yl, dx: -10, dy: 2, anchor: 'end', text: 'Critical state line' }], xlabel: 'Mean effective stress, p′ (kPa)', ylabel: 'Deviator stress, q (kPa)', xshort: 'p′', yshort: 'q', xunit: ' kPa', yunit: ' kPa' });
  };
  const play = () => {
    cancelAnimationFrame(timer);
    if (matchMedia('(prefers-reduced-motion:reduce)').matches) return show(1);
    const t0 = performance.now(), f = t => { const k = Math.max(0, Math.min(1, (t - t0) / 1500)); show(.004 + .996 * k ** 2.2); if (k < 1) timer = requestAnimationFrame(f); }; f(t0);
  };
  $('ocr').addEventListener('input', () => { cancelAnimationFrame(timer); show(1); });
  document.querySelectorAll('[name=dr]').forEach(e => e.addEventListener('change', play));
  play();

  Ground($('gs'));                                           // drawing in ground.js

  $('topics').innerHTML = RESEARCH.map(r => `<a href="research.html#${esc(r.key)}"${E('research.' + r.i + '.short')}><span class="let" aria-hidden="true">${r.letter}</span><div><h3>${esc(r.title)}</h3><p>${esc(r.short)}</p></div></a>`).join('');
  $('papers').innerHTML = PUBLICATIONS.slice(0, 4).map((p, i) => `<li${E('publications.' + i)}><b><a href="${pubLink(p)}">${esc(p.title)}</a></b><span class="small mute">${esc(p.venue)}, ${p.year}</span></li>`).join('');
  $('news').innerHTML = NEWS.slice(0, 5).map((n, i) => `<li${E('news.' + i)}><b>${n.url ? `<a href="${link(n.url)}">${esc(n.title)}</a>` : esc(n.title)}</b><span class="small mute">${esc(n.date)}</span></li>`).join('');
}
