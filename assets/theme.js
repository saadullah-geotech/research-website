/* Runs in the head, before the page is drawn: takes the draft from the editor when the page is shown
   inside it, then applies the colors and font chosen in content.js. */
{
  window.DRAFT = false; window.FILES = {};
  try {                                                      // the editor hands its draft over in the frame's name
    if (window.name.startsWith('site-draft:') && window.parent !== window) { const d = JSON.parse(window.name.slice(11)); window.CONTENT = d.content; window.FILES = d.files; window.DRAFT = d; }
  } catch { /* show the published content */ }
  const lum = h => { const c = [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255).map(v => v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4); return .2126 * c[0] + .7152 * c[1] + .0722 * c[2]; };
  window.contrast = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); };
  const T = CONTENT.theme, hex = (v, d) => /^#[0-9a-f]{6}$/i.test(v) ? v : d, set = (k, v) => document.documentElement.style.setProperty(k, v);
  const brand = hex(T.brand, '#e5182d'), accent = hex(T.accent, '#b9975b'), tint = hex(T.tint, '#f1f2f1'), ink = hex(T.ink, '#000000');
  const on = bg => contrast(bg, '#ffffff') >= contrast(bg, ink) ? '#ffffff' : ink;
  set('--brand', brand); set('--on-brand', on(brand)); set('--accent', accent); set('--on-accent', on(accent)); set('--tint', tint); set('--ink', ink); set('--on-ink', on(ink));
  const solid = contrast(brand, ink) >= 1.6 ? ink : accent; set('--solid', solid); set('--on-solid', on(solid));  // main button on the colored band
  set('--mark', [brand, accent, ink].find(c => contrast(c, '#ffffff') >= 3));    // underlines and markers on white
  set('--font', T.font === 'Archivo' ? 'Archivo, "Helvetica Neue", Arial, sans-serif' : '"Source Sans 3", "Source Sans Pro", Arial, Helvetica, sans-serif');
}
