/* One notice for every result, printout and file of the tools. Change the wording here and in the .discl lines of the tool pages. */
window.NOTICE = (() => {
  const text = 'For academic and learning purposes only. These results must not be used, in any form, for design, construction, safety decisions or any other practical purpose.', BOM = '\ufeff';
  const line = `"Notice","${text}"`, xml = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
  /* lines of the notice that fit a width */
  const lines = (w, wide) => { const o = ['']; for (const t of text.split(' ')) { const q = (o.at(-1) + ' ' + t).trim(); if (wide(q) > w && o.at(-1)) o.push(t); else o[o.length - 1] = q; } return o; };
  /* a strip with the notice below a picture */
  async function picture(blob) { const im = await createImageBitmap(blob), W = im.width, c = document.createElement('canvas'), g = c.getContext('2d'), s = Math.max(13, Math.min(34, W / 62)), font = `600 ${s}px "Source Sans 3",Arial,sans-serif`; g.font = font; const l = lines(W - s * 2, t => g.measureText(t).width), h = Math.round(l.length * s * 1.35 + s * 1.1); c.width = W; c.height = im.height + h; g.fillStyle = '#fff'; g.fillRect(0, 0, W, c.height); g.drawImage(im, 0, 0); g.fillStyle = '#17150f'; g.fillRect(s, im.height, W - 2 * s, Math.max(1, s / 12)); g.font = font; l.forEach((t, i) => g.fillText(t, s, im.height + s * 1.55 + i * s * 1.35)); return new Promise((a, b) => c.toBlob(q => q ? a(q) : b(Error('picture')), 'image/png')); }
  function drawing(s) { if (s.includes(text)) return s; const m = s.match(/viewBox="([-\d.]+) ([-\d.]+) ([\d.]+) ([\d.]+)"/); if (!m) return s; const [x, y, w, h] = m.slice(1).map(Number), f = Math.max(9, Math.min(13, w / 62)), l = lines(w - 2 * f, t => t.length * f * .52), H = l.length * f * 1.35 + f; let o = s.replace(m[0], `viewBox="${x} ${y} ${w} ${+(h + H).toFixed(2)}"`); o = o.replace(/(<svg[^>]*?) height="([\d.]+)"/, (a, b, v) => `${b} height="${+(v * (h + H) / h).toFixed(2)}"`); return o.replace(/<\/svg>\s*$/, `<rect x="${x}" y="${y + h}" width="${w}" height="${H}" fill="#fff"/>${l.map((t, i) => `<text x="${x + f}" y="${y + h + f * 1.3 + i * f * 1.35}" font-family="Arial,Helvetica,sans-serif" font-size="${f}" font-weight="600" fill="#17150f">${xml(t)}</text>`).join('')}</svg>`); }
  /* the notice is added to what a download holds. Empty templates are left as they are */
  async function add(name, data) {
    if (/template/i.test(name)) return data; if (data instanceof Blob) return /\.png$/i.test(name) && !data.noted ? picture(data) : data; if (typeof data !== 'string') return data;
    if (/\.csv$/i.test(name)) return `${data}\r\n\r\n${line}`; if (/\.(geo)?json$/i.test(name)) return data.replace(/^\s*\{/, `{"notice":${JSON.stringify(text)},`); if (/\.svg$/i.test(name)) return drawing(data);
    if (/\.kml$/i.test(name)) return data.replace('</name>', `</name><description>${xml(text)}</description>`); return data;
  }
  const down = (name, data, type) => { const a = document.createElement('a'); a.href = URL.createObjectURL(data instanceof Blob ? data : new Blob([data], { type })); a.download = name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); };
  /* a file never leaves without the notice: if it cannot be added, nothing is saved */
  const save = (name, data, type) => add(name, data).then(d => down(name, d, type)).catch(e => { console.error(e); alert('The file could not be made in this browser.'); });
  return { text, line, save, add };
})();
