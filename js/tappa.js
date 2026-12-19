/* Pagina di una tappa: galleria di quadri e fotografie (Wikimedia Commons) */
(function () {
'use strict';
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const cache = {};
function loadArt(a) {
  const key = 'gesu-art1:' + (a.photo ? 'p:' : '') + a.q;
  if (cache[key]) return cache[key];
  return cache[key] = (async () => {
    try { const c = localStorage.getItem(key); if (c) return JSON.parse(c); } catch (_) {}
    try {
      const url = 'https://commons.wikimedia.org/w/api.php?action=query&format=json&origin=*&generator=search&gsrnamespace=6&gsrlimit=12&prop=imageinfo&iiprop=url&iiurlwidth=900&gsrsearch=' + encodeURIComponent(a.q + ' filetype:bitmap');
      const j = await (await fetch(url)).json();
      const pages = Object.values((j.query && j.query.pages) || {}).sort((x, y) => x.index - y.index);
      const must = new RegExp(a.must, 'i'), bad = a.photo ? /map\b|plan\b|diagram|logo|flag|coat of arms|poster|stamp|drawing|painting|icon\b|mosaic of|panorama of the/i : /detail|crop|particolar|sketch|drawing|engrav|print\b|copy|after |poster|stamp|logo|cartoon of/i;
      const hit = pages.find(p => p.imageinfo && p.imageinfo[0] && must.test(p.title) && !bad.test(p.title));
      if (!hit) return null;
      const ii = hit.imageinfo[0], out = { thumb: ii.thumburl || ii.url, page: ii.descriptionurl };
      try { localStorage.setItem(key, JSON.stringify(out)); } catch (_) {}
      return out;
    } catch (_) { delete cache[key]; return null; }
  })();
}
async function resolve(defs) {
  const res = await Promise.all(defs.map(loadArt)), seen = new Set(), out = [];
  res.forEach((r, k) => { if (r && !seen.has(r.thumb)) { seen.add(r.thumb); out.push(Object.assign({}, defs[k], r)); } });
  return out;
}
async function photos() {
  if (typeof PHOTOS === 'undefined') return [];
  const ids = window.EPST.filter(id => PHOTOS[id]), pick = [], last = ids[ids.length - 1];
  [ids[0], last, ids[1]].forEach(id => { if (id && !pick.includes(id) && pick.length < 2) pick.push(id); });
  const defs = pick.map(id => Object.assign({ photo: true, who: 'Fotografia', m: 'luogo' }, PHOTOS[id]));
  return resolve(defs);
}
(async function () {
  const box = document.getElementById('gal'); if (!box) return;
  const i = window.EPI, [paints, ph] = await Promise.all([resolve((typeof ART !== 'undefined' && ART[i]) || []), photos()]);
  const seen = new Set(paints.map(a => a.thumb)), arts = paints.concat(ph.filter(a => !seen.has(a.thumb) && seen.add(a.thumb)));
  if (!arts.length) {
    const q = ((typeof ART !== 'undefined' && ART[i] && ART[i][0]) || {}).q || window.EPTITLE;
    box.innerHTML = '<p class="gmsg">Il quadro non si è caricato. <a target="_blank" rel="noopener" href="https://commons.wikimedia.org/w/index.php?search=' + encodeURIComponent(q) + '&ns6=1">Cercalo su Wikimedia Commons</a></p>'; return;
  }
  let k = 0;
  const draw = () => {
    const a = arts[k];
    box.innerHTML = '<div class="gimg"><img alt="' + esc(a.t) + '" src="' + esc(a.thumb) + '">' +
      (arts.length > 1 ? '<button class="gn gp" aria-label="Quadro precedente">‹</button><button class="gn gx" aria-label="Quadro successivo">›</button><span class="gc">' + (k + 1) + ' / ' + arts.length + '</span>' : '') + '</div>' +
      '<p class="gcap">' + (a.photo ? '<span class="gk">Il luogo oggi</span> ' : '') + '<b>' + esc(a.t) + '</b>' + (a.photo ? '' : ' · ' + esc(a.who) + ', ' + esc(a.m)) + ' · <a target="_blank" rel="noopener" href="' + esc(a.page) + '">Wikimedia Commons</a></p>';
    if (arts.length > 1) {
      box.querySelector('.gp').onclick = () => { k = (k - 1 + arts.length) % arts.length; draw(); };
      box.querySelector('.gx').onclick = () => { k = (k + 1) % arts.length; draw(); };
    }
  };
  draw();
})();
})();
