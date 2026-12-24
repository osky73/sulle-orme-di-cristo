(function () {
'use strict';
const $ = (s, r) => (r || document).querySelector(s);
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const css = v => getComputedStyle(document.documentElement).getPropertyValue(v).trim();
const state = { ep: null, apo: true, phase: 'all', pop: false, f: 0 };
let map = null, G = null, OvC = null;
const stations = {}, routes = {}, areas = [];
const gmapEl = $('#gmap'), panel = $('#panel'), list = $('#list'), hint = $('#hint'), pop = $('#pop'), popCard = $('#popCard'), popBody = $('#popBody'), tip = $('#tip'), stageEl = $('.stage');

/* Stile "neutro": niente etichette, strade né confini moderni, così i nomi li mettiamo noi */
const PLAIN = [
  { elementType: 'labels', stylers: [{ visibility: 'off' }] },
  { featureType: 'administrative', elementType: 'geometry', stylers: [{ visibility: 'off' }] },
  { featureType: 'poi', stylers: [{ visibility: 'off' }] },
  { featureType: 'transit', stylers: [{ visibility: 'off' }] },
  { featureType: 'road', stylers: [{ visibility: 'off' }] }
];
const MK_Z = { 1: 0, 2: 7, 3: 8, 4: 9, 5: 11, 9: 99 };
const LB_Z = { 1: 6, 2: 8, 3: 9, 4: 10, 5: 13, 9: 99 };
const REG_JER = [31.765, 35.215, 31.792, 35.255];

/* ---------- geometria ---------- */
function bez(p0, c1, c2, p3, t) {
  const u = 1 - t;
  return [u*u*u*p0[0] + 3*u*u*t*c1[0] + 3*u*t*t*c2[0] + t*t*t*p3[0], u*u*u*p0[1] + 3*u*u*t*c1[1] + 3*u*t*t*c2[1] + t*t*t*p3[1]];
}
function spline(p) {
  const n = p.length; if (n < 3) return p.map(a => ({ lat: a[0], lng: a[1] }));
  const out = [{ lat: p[0][0], lng: p[0][1] }];
  for (let i = 0; i < n - 1; i++) {
    const p0 = p[i - 1] || p[i], p1 = p[i], p2 = p[i + 1], p3 = p[i + 2] || p2;
    const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
    const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
    for (let k = 1; k <= 10; k++) { const q = bez(p1, c1, c2, p2, k / 10); out.push({ lat: q[0], lng: q[1] }); }
  }
  return out;
}

// i tracciati ricavati dalle strade romane (exact: true) si disegnano punto per punto, senza ammorbidirli, per restare sulla strada
const routeGeom = r => r.exact ? r.pts.map(a => ({ lat: a[0], lng: a[1] })) : spline(r.pts);

/* ---------- Google Maps ---------- */
function loadGoogle(key) {
  return new Promise((res, rej) => {
    window.__gmReady = res;
    window.gm_authFailure = () => showNoKey('auth');
    const s = document.createElement('script');
    s.src = 'https://maps.googleapis.com/maps/api/js?key=' + encodeURIComponent(key) + '&v=weekly&language=it&region=IT&loading=async&callback=__gmReady';
    s.async = true; s.onerror = () => rej(new Error('load'));
    document.head.appendChild(s);
  });
}
function showNoKey(why) {
  const n = $('#nokey'); n.hidden = false;
  const head = why === 'auth' ? 'La chiave API non è accettata' : why === 'load' ? 'Impossibile caricare Google Maps' : 'Manca la chiave di Google Maps';
  const extra = why === 'auth'
    ? '<p>Controlla che la <b>Maps JavaScript API</b> sia abilitata, che la fatturazione sia attiva e che il dominio compaia tra i referrer consentiti della chiave.</p>'
    : '<ol><li>Crea la chiave su Google Cloud (guida nel messaggio di Claude).</li><li>Incollala in <code>js/config.js</code>, nella riga <code>window.GMAPS_KEY</code>.</li><li>Ricarica la pagina.</li></ol>';
  n.innerHTML = '<div class="box"><h2>' + head + '</h2><p style="margin:0;font-size:14px">Il pannello a sinistra funziona già: la mappa reale compare appena la chiave è valida.</p>' + extra + '</div>';
}
function makeOverlay() {
  return class Ov extends google.maps.OverlayView {
    constructor(la, lo, el, fast) { super(); this.ll = new google.maps.LatLng(la, lo); this.el = el; this.fast = !!fast; if (fast) { el.style.left = '0'; el.style.top = '0'; el.style.willChange = 'transform'; } }
    onAdd() { this.getPanes().overlayMouseTarget.appendChild(this.el); }
    draw() { const p = this.getProjection(); if (!p) return; const pt = p.fromLatLngToDivPixel(this.ll); if (this.fast) { this.el.style.transform = 'translate3d(' + pt.x + 'px,' + pt.y + 'px,0)'; return; } this.el.style.left = pt.x + 'px'; this.el.style.top = pt.y + 'px'; }
    setLL(la, lo) { this.ll = new google.maps.LatLng(la, lo); this.draw(); }
    onRemove() { this.el.remove(); }
  };
}
function labelHTML(o, m, cls) {
  const norm = x => (x || '').toLowerCase().replace(/[^a-zàèéìòù]/g, '');
  let h = '<div class="lab ' + cls + '">';
  if (!o) h += '<span class="o m">' + esc(m) + '</span>';
  else if (norm(o) === norm(m)) h += '<span class="o m">' + esc(o) + '</span>';
  else h += '<span class="o">' + esc(o) + '</span><span class="m">' + esc(m) + '</span>';
  return h + '</div>';
}
function buildMap() {
  const Ov = makeOverlay(); OvC = Ov;
  for (const id in STATIONS) {
    const s = STATIONS[id], nm = NAMES[id] || [s.n, s.n];
    const p = id.startsWith('j-') ? 5 : s.p;
    const el = document.createElement('div');
    el.className = 'gm-ov gm-mk k-' + s.k; el.dataset.id = id;
    el.innerHTML = '<span class="sh"></span>' + labelHTML(nm[0], nm[1], s.lp || 'r');
    el.addEventListener('click', () => { if (playing) { stopPlay(); hideTip(); } selectByStation(id); });
    el.addEventListener('mouseenter', () => { keepTip(); if (holding) clearTimeout(holdTimer); else hoverTip(id); });
    el.addEventListener('mouseleave', () => { if (holding) armHold(); });
    el.addEventListener('mouseleave', () => { if (!holding) softHide(); });
    const ov = new Ov(s.la, s.lo, el); ov.setMap(map);
    stations[id] = { s, p, el, ov, on: false, lab: el.querySelector('.lab') };
  }
  AREA_NAMES.forEach(a => {
    const el = document.createElement('div'); el.className = 'gm-ov rg';
    el.innerHTML = '<span class="o">' + esc(a.o) + '</span><span class="m">' + esc(a.m) + '</span>';
    const ov = new Ov(a.la, a.lo, el); ov.setMap(map); areas.push({ a, el });
  });
  for (const id in ROUTES) {
    const r = ROUTES[id];
    const line = new google.maps.Polyline({ path: routeGeom(r), clickable: false, geodesic: false, map });
    routes[id] = { r, line };
  }
  map.addListener('zoom_changed', refreshVis);
  map.addListener('idle', declutter);
  map.addListener('maptypeid_changed', () => { const t = map.getMapTypeId(); gmapEl.classList.toggle('sat', t === 'satellite' || t === 'hybrid'); });
  refreshVis(); applySelection();
}
function refreshVis() {
  if (!map) return; const z = map.getZoom();
  for (const id in stations) { const o = stations[id];
    const noApo = o.s.k === 'apo' && !state.apo;
    o.el.style.display = (!o.hid && !noApo && (o.on || z >= Math.min(MK_Z[o.p], o.s.pz || 99))) ? '' : 'none';
    o.lab.style.display = (!noApo && (o.on || z >= Math.min(LB_Z[o.p], o.s.pz || 99))) ? '' : 'none'; }
  areas.forEach(o => { o.el.style.display = (z >= o.a.z0 && z <= o.a.z1) ? '' : 'none'; });
  clearTimeout(refreshVis.t); refreshVis.t = setTimeout(declutter, 80);
}
/* Se due etichette si sovrappongono, resta quella più importante (tappa scelta, poi Gerusalemme, poi per priorità) */
function declutter() {
  if (!map) return;
  const items = [];
  for (const id in stations) { const o = stations[id]; o.lab.style.visibility = '';
    if (o.lab.style.display === 'none' || o.el.style.display === 'none') continue; items.push([id, o]); }
  items.sort((a, b) => (b[1].on - a[1].on) || ((a[0].startsWith('j-') ? 0 : 1) - (b[0].startsWith('j-') ? 0 : 1)) || (a[1].s.p - b[1].s.p));
  const kept = [], pad = 3;
  items.forEach(([id, o]) => {
    const r = o.lab.getBoundingClientRect(); if (!r.width) return;
    if (kept.some(k => r.left < k.right + pad && r.right > k.left - pad && r.top < k.bottom + pad && r.bottom > k.top - pad)) o.lab.style.visibility = 'hidden';
    else kept.push(r);
  });
}
function routeOpts(o, mode) {
  const r = o.r, c = r.kind === 'apo' ? css('--apo') : css('--ph-' + r.ph);
  const op = mode === 'on' ? 1 : mode === 'dim' ? 0.12 : 0.55, w = mode === 'on' ? (r.kind === 'apo' ? 5 : 4) : 2.6;
  const icons = [], opt = { strokeColor: c, strokeWeight: w, strokeOpacity: 0, icons, zIndex: mode === 'on' ? 3 : 1 };
  if (r.kind === 'can') opt.strokeOpacity = op;
  else if (r.kind === 'hyp') icons.push({ icon: { path: 'M 0,-1 0,1', strokeOpacity: op, strokeColor: c, scale: w * 0.9 }, offset: '0', repeat: Math.round(w * 5 + 6) + 'px' });
  else icons.push({ icon: { path: google.maps.SymbolPath.CIRCLE, fillOpacity: op, fillColor: c, strokeOpacity: 0, scale: w * 0.55 }, offset: '0', repeat: Math.round(w * 3 + 6) + 'px' });
  if (mode === 'on') [ '50%', '100%' ].forEach(off => icons.push({ icon: { path: google.maps.SymbolPath.FORWARD_CLOSED_ARROW, fillColor: c, fillOpacity: 1, strokeColor: '#fff', strokeWeight: 1, scale: 3.4 }, offset: off }));
  return opt;
}
function applySelection() {
  const ep = state.ep != null ? EPISODES[state.ep] : null;
  for (const id in stations) { const o = stations[id];
    o.on = !!(ep && ep.st.includes(id));
    o.el.classList.toggle('on', o.on); o.el.classList.toggle('dim', !!ep && !o.on);
    o.el.style.setProperty('--c', ep ? css('--ph-' + ep.ph) : ''); }
  revKey = ''; applyHidden();
  if (map) for (const id in routes) { const o = routes[id], on = !!(ep && ep.rt.includes(id));
    const hide = (o.r.kind === 'apo' && !state.apo) || (state.phase !== 'all' && o.r.ph !== state.phase && !on) || (ep && !on && firstEpOfRoute[id] > state.ep);
    o.line.setOptions(Object.assign(routeOpts(o, on ? 'on' : ep ? 'dim' : 'idle'), { visible: !hide })); }
  refreshVis();
  const apoMissing = ep && ep.apoOnly && !state.apo;
  hint.hidden = !apoMissing;
  if (apoMissing) {
    hint.innerHTML = '<p style="margin:0 0 8px">Questa tappa nasce dagli apocrifi e dalle tradizioni locali.</p><button class="btn pri" id="hintBtn">Mostra apocrifi e tradizioni</button>';
    $('#hintBtn').onclick = () => setApo(true);
  }
}
let followOn = false;
let viewZ = 10;   // zoom effettivamente usato dall'inquadratura corrente (regola la velocità del percorso)
let firstFit = true;   // la prima inquadratura dopo il caricamento è immediata: niente volo dalla vista sull'intero Medio Oriente
const camGo = (c, z) => { if (firstFit) { firstFit = false; camNow(c, z); } else glide(c, z); };
const FOLLOW_Z = 10, SHORT_Z = 13.5;   // negli spostamenti ampi la mappa non si allontana oltre questo zoom: poi segue il pallino
function fitBox(b, minSpan, opts) {
  if (!map) return;
  let [a0, o0, a1, o1] = b; const cy = (a0 + a1) / 2, cx = (o0 + o1) / 2;
  if (a1 - a0 < minSpan) { a0 = cy - minSpan / 2; a1 = cy + minSpan / 2; }
  if (o1 - o0 < minSpan) { o0 = cx - minSpan / 2; o1 = cx + minSpan / 2; }
  const wide = matchMedia('(min-width:861px)').matches, rt = state.pop && wide ? Math.min(470, stageEl.clientWidth * 0.46) + 36 : 40;
  const pad = { top: 130, right: rt, bottom: wide ? 165 : 60, left: 40 };
  const W = gmapEl.clientWidth, H = gmapEl.clientHeight, iw = Math.max(80, W - pad.left - pad.right), ih = Math.max(80, H - pad.top - pad.bottom);
  const p0 = worldPx(a1, o0, 0), p1 = worldPx(a0, o1, 0);                 // a1 = nord (y piccolo)
  const zx = Math.log2(iw / Math.max(1e-9, p1[0] - p0[0])), zy = Math.log2(ih / Math.max(1e-9, p1[1] - p0[1]));
  const z = Math.max(5, Math.min(17, Math.floor(Math.min(zx, zy) + 1e-6)));
  const cw = [(p0[0] + p1[0]) / 2 * 2 ** z - (pad.left - pad.right) / 2, (p0[1] + p1[1]) / 2 * 2 ** z - (pad.top - pad.bottom) / 2];
  followOn = false;
  if (opts && opts.follow) {
    const zs = fracOK() ? SHORT_Z : Math.floor(SHORT_Z), zex = Math.min(zx, zy);
    if (z < FOLLOW_Z) {   // spostamento ampio: zoom 11,5 e la mappa segue il pallino
      followOn = true; const zf = fracOK() ? FOLLOW_Z : Math.ceil(FOLLOW_Z); viewZ = zf;
      camGo({ lat: opts.follow[0], lng: opts.follow[1] }, zf); return;
    }
    if (zex < zs) {   // spostamento medio: il tratto non entra a zoom ravvicinato; si mostra tutto il tratto (zoom 10-13), la mappa resta ferma
      viewZ = z; camGo(latLngOf(cw, z), z); return;
    }
    {   // spostamento breve: zoom 13,5 (13 se la mappa non ammette mezzi livelli) sul tratto, la mappa resta ferma
      const cs = [(p0[0] + p1[0]) / 2 * 2 ** zs - (pad.left - pad.right) / 2, (p0[1] + p1[1]) / 2 * 2 ** zs - (pad.top - pad.bottom) / 2];
      viewZ = zs; camGo(latLngOf(cs, zs), zs); return;
    }
  }
  viewZ = z; camGo(latLngOf(cw, z), z);
}
/* ---------- camera morbida ---------- */
const worldPx = (lat, lng, z) => { const s = Math.sin(lat * RAD), k = 256 * 2 ** z; return [(lng + 180) / 360 * k, (0.5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI)) * k]; };
const latLngOf = (px, z) => { const k = 256 * 2 ** z, n = Math.PI - 2 * Math.PI * px[1] / k; return { lat: Math.atan(Math.sinh(n)) / RAD, lng: px[0] / k * 360 - 180 }; };
let camAnim = null, camDone = [];
const easeInOut = t => t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
const easeOut = t => 1 - Math.pow(1 - t, 3);
function camNow(ll, z) {
  const frac = map.getIsFractionalZoomEnabled && map.getIsFractionalZoomEnabled();
  const zz = frac ? z : Math.round(z);
  if (map.moveCamera) map.moveCamera({ center: ll, zoom: zz }); else { map.setZoom(zz); map.setCenter(ll); }
}
let camBusy = false, camTok = 0;
function camStop() { camTok++; camBusy = false; if (camAnim) { cancelAnimationFrame(camAnim); camAnim = null; } }
function whenCamIdle(fn) { if (!camAnim && !camBusy) fn(); else camDone.push(fn); }
function flushCam() {
  // finito il volo della mappa, se la mappa segue il pallino lo si ricentra subito: mentre volava (o se muovi lo slider) il pallino può essere andato avanti
  if (followOn && map && state.ep != null) {
    const T = trip(state.ep), a0 = T.actors[0];
    if (T.T > 0 && a0 && a0.hours > 0) { const p = posAt(a0, state.f * T.T); camNow({ lat: p.ll[0], lng: p.ll[1] }, map.getZoom()); }
  }
  const f = camDone; camDone = []; f.forEach(fn => fn());
}
/* sposta la mappa: parte piano, accelera, poi rallenta fino a fermarsi */
function animateTo(c, z, dur, ease) {
  camStop(); ease = ease || easeInOut;
  const z0 = map.getZoom(), c0 = map.getCenter(), p0 = worldPx(c0.lat(), c0.lng(), 0), p1 = worldPx(c.lat, c.lng, 0);
  if (reduce) { camNow(c, z); flushCam(); return; }
  if (dur == null) { const km = kmBetween([c0.lat(), c0.lng()], [c.lat, c.lng]); dur = Math.max(700, Math.min(2800, 750 + 380 * Math.abs(z - z0) + 500 * Math.min(1, km / 300))); }
  const t0 = performance.now();
  const tick = now => {
    const u = Math.min(1, (now - t0) / dur), e = ease(u);
    camNow(latLngOf([p0[0] + (p1[0] - p0[0]) * e, p0[1] + (p1[1] - p0[1]) * e], 0), z0 + (z - z0) * e);
    if (u < 1) camAnim = requestAnimationFrame(tick); else { camAnim = null; flushCam(); }
  };
  camAnim = requestAnimationFrame(tick);
}
/* Spostamento della mappa raster: usa le animazioni native di Google (zoom e traslazione fatti dalla GPU),
   senza ridisegnare le tessere a ogni fotogramma. Lontano: zoom indietro → traslazione → zoom avanti. */
const idleOnce = ms => new Promise(res => {
  let d = false, l = null; const f = () => { if (d) return; d = true; try { l && l.remove(); } catch (_) {} res(); };
  l = google.maps.event.addListenerOnce(map, 'idle', f); setTimeout(f, ms);
});
async function nativeGo(c, z) {
  camStop(); const tok = ++camTok; camBusy = true;
  try {
    const z0 = Math.round(map.getZoom()), c0 = map.getCenter(), W = gmapEl.clientWidth, H = gmapEl.clientHeight;
    const dist = zz => { const a = worldPx(c0.lat(), c0.lng(), zz), b = worldPx(c.lat, c.lng, zz); return Math.hypot(a[0] - b[0], a[1] - b[1]); };
    let zt = Math.min(z0, z); while (zt > 3 && dist(zt) > 0.8 * Math.min(W, H)) zt--;
    if (zt < z0) { map.setZoom(zt); await idleOnce(1500); if (tok !== camTok) return; }
    if (dist(zt) > 1) {                  // traslazione lenta (≈3×): parte piano, accelera, rallenta fino a fermarsi
      const px = dist(zt), dur = Math.max(2100, Math.min(4200, 1800 + px * 2.6));
      const p0 = worldPx(map.getCenter().lat(), map.getCenter().lng(), 0), p1 = worldPx(c.lat, c.lng, 0), zc = Math.round(map.getZoom());
      await new Promise(res => {
        const t0 = performance.now();
        const tick = now => {
          if (tok !== camTok) return res();
          const u = Math.min(1, (now - t0) / dur), e = easeInOut(u);
          camNow(latLngOf([p0[0] + (p1[0] - p0[0]) * e, p0[1] + (p1[1] - p0[1]) * e], 0), zc);
          if (u < 1) requestAnimationFrame(tick); else res();
        };
        requestAnimationFrame(tick);
      });
      if (tok !== camTok) return;
    }
    if (z !== zt) { map.setZoom(z); await idleOnce(1500); if (tok !== camTok) return; }
  } catch (err) { console.warn('camera nativa: fallback', err); try { camNow(c, z); } catch (_) {} }
  if (tok === camTok) { camBusy = false; flushCam(); }
}
const fracOK = () => !!(map.getIsFractionalZoomEnabled && map.getIsFractionalZoomEnabled() && map.getRenderingType && map.getRenderingType() === 'VECTOR');
const glide = (c, z) => { if (reduce || fracOK() || !map.panTo) animateTo(c, z); else nativeGo(c, z); };
/* Rotellina e pizzico: un solo livello alla volta, verso il puntatore, con una pausa */
function initSmoothWheel() {
  let busy = 0, acc = 0;
  const onWheel = e => {
    if (!gmapEl.contains(e.target) || (e.target.closest && e.target.closest('#pop,.legend,.journey,.regions,.panel'))) return;
    e.preventDefault(); e.stopPropagation();
    if (Date.now() < busy) { acc = 0; return; }          // animazione dello zoom in corso: non interromperla
    acc += e.deltaY * (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? 400 : 1);
    if (Math.abs(acc) < 40) return;
    try { camStop(); } catch (_) {}
    const dir = acc < 0 ? 1 : -1; acc = 0; busy = Date.now() + 620;
    const z = Math.round(map.getZoom()), nz = Math.max(5, Math.min(18, z + dir)); if (nz === z) return;
    try {
      const r = gmapEl.getBoundingClientRect(), dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2);
      const cc = map.getCenter(), w = worldPx(cc.lat(), cc.lng(), z), cur = [w[0] + dx, w[1] + dy];   // punto sotto il mouse
      const nw = [cur[0] * 2 ** dir - dx, cur[1] * 2 ** dir - dy], ll = latLngOf(nw, nz);
      if (!isFinite(ll.lat) || !isFinite(ll.lng)) throw new Error('coordinate non valide');
      animateTo(ll, nz, 520, easeOut);
    } catch (err) { console.warn('zoom rotella: fallback', err); map.setZoom(nz); }
  };
  window.addEventListener('wheel', onWheel, { passive: false, capture: true });   // prima di qualunque altro gestore, anche quelli di Google
}
function epBox(ep) {
  const pts = [];
  ep.st.forEach(id => { const s = STATIONS[id]; if (s && (state.apo || s.k !== 'apo' || ep.apoOnly)) pts.push([s.la, s.lo]); });
  ep.rt.forEach(id => { const r = ROUTES[id]; if (r && (state.apo || r.kind !== 'apo')) r.pts.forEach(p => pts.push(p)); });
  if (!pts.length) ep.st.forEach(id => { const s = STATIONS[id]; if (s) pts.push([s.la, s.lo]); });
  const la = pts.map(p => p[0]), lo = pts.map(p => p[1]);
  return [Math.min(...la), Math.min(...lo), Math.max(...la), Math.max(...lo)];
}
function fly(ep) {
  let follow = null;
  if (state.ep != null && !ep.st.every(id => id.startsWith('j-'))) { const T = trip(state.ep); if (T.T > 0 && T.actors[0] && T.actors[0].hours > 0) follow = posAt(T.actors[0], state.f * T.T).ll; }
  fitBox(epBox(ep), ep.st.every(id => id.startsWith('j-')) ? 0.012 : 0.08, follow ? { follow } : null);
}

/* ---------- selezione ---------- */
function select(i, opts) {
  opts = opts || {};
  if (i == null || i < 0 || i >= EPISODES.length) { deselect(); return; }
  if (opts.open) { openPage(i); return; }   // la scheda è una pagina a sé, non più un riquadro sulla mappa
  state.ep = i; state.f = opts.f || 0; state.stn = opts.st || null; if (opts.open) state.pop = true;
  applySelection(); renderPop(); markList(); syncJourney(); hideTip(); fly(EPISODES[i]);
  const pg = list.querySelector('.phg.ph-' + EPISODES[i].ph); if (pg) pg.open = true;   // il blocco della tappa scelta si apre da solo
  try { history.replaceState(null, '', '#ep' + (i + 1)); } catch (_) {}
  const cur = list.querySelector('.it[aria-current="true"]');
  if (cur && !opts.noScroll) cur.scrollIntoView({ block: 'nearest', behavior: reduce ? 'auto' : 'smooth' });
  if (opts.pin) pinTip(i);
}
/* La scheda di ogni tappa è una pagina a sé: si ricorda dov'era la mappa per poterci tornare */
const BACK_KEY = 'gesu-back';
function openPage(i) {
  try {
    const c = map && map.getCenter();
    if (c) sessionStorage.setItem(BACK_KEY, JSON.stringify({ ep: i, lat: c.lat(), lng: c.lng(), z: map.getZoom(), phase: state.phase }));
  } catch (_) {}
  const p = (typeof PAGES !== 'undefined' && PAGES[i]) || null;
  if (p) location.href = p;
}
function restoreBack() {
  const m = /^#back(\d+)$/.exec(location.hash); if (!m) return false;
  const i = +m[1] - 1; if (i < 0 || i >= EPISODES.length || !map) return false;
  let b = null; try { b = JSON.parse(sessionStorage.getItem(BACK_KEY) || 'null'); } catch (_) {}
  select(i, { noScroll: true });
  const g = list.querySelector('.phg.ph-' + EPISODES[i].ph); if (g) g.open = true;
  const cur = list.querySelector('.it[aria-current="true"]'); if (cur) cur.scrollIntoView({ block: 'nearest' });
  return true;
}
function deselect() {
  state.ep = null; state.pop = false; state.f = 0; applySelection(); renderPop(); markList(); stopPlay(); syncJourney(); hideTip();
  if (map) fitBox([27.2, 30.0, 33.6, 36.4], 0.1);
  try { history.replaceState(null, '', location.pathname + location.search); } catch (_) {}
}
function closePop() { if (!state.pop) return; state.pop = false; renderPop(); if (state.ep != null) fly(EPISODES[state.ep]); }
function epForStation(id) {
  // l'episodio "di un luogo" è quello che vi si compie, cioè dove il luogo è il punto d'arrivo (o l'unico):
  // così il punto di partenza e quello d'arrivo di un percorso mostrano quadri e schede diversi
  const all = []; EPISODES.forEach((e, i) => { if (e.st.length && e.st[e.st.length - 1] === id) all.push(i); });
  if (!all.length) EPISODES.forEach((e, i) => { if (e.st.includes(id)) all.push(i); });
  if (!all.length) return -1;
  if (state.ep == null) return all[0];
  // più vicino alla posizione attuale (a parità, quello successivo)
  const cur2 = state.ep, ch = chapOf[cur2];
  const score = i => Math.abs(i - cur2) + (i < cur2 ? 0.5 : 0) + (chapOf[i] === ch ? 0 : 1000);
  return all.reduce((b, i) => score(i) < score(b) ? i : b, all[0]);
}
// un clic sul luogo mostra il quadro (la schedina); è il clic sul quadro a portare alla pagina interna
function selectByStation(id) {
  const i = epForStation(id); if (i < 0) return;
  select(i, { st: id, noScroll: true });
  clearTimeout(pinTimer);
  pinTimer = setTimeout(() => { if (state.ep === i && stations[id]) showTip(i, stations[id].el.querySelector('.sh'), id); }, 600);   // dopo che la mappa si è fermata sul luogo
}

/* ---------- quadri (Wikimedia Commons) ---------- */
const artCache = {};
function loadArt(a) {
  const key = 'gesu-art1:' + (a.photo ? 'p:' : '') + a.q;
  if (artCache[key]) return artCache[key];
  return artCache[key] = (async () => {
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
    } catch (_) { delete artCache[key]; return null; }
  })();
}
async function artFor(i) {
  const defs = (typeof ART !== 'undefined' && ART[i]) || [];
  const res = await Promise.all(defs.map(loadArt)), seen = new Set(), out = [];
  res.forEach((r, k) => { if (r && !seen.has(r.thumb)) { seen.add(r.thumb); out.push(Object.assign({}, defs[k], r)); } });
  return out;
}
async function artForDefs(defs) {
  const res = await Promise.all(defs.map(loadArt)), seen = new Set(), out = [];
  res.forEach((r, k) => { if (r && !seen.has(r.thumb)) { seen.add(r.thumb); out.push(Object.assign({}, defs[k], r)); } });
  return out;
}
const stnDefs = id => (id && typeof STATION_ART !== 'undefined' && STATION_ART[id]) || null;
async function photoOf(id) {
  if (!id || typeof PHOTOS === 'undefined' || !PHOTOS[id]) return [];
  const d = Object.assign({ photo: true, who: 'Fotografia', m: 'luogo' }, PHOTOS[id]), r = await loadArt(d);
  return r ? [Object.assign({}, d, r)] : [];
}
/* Fotografie dei luoghi dell'episodio (max 2), dopo i quadri. */
async function photosFor(i) {
  if (typeof PHOTOS === 'undefined') return [];
  const ids = EPISODES[i].st.filter(id => PHOTOS[id] && !/^edge/.test(id)), pick = [];
  const last = ids[ids.length - 1];
  [ids[0], last, ids[1]].forEach(id => { if (id && !pick.includes(id) && pick.length < 2) pick.push(id); });
  const defs = pick.map(id => Object.assign({ photo: true, who: 'Fotografia', m: 'luogo' }, PHOTOS[id]));
  const res = await Promise.all(defs.map(loadArt)), out = [];
  res.forEach((r, k) => { if (r) out.push(Object.assign({}, defs[k], r)); });
  return out;
}
let tipTok = 0, pinTimer = null, softTimer = null, fadeTimer = null;
const MORE = '<button type="button" class="more">Scopri di più</button>';
/* rollout: il riquadro resta 1 secondo, poi sfuma e si chiude; tornandoci sopra si annulla */
function tipBar(sec) { tip.classList.remove('closing'); void tip.offsetWidth; if (sec) { tip.style.setProperty('--dur', sec + 's'); tip.classList.add('closing'); } }   // filetto di chiusura automatica
function softHide() {
  clearTimeout(softTimer); clearTimeout(fadeTimer); tipBar(1);
  softTimer = setTimeout(() => { tip.classList.add('out'); fadeTimer = setTimeout(hideTip, 450); }, 1000);
}
function keepTip() { clearTimeout(softTimer); clearTimeout(fadeTimer); tip.classList.remove('out', 'closing'); if (holding) clearTimeout(holdTimer); }   // al rollover il filetto si ferma
tip.addEventListener('mouseenter', keepTip);
tip.addEventListener('mouseleave', () => { if (!holding) softHide(); else { armHold(); tipBar(3); } });
tip.addEventListener('click', () => { if (tip.dataset.ep !== undefined) openPage(+tip.dataset.ep); });   // tutta la schedina porta alla pagina
async function showTip(i, anchor, sid) {
  const tok = ++tipTok, sd = stnDefs(sid);
  let arts = sd ? await artForDefs(sd) : await artFor(i);
  if (!arts.length && sd) arts = await photoOf(sid);       // luogo con quadro proprio: se manca, la sua fotografia
  if (!arts.length) arts = await photosFor(i);            // nessun quadro: si usa la fotografia del luogo
  if (tok !== tipTok || state.pop) return;
  const a = arts[0], ep = EPISODES[i], places = ep.st.filter(id => STATIONS[id]).map(id => (NAMES[id] && NAMES[id][0]) || STATIONS[id].n);
  const head = '<em class="tn">' + (i + 1) + '. ' + esc(ep.title) + '</em>';
  const ARW = '<i class="go" aria-hidden="true">&rarr;</i>';
  if (a) tip.innerHTML = '<div class="tim"><img alt="' + esc(a.t || ep.title) + '" src="' + esc(a.thumb) + '" onerror="this.remove()"><div class="cap"><i class="tno">' + (i + 1) + '</i><div class="ct"><b>' + esc(a.t || ep.title) + '</b>' + (a.who ? '<span>' + esc(a.who) + '</span>' : '') + '</div>' + ARW + '</div></div>';
  else tip.innerHTML = '<div class="tc"><i class="tno">' + (i + 1) + '</i><div class="ct"><b>' + esc(ep.title) + '</b><span>' + esc(places.slice(0, 3).join(' · ')) + '</span></div>' + ARW + '</div>';   // senza immagini: titolo e luoghi
  tip.insertAdjacentHTML('beforeend', '<i class="tbar"><b></b></i>');
  clearTimeout(softTimer); tip.classList.remove('out', 'closing'); tip.dataset.ep = i;
  tip.style.visibility = 'hidden'; tip.hidden = false;
  const im = tip.querySelector('img');
  if (im && !im.complete) await new Promise(r => { im.onload = im.onerror = r; setTimeout(r, 1500); });   // il riquadro prende la forma del quadro
  if (tok !== tipTok || state.pop) return;
  tip.style.visibility = '';
  const sr = stageEl.getBoundingClientRect(), ar = anchor.getBoundingClientRect(), tw = tip.offsetWidth, th = tip.offsetHeight;
  let x = ar.left + ar.width / 2 - sr.left - tw / 2, y = ar.top - sr.top - th - 16;
  if (y < 8) y = ar.bottom - sr.top + 16;
  tip.style.left = Math.max(8, Math.min(x, sr.width - tw - 8)) + 'px';
  tip.style.top = Math.max(8, Math.min(y, sr.height - th - 100)) + 'px';
}
function hideTip() { tipTok++; clearTimeout(pinTimer); clearTimeout(softTimer); clearTimeout(fadeTimer); tip.hidden = true; tip.classList.remove('hold', 'out', 'closing'); tip.style.visibility = ''; }
function tipAtDot(i, hold) {
  const el = dots[0] && dots[0].el.querySelector('i'), id = EPISODES[i].st.find(x => stations[x]);
  const anchor = el || (id && stations[id].el.querySelector('.sh')); if (!anchor) return;
  showTip(i, anchor).then(() => { if (hold && !tip.hidden) { tip.classList.add('hold'); tipBar(3); } });
}
// un luogo ha la sua schedina (il quadro) solo dopo che il percorso lo ha raggiunto: quelli delle tappe già percorse, e quelli della tappa in corso che il pallino ha superato
function reached(id) {
  if (state.ep == null || (STATIONS[id] && id.startsWith('j-'))) return true;
  if (seenBefore[state.ep].has(id)) return true;
  if (!EPISODES[state.ep].st.includes(id)) return false;
  const T = trip(state.ep), h = reachOf(state.ep)[id];
  return state.f >= 1 || !(T.T > 0) || h <= state.f * T.T + 0.01;
}
function hoverTip(id) { if (state.pop || !reached(id)) return; const i = epForStation(id); if (i >= 0) showTip(i, stations[id].el.querySelector('.sh'), id); }
function pinTip(i) {
  clearTimeout(pinTimer);
  pinTimer = setTimeout(() => {
    const ids = EPISODES[i].st.filter(id => stations[id]), id = ids[ids.length - 1];
    if (id && state.ep === i && !state.pop) showTip(i, stations[id].el.querySelector('.sh'));
  }, 700);
}
let galTok = 0;
async function fillGallery(i) {
  const tok = ++galTok, box = $('#gal'); if (!box) return;
  const sd = stnDefs(state.stn);
  const [paints, photos] = await Promise.all([sd ? artForDefs(sd) : artFor(i), sd ? photoOf(state.stn) : photosFor(i)]);
  const seen = new Set(paints.map(a => a.thumb)), arts = paints.concat(photos.filter(a => !seen.has(a.thumb) && seen.add(a.thumb)));
  if (tok !== galTok || !$('#gal')) return;
  if (!arts.length) {
    const q = ((typeof ART !== 'undefined' && ART[i] && ART[i][0]) || {}).q || EPISODES[i].title;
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
}
function setApo(v) {
  state.apo = v; $('#apoToggle').checked = v; applySelection(); renderPop(); markList();
  if (state.ep != null) updateDots();
  if (state.ep != null) fly(EPISODES[state.ep]);
}

/* ---------- pannello ---------- */
function chips(arr, cls) { return arr.length ? '<div class="refs">' + arr.map(t => '<span class="chip ' + cls + '">' + esc(t) + '</span>').join('') + '</div>' : ''; }
function stationNames(ep) {
  const rows = ep.st.filter(id => !id.startsWith('edge') && (state.apo || !STATIONS[id] || STATIONS[id].k !== 'apo')).map(id => { const n = NAMES[id], s = STATIONS[id]; if (!n || !s) return '';
    const same = !n[0] || n[0].toLowerCase() === n[1].toLowerCase();
    return '<tr><td>' + esc(n[0] || '—') + '</td><td>' + esc(same && n[0] ? n[1] : n[1]) + '</td></tr>'; }).join('');
  return rows ? '<h3>Nomi dei luoghi</h3><table class="names"><thead><tr><th>Al tempo di Gesù</th><th>Oggi</th></tr></thead><tbody>' + rows + '</tbody></table>' : '';
}
/* desktop: la scheda si trascina dalla fascia colorata in alto */
let popDX = 0, popDY = 0;
const popDesk = () => window.matchMedia('(min-width:861px)').matches;
function applyPopPos() {
  pop.style.transform = (popDesk() && (popDX || popDY)) ? 'translate(' + popDX + 'px,' + popDY + 'px)' : '';
  if (!popDesk()) { pop.style.width = ''; popCard.style.height = ''; popCard.style.maxHeight = ''; }
}
window.addEventListener('resize', applyPopPos);
popBody.addEventListener('pointerdown', e => {
  const b = e.target.closest('.phband'); if (!b || e.button || !popDesk()) return;
  e.preventDefault();
  const sx = e.clientX, sy = e.clientY, ox = popDX, oy = popDY, r = popCard.getBoundingClientRect();
  try { b.setPointerCapture(e.pointerId); } catch (_) {}
  const mv = ev => {
    let nx = ox + ev.clientX - sx, ny = oy + ev.clientY - sy;
    const rx = r.left + (nx - ox), ry = r.top + (ny - oy), w = window.innerWidth, h = window.innerHeight;
    if (rx < 120 - r.width) nx += 120 - r.width - rx; if (rx > w - 120) nx -= rx - (w - 120);
    if (ry < 0) ny -= ry; if (ry > h - 48) ny -= ry - (h - 48);
    popDX = nx; popDY = ny; applyPopPos();
  };
  const up = () => { b.removeEventListener('pointermove', mv); b.removeEventListener('pointerup', up); b.removeEventListener('pointercancel', up); };
  b.addEventListener('pointermove', mv); b.addEventListener('pointerup', up); b.addEventListener('pointercancel', up);
});
/* desktop: maniglia di ridimensionamento nell'angolo in basso a sinistra */
popBody.addEventListener('pointerdown', e => {
  const g = e.target.closest('.rzh'); if (!g || e.button || !popDesk()) return;
  e.preventDefault();
  const sx = e.clientX, sy = e.clientY, r = popCard.getBoundingClientRect(), w0 = r.width, h0 = r.height;
  const maxW = r.right - 8, maxH = window.innerHeight - 8 - r.top;
  try { g.setPointerCapture(e.pointerId); } catch (_) {}
  const mv = ev => {
    const w = Math.max(320, Math.min(maxW, w0 - (ev.clientX - sx))), h = Math.max(260, Math.min(maxH, h0 + ev.clientY - sy));
    pop.style.width = w + 'px'; popCard.style.maxHeight = 'none'; popCard.style.height = h + 'px';
    // la scheda è ancorata a destra: allargandola cresce verso sinistra
  };
  const up = () => { g.removeEventListener('pointermove', mv); g.removeEventListener('pointerup', up); g.removeEventListener('pointercancel', up); };
  g.addEventListener('pointermove', mv); g.addEventListener('pointerup', up); g.addEventListener('pointercancel', up);
});
function renderPop() {
  if (!state.pop || state.ep == null) { pop.hidden = true; stageEl.classList.remove('popopen'); galTok++; return; }
  hideTip();
  const ep = EPISODES[state.ep], n = state.ep + 1, w = (typeof WHEN !== 'undefined' && WHEN[state.ep]) || null;
  popCard.className = 'card pop-card ph-' + ep.ph;
  const hasApo = state.apo && (ep.a || (ep.apo && ep.apo.length));
  const last = ep.st[ep.st.length - 1];
  const others = EPISODES.map((e, j) => [e, j]).filter(([e, j]) => j !== state.ep && e.st.includes(last) && (state.apo || !e.apoOnly));
  let h = '<div class="phband">' + esc(PHASES[ep.ph]) + '</div><div class="gal" id="gal"><p class="gmsg">Cerco il quadro…</p></div><div class="pbody">' +
    '<div class="kicker"><span class="no">' + n + '</span>Tappa ' + n + ' di ' + EPISODES.length + '</div>' +
    '<h2>' + esc(ep.title) + '</h2><p class="where">' + esc(ep.place) + '</p>' +
    (w ? '<p class="when"><b>Quando.</b> ' + esc(w.d) + ' · ' + esc(w.e) + '</p>' : '') + (tripSummary(state.ep) ? '<p class="tripsum"><b>Spostamenti.</b> ' + tripSummary(state.ep) + '</p>' : '') + '<p>' + esc(ep.t) + '</p>';
  if (ep.can && ep.can.length) h += '<h3>Nei Vangeli canonici</h3>' + chips(ep.can, 'can');
  if (hasApo) {
    h += '<h3 class="apo">Apocrifi e tradizioni</h3>';
    if (ep.a) h += '<p class="apo-text">' + esc(ep.a) + '</p>';
    h += chips(ep.apo || [], 'apo');
  }
  if (ep.n) h += '<p class="note"><b>Sul luogo.</b> ' + esc(ep.n) + '</p>';
  h += stationNames(ep);
  if (others.length) h += '<h3>Altri fatti in questo luogo</h3><div class="refs">' + others.map(([e, j]) => '<button class="chip oth" data-i="' + j + '">' + (j + 1) + '. ' + esc(e.title) + '</button>').join('') + '</div>';
  h += '<div class="nav"><button class="btn" id="prevBtn"' + (n === 1 ? ' disabled' : '') + '>← Precedente</button>' +
    '<button class="btn pri" id="nextBtn"' + (n === EPISODES.length ? ' disabled' : '') + '>Successiva →</button></div><span class="rzh" title="Ridimensiona"></span></div>';
  popBody.innerHTML = h; pop.hidden = false; stageEl.classList.add('popopen'); applyPopPos();
  popBody.scrollTop = 0; popCard.scrollTop = 0;
  $('#prevBtn').onclick = () => select(state.ep - 1, { noScroll: true });
  $('#nextBtn').onclick = () => select(state.ep + 1, { noScroll: true });
  popBody.querySelectorAll('.oth').forEach(b => b.onclick = () => select(+b.dataset.i, { noScroll: true }));
  fillGallery(state.ep);
}
function renderList() {
  let h = '', last = null, n = 0;
  const close = () => { if (last !== null) h += '</div></details>'; };
  EPISODES.forEach((ep, i) => {
    if (ep.ph !== last) {
      close(); last = ep.ph;
      const cnt = EPISODES.filter(e => e.ph === ep.ph).length;
      h += '<details class="phg ph-' + ep.ph + '" data-ph="' + ep.ph + '"' + (n++ === 0 ? ' open' : '') + '><summary class="ph-head"><span class="chev" aria-hidden="true"></span><span class="pht">' + esc(PHASES[ep.ph]) + '</span><span class="phn">' + cnt + (cnt === 1 ? ' tappa' : ' tappe') + '</span></summary><div class="phb">';
    }
    h += '<button class="it ph-' + ep.ph + '" data-i="' + i + '" title="' + esc(ep.place) + '"><span class="no">' + (i + 1) + '</span><span class="tt">' + esc(ep.title) + '<small>' + esc(ep.place) + '</small></span>' + (ep.apoOnly ? '<span class="ab" title="Solo apocrifi e tradizione">A</span>' : '') + '</button>';
  });
  close();
  list.innerHTML = h;
  list.onclick = e => { const b = e.target.closest('.it'); if (b) select(+b.dataset.i, { open: true, noScroll: true }); };
}
/* un solo blocco aperto alla volta: aprendone uno si chiudono gli altri */
let accordionOn = false;
function accordion() {
  if (accordionOn) return; accordionOn = true;
  list.addEventListener('toggle', e => {
    const d = e.target; if (!d.classList || !d.classList.contains('phg') || !d.open) return;
    list.querySelectorAll('.phg[open]').forEach(o => { if (o !== d) o.open = false; });
  }, true);
}
function markList() {
  accordion();
  list.querySelectorAll('.it').forEach(b => {
    const i = +b.dataset.i, ep = EPISODES[i];
    b.setAttribute('aria-current', i === state.ep ? 'true' : 'false');
    b.hidden = state.phase !== 'all' && ep.ph !== state.phase;
    b.classList.toggle('dim', !!(ep.apoOnly && !state.apo));
  });
  list.querySelectorAll('.phg').forEach(h => { h.hidden = state.phase !== 'all' && h.dataset.ph !== state.phase; });
}
function renderControls() {
  $('#apoToggle').onchange = e => setApo(e.target.checked);
  const flip = (id, cls) => $(id).onchange = e => gmapEl.classList.toggle(cls, e.target.checked);
  const eraSet = () => { const old = document.querySelector('input[name=nameEra]:checked').value === 'old'; gmapEl.classList.toggle('show-o', old); gmapEl.classList.toggle('show-m', !old); if (map) map.setOptions({ styles: old ? PLAIN : PLAIN.slice(1) }); if (window.__ancientLayers && eraSet.last !== old) window.__ancientLayers(old); eraSet.last = old; };   // nomi del tempo di Gesù oppure attuali
  document.querySelectorAll('input[name=nameEra]').forEach(r => r.onchange = eraSet); eraSet();
  const applyType = () => { if (!map) return; const sat = document.querySelector('input[name=mapType]:checked').value === 'sat'; map.setMapTypeId(sat ? 'satellite' : 'terrain'); };
  window.__applyType = applyType; window.__eraSet = eraSet;
  document.querySelectorAll('input[name=mapType]').forEach(r => r.onchange = applyType);
}


/* ---------- livelli storici: strade romane (Itiner-e), mondo antico (DARE) ---------- */
function initLayers() {
  let roads = null;
  const on = id => $('#' + id).checked;
  const roadsZoom = () => { if (!roads) return; const z = map.getZoom(), vis = on('lyRoads');
    roads.forEach(o => o.l.setMap(vis && z >= (o.main ? 6.4 : 12) ? map : null)); };
  $('#lyRoads').onchange = () => {
    if (!roads) { roads = (window.ITINERE || []).map(r => { const p = []; for (let k = 1; k + 1 < r.length; k += 2) p.push({ lat: r[k + 1], lng: r[k] });
      return { main: !!r[0], l: new G.Polyline({ path: p, clickable: false, zIndex: 2, strokeColor: r[0] ? '#a3402f' : '#b8693a', strokeOpacity: r[0] ? 0.8 : 0.6, strokeWeight: r[0] ? 2.4 : 1.4 }) }; });
      map.addListener('zoom_changed', roadsZoom); }
    roadsZoom();
  };
  let pl = null;
  const plZoom = () => { if (!pl) return; const z = map.getZoom(), vis = on('lyDare');
    pl.forEach(o => o.m.setMap(vis && z >= [0, 6.4, 8, 12, 9][o.t] ? map : null)); };
  $('#lyDare').onchange = () => {
    if (!pl) { const iw = new G.InfoWindow();
      pl = window.PLEIADES.places.map(p => { const m = new G.Marker({ position: { lat: p[1], lng: p[2] }, title: p[0], icon: { path: G.SymbolPath.CIRCLE, scale: 3.4, fillColor: '#1f5f7a', fillOpacity: 1, strokeColor: '#fff', strokeWeight: 1 }, label: { text: p[0], color: '#1f4f66', fontSize: '10.5px', fontStyle: 'italic', className: 'kentLbl' }, zIndex: 3 });
        m.addListener('click', () => { iw.setContent('<b>' + p[0] + '</b><br><small>Luogo antico (periodo romano). Fonte: Pleiades / DARE, CC BY &middot; <a target="_blank" rel="noopener" href="https://pleiades.stoa.org/places/' + p[4] + '">scheda</a></small>'); iw.setPosition({ lat: p[1], lng: p[2] }); iw.open({ map }); });
        return { m, t: p[3] }; });
      map.addListener('zoom_changed', plZoom); }
    plZoom();
  };
  ['lyRoads', 'lyDare'].forEach(id => $('#' + id).onchange());
  let saved = null; const LY = ['lyRoads', 'lyDare'];
  window.__ancientLayers = show => {   // "Attuale" spegne i livelli antichi, "Tempo di Gesù" li ripristina
    if (!show) { saved = {}; LY.forEach(id => { saved[id] = $('#' + id).checked; $('#' + id).checked = false; $('#' + id).onchange(); }); }
    else if (saved) { LY.forEach(id => { $('#' + id).checked = saved[id]; $('#' + id).onchange(); }); saved = null; }
  };
}

/* ---------- spostamenti: geometria e tempi ---------- */
const RAD = Math.PI / 180;
function kmBetween(a, b) {
  const dLa = (b[0] - a[0]) * RAD, dLo = (b[1] - a[1]) * RAD;
  const x = Math.sin(dLa / 2) ** 2 + Math.cos(a[0] * RAD) * Math.cos(b[0] * RAD) * Math.sin(dLo / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(x));
}
const stLL = id => [STATIONS[id].la, STATIONS[id].lo];
const tripCache = {};
function trip(i) {
  if (tripCache[i]) return tripCache[i];
  const mv = MOVES[i + 1], ep = EPISODES[i];
  const actors = (mv ? mv.actors : [{ who: 'Gesù', legs: [] }]).map(a => {
    const pts = [], cum = [], hrs = [], modes = new Set(); let tot = 0, h = 0, hyp = false;
    const add = (q, mode, f) => {
      if (!pts.length) { pts.push(q); cum.push(0); hrs.push(0); return; }
      const d = kmBetween(pts[pts.length - 1], q) * f; tot += d; h += d / SPEED[mode];
      pts.push(q); cum.push(tot); hrs.push(h);
    };
    if (a.from) add(stLL(a.from), 'walk', 1);
    a.legs.forEach(l => {
      modes.add(l.m); if (l.hyp) hyp = true;
      if (l.r) {
        let path = routeGeom(ROUTES[l.r]).map(q => [q.lat, q.lng]); if (l.rev) path.reverse();
        if (pts.length && kmBetween(pts[pts.length - 1], path[0]) > 0.3) add(path[0], l.m, 1.25);
        path.forEach(q => add(q, l.m, 1));
      } else add(stLL(l.to), l.m, 1.25);
    });
    if (!pts.length) add(stLL(ep.st[0]), 'walk', 1);
    const apo = a.legs.length > 0 && a.legs.every(l => l.r && ROUTES[l.r] && ROUTES[l.r].kind === 'apo');
    return { who: a.who, c: a.c || null, into: a.into != null ? a.into : null, joint: a.joint || null, pts, cum, hrs, km: tot, hours: h, modes: [...modes], hyp, apo };
  });
  const T = Math.max.apply(null, actors.map(a => a.hours));
  return tripCache[i] = { actors, T };
}
/* Segnaposto già "passati": quelli delle tappe precedenti + quelli della tappa in corso che il pallino ha raggiunto */
const seenBefore = []; { const acc = new Set(); EPISODES.forEach((ep, i) => { seenBefore[i] = new Set(acc); ep.st.forEach(id => acc.add(id)); }); }
const firstEpOfRoute = {}; EPISODES.forEach((ep, i) => ep.rt.forEach(r => { if (!(r in firstEpOfRoute)) firstEpOfRoute[r] = i; }));
function reachOf(i) {
  const T = trip(i); if (T.reach) return T.reach; const out = {};
  EPISODES[i].st.forEach(id => {
    const q = stLL(id); let best = null;
    T.actors.forEach(a => a.pts.forEach((pt, k) => { const d = kmBetween(q, pt); if (!best || d < best.d) best = { d, h: a.hrs[k] }; }));
    out[id] = best && best.d <= 20 ? best.h : 0;     // lontano dal tragitto: compare subito
  });
  // destinazioni: la tappa più vicina al punto d'arrivo di ogni attore, visibile fin dalla partenza
  T.dest = new Set();
  T.actors.forEach(a => { const last = a.pts[a.pts.length - 1]; let b = null;
    EPISODES[i].st.forEach(id => { const d = kmBetween(stLL(id), last); if (!b || d < b.d) b = { d, id }; });
    if (b && b.d <= 20) T.dest.add(b.id); });
  return T.reach = out;
}
let revKey = '';
function applyHidden() {
  const i = state.ep, ids = new Set();
  if (i != null) EPISODES[i].st.forEach(id => ids.add(id));   // tutte le tappe dell'episodio visibili fin dall'inizio
  const key = i + ':' + [...ids].join(',');
  if (key === revKey) return false; revKey = key;
  for (const id in stations) stations[id].hid = i != null && !seenBefore[i].has(id) && !ids.has(id);
  return true;
}
function posAt(a, t) {
  const n = a.pts.length; if (n < 2 || a.hours <= 0) return { ll: a.pts[0], k: 0, i: 0 };
  t = Math.max(0, Math.min(t, a.hours)); let k = 0;
  while (k < n - 2 && a.hrs[k + 1] <= t) k++;
  const dt = a.hrs[k + 1] - a.hrs[k], u = dt > 0 ? (t - a.hrs[k]) / dt : 0;
  const ll = [a.pts[k][0] + (a.pts[k + 1][0] - a.pts[k][0]) * u, a.pts[k][1] + (a.pts[k + 1][1] - a.pts[k][1]) * u];
  return { ll, k: a.cum[k] + (a.cum[k + 1] - a.cum[k]) * u, i: k };
}
function fmtDur(h) {
  if (h <= 0) return '0 min';
  if (h < 1) return Math.max(1, Math.round(h * 60)) + ' min';
  if (h < DAY_H) { const m = Math.round((h - Math.floor(h)) * 60); return Math.floor(h) + ' h' + (m ? ' ' + String(m).padStart(2, '0') + ' min' : ''); }
  const d = h / DAY_H; return (d < 10 ? d.toFixed(1).replace('.', ',') : Math.round(d)) + (Math.round(d * 10) / 10 === 1 ? ' giorno' : ' giorni') + ' di cammino';
}
function tripSummary(i) {
  const t = trip(i); if (t.T <= 0) return '';
  return t.actors.filter(a => a.hours > 0).map(a => '<b>' + esc(a.who) + '</b>: ' + Math.round(a.km) + ' km ' + a.modes.map(m => MODE_TXT[m]).join(' e ') + ', circa ' + esc(fmtDur(a.hours)) + (a.hyp ? ' <i>(in parte ricostruito)</i>' : '')).join('<br>');
}
/* Capitoli: ognuno ha il suo cursore (0-1000), quindi i movimenti scorrono lenti e distinti */
const CHAPTERS = [
  { t: 'Annunciazione e Natività', a: 0, b: 5 },
  { t: 'I Magi e la strage', a: 6, b: 9 },
  { t: 'Fuga in Egitto e ritorno', a: 10, b: 11 },
  { t: 'Gesù da bambino', a: 12, b: 13 },
  { t: 'Il Battesimo e il primo segno', a: 14, b: 16 },
  { t: 'Il ministero in Galilea', a: 17, b: 20 },
  { t: 'Samaria, il Nord e l’ultimo viaggio', a: 21, b: 25 },
  { t: 'Ingresso, Cena e Getsemani', a: 26, b: 28 },
  { t: 'La Passione', a: 29, b: 32 },
  { t: 'Risurrezione e Ascensione', a: 33, b: 36 }
];
const chapOf = [], SPANS = [], STARTS = [], SLIDER_MAX = 1000;
CHAPTERS.forEach((c, k) => {
  const idx = []; for (let i = c.a; i <= c.b; i++) { idx.push(i); chapOf[i] = k; }
  const w = idx.map(i => 25 + Math.min(500, trip(i).T * 3)), sum = w.reduce((x, y) => x + y, 0); let acc = 0;
  idx.forEach((i, j) => { STARTS[i] = Math.round(acc / sum * SLIDER_MAX); acc += w[j]; SPANS[i] = Math.round(acc / sum * SLIDER_MAX) - STARTS[i]; });
});
let curCh = 0;
/* Copertina di capitolo: quadro ingrandito + titolo; si chiude da sola con un filetto che si ferma al rollover */
const cover = document.createElement('div'); cover.id = 'cover'; cover.hidden = true; stageEl.appendChild(cover);
let coverTok = 0, coverAfter = null, coverFade = null, lastCoverCh = null;   // lastCoverCh: ultimo blocco di cui si è vista la copertina
function cancelCover() { coverTok++; coverAfter = null; clearTimeout(coverFade); cover.hidden = true; cover.classList.remove('out'); }
function closeCover() {
  if (cover.hidden || cover.classList.contains('out')) return;
  const f = coverAfter; coverAfter = null; cover.classList.add('out');
  clearTimeout(coverFade); coverFade = setTimeout(() => { cover.hidden = true; cover.classList.remove('out'); }, 520);
  if (f) f();
}
cover.addEventListener('click', closeCover);
async function showCover(k, before, after) {
  cancelCover(); lastCoverCh = k; const tok = coverTok, c = CHAPTERS[k];
  let arts = []; try { arts = await artFor(c.a); if (!arts.length) arts = await photosFor(c.a); } catch (_) {}
  if (tok !== coverTok) return;
  const a = arts[0];
  cover.style.setProperty('--c', css('--ph-' + EPISODES[c.a].ph));
  cover.innerHTML = (a ? '<img class="cv-img" alt="" src="' + esc(a.thumb) + '" onerror="this.remove()">' : '') + '<div class="cv-sh"></div>' +
    '<div class="cv-t"><small>Capitolo ' + (k + 1) + ' di ' + CHAPTERS.length + '</small><h2>' + esc(c.t) + '</h2></div>' +
    (a ? '<span class="cv-cr">' + esc((a.t || '') + (a.who ? ' · ' + a.who : '')) + '</span>' : '') + '<i class="cv-bar"><b></b></i>';
  cover.classList.remove('out'); cover.hidden = false; coverAfter = after || null;
  cover.querySelector('.cv-bar b').addEventListener('animationend', closeCover);
  if (before) before();
}
const endOf = i => STARTS[i] + SPANS[i] - 1;
const epAtValue = v => { const c = CHAPTERS[curCh]; let i = c.a; while (i < c.b && v >= STARTS[i + 1]) i++; return i; };

/* ---------- pallini e scie sulla mappa ---------- */
let dots = [];
function clearDots() { dots.forEach(d => { d.ov.setMap(null); d.trail.setMap(null); d.live.setMap(null); }); dots = []; }
function setupDots(i) {
  clearDots(); if (!map || !OvC) return;
  const ep = EPISODES[i];
  trip(i).actors.forEach((a, k) => {
    const c = a.c || css('--ph-' + ep.ph), el = document.createElement('div');
    el.className = 'gm-ov dot'; el.style.setProperty('--dc', c);
    el.innerHTML = '<i></i><span>' + esc(a.who) + '</span>';
    const ov = new OvC(a.pts[0][0], a.pts[0][1], el, true); ov.setMap(map);
    const pl = () => new google.maps.Polyline({ map, clickable: false, strokeColor: c, strokeOpacity: 0.95, strokeWeight: 5, zIndex: 6, path: [] });
    const trail = pl(), live = pl(); if (!a.llp) a.llp = a.pts.map(q => ({ lat: q[0], lng: q[1] }));
    dots.push({ a, ov, trail, live, el, ki: -1 });
    enableDotDrag(el, a, i);
  });
}
/* Il pallino si può trascinare, ma solo lungo il tracciato: il puntatore viene proiettato sulla linea più vicina */
function enableDotDrag(el, a, i) {
  const knob = el.querySelector('i'); let drag = false, tCur = 0;
  const stop = e => e.stopPropagation();
  ['mousedown', 'touchstart', 'dblclick'].forEach(ev => knob.addEventListener(ev, stop));
  knob.addEventListener('pointerdown', e => {
    if (e.button || a.hours <= 0 || state.ep !== i) return;
    e.preventDefault(); e.stopPropagation(); stopPlay(); camStop(); hideTip();
    drag = true; tCur = state.f * trip(i).T; document.body.classList.add('dotdrag');
    try { knob.setPointerCapture(e.pointerId); } catch (_) {}
  });
  knob.addEventListener('pointermove', e => {
    if (!drag) return;
    const T = trip(i).T, z = map.getZoom(), r = gmapEl.getBoundingClientRect(), cc = map.getCenter(), w = worldPx(cc.lat(), cc.lng(), z);
    const m = [w[0] + e.clientX - (r.left + r.width / 2), w[1] + e.clientY - (r.top + r.height / 2)];
    const win = Math.max(0.3 * a.hours, 1.5), lo = Math.max(0, tCur - win), hi = Math.min(a.hours, tCur + win);
    let best = null; if (a._Pz !== z) { a._P = a.pts.map(q => worldPx(q[0], q[1], z)); a._Pz = z; } const P = a._P;
    for (let k = 0; k < P.length - 1; k++) {
      if (a.hrs[k + 1] < lo || a.hrs[k] > hi) continue;
      const vx = P[k + 1][0] - P[k][0], vy = P[k + 1][1] - P[k][1], L = vx * vx + vy * vy;
      let u = L > 0 ? ((m[0] - P[k][0]) * vx + (m[1] - P[k][1]) * vy) / L : 0; u = Math.max(0, Math.min(1, u));
      const dx = m[0] - (P[k][0] + vx * u), dy = m[1] - (P[k][1] + vy * u), d = dx * dx + dy * dy;
      if (!best || d < best.d) best = { d, h: a.hrs[k] + u * (a.hrs[k + 1] - a.hrs[k]) };
    }
    if (!best) return;
    tCur = Math.max(0, Math.min(a.hours, best.h));
    const f = T > 0 ? tCur / T : 0;
    jRange.value = Math.round(STARTS[i] + f * (SPANS[i] - 1)); setProgress(f, true);
  });
  const end = e => { if (!drag) return; drag = false; document.body.classList.remove('dotdrag'); try { knob.releasePointerCapture(e.pointerId); } catch (_) {} };
  knob.addEventListener('pointerup', end); knob.addEventListener('pointercancel', end);
}
function updateDots() {
  if (state.ep == null || !dots.length) return;
  if (applyHidden()) refreshVis();
  const T = trip(state.ep).T, t = state.f * T;
  const acts = trip(state.ep).actors;
  dots.forEach(d => {
    const merged = d.a.into != null && t < d.a.hours - 1e-6;      // Gesù sale a Gerusalemme con Maria e Giuseppe: finché sono insieme c'è un solo pallino
    const off = (d.a.apo && !state.apo) || merged; d.el.style.display = off ? 'none' : '';
    if (d.a.joint) { const w = t < acts[0].hours - 1e-6 ? d.a.joint : d.a.who; if (d.lab !== w) { d.lab = w; d.el.querySelector('span').textContent = w; } }
    const p = posAt(d.a, t); d.ov.setLL(p.ll[0], p.ll[1]);
    if (off || d.a.hours <= 0) { if (d.ki !== -2) { d.trail.setPath([]); d.live.setPath([]); d.ki = -2; } }
    else {
      if (p.i !== d.ki) { d.trail.setPath(d.a.llp.slice(0, p.i + 1)); d.ki = p.i; }
      d.live.setPath([d.a.llp[p.i], { lat: p.ll[0], lng: p.ll[1] }]);
    }
  });
  const a = trip(state.ep).actors[0], p = posAt(a, t);
  if (followOn && map && !camAnim && !camBusy && a.hours > 0) camNow({ lat: p.ll[0], lng: p.ll[1] }, map.getZoom());
  let txt;
  if (a.hours <= 0) txt = '';
  else {
    const h = Math.min(t, a.hours), day = Math.floor(h / DAY_H) + 1, nDays = Math.ceil(a.hours / DAY_H);
    txt = esc(a.into != null && t < a.hours - 1e-6 && acts[a.into].joint ? acts[a.into].joint : a.who) + ' ' + a.modes.map(m => MODE_TXT[m]).join(' e ') + ' · ' + Math.round(p.k) + ' di ' + Math.round(a.km) + ' km · ' +
      (a.hours < DAY_H ? fmtDur(h) + ' di cammino' : 'giorno ' + day + ' di ' + nDays) + (a.hyp ? ' · in parte ricostruito' : '');
  }
  if (txt !== lastTrip) { jTrip.innerHTML = txt; lastTrip = txt; }
}
let lastTrip = null, smRaf = null, smEp = null, smTgt = 0, smTs = 0;
function setProgress(f, smooth) {
  f = Math.max(0, Math.min(1, f));
  if (!smooth || reduce) { if (smRaf) { cancelAnimationFrame(smRaf); smRaf = null; } state.f = f; updateDots(); return; }
  /* trascinamento: il pallino insegue il dito con una piccola inerzia, invece di saltare da un passo all'altro */
  smTgt = f; smEp = state.ep; if (smRaf) return;
  smTs = performance.now();
  const tick = now => {
    if (state.ep !== smEp) { smRaf = null; return; }
    const dt = Math.min(0.05, (now - smTs) / 1000); smTs = now;
    const d = smTgt - state.f, k = 1 - Math.exp(-dt / 0.06);
    if (Math.abs(d) < 0.0004) { state.f = smTgt; smRaf = null; updateDots(); return; }
    state.f += d * k; updateDots(); smRaf = requestAnimationFrame(tick);
  };
  smRaf = requestAnimationFrame(tick);
}

/* ---------- slider del percorso ---------- */
let raf = null, lastTs = 0, speedIdx = 0, holding = false, holdTimer = null, playing = false;
const SPEEDS = [1, 2, 3];
const jRange = $('#jRange'), jTitle = $('#jTitle'), jTime = $('#jTime'), jTrip = $('#jTrip'), jPlay = $('#jPlay'), jChap = $('#jChap'), jPrev = $('#jPrev'), jNext = $('#jNext'), jBox = $('#journey'), jPhases = $('#jPhases');
// la data va sulla riga sotto il titolo, davanti al testo del percorso
{ const sub = document.createElement('div'); sub.className = 'jsub'; jTrip.parentNode.insertBefore(sub, jTrip); sub.append(jTime, jTrip); }
function buildChapter(k) {
  curCh = k; const c = CHAPTERS[k], seg = [];
  jRange.max = SLIDER_MAX;
  for (let i = c.a; i <= c.b; i++) { const col = css('--ph-' + EPISODES[i].ph);
    seg.push(col + ' ' + (STARTS[i] / SLIDER_MAX * 100).toFixed(2) + '%', col + ' ' + ((STARTS[i] + SPANS[i]) / SLIDER_MAX * 100).toFixed(2) + '%'); }
  jRange.style.setProperty('--jtrack', 'linear-gradient(90deg,' + seg.join(',') + ')');
  let h = '';
  for (let i = c.a; i <= c.b; i++) h += '<span data-i="' + i + '" style="left:' + (endOf(i) / SLIDER_MAX * 100) + '%" title="' + esc(EPISODES[i].title) + '">' + (i + 1) + '</span>';
  $('#jPhases').innerHTML = h;
  $('#jPhases').querySelectorAll('span').forEach(el => el.onclick = () => { stopPlay(); select(+el.dataset.i, { noScroll: false, f: 1 }); });
  jChap.textContent = 'Capitolo ' + (k + 1) + ' di ' + CHAPTERS.length + ' · ' + c.t;
  jPrev.disabled = k === 0; jNext.disabled = k === CHAPTERS.length - 1;
  jBox.style.setProperty('--cc', css('--ph-' + EPISODES[c.a].ph));
}
function initJourney() {
  const goCh = k => { if (k < 0 || k >= CHAPTERS.length) return; stopPlay(); showCover(k, () => { buildChapter(k); select(CHAPTERS[k].a, { noScroll: true }); }); };
  jPrev.onclick = () => goCh(curCh - 1); jNext.onclick = () => goCh(curCh + 1);
  buildChapter(0);
  let dragging = false, lock = null, lastX = 0, iPrev = null, justReleased = false;
  jRange.addEventListener('pointerdown', e => { dragging = true; lastX = e.clientX; iPrev = null; });
  window.addEventListener('pointerup', () => { dragging = false; lock = null; });
  window.addEventListener('pointercancel', () => { dragging = false; lock = null; });
  jRange.addEventListener('pointermove', e => {
    lastX = e.clientX;
    if (lock && Math.abs(e.clientX - lock.x) > 18) { lock = null; justReleased = true; hideTip(); }
  });
  jRange.addEventListener('input', () => {
    stopPlay();
    if (lock) { jRange.value = lock.v; return; }
    const v = +jRange.value, i = epAtValue(v);
    if (justReleased || iPrev == null) { iPrev = i; justReleased = false; }
    if (dragging && i !== iPrev) {            // il cursore ha attraversato un punto: si ferma lì
      const te = i > iPrev ? iPrev : i;            // l'episodio di cui hai raggiunto l'arrivo
      iPrev = te; lock = { x: lastX, v: endOf(te) }; jRange.value = endOf(te);
      select(te, { noScroll: true, f: 1 }); setProgress(1);
      whenCamIdle(() => { if (lock) tipAtDot(te, true); });
      return;
    }
    iPrev = i; hideTip();
    const f = (v - STARTS[i]) / Math.max(1, SPANS[i] - 1);
    if (i !== state.ep) select(i, { noScroll: true, f });
    setProgress(f, true);
    if (dragging && i === CHAPTERS[curCh].b && f >= 1) { lock = { x: lastX, v: endOf(i) }; whenCamIdle(() => { if (lock) tipAtDot(i, true); }); }   // arrivo alla fine del capitolo
  });
  // clic = avvia/ferma; tenendo premuto: ×2 dopo mezzo secondo, ×3 dopo 1,3 s
  let pressT = [], longPress = false;
  const setSpeed = k => { speedIdx = k; jPlay.dataset.spd = k ? '×' + SPEEDS[k] : ''; };
  jPlay.addEventListener('pointerdown', e => {
    if (e.button) return; longPress = false;
    pressT = [setTimeout(() => { longPress = true; setSpeed(1); }, 500), setTimeout(() => { longPress = true; setSpeed(2); }, 1300)];
  });
  const endPress = () => { pressT.forEach(clearTimeout); pressT = []; };
  jPlay.addEventListener('pointerup', () => { endPress(); if (longPress) { if (!playing) startPlay(); } });
  jPlay.addEventListener('pointerleave', endPress);
  jPlay.addEventListener('pointercancel', endPress);
  jPlay.addEventListener('contextmenu', e => e.preventDefault());
  jPlay.addEventListener('click', () => { if (longPress) { longPress = false; return; } if (playing) stopPlay(); else { setSpeed(0); startPlay(); } });
  // il riquadro è solo informativo: la scheda si apre cliccando il segnaposto (a destra)
  ['pointerdown', 'keydown', 'wheel'].forEach(ev => document.addEventListener(ev, e => { if (holding && !(e.target.closest && e.target.closest('#jPlay'))) stopPlay(); }, true));
}
/* ---------- anno liturgico: dove si trova Gesù oggi (rito romano / ambrosiano) ---------- */
function initLiturgy() {
  const box = $('#lit'); if (!box || typeof LITURGIA === 'undefined') return null;
  let rite = 'romano'; try { rite = localStorage.getItem('gesu-rite') === 'ambrosiano' ? 'ambrosiano' : 'romano'; } catch (_) {}
  const nowEl = $('#litNow'), whyEl = $('#litWhy');
  const todayUTC = () => { const n = new Date(); return new Date(Date.UTC(n.getFullYear(), n.getMonth(), n.getDate())); };
  const advent = (Y, r) => { const d = new Date(Date.UTC(Y, 10, r === 'ambrosiano' ? 12 : 27)); while (d.getUTCDay() !== 0) d.setUTCDate(d.getUTCDate() + 1); return d; };
  const fmtD = new Intl.DateTimeFormat('it-IT', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' });
  const fmtY = new Intl.DateTimeFormat('it-IT', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
  const cache = {};
  // le date dell'anno liturgico in corso, con la posizione di Gesù in ciascuna
  function table() {
    const t = todayUTC(); let Y = t.getUTCFullYear(); if (t < advent(Y, rite)) Y--;
    const key = rite + Y; if (cache[key]) return cache[key];
    const rows = [], end = advent(Y + 1, rite);
    for (const d = new Date(advent(Y, rite)); d < end; d.setUTCDate(d.getUTCDate() + 1)) { const date = new Date(d), r = LITURGIA.at(date, rite); rows.push({ date, v: r.v, season: r.season, why: r.why }); }
    return (cache[key] = rows);
  }
  const todayEp = () => LITURGIA.at(todayUTC(), rite).ep;
  function sync() {
    if (state.ep != null) box.style.setProperty('--lc', css('--ph-' + EPISODES[state.ep].ph));   // lo sfondo prende il colore della fase
    if (state.ep == null || state.ep === todayEp()) { nowEl.textContent = 'oggi · ' + fmtD.format(todayUTC()); if (whyEl) whyEl.textContent = state.ep == null ? '' : LITURGIA.at(todayUTC(), rite).why; return; }
    const t = todayUTC(), v = state.ep + state.f; let best = null, bd = 1e9;
    for (const r of table()) { const d = Math.abs(r.v - v) + Math.abs(r.date - t) / 864e5 * 1e-6; if (d < bd) { bd = d; best = r; } }
    nowEl.textContent = best ? (best.date.getUTCFullYear() === t.getUTCFullYear() ? fmtD : fmtY).format(best.date) + ' · ' + best.season : 'oggi';
    if (whyEl) whyEl.textContent = best ? best.why : '';
  }
  function moveToday() { const r = LITURGIA.at(todayUTC(), rite); stopPlay(); select(r.ep, { noScroll: true, f: r.f }); }
  box.querySelectorAll('input[name=rite]').forEach(r => {
    r.checked = r.value === rite;
    r.onchange = () => {
      const wasToday = state.ep == null || state.ep === todayEp();
      rite = r.value; try { localStorage.setItem('gesu-rite', rite); } catch (_) {}
      if (wasToday) moveToday();
      sync();
    };
  });
  // rito predefinito dalla posizione: ambrosiano se sei nell'area dell'arcidiocesi di Milano, altrimenti romano (solo se non hai già scelto)
  (function autoRite() {
    let saved = null; try { saved = localStorage.getItem('gesu-rite'); } catch (_) {}
    if (saved) return;
    const AMBR = [[45.464, 9.19, 27], [45.82, 8.83, 20], [45.85, 9.39, 16], [45.61, 8.85, 13], [45.58, 9.27, 14]];   // Milano, Varese, Lecco, Busto Arsizio, Monza/Brianza (cerchi approssimati, km)
    const km = (a1, o1, a2, o2) => { const R = 6371, rad = Math.PI / 180, dA = (a2 - a1) * rad, dO = (o2 - o1) * rad; const h = Math.sin(dA / 2) ** 2 + Math.cos(a1 * rad) * Math.cos(a2 * rad) * Math.sin(dO / 2) ** 2; return 2 * R * Math.asin(Math.sqrt(h)); };
    // posizione approssimata dalla connessione (server), senza chiedere il GPS al visitatore
    fetch('/api/loc', { cache: 'no-store' }).then(r => r.ok ? r.json() : {}).then(pos => {
      if (!pos || typeof pos.lat !== 'number' || typeof pos.lon !== 'number') return;
      let again = null; try { again = localStorage.getItem('gesu-rite'); } catch (_) {}
      if (again) return;
      const la = pos.lat, lo = pos.lon;
      const r = AMBR.some(c => km(la, lo, c[0], c[1]) <= c[2]) ? 'ambrosiano' : 'romano';
      if (r === rite) return;
      const wasToday = state.ep == null || state.ep === todayEp();
      rite = r; box.querySelectorAll('input[name=rite]').forEach(i => { i.checked = i.value === rite; });
      if (wasToday) moveToday();
      sync();
    }).catch(() => {});
  })();
  let last = '';
  setInterval(() => { const k = state.ep + ':' + Math.round((state.f || 0) * 20); if (k !== last) { last = k; sync(); } }, 250);
  sync();
  return { go: doMove => { if (doMove) moveToday(); sync(); }, show: sync };
}
/* ---------- layout: elenco laterale richiudibile (desktop), altezza della mappa regolabile (mobile), riquadro dello slider trascinabile ovunque ---------- */
// comando Mappa/Satellite: in alto a destra; su mobile compatto (menu a tendina)
function mtOpts(mob) { const o = {}; if (G.ControlPosition) o.position = G.ControlPosition.TOP_RIGHT; if (mob && G.MapTypeControlStyle) o.style = G.MapTypeControlStyle.DROPDOWN_MENU; else if (G.MapTypeControlStyle) o.style = G.MapTypeControlStyle.HORIZONTAL_BAR; return o; }
function initLayout() {
  const app = $('.app'), btn = $('#panelToggle'), jb = $('#journey');
  const mobile = () => matchMedia('(max-width:860px)').matches;
  const fixMap = () => { if (!map) return; const c = map.getCenter(); try { google.maps.event.trigger(map, 'resize'); } catch (_) {} if (c) map.setCenter(c); };
  // desktop: linguetta per chiudere l'elenco
  const label = () => { const closed = app.classList.contains('nopanel'); btn.textContent = closed ? '▶' : '◀'; btn.setAttribute('aria-expanded', String(!closed)); btn.title = closed ? 'Mostra l’elenco delle tappe' : 'Chiudi l’elenco laterale'; };
  try { localStorage.removeItem('gesu-nopanel'); } catch (_) {}   // all'apertura la spalla è sempre aperta
  label();
  let slideT = null;
  // cambia il layout lasciando ferma la mappa: ricalcola la dimensione e rimette il centro dove stava sullo schermo
  const keepMap = (change, cover) => {
    const r0 = stageEl.getBoundingClientRect(), g0 = gmapEl.getBoundingClientRect();
    // all'apertura della spalla: una copia ferma della mappa (già caricata) resta sopra mentre la mappa si ridimensiona e ricarica i tasselli, così non si vede nessun lampo
    let cv = null, cvIn = null;
    // tassello di riferimento: dopo il ridimensionamento la mappa deve mostrare lo stesso punto nello stesso posto dello schermo
    let ref = null;
    try { const cx = g0.left + g0.width / 2, cy = g0.top + g0.height / 2, imgs = [...gmapEl.querySelectorAll('img')].filter(i => i.src && i.naturalWidth && i.getBoundingClientRect().width > 20);
      const t = imgs.find(i => { const b = i.getBoundingClientRect(); return b.left <= cx && b.right >= cx && b.top <= cy && b.bottom >= cy; }) || imgs[0];
      if (t) { const b = t.getBoundingClientRect(); ref = { src: t.src, l: b.left, t: b.top }; } } catch (_) {}
    if (cover) { try { cvIn = gmapEl.cloneNode(true); cvIn.removeAttribute('id'); } catch (_) { cvIn = null; } }
    change(); const r1 = stageEl.getBoundingClientRect();
    if (cvIn) {
      cv = document.createElement('div'); cv.setAttribute('aria-hidden', 'true');
      cv.style.cssText = 'position:absolute;left:0;top:0;right:0;bottom:0;overflow:hidden;pointer-events:none;background:transparent';
      cvIn.style.cssText = 'position:absolute;margin:0;left:' + (g0.left - r1.left) + 'px;top:' + (g0.top - r1.top) + 'px;width:' + g0.width + 'px;height:' + g0.height + 'px';
      cv.appendChild(cvIn); gmapEl.after(cv);
      let gone = false; const rm = () => { if (gone) return; gone = true; cv.remove(); };
      setTimeout(rm, 1400);
      try { google.maps.event.addListenerOnce(map, 'idle', () => setTimeout(rm, 450)); } catch (_) {}
    }
    const sh = (r1.left + r1.width / 2) - (r0.left + r0.width / 2);
    if (!map) return;
    const c = map.getCenter(), z = map.getZoom();
    try { google.maps.event.trigger(map, 'resize'); } catch (_) {}
    const pr = map.getProjection();
    if (c && pr && sh) { const pt = pr.fromLatLngToPoint(c), sc = Math.pow(2, z); map.setCenter(pr.fromPointToLatLng(new google.maps.Point(pt.x + sh / sc, pt.y))); }
    else if (c) map.setCenter(c);
    // correzione misurata: se il tassello di riferimento non è tornato dov'era, si sposta il centro della differenza (qualche fotogramma, finché coincide)
    if (ref) {
      let n = 0, ok = 0;
      const fix = () => {
        const t = [...gmapEl.querySelectorAll('img')].find(i => i.src === ref.src);
        if (t && map.getProjection()) {
          const b = t.getBoundingClientRect(), dx = b.left - ref.l, dy = b.top - ref.t;
          if (Math.abs(dx) > 0.6 || Math.abs(dy) > 0.6) {
            ok = 0; const pr2 = map.getProjection(), sc2 = Math.pow(2, map.getZoom()), pt2 = pr2.fromLatLngToPoint(map.getCenter());
            map.setCenter(pr2.fromPointToLatLng(new google.maps.Point(pt2.x + dx / sc2, pt2.y + dy / sc2)));
          } else ok++;
        }
        if (++n < 14 && ok < 3) requestAnimationFrame(fix);
      };
      requestAnimationFrame(fix);
    }
  };
  // copia "fantasma" del box col logo: identica al box vero, senza elenco, non cliccabile
  const makeGhost = panelEl => {
    const g = panelEl.cloneNode(true); g.classList.add('ghostbox'); g.setAttribute('aria-hidden', 'true');
    g.querySelectorAll('.list,.foot').forEach(e => e.remove());
    const src = panelEl.querySelectorAll('input'); g.querySelectorAll('input').forEach((i, k) => { i.removeAttribute('name'); i.tabIndex = -1; i.checked = src[k].checked; });
    app.appendChild(g); return g;
  };
  let slideTok = 0;
  // esegue fn quando finisce davvero la transizione/animazione (non a tempo fisso: il primo fotogramma può ritardare)
  const whenDone = (el, evt, fn, max) => {
    const tok = ++slideTok; let done = false;
    const go = () => { if (done || tok !== slideTok) return; done = true; el.removeEventListener(evt, h); clearTimeout(slideT); fn(); };
    const h = e => { if (e.target === el) go(); };
    el.addEventListener(evt, h); slideT = setTimeout(go, max);
  };
  btn.onclick = () => {
    const panelEl = $('.panel'), closing = !app.classList.contains('nopanel');
    if (mobile() || !panelEl || matchMedia('(prefers-reduced-motion:reduce)').matches) { app.classList.toggle('nopanel'); label(); setTimeout(() => { fixMap(); place(); }, 60); return; }
    clearTimeout(slideT); slideTok++; app.querySelectorAll('.ghostbox').forEach(g => g.remove()); panelEl.classList.remove('slide-out', 'slide-in'); app.classList.remove('boxin');
    document.body.classList.add('psl');
    const fin = () => { slideT = setTimeout(() => document.body.classList.remove('psl'), 450); };
    if (closing) {                       // la mappa si allarga subito (ferma), la spalla esce a sinistra e sotto sale il box col logo
      const g = makeGhost(panelEl); g.classList.add('gh-in');
      keepMap(() => app.classList.add('sliding')); place();
      void panelEl.offsetWidth; panelEl.classList.add('slide-out');
      whenDone(panelEl, 'transitionend', () => {   // scambio senza stacco: il box vero prende il posto della copia
        app.classList.add('nopanel'); app.classList.remove('sliding'); label(); panelEl.classList.remove('slide-out'); g.remove(); fin();
      }, 1500);
    } else {                             // il box resta sotto (copia) e la spalla esce coprendolo; la mappa si stringe solo alla fine
      const g = makeGhost(panelEl);
      app.classList.add('sliding'); app.classList.remove('nopanel'); label();
      panelEl.classList.add('slide-in');
      place(panelEl.offsetWidth);        // il riquadro dello slider scorre a destra insieme alla spalla
      whenDone(panelEl, 'animationend', () => {
        keepMap(() => app.classList.remove('sliding'), true); place(); panelEl.classList.remove('slide-in'); g.remove(); fin();
      }, 1800);
    }
  };
  // mobile: bottone per portare la mappa a schermo intero (sotto, scorrendo, riappare il contenuto della pagina)
  const mx = $('#mapExpand');
  const mxLabel = () => { const on = app.classList.contains('mapfull'); mx.textContent = on ? '▲' : '▼'; mx.title = on ? 'Riduci la mappa' : 'Mappa a schermo intero'; mx.setAttribute('aria-label', mx.title); mx.setAttribute('aria-pressed', String(on)); };
  mx.onclick = () => { app.classList.toggle('mapfull'); mxLabel(); window.scrollTo(0, 0); setTimeout(() => { const m = $('.masthead'), l = $('#lit'); if (app.classList.contains('mapfull') && m && l) app.style.setProperty('--mh', (m.offsetHeight + l.offsetHeight + 14) + 'px'); fixMap(); place(); }, 80); };
  if (mobile()) { app.classList.add('mapfull'); mx.onclick = null; setTimeout(() => { const m = $('.masthead'), l = $('#lit'); if (m && l) app.style.setProperty('--mh', (m.offsetHeight + l.offsetHeight + 14) + 'px'); fixMap(); place(); }, 120); }
  mxLabel();
  // mobile: schermo intero del sito (dove il browser lo consente) con bottone sulla mappa per uscirne
  const fb = $('#fsBtn'), de = document.documentElement;
  const fsOn = () => !!(document.fullscreenElement || document.webkitFullscreenElement);
  const fsCan = !!(de.requestFullscreen || de.webkitRequestFullscreen);
  const IC_IN = '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  const IC_OUT = '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  const fsLabel = () => { const on = fsOn() || app.classList.contains('fsfake'); fb.innerHTML = on ? IC_OUT : IC_IN; fb.title = on ? 'Esci dallo schermo intero' : 'Schermo intero'; fb.setAttribute('aria-label', fb.title); fb.classList.toggle('on', on); };
  const fsRefit = () => setTimeout(() => { fixMap(); place(); }, 120);
  fb.onclick = async () => {
    const on = fsOn() || app.classList.contains('fsfake');
    try {
      if (on) { if (fsOn()) await (document.exitFullscreen || document.webkitExitFullscreen).call(document); app.classList.remove('fsfake'); }
      else {
        app.classList.add('mapfull'); mxLabel(); window.scrollTo(0, 0);
        if (fsCan) await (de.requestFullscreen || de.webkitRequestFullscreen).call(de); else app.classList.add('fsfake');   // iPhone: niente API, resta la mappa a tutto schermo
      }
    } catch (_) { app.classList.add('fsfake'); }
    mxLabel(); fsLabel(); fsRefit();
  };
  ['fullscreenchange', 'webkitfullscreenchange'].forEach(ev => document.addEventListener(ev, () => { if (!fsOn()) app.classList.remove('fsfake'); fsLabel(); fsRefit(); }));
  fsLabel();
  // suggerimento di pochi secondi: schermo intero (evidenzia il bottone in alto a destra)
  if (mobile() && !fsOn()) setTimeout(() => {
    if (fsOn() || app.classList.contains('fsfake')) return;
    const tip = document.createElement('div'); tip.className = 'fshint'; tip.setAttribute('role', 'status');
    tip.textContent = 'Per vedere meglio la mappa, usa lo schermo intero';
    fb.parentNode.appendChild(tip); fb.classList.add('pulse');
    const off = () => { fb.classList.remove('pulse'); tip.classList.add('out'); setTimeout(() => tip.remove(), 500); };
    const t = setTimeout(off, 5500);
    ['pointerdown', 'touchstart'].forEach(ev => document.addEventListener(ev, () => { clearTimeout(t); off(); }, { once: true, capture: true }));
  }, 1200);
  app.style.removeProperty('grid-template-rows');
  // riquadro dello slider: sta sopra a tutta la pagina (position: fixed), di base agganciato al bordo basso della mappa;
  // si trascina dalle parti libere e può stare anche fuori dalla mappa, ma mai fuori dallo schermo
  document.body.appendChild(jb); document.body.appendChild(pop);   // la scheda sta sopra anche al riquadro dello slider
  // all'apertura il riquadro entra morbidamente da fuori schermo, da sinistra
  jb.classList.add('jenter'); jb.addEventListener('animationend', e => { if (e.animationName === 'jenter') jb.classList.remove('jenter'); });
  setTimeout(() => jb.classList.remove('jenter'), 2500);
  let pos = null, off = null, moving = false, cw = null, scY0 = 0; const app0 = app;
  const rz = document.createElement('div'); rz.className = 'jresize'; rz.title = 'Trascina per allargare o stringere · doppio clic per ripristinare'; jb.appendChild(rz);
  function place(sl) {
    const vw = innerWidth, vh = innerHeight;
    if (!pos && mobile() && $('.masthead h1')) {  // mobile: agganciato sotto al titolo "Sulle orme di Cristo" (resta lì, scorre con la pagina)
      const mh = $('.masthead'), h1 = $('.masthead h1'), lit = $('#lit');
      jb.style.position = 'absolute'; jb.style.visibility = ''; jb.style.right = 'auto';
      jb.style.width = Math.max(240, vw - 24) + 'px'; jb.style.left = '12px'; jb.style.bottom = 'auto';
      mh.style.removeProperty('--jgap');
      const hr = h1.getBoundingClientRect();
      jb.style.top = Math.round(pageYOffset + hr.bottom + 4) + 'px'; return;
    }
    if (!pos) {                                   // agganciato alla mappa
      jb.style.position = '';
      const sr0 = stageEl.getBoundingClientRect(), sr = typeof sl === 'number' ? { left: sl, width: sr0.right - sl, right: sr0.right, top: sr0.top, bottom: sr0.bottom } : sr0, mob = mobile(), pad = mob ? -4 : 12, mg = mob ? 14 : 12;
      jb.style.visibility = (sr.bottom < jb.offsetHeight + 40 || sr.top > vh - 80) ? 'hidden' : '';
      jb.style.width = Math.max(240, cw ? Math.min(cw, sr.width - 2 * mg) : sr.width - 2 * mg) + 'px'; jb.style.left = (sr.left + mg) + 'px'; jb.style.top = 'auto';
      jb.style.bottom = Math.max(mob ? -8 : 4, vh - sr.bottom + pad) + 'px'; return;
    }
    jb.style.position = 'fixed';
    jb.style.width = Math.min(pos.w, vw - 8) + 'px';
    pos.l = Math.max(4, Math.min(vw - jb.offsetWidth - 4, pos.l)); pos.t = Math.max(4, Math.min(vh - jb.offsetHeight - 4, pos.t));
    jb.style.left = pos.l + 'px'; jb.style.top = pos.t + 'px'; jb.style.bottom = 'auto';
  }
  let rzd = null;
  rz.addEventListener('pointerdown', e => { rzd = { x: e.clientX, w: jb.getBoundingClientRect().width }; try { rz.setPointerCapture(e.pointerId); } catch (_) {} e.preventDefault(); e.stopPropagation(); });
  rz.addEventListener('pointermove', e => {
    if (!rzd) return;
    const r = jb.getBoundingClientRect(), max = innerWidth - r.left - 4;
    cw = Math.max(320, Math.min(max, rzd.w + e.clientX - rzd.x)); if (pos) pos.w = cw; place();
  });
  const rzEnd = () => { rzd = null; };
  rz.addEventListener('pointerup', rzEnd); rz.addEventListener('pointercancel', rzEnd);
  rz.addEventListener('dblclick', e => { e.stopPropagation(); cw = null; if (pos) pos.w = Math.min(innerWidth - 8, stageEl.getBoundingClientRect().width - 24); place(); });
  jb.addEventListener('pointerdown', e => {
    if (e.pointerType === 'touch') return;   // il tocco è gestito sotto con gli eventi touch (più affidabile su telefono)
    if (e.button || (e.target.closest && e.target.closest('button,input,a,#jPhases span'))) return;
    const r = jb.getBoundingClientRect();
    pos = { l: r.left, t: r.top, w: r.width }; scY0 = pageYOffset; off = { x: e.clientX - r.left, y: e.clientY - r.top }; moving = true;
    jb.classList.add('moving'); try { jb.setPointerCapture(e.pointerId); } catch (_) {} place(); e.preventDefault();
  });
  jb.addEventListener('pointermove', e => { if (!moving) return; pos.l = e.clientX - off.x; pos.t = e.clientY - off.y; place(); });
  const endMove = e => { if (!moving) return; moving = false; jb.classList.remove('moving'); try { jb.releasePointerCapture(e.pointerId); } catch (_) {} };
  jb.addEventListener('pointerup', endMove); jb.addEventListener('pointercancel', endMove);
  // trascinamento col dito
  let tId = null;
  const tFind = e => Array.from(e.changedTouches).find(t => t.identifier === tId);
  jb.addEventListener('touchstart', e => {
    if (tId != null || e.touches.length !== 1) return;
    if (e.target.closest && e.target.closest('button,input,a,#jPhases span,.jresize')) return;
    const t = e.changedTouches[0], r = jb.getBoundingClientRect();
    tId = t.identifier; pos = { l: r.left, t: r.top, w: r.width }; scY0 = pageYOffset; off = { x: t.clientX - r.left, y: t.clientY - r.top }; moving = true;
    jb.classList.add('moving'); place();
  }, { passive: true });
  jb.addEventListener('touchmove', e => {
    if (!moving || tId == null) return; const t = tFind(e); if (!t) return;
    e.preventDefault(); pos.l = t.clientX - off.x; pos.t = t.clientY - off.y; place();
  }, { passive: false });
  const tEnd = e => { if (tId == null || !tFind(e)) return; tId = null; moving = false; jb.classList.remove('moving'); };
  jb.addEventListener('touchend', tEnd); jb.addEventListener('touchcancel', tEnd);
  jb.addEventListener('dblclick', e => { if (e.target.closest && e.target.closest('button,input,a,#jPhases span')) return; pos = null; place(); });   // torna agganciato alla mappa
  window.addEventListener('resize', () => { place(); label(); mxLabel(); if (map) map.setOptions({ gestureHandling: mobile() ? 'cooperative' : 'greedy', cameraControl: false, zoomControl: false }); });
  window.addEventListener('scroll', () => { if (pos && mobile() && !moving && Math.abs(pageYOffset - scY0) > 6) pos = null;   // spostato e poi scorsa la pagina: si riaggancia sotto al titolo
    if (!pos) place(); }, { passive: true });
  if (window.ResizeObserver) { new ResizeObserver(place).observe(stageEl); new ResizeObserver(place).observe(jb); }
  place();
}
function syncJourney() {
  const i = state.ep; lastTrip = null;
  if (i == null) { jTitle.textContent = 'Scegli un capitolo e muovi il cursore'; jTime.textContent = ''; jTrip.textContent = ''; jBox.style.removeProperty('--c'); clearDots(); return; }
  if (chapOf[i] !== curCh) buildChapter(chapOf[i]);
  const ep = EPISODES[i], w = (typeof WHEN !== 'undefined' && WHEN[i]) || null;
  jBox.style.setProperty('--c', css('--ph-' + ep.ph));
  jRange.value = Math.round(STARTS[i] + state.f * Math.max(0, SPANS[i] - 1));
  jTitle.innerHTML = '<i class="jn">' + (i + 1) + '</i>' + esc(ep.title);
  jTime.textContent = w ? w.d + ' · ' + w.e : '';
  jPhases.querySelectorAll('span').forEach(el => el.classList.toggle('on', +el.dataset.i === i));
  setupDots(i); updateDots();
}
/* Velocità: il pallino scorre sullo schermo sempre alla stessa velocità apparente, quindi la velocità in km/s è inversamente proporzionale al fattore di zoom (2^zoom):
   a zoom 10 un giorno di cammino (≈ 30 km) dura DAY_S secondi e ogni livello di zoom in più raddoppia la durata (a zoom 13,5, come ai pastori, i tratti brevi restano lenti e leggibili) */
const DAY_S = 12, REF_Z = 10;
function epSeconds(i) {
  const T = trip(i).T;
  if (!(T > 0)) return 8 / SPEEDS[speedIdx];
  const sec = DAY_S * (T / DAY_H) * Math.pow(2, Math.min(14, Math.max(REF_Z, viewZ)) - REF_Z);
  return Math.max(4, sec) / SPEEDS[speedIdx];
}
function frame(ts) {
  const dt = Math.min(0.1, (ts - lastTs) / 1000); lastTs = ts;
  const f = state.f + dt / epSeconds(state.ep);
  if (f >= 1) {                       // arrivo: si ferma sul punto raggiunto
    setProgress(1); jRange.value = endOf(state.ep); raf = null; holdAtTick(); return;
  }
  setProgress(f); jRange.value = Math.round(STARTS[state.ep] + f * (SPANS[state.ep] - 1));
  raf = requestAnimationFrame(frame);
}
function armHold() { clearTimeout(holdTimer); holdTimer = setTimeout(resumeFromHold, 3000); }
function holdAtTick() {                 // ferma il percorso, mostra il quadro, dopo 3 s senza interazione riparte
  holding = true; clearTimeout(holdTimer);
  whenCamIdle(() => { if (!holding) return; tipAtDot(state.ep, true); armHold(); });
}
function resumeFromHold() {
  if (!holding) return; holding = false; hideTip();
  if (state.ep >= CHAPTERS[curCh].b) {
    if (curCh >= CHAPTERS.length - 1) { stopPlay(); lastTrip = null; jTrip.innerHTML = 'Fine del percorso'; return; }
    const nk = curCh + 1;                  // fine capitolo: copertina, poi il play prosegue nel blocco (slider) successivo
    showCover(nk, () => select(CHAPTERS[nk].a, { noScroll: true }), () => { if (playing) whenCamIdle(() => { if (!playing || raf) return; lastTs = performance.now(); raf = requestAnimationFrame(frame); }); });
    return;
  } else select(state.ep + 1, { noScroll: true });          // il pallino riparte quando la mappa si è spostata
  whenCamIdle(() => { if (!playing || raf) return; lastTs = performance.now(); raf = requestAnimationFrame(frame); });
}
let pausedAt = null, firstPlay = true, loadCoverEp = null;
function startPlay() {
  holding = false; playing = true;
  if (state.ep == null || chapOf[state.ep] !== curCh) select(CHAPTERS[curCh].a, { noScroll: true });
  else if (state.f >= 1) select(state.ep >= CHAPTERS[curCh].b ? CHAPTERS[curCh < CHAPTERS.length - 1 ? curCh + 1 : curCh].a : state.ep + 1, { noScroll: true });  // a fine capitolo il play passa al successivo (dopo l'ultimo ricomincia da capo)
  fly(EPISODES[state.ep]);   // a ogni play si reimposta l'inquadratura: se il tratto è lungo la mappa torna a seguire il pallino
  jPlay.textContent = '❚❚'; jPlay.classList.add('playing'); jPlay.setAttribute('aria-label', 'Ferma il percorso');
  const k = chapOf[state.ep];
  loadCoverEp = null; firstPlay = false;
  if (k !== lastCoverCh) {    // la copertina compare solo quando si carica un blocco nuovo (diverso da quello già visto), non a ogni play
    showCover(k, null, () => { if (playing) whenCamIdle(() => { if (!playing || raf) return; lastTs = performance.now(); raf = requestAnimationFrame(frame); }); });
    return;
  }
  lastTs = performance.now(); raf = requestAnimationFrame(frame);
}
function stopPlay() {
  if (playing) pausedAt = { ep: state.ep, f: state.f };
  cancelCover(); playing = false; speedIdx = 0; jPlay.dataset.spd = '';
  if (holding) { holding = false; clearTimeout(holdTimer); hideTip(); }
  if (raf) { cancelAnimationFrame(raf); raf = null; }
  jPlay.textContent = '▶'; jPlay.classList.remove('playing'); jPlay.setAttribute('aria-label', 'Avvia il percorso');
}

/* ---------- avvio ---------- */
async function start() {
  initJourney(); renderControls(); renderList(); renderPop(); markList(); $('#popX').onclick = closePop;
  window.addEventListener('keydown', e => {
    if (/INPUT|TEXTAREA|SELECT/.test(e.target.tagName || '') || e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.key === 'ArrowRight') { select(state.ep == null ? 0 : Math.min(state.ep + 1, EPISODES.length - 1), { noScroll: false }); e.preventDefault(); }
    else if (e.key === 'ArrowLeft' && state.ep != null) { select(Math.max(state.ep - 1, 0)); e.preventDefault(); }
    else if (e.key === 'Escape') { if (state.pop) closePop(); else if (state.ep != null) deselect(); }
  });
  const fromHash = () => { const m = /^#ep(\d+)$/.exec(location.hash); return m ? +m[1] - 1 : null; };
  window.addEventListener('hashchange', () => { const i = fromHash(); if (i != null && i !== state.ep) select(i); });
  if (!window.GMAPS_KEY) showNoKey('nokey');
  else {
    try {
      await loadGoogle(window.GMAPS_KEY);
      await google.maps.importLibrary('maps'); await google.maps.importLibrary('core');
      G = google.maps;
      map = new G.Map(gmapEl, { center: { lat: 31.0, lng: 33.2 }, zoom: 6, minZoom: 5, mapTypeId: 'terrain', gestureHandling: matchMedia('(max-width:860px)').matches ? 'cooperative' : 'greedy',
        mapTypeControl: false,
        cameraControl: false, zoomControl: false,
        scrollwheel: true, isFractionalZoomEnabled: true, streetViewControl: false, fullscreenControl: false, clickableIcons: false, styles: PLAIN });
      G.event.addListenerOnce(map, 'tilesloaded', () => {});
      buildMap(); initLayers();
      gmapEl.addEventListener('pointerdown', () => { followOn = false; if (playing) { stopPlay(); hideTip(); } camStop(); camDone = []; });   // se sposti la mappa il percorso si ferma e il pulsante torna su ▶
      gmapEl.addEventListener('wheel', () => { if (playing) { stopPlay(); hideTip(); } }, { passive: true });
    } catch (err) { showNoKey('load'); }
  }
  initLayout();
  const lit = initLiturgy();
  // all'apertura si parte sempre dalla posizione liturgica di oggi (un vecchio #epN nell'indirizzo non conta)
  try { if (location.hash && !/^#back\d+$/.test(location.hash)) history.replaceState(null, '', location.pathname + location.search); } catch (_) {}
  const back = !!(map && /^#back\d+$/.test(location.hash));   // si torna da una pagina di tappa
  if (back) { restoreBack(); if (state.ep != null) lastCoverCh = chapOf[state.ep]; }
  else if (lit && map) lit.go(true);                  // al caricamento: dov'è Gesù in questo momento dell'anno liturgico
  else if (map) fitBox([27.2, 30.0, 33.6, 36.4], 0.1);
  try { if (back) history.replaceState(null, '', location.pathname + location.search); } catch (_) {}
  // primo accesso al sito: copertina del blocco in cui si posiziona lo slider (anche se la liturgia lo porta avanti); si chiude da sola e il percorso non parte
  if (!back && map && state.ep != null) { loadCoverEp = state.ep; showCover(chapOf[state.ep]); }
}
start();
})();
