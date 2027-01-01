/* Header, footer and small helpers shared by every page. All text comes from content.js. */
window.esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
window.link = u => /^(https?:\/\/|mailto:|[\w./-]+(\.html)?(#[\w-]*)?$)/i.test(u || '') ? esc(u) : '#';     // no script links
window.src = p => esc(FILES[p] || p);                                                                    // photos not yet published come from the draft
window.paras = s => String(s || '').split(/\n\s*\n/).map(p => `<p>${esc(p.trim()).replace(/\n/g, '<br>')}</p>`).join('');
window.E = path => DRAFT ? ` data-e="${path}"` : '';                                                     // marks what a click in the editor opens
window.pubLink = p => p.doi ? 'https://doi.org/' + encodeURI(p.doi) : link(p.url);
window.cite = p => `${p.authors} (${p.year}). ${p.title}. ${p.venue}, ${p.details}.${p.doi ? ' https://doi.org/' + p.doi : ''}`;
{
  const C = window.CONTENT, S = C.site, here = document.body.dataset.page, sub = { lab: 'Lab data tools', concepts: 'Soil mechanics', exploration: 'Soil exploration', slope: 'Slope stability', seepage: 'Seepage modeling', foundation: 'Foundation engineering' }[here], menu = sub ? 'tools' : here;
  window.SITE = S; window.TEXT = C.text; window.PI = C.pi; window.PEOPLE = C.people; window.NEWS = C.news; window.EVENTS = C.events; window.GALLERY = C.gallery;
  window.PUBLICATIONS = C.publications; window.FACILITIES = C.facilities;
  window.RESEARCH = C.research.map((r, i) => ({ ...r, i, letter: String.fromCharCode(65 + i) }));
  const pages = [['index', 'Home'], ['research', 'Research'], ['tools', 'Tools'], ['publications', 'Publications'], ['group', 'Group'], ['activities', 'Activities']];
  document.title = here === 'index' ? `${S.groupName} | ${S.fullName}` : `${sub || pages.find(p => p[0] === here)[1]} | ${S.groupName}`;
  const words = `<span class="nm"><b>${esc(S.groupName)}</b><small>${esc(S.fullName)}</small></span>`;
  document.getElementById('top').innerHTML = `<div class="w"><a class="brand" href="index.html"${E('site.groupName')}>${S.logo ? `<img src="${src(S.logo)}" alt="${S.logoOnly ? esc(S.groupName) : ''}">` : ''}${S.logo && S.logoOnly ? '' : words}</a>
    <nav aria-label="Main">${pages.map(([f, t]) => `<a href="${f}.html"${f === menu ? ' aria-current="page"' : ''}>${t}</a>`).join('')}</nav></div>`;
  document.getElementById('foot').innerHTML = `<div class="w"><div><h3${E('site.groupName')}>${esc(S.groupName)}</h3><p${E('site.fullName')}>${esc(S.fullName)}</p><p${E('site.address')}>${esc(S.address)}</p>${S.email ? `<p${E('site.email')}><a href="mailto:${esc(S.email)}">${esc(S.email)}</a></p>` : ''}</div><ul${E('site.links')}>${S.links.map(l => `<li><a href="${link(l.url)}">${esc(l.label)}</a></li>`).join('')}</ul></div>`;
  document.querySelectorAll('[data-t]').forEach(e => { e.textContent = TEXT[e.dataset.t]; if (DRAFT) e.dataset.e = 'text.' + e.dataset.t; });
}
if (DRAFT) {                                                 // shown inside the editor: a click opens the matching field
  const tell = m => parent.postMessage({ site: 1, ...m }, '*'), page = document.body.dataset.page;
  document.head.insertAdjacentHTML('beforeend', '<style>[data-e]{cursor:pointer}[data-e]:hover{outline:2px dashed #1f63a8;outline-offset:4px}</style>');
  document.addEventListener('click', e => {
    const t = e.target.closest('[data-e]'), a = e.target.closest('a[href]');
    if (t && !(a && a.closest('nav'))) { e.preventDefault(); e.stopPropagation(); return tell({ edit: t.dataset.e }); }
    if (a && !/^[\w-]+\.html(#.*)?$|^#/.test(a.getAttribute('href') || '')) e.preventDefault();
  }, true);
  addEventListener('scroll', () => tell({ scroll: scrollY, page }), { passive: true });
  addEventListener('load', () => { if (DRAFT.page === page && DRAFT.scroll) scrollTo({ top: DRAFT.scroll, behavior: 'instant' }); requestAnimationFrame(() => tell({ ready: page })); });
}
