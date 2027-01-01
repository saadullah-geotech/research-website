/* Visual editor for the website. It changes content.js and the photos, and nothing else.
   Publishing uses GitHub's own API with the owner's access token. The token stays in this browser. */
{
  const $ = i => document.getElementById(i), esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const copy = o => JSON.parse(JSON.stringify(o)), HEAD = `/* All text, papers, people, news and colors of the website.
   The easy way to change them is the editor: open edit.html on your website.
   You can also edit this file by hand on GitHub. Keep the quotes and commas. */
window.CONTENT = `;
  const pack = c => HEAD + JSON.stringify(c, null, 2) + ';\n';
  const unpack = t => JSON.parse(t.slice(t.indexOf('{', t.indexOf('window.CONTENT')), t.lastIndexOf('}') + 1));
  const store = { get(k) { try { return localStorage.getItem(k); } catch { return null; } }, set(k, v) { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, v); return true; } catch { return false; } } };

  let C = copy(window.CONTENT), base = JSON.stringify(C), files = {}, page = 'index', scroll = 0;   // files: photos added but not yet published
  let past = [], ahead = [], stamp = 0, stampKey = '';

  /* ------------------------------------------------------------ what can be edited */
  const T = (k, label, o = {}) => ({ k, label, ...o }), long = (k, label, o = {}) => T(k, label, { type: 'long', ...o }), photo = (k, label, o = {}) => T(k, label, { type: 'photo', ...o });
  const NEWSKIND = { chapter: 'Student chapter', paper: 'Paper or talk', project: 'Project', award: 'Award' };
  const SECTIONS = [
    { id: 'theme', title: 'Colors and font', at: 'theme', page: 'index', custom: 'theme' },
    { id: 'site', title: 'Name, logo and contact', at: 'site', page: 'index', fields: [T('groupName', 'Group name'), T('fullName', 'What the name stands for'), photo('logo', 'Logo', { dir: 'assets/', max: 700, keep: true, hint: 'PNG with a transparent background or SVG works best.' }), T('logoOnly', 'Show the logo without the name beside it', { type: 'check' }), T('tagline', 'Line under the home page headline'), T('email', 'Email', { hint: 'Shown on the Group page and in the footer.' }), long('address', 'Address')] },
    { id: 'text', title: 'Page text', at: 'text', fields: [long('homeTitle', 'Home: headline', { page: 'index' }), T('groundTitle', 'Home: heading above the research topics', { page: 'index' }), long('researchIntro', 'Research: introduction', { page: 'research' }), T('labTitle', 'Research: laboratory heading', { page: 'research' }), long('toolsIntro', 'Tools: introduction', { page: 'tools' }), long('pubsIntro', 'Publications: introduction', { page: 'publications' }), T('joinTitle', 'Group: heading for new students', { page: 'group' }), long('joinText', 'Group: text for new students', { page: 'group' }), long('activitiesIntro', 'Activities: introduction', { page: 'activities' }), photo('highlightPhoto', 'Activities: highlight photo', { page: 'activities' }), T('highlightTitle', 'Activities: highlight title', { page: 'activities' }), long('highlightText', 'Activities: highlight text', { page: 'activities' })] },
    { id: 'news', title: 'News', at: 'news', page: 'activities', list: { one: 'news item', name: x => x.title, sub: x => x.date, top: true, make: () => ({ date: new Date().toLocaleDateString('en-US', { month: 'long', year: 'numeric' }), kind: 'chapter', title: '', text: '', url: '', photo: '', caption: '' }) }, hint: 'Newest first. The first five also show on the home page.', fields: [T('title', 'Title'), T('date', 'Date, as it should read'), T('kind', 'Kind', { type: 'pick', of: NEWSKIND }), long('text', 'Text'), T('url', 'Link (optional)', { type: 'url' }), photo('photo', 'Photo (optional)'), T('caption', 'Photo caption')] },
    { id: 'events', title: 'Upcoming events', at: 'events', page: 'activities', list: { one: 'event', name: x => x.title, sub: x => x.date, make: () => { const d = new Date(Date.now() + 14 * 864e5); return { date: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`, title: '', place: '', text: '', url: '' }; } }, hint: 'An event disappears from the site the day after its date.', fields: [T('title', 'Title'), T('date', 'Date', { type: 'date' }), T('place', 'Place'), long('text', 'Details'), T('url', 'Link (optional)', { type: 'url' })] },
    { id: 'outreach', title: 'Outreach', at: 'outreach', page: 'activities', list: { one: 'activity', name: x => x.title, sub: x => x.date, top: true, make: () => ({ title: '', date: '', text: '', photo: '', caption: '' }) }, hint: 'Shown on the Activities page, above the news.', fields: [T('title', 'Title'), T('date', 'Date (optional), as it should read'), long('text', 'Text', { rows: 7, hint: 'Leave an empty line between paragraphs.' }), photo('photo', 'Photo'), T('caption', 'Caption')] },
    { id: 'gallery', title: 'Photo gallery', at: 'gallery', page: 'activities', many: true, list: { one: 'photo', name: x => x.caption || 'Photo without a caption', top: true, make: () => ({ photo: '', caption: '' }) }, hint: 'Shown at the bottom of the Activities page.', fields: [photo('photo', 'Photo'), T('caption', 'Caption')] },
    { id: 'people', title: 'Group members', at: 'people', page: 'group', list: { one: 'person', name: x => x.name, sub: x => x.role, make: () => ({ name: '', group: 'current', role: '', topic: '', photo: '', url: '' }) }, fields: [T('name', 'Name'), T('group', 'Listed under', { type: 'pick', of: { current: 'Group members', alumni: 'Alumni', coauthor: 'Co-authors' } }), T('role', 'Role, such as M.S. student'), long('topic', 'Research topic'), photo('photo', 'Photo', { dir: 'assets/people/', max: 900 }), T('url', 'Link (optional)', { type: 'url' })] },
    { id: 'pi', title: 'Dr. Ullah’s profile', at: 'pi', page: 'group', fields: [T('name', 'Name'), T('role', 'Position'), photo('photo', 'Photo', { dir: 'assets/people/', max: 1100 }), long('bio', 'Biography', { rows: 12, hint: 'Leave an empty line between paragraphs.' })] },
    { id: 'publications', title: 'Publications', at: 'publications', page: 'publications', doi: true, list: { one: 'publication', name: x => x.title, sub: x => `${x.year}, ${x.venue}`, top: true, make: () => ({ year: new Date().getFullYear(), type: 'journal', topics: [], authors: '', title: '', venue: '', details: '', doi: '', url: '' }) }, hint: 'The first four also show on the home page.', fields: [T('title', 'Title'), T('authors', 'Authors', { hint: 'As in: Ullah, S., Tanyu, B. F.' }), T('year', 'Year', { type: 'year' }), T('type', 'Type', { type: 'pick', of: { journal: 'Journal paper', conference: 'Conference paper', report: 'Report' } }), T('venue', 'Journal, conference or publisher'), T('details', 'Volume, issue and pages'), T('doi', 'DOI', { hint: 'Only the number, such as 10.1520/gtj20250204' }), T('url', 'Link, if there is no DOI', { type: 'url' }), T('topics', 'Research topics', { type: 'topics' })] },
    { id: 'research', title: 'Research topics', at: 'research', page: 'research', list: { one: 'topic', name: x => x.title, make: () => ({ key: 'topic-' + Date.now().toString(36), spot: 'none', title: '', note: '', short: '', text: '', funding: '', photo: '', caption: '', label: '' }) }, fields: [T('title', 'Title'), T('note', 'Status (optional), such as Paper in preparation'), long('short', 'One sentence for the home page'), long('text', 'Description', { rows: 8, hint: 'Leave an empty line between paragraphs.' }), long('funding', 'Funding, one per line'), photo('photo', 'Photo (optional)'), T('caption', 'Photo caption'), T('label', 'Short name on the home page drawing'), T('spot', 'Place on the home page drawing', { type: 'pick', of: { none: 'Not on the drawing', 'base-left': 'Base course, left', 'base-right': 'Base course, right', geotextile: 'Geotextile layer', fill: 'Lightweight fill', soil: 'Natural soil', river: 'River bed' } })] },
    { id: 'facilities', title: 'Laboratory and equipment', at: 'facilities', page: 'research', list: { one: 'item', name: x => x.name, make: () => ({ name: '', text: '', photo: '' }) }, fields: [T('name', 'Name'), long('text', 'Description'), photo('photo', 'Photo (optional)')] },
    { id: 'links', title: 'Profile links', at: 'site.links', page: 'group', list: { one: 'link', name: x => x.label, make: () => ({ label: '', url: '' }) }, fields: [T('label', 'Name'), T('url', 'Address', { type: 'url' })] }
  ];
  const THEMES = { 'SIUE red': { brand: '#e5182d', accent: '#b9975b', tint: '#f1f2f1', ink: '#000000' }, 'SIUE black': { brand: '#000000', accent: '#e5182d', tint: '#f1f2f1', ink: '#000000' }, 'SIUE tan': { brand: '#b9975b', accent: '#e5182d', tint: '#f6f2ea', ink: '#000000' }, 'White with red': { brand: '#ffffff', accent: '#e5182d', tint: '#f1f2f1', ink: '#000000' } };
  const COLORS = [['brand', 'Main color', 'The band at the top of each page.'], ['accent', 'Second color', 'Topic letters and portraits without a photo.'], ['tint', 'Light background', 'Behind some sections.'], ['ink', 'Text and footer', 'Keep this very dark.']];

  /* ------------------------------------------------------------ reading and changing content */
  const get = path => path.split('.').reduce((o, k) => o?.[k], C);
  const put = (path, v) => { const k = path.split('.'), last = k.pop(); k.reduce((o, x) => o[x], C)[last] = v; };
  const snap = () => ({ c: JSON.stringify(C), f: { ...files } });
  function change(key, fn) {                                  // quick typing in one field counts as one undo step
    const now = Date.now(); if (key !== stampKey || now - stamp > 1500) { past.push(snap()); if (past.length > 100) past.shift(); } stamp = now; stampKey = key; ahead = [];
    fn(); after();
  }
  const travel = (from, to) => { if (!from.length) return; to.push(snap()); const s = from.pop(); C = JSON.parse(s.c); files = s.f; stampKey = ''; build(); after(); };
  let saveT = 0, prevT = 0, kept = true;
  const dirty = () => JSON.stringify(C) !== base;
  function after() {
    $('undo').disabled = !past.length; $('redo').disabled = !ahead.length; $('who').textContent = C.site.groupName + ' site editor';
    $('pub').disabled = !dirty(); $('state').textContent = dirty() ? (kept ? 'Changes not published yet' : 'Changes not published yet. Too many photos to keep a draft, so publish before closing.') : 'Everything is published';
    clearTimeout(saveT); saveT = setTimeout(() => { kept = store.set('site-draft', dirty() ? JSON.stringify({ base, c: C, files }) : null); if (!kept) after2(); }, 500);
    clearTimeout(prevT); prevT = setTimeout(preview, 350);
  }
  const after2 = () => { store.set('site-draft', null); $('state').textContent = 'Changes not published yet. Too many photos to keep a draft, so publish before closing.'; };
  addEventListener('beforeunload', e => { if (dirty() && !kept) e.preventDefault(); });

  /* ------------------------------------------------------------ preview */
  let cur = null, wait = null;
  function preview() {                                        // draw the new version behind the old one, then swap
    if (wait) wait.remove();
    const f = document.createElement('iframe'); f.className = 'wait'; f.title = 'Preview of the ' + page + ' page';
    f.name = 'site-draft:' + JSON.stringify({ content: C, files, page, scroll }); f.src = page + '.html'; wait = f; $('frames').append(f);
    setTimeout(() => { if (wait === f) swap(); }, 2500);
  }
  function swap() { if (!wait) return; wait.classList.remove('wait'); if (cur) cur.remove(); cur = wait; wait = null; }
  addEventListener('message', e => {
    const m = e.data; if (!m?.site || ![cur, wait].some(f => f && f.contentWindow === e.source)) return;
    if (m.ready) { if (wait && e.source === wait.contentWindow) swap(); else { page = m.ready; scroll = 0; if (wait) preview(); } }
    else if (m.scroll != null && cur && e.source === cur.contentWindow) { if (m.page === page) scroll = m.scroll; }
    else if (m.edit) open(m.edit);
  });
  const show = p => { if (p && p !== page) { page = p; scroll = 0; preview(); } };
  function open(path) {                                       // bring the field for this path into view
    const s = SECTIONS.filter(s => path === s.at || path.startsWith(s.at + '.')).sort((a, b) => b.at.length - a.at.length)[0]; if (!s) return;
    const box = $('sec-' + s.id); box.open = true;
    const rest = path.slice(s.at.length + 1).split('.'); let el = box;
    if (s.list && rest[0] !== '') { el = $('card-' + s.id + '-' + rest[0]) || box; if (el !== box) el.open = true; }
    const ph = document.querySelector(`[data-photo="${CSS.escape(path)}"]`); if (ph) { const b = ph.closest('.f'); b.scrollIntoView({ block: 'center' }); ph.focus({ preventScroll: true }); b.classList.remove('hit'); void b.offsetWidth; b.classList.add('hit'); return; }
    const f = document.querySelector(`[data-path="${CSS.escape(path)}"]`) || el.querySelector(s.list && el === box ? 'summary' : 'input,textarea,select') || el;
    f.scrollIntoView({ block: 'center' }); f.focus({ preventScroll: true }); f.classList.remove('hit'); void f.offsetWidth; f.classList.add('hit');
  }

  /* ------------------------------------------------------------ form */
  const field = (f, path) => {
    const v = get(path), id = 'f-' + path.replace(/\W/g, '-'), d = `id="${id}" data-path="${esc(path)}" data-type="${f.type || 'text'}"${f.page ? ` data-page="${f.page}"` : ''}`, small = f.hint ? `<small>${esc(f.hint)}</small>` : '';
    if (f.type === 'check') return `<div class="f"><label class="ck"><input type="checkbox" ${d}${v ? ' checked' : ''}>${esc(f.label)}</label></div>`;
    if (f.type === 'topics') return `<div class="f"><div class="l">${esc(f.label)}</div>${C.research.map(r => `<label class="ck"><input type="checkbox" data-topic="${esc(r.key)}" data-path="${esc(path)}" data-type="topics"${v.includes(r.key) ? ' checked' : ''}>${esc(r.title || 'Untitled topic')}</label>`).join('')}</div>`;
    if (f.type === 'photo') return `<div class="f"><div class="l">${esc(f.label)}</div><div class="ph" data-drop="${esc(path)}">${v ? `<img src="${esc(files[v] || v)}" alt="">` : '<div class="no">No photo</div>'}<div><div class="b"><label class="file">${v ? 'Replace' : 'Choose a file'}<input type="file" accept="image/*" data-photo="${esc(path)}"${f.page ? ` data-page="${f.page}"` : ''}></label>${v ? `<button data-clear="${esc(path)}">Remove</button>` : ''}</div><small>${esc(f.hint || 'Or drop a photo here. Large photos are made smaller, and location data is removed.')}</small></div></div></div>`;
    const input = f.type === 'long' ? `<textarea ${d} rows="${f.rows || Math.min(9, Math.max(3, Math.ceil(String(v).length / 48)))}">${esc(v)}</textarea>`
      : f.type === 'pick' ? `<select ${d}>${Object.entries(f.of).map(([k, t]) => `<option value="${k}"${k === v ? ' selected' : ''}>${esc(t)}</option>`).join('')}</select>`
        : `<input type="${f.type === 'date' ? 'date' : 'text'}" ${d} value="${esc(v)}"${f.type === 'year' ? ' inputmode="numeric"' : ''}>`;
    return `<div class="f"><label for="${id}">${esc(f.label)}</label>${input}${small}<div class="warn" id="w-${id}">${esc(fault(f.type, v))}</div></div>`;
  };
  const fault = (type, v) => type === 'url' && v && !/^(https?:\/\/|mailto:)\S+$/i.test(v) ? 'Start the address with https://' : type === 'year' && !/^\d{4}$/.test(v) ? 'Enter a four-digit year.' : '';
  const cards = s => get(s.at).map((x, i, all) => { const n = s.list.name(x) || 'New ' + s.list.one, sub = s.list.sub?.(x);
    return `<details class="card" id="card-${s.id}-${i}"><summary>${esc(n)}${sub ? ` <span style="font-weight:400;color:var(--mute)">${esc(sub)}</span>` : ''}</summary><div>${s.fields.map(f => field(f, `${s.at}.${i}.${f.k}`)).join('')}<div class="tools"><button data-move="${s.id},${i},-1"${i ? '' : ' disabled'}>Move up</button><button data-move="${s.id},${i},1"${i < all.length - 1 ? '' : ' disabled'}>Move down</button><button class="del" data-del="${s.id},${i}">Delete</button></div></div></details>`; }).join('');
  const lum = h => { const c = [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255).map(v => v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4); return .2126 * c[0] + .7152 * c[1] + .0722 * c[2]; };
  const con = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); }, isHex = v => /^#[0-9a-f]{6}$/i.test(v);
  const colorFault = k => { const t = C.theme; if (!isHex(t[k])) return 'Use a code such as #e5182d.'; if (!isHex(t.ink)) return ''; if (k === 'ink') return con(t.ink, '#ffffff') < 7 ? 'This is too light for text. Choose a darker color.' : ''; if (k === 'tint') return con(t.tint, t.ink) < 7 ? 'Text on this background would be hard to read. Choose a lighter color.' : ''; return Math.max(con(t[k], '#ffffff'), con(t[k], t.ink)) < 4.5 ? 'Text on this color would be hard to read.' : ''; };
  const themeForm = () => `<div class="f"><div class="l">Ready-made themes</div><div class="pre">${Object.entries(THEMES).map(([n, t]) => `<button data-theme="${n}"><i style="background:${t.brand}"></i>${n}</button>`).join('')}</div></div>
    ${COLORS.map(([k, l, h]) => `<div class="f"><label for="c-${k}">${l}</label><div class="col"><input type="color" aria-label="${l}, picker" data-color="${k}" value="${isHex(C.theme[k]) ? C.theme[k] : '#000000'}"><input type="text" id="c-${k}" data-color="${k}" value="${esc(C.theme[k])}" spellcheck="false"></div><small>${h}</small><div class="warn" id="cw-${k}">${colorFault(k)}</div></div>`).join('')}
    <div class="f"><label for="font">Font</label><select id="font"><option>Source Sans</option><option${C.theme.font === 'Archivo' ? ' selected' : ''}>Archivo</option></select><small>Source Sans is SIUE’s font for web pages.</small></div>`;
  function build() {
    const was = [...document.querySelectorAll('#panel details[open]')].map(d => d.id), y = $('panel').scrollTop;
    $('panel').innerHTML = SECTIONS.map(s => `<details class="sec" id="sec-${s.id}" data-sec="${s.id}"><summary>${s.title}${s.list ? ` <span style="font-weight:400;color:var(--mute)">${get(s.at).length}</span>` : ''}</summary><div>${s.hint ? `<small style="color:var(--mute)">${s.hint}</small>` : ''}${s.custom ? themeForm() : s.list ? `${s.doi ? `<div class="f"><label for="doi">Add a paper from its DOI</label><div class="doi"><input type="text" id="doi" placeholder="10.1016/j.trgeo.2026.101925"><button id="doigo">Add</button></div><div class="warn" id="doiw"></div></div>` : ''}${s.many ? `<label class="file add">Add photos<input type="file" accept="image/*" multiple data-many="${s.id}"></label>` : `<button class="add" data-add="${s.id}">Add ${/^[aeiou]/.test(s.list.one) ? 'an' : 'a'} ${s.list.one}</button>`}${cards(s)}` : s.fields.map(f => field(f, s.at + '.' + f.k)).join('')}</div></details>`).join('');
    was.forEach(i => { if ($(i)) $(i).open = true; }); $('panel').scrollTop = y;
document.querySelectorAll('.sec > summary').forEach(h => h.addEventListener('click', () => { const d = h.parentElement; if (!d.open) show(SECTIONS.find(s => s.id === d.dataset.sec).page); }));
  }
  const P = $('panel'), sec = id => SECTIONS.find(s => s.id === id);
  P.addEventListener('input', e => {
    const t = e.target, path = t.dataset.path;
    if (t.dataset.color) return change('c' + t.dataset.color, () => { C.theme[t.dataset.color] = t.value.trim().toLowerCase(); P.querySelectorAll(`[data-color="${t.dataset.color}"]`).forEach(o => { if (o !== t && (o.type !== 'color' || isHex(t.value))) o.value = t.value; }); COLORS.forEach(([k]) => { $('cw-' + k).textContent = colorFault(k); }); });
    if (t.id === 'font') return change('font', () => { C.theme.font = t.value; });
    if (!path) return;
    if (t.dataset.type === 'topics') return change(path + t.dataset.topic, () => { const l = get(path).filter(k => k !== t.dataset.topic); if (t.checked) l.push(t.dataset.topic); put(path, l); });
    change(path, () => {
      let v = t.type === 'checkbox' ? t.checked : t.value; if (t.dataset.type === 'year' && /^\d{4}$/.test(v)) v = +v;
      if (path.endsWith('.doi')) v = v.trim().replace(/^(https?:\/\/)?(dx\.)?doi\.org\//i, '');
      put(path, v); const w = $('w-' + t.id); if (w) w.textContent = fault(t.dataset.type, String(v));
      const card = t.closest('.card'); if (card) { const s = sec(card.id.split('-')[1]), x = get(path.split('.').slice(0, -1).join('.')); card.querySelector('summary').firstChild.textContent = s.list.name(x) || 'New ' + s.list.one; }
    });
  });
  P.addEventListener('focusin', e => { const p = e.target.dataset?.page; if (p) show(p); });
  P.addEventListener('change', e => { const t = e.target; if (t.type !== 'file' || !t.files.length) return; t.dataset.many ? addMany(sec(t.dataset.many), [...t.files]) : setPhoto(t.dataset.photo, t.files[0]); });
  P.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
    if (d.add) { const s = sec(d.add), l = get(s.at), i = s.list.top ? 0 : l.length; change('add' + Date.now(), () => l.splice(i, 0, s.list.make())); build(); open(`${s.at}.${i}.${s.fields[0].k}`); }
    if (d.del) { const [id, i] = d.del.split(','), s = sec(id), x = get(s.at)[i]; change('del' + Date.now(), () => get(s.at).splice(+i, 1)); shut(s); build(); say(`Deleted “${s.list.name(x) || s.list.one}”.`, '', ['Undo', () => { travel(past, ahead); say(''); }]); }
    if (d.move) { const [id, i, by] = d.move.split(','), s = sec(id), l = get(s.at), j = +i + +by; change('mv' + Date.now(), () => { [l[i], l[j]] = [l[j], l[i]]; }); shut(s); build(); $(`card-${id}-${j}`).open = true; $(`card-${id}-${j}`).scrollIntoView({ block: 'nearest' }); }
    if (d.clear) { change('ph' + Date.now(), () => put(d.clear, '')); build(); }
    if (d.theme) { change('th' + Date.now(), () => Object.assign(C.theme, THEMES[d.theme])); build(); }
    if (b.id === 'doigo') fromDoi();
  });
  const shut = s => P.querySelectorAll(`#sec-${s.id} .card[open]`).forEach(c => { c.open = false; });
  P.addEventListener('keydown', e => { if (e.target.id === 'doi' && e.key === 'Enter') { e.preventDefault(); fromDoi(); } });
  P.addEventListener('dragover', e => { const z = e.target.closest('[data-drop]'); if (z) { e.preventDefault(); z.classList.add('over'); } });
  P.addEventListener('dragleave', e => e.target.closest('[data-drop]')?.classList.remove('over'));
  P.addEventListener('drop', e => { const z = e.target.closest('[data-drop]'); if (z) { e.preventDefault(); z.classList.remove('over'); if (e.dataTransfer.files[0]) setPhoto(z.dataset.drop, e.dataTransfer.files[0]); } });

  /* ------------------------------------------------------------ photos: made smaller and re-saved here, which also removes location data */
  const read = f => new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = no; r.readAsDataURL(f); });
  async function shrink(file, o) {
    if (file.type === 'image/svg+xml') { if (file.size > 5e5) throw Error('This SVG is larger than 500 KB. Use a PNG.'); return { ext: 'svg', data: await read(file) }; }
    let img; try { img = await createImageBitmap(file); } catch { throw Error('This photo format can’t be read here. iPhone HEIC photos often cause this: save the photo as JPEG and try again.'); }
    const k = Math.min(1, (o.max || 1600) / Math.max(img.width, img.height)), c = document.createElement('canvas'); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
    const x = c.getContext('2d'), png = !!o.keep && file.type !== 'image/jpeg'; if (!png) { x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); } x.imageSmoothingQuality = 'high'; x.drawImage(img, 0, 0, c.width, c.height);
    return { ext: png ? 'png' : 'jpg', data: c.toDataURL(png ? 'image/png' : 'image/jpeg', .86) };
  }
  let serial = 0;
  async function save(file, o) {
    const p = await shrink(file, o), name = file.name.replace(/\.[^.]*$/, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40) || 'photo';
    const path = `${o.dir || 'assets/photos/'}${name}-${(Date.now() + serial++).toString(36)}.${p.ext}`; files[path] = p.data; return path;   // a new name each time, so browsers never show an old copy
  }
  const spec = path => { const s = SECTIONS.filter(s => path.startsWith(s.at + '.')).sort((a, b) => b.at.length - a.at.length)[0]; return s.fields.find(f => f.k === path.split('.').pop()); };
  async function setPhoto(path, file) { try { const before = snap(), p = await save(file, spec(path)); past.push(before); ahead = []; stampKey = ''; put(path, p); build(); after(); say(''); } catch (e) { say(e.message, 'bad'); } }
  async function addMany(s, list) {
    const before = snap(), bad = []; let n = 0;
    for (const f of list) try { const x = s.list.make(); x.photo = await save(f, s.fields[0]); get(s.at).splice(n++, 0, x); } catch { bad.push(f.name); }
    if (n) { past.push(before); ahead = []; stampKey = ''; build(); after(); $(`card-${s.id}-0`).open = true; }
    say(bad.length ? `These files couldn’t be read as photos: ${bad.join(', ')}. Save them as JPEG and try again.` : 'Photos added. Give each one a caption.', bad.length ? 'bad' : 'good');
  }

  /* ------------------------------------------------------------ paper details from Crossref */
  async function fromDoi() {
    const doi = $('doi').value.trim().replace(/^(https?:\/\/)?(dx\.)?doi\.org\//i, ''), w = $('doiw'), go = $('doigo');
    if (!/^10\.\d{4,9}\/\S+$/.test(doi)) { w.textContent = 'A DOI looks like 10.1016/j.trgeo.2026.101925'; return; }
    if (C.publications.some(p => p.doi.toLowerCase() === doi.toLowerCase())) { w.textContent = 'This paper is already in the list.'; return; }
    go.disabled = true; w.textContent = 'Looking it up…';
    try {
      const r = await fetch('https://api.crossref.org/works/' + encodeURIComponent(doi)); if (r.status === 404) throw Error('Crossref has no record of this DOI. Check it, or add the paper by hand.'); if (!r.ok) throw Error('Crossref did not answer. Try again in a minute.');
      const m = (await r.json()).message, clean = s => new DOMParser().parseFromString(s || '', 'text/html').body.textContent.replace(/\s+/g, ' ').trim();
      const au = (m.author || []).map(a => a.family ? `${a.family}${a.given ? ', ' + a.given.split(/[\s.]+/).filter(Boolean).map(g => g.split('-').map(h => h[0].toUpperCase() + '.').join('-')).join(' ') : ''}` : a.name).join(', ');
      const pages = (m.page || m['article-number'] || '').replace('-', '–'), vol = m.volume ? m.volume + (m.issue ? `(${m.issue})` : '') : '';
      const item = { year: (m['published-print'] || m.published || m.issued)?.['date-parts']?.[0]?.[0] || new Date().getFullYear(), type: /proceedings|chapter/.test(m.type) ? 'conference' : /report/.test(m.type) ? 'report' : 'journal', topics: [], authors: au, title: clean(m.title?.[0]), venue: clean(m['container-title']?.[0] || m.publisher), details: [vol, pages].filter(Boolean).join(', ') || 'published online', doi: m.DOI || doi, url: '' };
      change('doi' + Date.now(), () => C.publications.unshift(item)); build(); open('publications.0.title'); say('Paper added. Check the details and tick its research topics.', 'good');
    } catch (e) { w.textContent = e instanceof TypeError ? 'Could not reach Crossref from here. Add the paper by hand.' : e.message; go.disabled = false; }
  }

  /* ------------------------------------------------------------ GitHub */
  let token = store.get('site-token') || '', G = null;
  try { token ||= sessionStorage.getItem('site-token') || ''; } catch { /* no session storage */ }
  const repo = () => store.get('site-repo') || (location.hostname.endsWith('.github.io') ? location.hostname.split('.')[0] + '/' + (location.pathname.split('/')[1] || location.hostname) : C.site.repo);
  async function gh(path, method = 'GET', body) {
    let r; try { r = await fetch(`https://api.github.com/repos/${repo()}${path}`, { method, cache: 'no-store', headers: { Accept: 'application/vnd.github+json', Authorization: 'Bearer ' + token, 'X-GitHub-Api-Version': '2022-11-28' }, body: body && JSON.stringify(body) }); } catch { throw Error('GitHub could not be reached. Check your internet connection and try again.'); }
    if (r.ok) return r.json();
    const m = await r.json().catch(() => ({})), err = Error({ 401: 'GitHub did not accept this token. It may have expired. Create a new one.', 403: 'This token is not allowed to change the repository. It needs the permission “Contents: Read and write”.', 404: `GitHub can’t find ${repo()}, or the token has no access to it.` }[r.status] || `GitHub answered: ${m.message || r.status}`); err.status = r.status; throw err;
  }
  const text = b64 => new TextDecoder().decode(Uint8Array.from(atob(b64.replace(/\s/g, '')), c => c.charCodeAt(0)));
  async function fetchContent(ref) { const f = await gh('/contents/content.js?ref=' + encodeURIComponent(ref)); const c = unpack(text(f.content)); c.outreach ??= []; return c; }
  async function connect() {                                   // read the newest published version straight from GitHub
    const info = await gh(''), branch = info.default_branch; if (info.permissions && !info.permissions.push) throw Error('This token can read the repository but not change it. It needs “Contents: Read and write”.');
    const head = (await gh('/git/ref/heads/' + branch)).object.sha; G = { branch, head };
    const latest = await fetchContent(head), s = JSON.stringify(latest);
    if (s !== base) { if (!dirty()) { C = latest; base = s; past = []; ahead = []; build(); } else G.conflict = s; }
    $('acct').textContent = 'Connected'; after(); return G;
  }
  async function publish(force) {
    const bad = P.querySelector('.warn:not(:empty):not(#doiw)');
    if (bad) { let d = bad; while ((d = d.parentElement.closest('details'))) d.open = true; bad.scrollIntoView({ block: 'center' }); return say('Fix the item marked in red before publishing.', 'bad'); }
    if (!token) return account(true);
    const b = $('pub'); b.disabled = true; b.textContent = 'Publishing…';
    try {
      const mine = pack(C), used = Object.keys(files).filter(p => mine.includes(JSON.stringify(p)));
      G = null; await connect();
      if (G.conflict && !force) { b.textContent = 'Publish'; b.disabled = false; return clash(); }
      const parent = await gh('/git/commits/' + G.head), tree = [{ path: 'content.js', mode: '100644', type: 'blob', content: mine }];
      for (const p of used) tree.push({ path: p, mode: '100644', type: 'blob', sha: (await gh('/git/blobs', 'POST', { content: files[p].split(',')[1], encoding: 'base64' })).sha });
      const t = await gh('/git/trees', 'POST', { base_tree: parent.tree.sha, tree }), c = await gh('/git/commits', 'POST', { message: 'Update website content' + (used.length ? ` and ${used.length} photo${used.length > 1 ? 's' : ''}` : ''), tree: t.sha, parents: [G.head] });
      await gh('/git/refs/heads/' + G.branch, 'PATCH', { sha: c.sha, force: false });
      base = JSON.stringify(unpack(mine)); G.head = c.sha; G.conflict = ''; after();
      say('Published. The website shows the change in about two minutes. If you still see the old version, reload the page.', 'good');
    } catch (e) { say('Not published. ' + e.message, 'bad'); if (e.status === 401) account(true); }
    b.textContent = 'Publish'; b.disabled = !dirty();
  }
  const dlg = $('dlg'), ask = h => { dlg.innerHTML = h; if (!dlg.open) dlg.showModal(); };
  dlg.addEventListener('click', e => { if (e.target.closest('[data-close]')) dlg.close(); });
  function clash() {
    ask(`<h2>The website changed since you started</h2><p>Someone published another version after you opened this editor, maybe from another computer. Publishing now replaces that version with yours. You can still get it back under “Earlier versions”.</p><div class="end"><button data-close>Cancel</button><button id="theirs">Discard mine and load theirs</button><button class="go" id="mine">Publish mine</button></div>`);
    $('mine').onclick = () => { dlg.close(); publish(true); };
    $('theirs').onclick = () => { dlg.close(); past.push(snap()); C = JSON.parse(G.conflict); base = G.conflict; G.conflict = ''; build(); after(); };
  }
  function account(then) {
    ask(`<h2>Connect to GitHub</h2><p>Only the owner of the repository can publish. GitHub gives you an access token for this, a long code that works like a password for this one website.</p>
      <ol><li>Open <a href="https://github.com/settings/personal-access-tokens/new" target="_blank" rel="noopener">GitHub’s new token page</a> and sign in.</li><li>Give it a name, such as Website editor, and an expiry date.</li><li>Under Repository access, choose “Only select repositories” and pick your website’s repository.</li><li>Under Permissions, set Contents to “Read and write”.</li><li>Generate the token, copy it and paste it here.</li></ol>
      <div class="f"><label for="rp">Repository</label><input type="text" id="rp" value="${esc(repo())}" spellcheck="false" autocomplete="off"></div><div class="f"><label for="tk">Access token</label><input type="password" id="tk" autocomplete="off" placeholder="${token ? 'A token is saved. Paste a new one to replace it.' : 'github_pat_…'}"></div>
      <label class="ck" style="margin-top:12px"><input type="checkbox" id="rem"${store.get('site-token') ? ' checked' : ''}>Remember on this computer. Use this only on your own computer.</label><div class="warn" id="aw"></div>
      <div class="end">${token ? '<button id="out">Disconnect</button>' : ''}<button id="dl">Download files instead</button><button data-close>Cancel</button><button class="go" id="ok">Connect</button></div>`);
    $('dl').onclick = download; if ($('out')) $('out').onclick = () => { token = ''; G = null; store.set('site-token', null); try { sessionStorage.removeItem('site-token'); } catch { /* none */ } $('acct').textContent = 'Connect to GitHub'; dlg.close(); };
    $('ok').onclick = async () => {
      const r = $('rp').value.trim().replace(/^https:\/\/github\.com\//, '').replace(/\/$/, ''), old = token, oldRepo = store.get('site-repo'); if (!/^[\w.-]+\/[\w.-]+$/.test(r)) { $('aw').textContent = 'Write the repository as account/name.'; return; }
      token = $('tk').value.trim() || token; if (!token) { $('aw').textContent = 'Paste the token.'; return; }
      store.set('site-repo', r); $('ok').disabled = true; $('aw').textContent = '';
      try { await connect(); store.set('site-token', $('rem').checked ? token : null); try { sessionStorage.setItem('site-token', token); } catch { /* none */ } dlg.close(); say('Connected to ' + r + '.', 'good'); if (then && dirty()) publish(); }
      catch (e) { token = old; store.set('site-repo', oldRepo); $('aw').textContent = e.message; $('ok').disabled = false; }
    };
  }
  function download() {                                       // for publishing by hand on github.com
    const give = (name, url) => { const a = document.createElement('a'); a.href = url; a.download = name; a.click(); };
    give('content.js', URL.createObjectURL(new Blob([pack(C)], { type: 'text/javascript' }))); const m = pack(C), used = Object.keys(files).filter(p => m.includes(JSON.stringify(p))); used.forEach((p, i) => setTimeout(() => give(p.split('/').pop(), files[p]), 400 * (i + 1)));
    dlg.close(); say(`Downloaded content.js${used.length ? ` and ${used.length} photo(s)` : ''}. On GitHub, upload content.js to the top folder${used.length ? ' and the photos to: ' + [...new Set(used.map(p => p.slice(0, p.lastIndexOf('/'))))].join(', ') : ''}.`);
  }
  async function history() {
    if (!token) return account();
    ask('<h2>Earlier versions</h2><p>Loading…</p><div class="end"><button data-close>Close</button></div>');
    try {
      const l = await gh('/commits?path=content.js&per_page=20');
      ask(`<h2>Earlier versions</h2><p>Opening one puts it in the editor. The website changes only when you publish.</p>${l.map((c, i) => `<div class="ver"><div>${esc(new Date(c.commit.committer.date).toLocaleString('en-US', { dateStyle: 'medium', timeStyle: 'short' }))}<small>${esc(c.commit.message.split('\n')[0])}</small></div>${i ? `<button data-ver="${esc(c.sha)}">Open</button>` : '<span>On the website now</span>'}</div>`).join('')}<div class="end"><button data-close>Close</button></div>`);
      dlg.querySelectorAll('[data-ver]').forEach(b => { b.onclick = async () => { b.disabled = true; try { const c = await fetchContent(b.dataset.ver); if (!c.theme || !c.site) throw Error('This version is older than the editor.'); past.push(snap()); ahead = []; C = c; C.outreach ??= []; build(); after(); dlg.close(); say('Earlier version opened. Publish to put it on the website, or press Undo.', 'good'); } catch (e) { b.textContent = 'Can’t open'; say(e instanceof SyntaxError ? 'This version is older than the editor and can’t be opened here.' : e.message, 'bad'); } }; });
    } catch (e) { ask(`<h2>Earlier versions</h2><p>${esc(e.message)}</p><div class="end"><button data-close>Close</button></div>`); }
  }

  /* ------------------------------------------------------------ top bar */
  function say(t, kind = '', act) { const n = $('note'); n.hidden = !t; n.className = kind; n.textContent = t; if (t) { if (act) { const b = document.createElement('button'); b.textContent = act[0]; b.onclick = act[1]; n.append(b); } const x = document.createElement('button'); x.textContent = 'Close'; x.onclick = () => say(''); n.append(x); } }
  $('undo').onclick = () => travel(past, ahead); $('redo').onclick = () => travel(ahead, past); $('pub').onclick = () => publish(); $('acct').onclick = () => account(); $('hist').onclick = history;
  for (const [a, b] of [['wide', 'phone'], ['phone', 'wide']]) $(a).onclick = () => { $(a).setAttribute('aria-pressed', 'true'); $(b).setAttribute('aria-pressed', 'false'); $('frames').className = a === 'phone' ? 'phone' : ''; };
  addEventListener('keydown', e => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z' && !dlg.open) { e.preventDefault(); e.shiftKey ? travel(ahead, past) : travel(past, ahead); } if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') { e.preventDefault(); if (dirty()) publish(); } });

  try { const d = JSON.parse(store.get('site-draft') || 'null'); if (d?.c?.theme && JSON.stringify(d.c) !== base) { C = d.c; C.outreach ??= []; files = d.files || {}; past.push({ c: base, f: {} }); say(d.base === base ? 'Your unpublished changes from last time are back.' : 'Your unpublished changes from last time are back. The website has changed since then, so check them before publishing.', '', ['Discard them', () => { C = JSON.parse(base); files = {}; past = []; build(); after(); say(''); }]); } } catch { /* no draft */ }
  build(); $('sec-theme').open = false; after(); preview();
  if (token) connect().catch(e => { $('acct').textContent = 'Reconnect to GitHub'; say(e.message, 'bad'); });
}
