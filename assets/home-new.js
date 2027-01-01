/* Home page: ground cross-section, topic list, latest papers and news. The top of the page is in hero.js. */
{
  const $ = i => document.getElementById(i);
  $('tag').textContent = SITE.tagline; if (DRAFT) $('tag').dataset.e = 'site.tagline';

  if ($('gs')) Ground($('gs'), window.GROUND);                                       // drawing in ground.js

  $('topics').innerHTML = RESEARCH.map(r => `<a href="research.html#${esc(r.key)}"${E('research.' + r.i + '.short')}><span class="let" aria-hidden="true">${r.letter}</span><div><h3>${esc(r.title)}</h3><p>${esc(r.short)}</p></div></a>`).join('');
  $('papers').innerHTML = PUBLICATIONS.slice(0, 4).map((p, i) => `<li${E('publications.' + i)}><b><a href="${pubLink(p)}">${esc(p.title)}</a></b><span class="small mute">${esc(p.venue)}, ${p.year}</span></li>`).join('');
  $('news').innerHTML = NEWS.slice(0, 5).map((n, i) => `<li${E('news.' + i)}><b>${n.url ? `<a href="${link(n.url)}">${esc(n.title)}</a>` : esc(n.title)}</b><span class="small mute">${esc(n.date)}</span></li>`).join('');
}
