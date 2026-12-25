/* The archive as a ribbon of years. Self-contained: works.js is not given a
   host to boot from on this page, so nothing here fights it.
   No ampersands anywhere - WordPress rewrites them inside a script. */
(function(){
var host = document.getElementById('lswtl');
if (!host) { return; }
var F = ['n','t','m','y','s','l','p','a','c','k'];
var Q = String.fromCharCode(8217);
function un(v){ return String(v || '').split('`').join(Q); }

var set = host.getAttribute('data-set') || '';
if (!set) { return; }
var items = set.split('|').map(function(rec){
  var p = rec.split('~'), o = {}, i;
  for (i = 0; i < F.length; i++) { o[F[i]] = un(p[i] || ''); }
  var base = 'https://i0.wp.com/lindasartworld.ca/wp-content/uploads/' + o.p;
  o.small = base + '?w=420';
  o.mid   = base + '?w=900';
  o.big   = base + '?w=1600';
  return o;
});
var LABEL = {}, HREF = {};
(host.getAttribute('data-sections') || '').split('^').forEach(function(s){
  var i = s.indexOf(':'); if (i > 0) { LABEL[s.slice(0, i)] = un(s.slice(i + 1)); }
});
(host.getAttribute('data-projects') || '').split('^').forEach(function(s){
  var i = s.indexOf(':'); if (i > 0) { HREF[s.slice(0, i)] = s.slice(i + 1); }
});
function el(t, c){ var e = document.createElement(t); if (c) { e.className = c; } return e; }

document.documentElement.classList.add('lsw-on');
document.body.classList.add('lsw-on');
document.body.classList.add('lsw-tlpage');
document.body.setAttribute('data-nav', 'here');

/* ---------- group by year, undated last ---------- */
var years = [], byYear = {};
items.forEach(function(it){
  var k = /^[0-9]{4}$/.test(it.y) ? it.y : 'undated';
  if (!byYear[k]) { byYear[k] = []; years.push(k); }
  byYear[k].push(it);
});
years.sort(function(a, b){
  if (a === 'undated') { return 1; }
  if (b === 'undated') { return -1; }
  return (a < b) ? -1 : 1;
});

/* ---------- one archive, two readings ----------
   Above 760px this is a ribbon read left to right and a year's WIDTH is
   its output. A phone has no room for that, so the same years stack and a
   year's HEIGHT becomes its output instead - the idea turned ninety
   degrees rather than abandoned.

   Everything that pans the ribbon sideways has to stand down in that mode
   or it fights the page's own scroll. Three things did: layout() derived
   every cell's height from the track, which stacked is as tall as the
   whole archive, so each work came out eighteen thousand pixels wide; the
   wheel handler called preventDefault on every notch, so the page could
   not be scrolled with a trackpad at all; and the drag captured the
   pointer on any movement over six pixels, which on a touchscreen is every
   swipe, so no work could be tapped open. */
var STACKQ = window.matchMedia('(max-width:760px)');
function stacked(){ return STACKQ.matches; }

/* ---------- build the ribbon ----------
   A year is laid out in two rows and its width follows from how much it
   holds, which is the whole point: 2022 is a room, 2013 is a doorway. */
var track = document.getElementById('tltrack');
var scale = document.getElementById('tlscale');
var cells = [];
var ROWH = 0;

years.forEach(function(y){
  var list = byYear[y];
  var sec = el('div', 'tl-yr');
  if (y === 'undated') { sec.className = 'tl-yr undated'; }
  sec.setAttribute('data-year', y);
  /* the marker: a rule with a light travelling down it, the year large
     beside it, and the whole thing lifting as the year comes into view */
  var mark = el('div', 'tl-mark');
  var rule = el('span', 'rule'); mark.appendChild(rule);
  var num = el('span', 'num'); num.textContent = (y === 'undated') ? 'Undated' : y;
  mark.appendChild(num);
  sec.appendChild(mark);

  /* Two rows at most, split by SHAPE rather than by count: a row of wide
     photographs and a row of tall drawings would otherwise end at wildly
     different widths and the year would look ragged. Walk the pieces in
     order and break where half the total width has been used. */
  var rows = (list.length > 3) ? 2 : 1;
  var i, rowEl;
  if (rows === 1) {
    rowEl = el('div', 'tl-row');
    for (i = 0; i < list.length; i++) { rowEl.appendChild(cell(list[i], 1)); }
    sec.appendChild(rowEl);
  } else {
    /* Take the cut that makes the two rows CLOSEST, rather than the first
       one that passes half - stopping at the overshoot put a wide piece in
       the top row and left the bottom one short, which is what 2015 looked
       like. */
    var total = 0;
    for (i = 0; i < list.length; i++) { total += ar(list[i]); }
    var run = 0, best = 1e9, cut = 0;
    for (i = 0; i < list.length - 1; i++) {
      run += ar(list[i]);
      var diff = Math.abs(run - (total - run));
      if (diff < best) { best = diff; cut = i; }
    }
    var a = el('div', 'tl-row'), b2 = el('div', 'tl-row');
    for (i = 0; i <= cut; i++) { a.appendChild(cell(list[i], 2)); }
    for (i = cut + 1; i < list.length; i++) { b2.appendChild(cell(list[i], 2)); }
    sec.appendChild(a); sec.appendChild(b2);
  }
  var cnt = el('div', 'cnt');
  cnt.textContent = list.length + (list.length === 1 ? ' piece' : ' pieces');
  mark.appendChild(cnt);
  track.appendChild(sec);
});

function ar(it){ var v = parseFloat(it.a); return (v > 0.05) ? v : 1.3; }

function cell(it, rows){
  var b = el('button', 'tl-cell');
  b.type = 'button';
  b.setAttribute('data-piece', it.p);
  b.setAttribute('data-tags', (it.l || '').toLowerCase());
  b.setAttribute('aria-label', it.t + (it.y ? ', ' + it.y : ''));
  var im = el('img');
  im.loading = 'lazy'; im.decoding = 'async';
  im.src = it.small; im.alt = it.t;
  /* the measured shape, so the cell has its width before the picture lands -
     without it every cell is zero-wide until it decodes and the ribbon
     reflows under the visitor */
  if (it.a) { b.style.setProperty('--ar', it.a); }
  /* the height is set in layout(), once the rail has one - a percentage
     against a row of automatic height resolves to nothing, which is how
     every work first rendered as a hairline */
  b.setAttribute('data-rows', rows);
  im.style.height = '100%';
  im.style.width = '100%';
  b.appendChild(im);
  if (HREF[it.s]) {
    var pj = el('span', 'pj'); pj.textContent = LABEL[it.s] || it.s; b.appendChild(pj);
  }
  var tip = el('span', 'tip'); tip.textContent = it.t; b.appendChild(tip);
  b.addEventListener('click', function(){ visit(it); });
  cells.push({node: b, it: it});
  return b;
}

/* ---------- the tags dim, they never remove ----------
   Hiding would collapse the very shape the page exists to show. */
(function(){
  var bar = document.getElementById('tltags');
  if (!bar) { return; }
  var counts = {}, order = [];
  items.forEach(function(it){
    (it.l || '').split(',').forEach(function(raw){
      var t = raw.trim();
      if (!t) { return; }
      if (!counts[t]) { counts[t] = 0; order.push(t); }
      counts[t] += 1;
    });
  });
  order.sort(function(a, b){ return counts[b] - counts[a]; });

  /* ---- fifteen pills are three hundred pixels of furniture on a phone ----
     Stacked above the archive they pushed the first year clean off the
     screen. The row goes inside a disclosure whose summary names the filter
     in force, so a closed box still says what you are looking at. Above
     760px it is held open and the css hides the summary, which leaves the
     row reading exactly as it did. */
  var box = el('details', 'tl-tagbox');
  var sum = el('summary');
  var now = el('b');
  sum.appendChild(document.createTextNode('Filter'));
  sum.appendChild(now);
  bar.parentNode.insertBefore(box, bar);
  box.appendChild(sum);
  box.appendChild(bar);
  function fold(){ box.open = !stacked(); }
  fold();
  if (STACKQ.addEventListener) { STACKQ.addEventListener('change', fold); }
  else if (STACKQ.addListener) { STACKQ.addListener(fold); }

  var active = 'all';
  function apply(){
    if (active === 'all') { host.removeAttribute('data-filter'); }
    else { host.setAttribute('data-filter', active); }
    cells.forEach(function(c){
      var tags = c.node.getAttribute('data-tags') || '';
      var on = (active === 'all') || (tags.indexOf(active.toLowerCase()) !== -1);
      c.node.setAttribute('data-off', on ? '0' : '1');
    });
    [].forEach.call(bar.children, function(x){
      var on = x.getAttribute('data-t') === active;
      x.setAttribute('aria-pressed', on ? 'true' : 'false');
      if (on) { now.textContent = x.firstChild ? x.firstChild.nodeValue : active; }
    });
  }
  function add(key, text, n){
    var b = el('button'); b.type = 'button'; b.setAttribute('data-t', key);
    b.textContent = text;
    if (n) { var e = el('em'); e.textContent = n; b.appendChild(e); }
    b.addEventListener('click', function(){
      active = key; apply();
      if (stacked()) { box.open = false; }
    });
    bar.appendChild(b);
  }
  add('all', 'All', items.length);
  order.forEach(function(t){ add(t, t, counts[t]); });
  apply();
})();


/* ---------- the same sky the universe is made of ----------
   A 2D field rather than the WebGL one: this page has no camera, only a
   drift, and a few hundred points cost nothing. The stars PARALLAX against
   the ribbon, so dragging the years moves the sky behind them, and the two
   halves of the site are plainly the same place.
   Arriving from the Cosmos the field starts in warp - every star drawn as a
   streak - and decelerates into stillness, which is the second half of the
   jump the visitor began by clicking. */
var sky = document.getElementById('tlsky');
var sctx = sky ? sky.getContext('2d') : null;
var stars = [], rays = [], warp = 0, skyW = 0, skyH = 0, skyPrev = 0;
/* Arriving from the Cosmos the field is ALREADY at warp on the first frame -
   the universe left at warp and this is the same movement still slowing, not
   a new one starting. It decays at 0.62 a second, so the sky is still by about
   a second and a half, which is roughly when the work settles into its tile.
   Without this the archive opened on a flat field and the two halves of the
   jump read as two pages instead of one journey. */
if (document.location.search.indexOf('?piece=') === 0) { warp = 1; }
function seedSky(){
  if (!sctx) { return; }
  var dpr = Math.min(window.devicePixelRatio || 1, 2);
  skyW = sky.clientWidth; skyH = sky.clientHeight;
  sky.width = Math.round(skyW * dpr); sky.height = Math.round(skyH * dpr);
  sctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  var n = Math.round(Math.min(620, (skyW * skyH) / 2600));
  stars = [];
  for (var i = 0; i < n; i++) {
    stars.push({x: Math.random() * skyW, y: Math.random() * skyH,
                z: 0.18 + Math.random() * 0.82,
                r: 0.3 + Math.random() * 1.25,
                tw: Math.random() * 6.283,
                warm: Math.random() < 0.26});
  }
}
function ray(){
  rays.push({x: Math.random() * skyW, y: Math.random() * skyH * 0.9,
             len: 90 + Math.random() * 230, a: 1,
             vx: 2.4 + Math.random() * 3.2, vy: (Math.random() - 0.5) * 0.9});
}
function drawSky(ts){
  if (!sctx) { return; }
  var dt = skyPrev ? Math.min(0.05, (ts - skyPrev) / 1000) : 0.016;
  skyPrev = ts;
  if (warp > 0) { warp = warp - dt * 0.62; if (warp < 0) { warp = 0; } }
  var par = rail ? rail.scrollLeft * 0.035 : 0;
  sctx.clearRect(0, 0, skyW, skyH);
  var i, st, x, tail;
  for (i = 0; i < stars.length; i++) {
    st = stars[i];
    x = st.x - par * st.z;
    x = x % skyW; if (x < 0) { x += skyW; }
    var tk = 0.55 + 0.45 * Math.sin(ts * 0.0012 + st.tw);
    var al = (0.22 + st.z * 0.58) * tk;
    tail = warp * warp * (120 + st.z * 320);
    if (tail > 1.5) {
      var g = sctx.createLinearGradient(x - tail, st.y, x, st.y);
      g.addColorStop(0, 'rgba(200,215,245,0)');
      g.addColorStop(1, st.warm ? 'rgba(255,221,186,' + al + ')'
                                : 'rgba(214,228,255,' + al + ')');
      sctx.strokeStyle = g;
      sctx.lineWidth = st.r * 1.1;
      sctx.beginPath(); sctx.moveTo(x - tail, st.y); sctx.lineTo(x, st.y); sctx.stroke();
    } else {
      sctx.fillStyle = st.warm ? 'rgba(255,221,186,' + al + ')'
                               : 'rgba(214,228,255,' + al + ')';
      sctx.beginPath(); sctx.arc(x, st.y, st.r, 0, 6.283); sctx.fill();
    }
  }
  /* a cosmic ray now and then, because a still sky reads as wallpaper */
  if (Math.random() < 0.004) { if (rays.length < 3) { ray(); } }
  for (i = rays.length - 1; i >= 0; i--) {
    var r = rays[i];
    r.x += r.vx * 2.2; r.y += r.vy * 2.2; r.a -= dt * 0.55;
    if (r.a <= 0 || r.x - r.len > skyW) { rays.splice(i, 1); continue; }
    var rg = sctx.createLinearGradient(r.x - r.len, r.y - r.len * 0.08, r.x, r.y);
    rg.addColorStop(0, 'rgba(200,149,111,0)');
    rg.addColorStop(1, 'rgba(255,230,200,' + (r.a * 0.75) + ')');
    sctx.strokeStyle = rg; sctx.lineWidth = 1.3;
    sctx.beginPath();
    sctx.moveTo(r.x - r.len, r.y - r.len * 0.08); sctx.lineTo(r.x, r.y); sctx.stroke();
  }
  window.requestAnimationFrame(drawSky);
}
if (sctx) {
  seedSky();
  window.addEventListener('resize', seedSky);
  window.requestAnimationFrame(drawSky);
}

/* ---------- the lift ---------- */
var lift = document.getElementById('tllift');
var limg = document.getElementById('tlimg');
var current = null;
function open(it){
  current = it;
  document.getElementById('tlcount').textContent = (+it.n) + ' of ' + items.length;
  document.getElementById('tlrg').textContent =
    (LABEL[it.s] || it.s) + (it.y ? '  ' + String.fromCharCode(183) + '  ' + it.y : '');
  document.getElementById('tlt').textContent = it.t;
  document.getElementById('tlm').textContent = it.m || '';
  document.getElementById('tlc').textContent = it.c || '';
  var go = document.getElementById('tlgo');
  /* only a project has a page of its own */
  if (HREF[it.s]) { go.href = HREF[it.s]; go.removeAttribute('hidden'); }
  else { go.setAttribute('hidden', 'hidden'); }
  limg.alt = it.t;
  /* the frame takes its proportion before either file lands, so the sharp
     one replaces the preview without the picture changing size */
  var fig = limg.parentNode;
  var probe = new Image();
  probe.onload = function(){
    if (current !== it) { return; }
    if (probe.naturalHeight > 0) {
      fig.style.setProperty('--ar', (probe.naturalWidth / probe.naturalHeight).toFixed(4));
    }
    limg.src = it.big;
  };
  limg.src = it.mid;
  probe.src = it.big;
  lift.scrollTop = 0;
  lift.classList.add('on');
}
function hide(){ current = null; lift.classList.remove('on'); }

/* ---------- every work has an address ----------
   /archive/#kant opens that work. The word after the # comes from
   artworks/slugs.json and never changes once it is there.

   Opening a work from the ribbon adds ONE step to the browser's history and
   Previous and Next rewrite that step, so Back always closes the work and
   shows the archive, and is never a walk back through forty drawings. The
   step carries a mark, so Close knows whether there is an archive behind it
   to go back to or whether the visitor arrived straight at the work. */
var opened = null;   /* the work whose tile the visitor last left */
function bySlug(k){
  var i;
  for (i = 0; i < items.length; i++) { if (items[i].k === k) { return items[i]; } }
  return null;
}
function fromAddress(){
  var h = document.location.hash.slice(1);
  try { h = decodeURIComponent(h); } catch (e) { return null; }
  return h ? bySlug(h.toLowerCase()) : null;
}
/* ?piece= is how the Cosmos points at a tile. It is dropped here, or a copied
   link would carry two works. Anything else, a draft preview say, is kept. */
function address(k){
  var q = document.location.search;
  if (q.indexOf('?piece=') === 0) { q = ''; }
  return document.location.pathname + q + (k ? '#' + k : '');
}
function ours(){ var s = window.history.state; return s ? s.lswWork === 1 : false; }

function visit(it){
  opened = it;
  window.history.pushState({lswWork: 1}, '', address(it.k));
  open(it);
}
/* Previous and Next keep to the filter in force, and go round at the ends */
function step(dir){
  if (!current) { return; }
  var list = cells.filter(function(c){ return c.node.getAttribute('data-off') !== '1'; })
                  .map(function(c){ return c.it; });
  var at = list.indexOf(current);
  if (at === -1) { list = items; at = list.indexOf(current); }
  var it = list[(at + dir + list.length) % list.length];
  window.history.replaceState(window.history.state, '', address(it.k));
  open(it);
}
function shut(){
  if (!current) { return; }
  if (ours()) { window.history.back(); return; }   /* sync() does the closing */
  leave();
  window.history.replaceState(null, '', address(''));
}
/* close, and leave the visitor beside the work they were last looking at */
function leave(){
  var it = current;
  hide();
  if (!it) { return; }
  if (it === opened) { return; }
  opened = it;
  /* a moment later, because Back puts the page's old scroll position back */
  window.setTimeout(function(){ if (!current) { bring(it); } }, 60);
}
function bring(it){
  var node = null;
  cells.forEach(function(c){ if (c.it === it) { node = c.node; } });
  if (!node) { return; }
  if (stacked()) { node.scrollIntoView({block: 'center', behavior: 'instant'}); return; }
  var r = node.getBoundingClientRect(), box = rail.getBoundingClientRect();
  var to = rail.scrollLeft + (r.left - box.left) - (rail.clientWidth - r.width) / 2;
  rail.scrollLeft = to;
  aim = rail.scrollLeft; shown = aim;
}
/* Back, Forward, and an address typed or pasted over this one */
function sync(){
  var it = fromAddress();
  if (it) { if (it !== current) { open(it); } }
  else if (current) { leave(); }
}
window.addEventListener('popstate', sync);
document.getElementById('tlx').addEventListener('click', shut);
document.getElementById('tlliftbg').addEventListener('click', shut);
document.getElementById('tlprev').addEventListener('click', function(){ step(-1); });
document.getElementById('tlnext').addEventListener('click', function(){ step(1); });
window.addEventListener('keydown', function(e){ if (e.key === 'Escape') { shut(); } });

/* ---------- the wheel glides the ribbon sideways ----------
   A chased scroll rather than a welded one, so a notch of the wheel reads as
   a glide and not a jump. The page itself has nothing to scroll. */
var rail = document.getElementById('tlrail');
var aim = 0, shown = 0, running = false;
function glide(){
  var d = aim - shown;
  if (Math.abs(d) < 0.4) { shown = aim; rail.scrollLeft = shown; running = false; return; }
  shown += d * 0.16;
  rail.scrollLeft = shown;
  window.requestAnimationFrame(glide);
}
function nudge(by){
  var max = rail.scrollWidth - rail.clientWidth;
  aim = aim + by;
  if (aim < 0) { aim = 0; }
  if (aim > max) { aim = max; }
  if (!running) { running = true; shown = rail.scrollLeft; window.requestAnimationFrame(glide); }
}
rail.addEventListener('wheel', function(ev){
  if (stacked()) { return; }
  var by = ev.deltaY;
  if (Math.abs(ev.deltaX) > Math.abs(ev.deltaY)) { by = ev.deltaX; }
  if (by === 0) { return; }
  ev.preventDefault();
  nudge(by * 1.15);
}, {passive:false});

/* Drag to pan. The field is the whole stage, not just the strip of pictures:
   a visitor with no middle button and no horizontal wheel has to be able to
   grab the thing anywhere. Vertical movement pans too, so a downward drag
   travels forward in time - on a trackpad that is the easier gesture. */
var stage = document.getElementById('tlstage') || rail;
var down = false, startX = 0, startY = 0, startL = 0, moved = 0;
var held = 0;
stage.addEventListener('pointerdown', function(ev){
  if (stacked()) { return; }
  if (ev.target.closest) { if (ev.target.closest('.tl-arrow')) { return; } }
  down = true; moved = 0; held = 0;
  startX = ev.clientX; startY = ev.clientY; startL = rail.scrollLeft;
});
stage.addEventListener('pointermove', function(ev){
  if (!down) { return; }
  var dx = ev.clientX - startX;
  var dy = ev.clientY - startY;
  moved = Math.abs(dx) + Math.abs(dy);
  /* Capture the pointer only once this is REALLY a drag. Capturing it on
     pointerdown retargets everything to the stage, so the click never
     reached the work and nothing ever opened. */
  if (moved > 6) {
    if (!held) {
      held = 1;
      stage.classList.add('drag');
      try { stage.setPointerCapture(ev.pointerId); } catch (e) {}
    }
    rail.scrollLeft = startL - (dx + dy * 0.9);
    aim = rail.scrollLeft; shown = aim;
  }
});
function up(ev){
  if (!down) { return; }
  down = false;
  stage.classList.remove('drag');
  if (held) { try { stage.releasePointerCapture(ev.pointerId); } catch (e) {} }
  held = 0;
}
stage.addEventListener('pointerup', up);
stage.addEventListener('pointercancel', up);
/* a drag must not also open a work */
stage.addEventListener('click', function(ev){
  if (moved > 6) { ev.stopPropagation(); ev.preventDefault(); }
}, true);

/* the two big quiet arrows, for anyone with neither a trackpad nor patience */
function page(dir){ nudge(dir * rail.clientWidth * 0.82); }
var aL = document.getElementById('tlleft'), aR = document.getElementById('tlright');
if (aL) { aL.addEventListener('click', function(){ page(-1); }); }
if (aR) { aR.addEventListener('click', function(){ page(1); }); }
function arrows(){
  if (!aL) { return; }
  var max = rail.scrollWidth - rail.clientWidth;
  aL.disabled = rail.scrollLeft < 8;
  aR.disabled = rail.scrollLeft > max - 8;
}
rail.addEventListener('scroll', arrows, {passive:true});
arrows();

/* The instruction stays. A gesture nobody has met before should not stop
   explaining itself the first time it is used. */

/* keys: the ribbon answers arrows and Home and End */
window.addEventListener('keydown', function(e){
  var k = e.key;
  /* with a work open they turn to the next one. Alt or Command with an arrow
     is the browser's own Back and Forward, so those are left alone. */
  if (e.altKey) { return; }
  if (e.metaKey) { return; }
  if (current) {
    if (k === 'ArrowRight') { e.preventDefault(); step(1); }
    if (k === 'ArrowLeft') { e.preventDefault(); step(-1); }
    return;
  }
  if (stacked()) { return; }
  var far = rail.clientWidth * 0.8;
  if (k === 'ArrowRight') { e.preventDefault(); nudge(far); }
  if (k === 'ArrowLeft') { e.preventDefault(); nudge(-far); }
  if (k === 'Home') { e.preventDefault(); nudge(-1e7); }
  if (k === 'End') { e.preventDefault(); nudge(1e7); }
});

/* ---------- one baseline per year ----------
   Cell heights are pixels computed from the rail, not percentages: the rows
   have automatic height, so a percentage had nothing to resolve against and
   every work came out a hairline. */
function fullBleed(){
  host.style.setProperty('--tlvw', document.documentElement.clientWidth + 'px');
}
fullBleed();
window.addEventListener('resize', fullBleed);

function layout(){
  if (stacked()) {
    /* The track has no height of its own here - it is as tall as the whole
       archive - so a cell's height cannot come from it. Three across at the
       common shape instead, which keeps a year of thirty works to ten bands
       and the whole page to a length a thumb can cross. */
    var w = rail.clientWidth - 32;
    if (w < 240) { w = 240; }
    var h = Math.round((w - 18) / 3 / 1.3);
    if (h < 72) { h = 72; }
    if (h > 116) { h = 116; }
    /* The band is a custom property and the WIDTH is arithmetic in the css,
       because a flex item sized only by aspect-ratio has no definite base
       size: the browser falls back to the picture's intrinsic width, four
       hundred and nineteen pixels, decides it cannot share a line with
       anything, and then draws it at the hundred and thirty-eight the
       ratio asks for. Seven works a year, each alone on its row, with half
       the screen empty beside it. A stated width wraps properly. */
    track.style.setProperty('--tlch', h + 'px');
    cells.forEach(function(c){ c.node.style.height = ''; });
    return;
  }
  var H = track.clientHeight;
  if (!H) { return; }
  var chrome = Math.min(150, Math.max(90, H * 0.26));   /* numeral and count */
  var avail = H - chrome;
  if (avail < 80) { avail = 80; }
  var gap = 14;
  var one = Math.round(avail * 0.92);
  var two = Math.round((avail - gap) / 2);
  cells.forEach(function(c){
    var rows = +(c.node.getAttribute('data-rows') || 1);
    c.node.style.height = ((rows === 2) ? two : one) + 'px';
  });
}

/* the year under the eye is the lit one */
if (window.IntersectionObserver) {
  var io = new IntersectionObserver(function(es){
    es.forEach(function(e){ e.target.classList.toggle('here', e.isIntersecting); });
  }, {root: stacked() ? null : rail, rootMargin: '-38% 0px -38% 0px'});
  [].forEach.call(track.children, function(sec){ io.observe(sec); });
}

/* ---------- the scale beneath ---------- */
function drawScale(){
  if (!scale) { return; }
  scale.textContent = '';
  [].forEach.call(track.children, function(sec){
    var mk = el('div', 'mk');
    mk.textContent = sec.getAttribute('data-year');
    mk.style.width = sec.offsetWidth + 'px';
    scale.appendChild(mk);
  });
  scale.scrollLeft = rail.scrollLeft;
}
rail.addEventListener('scroll', function(){
  if (scale) { scale.scrollLeft = rail.scrollLeft; }
}, {passive:true});
function relayout(){ layout(); drawScale(); }
/* a phone turned on its side crosses the breakpoint without a resize in
   some browsers, so the query is listened to as well */
if (STACKQ.addEventListener) { STACKQ.addEventListener('change', function(){ relayout(); }); }
else if (STACKQ.addListener) { STACKQ.addListener(function(){ relayout(); }); }
window.addEventListener('load', relayout);
window.addEventListener('resize', relayout);
/* images arrive late and change how wide a year is, so the scale is redrawn
   as they land rather than once at the start */
var settle = 0;
function nudgeScale(){
  window.clearTimeout(settle);
  settle = window.setTimeout(relayout, 120);
}
cells.forEach(function(c){
  var im = c.node.querySelector('img');
  if (im) { im.addEventListener('load', nudgeScale); }
});
relayout();
sync();   /* arriving at a work's own address */

/* ---------- arriving from the Cosmos ---------- */
(function(){
  /* ?piece=<upload path>, and it may not be the only parameter. The
     separator cannot be written literally here - WordPress rewrites an
     ampersand inside a script - so it is built from its code point. */
  var AMP = String.fromCharCode(38);
  var q = document.location.search;
  if (q.indexOf('?piece=') !== 0) { return; }
  var want = q.slice(7);
  var cut = want.indexOf(AMP);
  if (cut !== -1) { want = want.slice(0, cut); }
  want = decodeURIComponent(want);
  if (!want) { return; }
  var tries = 0;
  function find(){
    var i;
    for (i = 0; i < cells.length; i++) {
      if (cells[i].it.p === want) { land(cells[i].node); return; }
    }
    for (i = 0; i < cells.length; i++) {
      if (cells[i].it.p.indexOf(want) !== -1) { land(cells[i].node); return; }
    }
    tries = tries + 1;
    if (tries < 40) { window.setTimeout(find, 100); }
  }
  /* The work reappears. It left the Cosmos receding into the streaks, so it
     arrives here the same size and in the same place - the middle of the
     screen - and then flies to its year and settles into the tile. The ring
     closes around it as it lands. Without this the jump ended in a blank
     page and the eye lost the thing it had been following. */
  function flyIn(node, src){
    var r = node.getBoundingClientRect();
    var fly = document.createElement('img');
    fly.className = 'tl-flyer';
    fly.src = src;
    fly.alt = '';
    document.body.appendChild(fly);
    var h0 = Math.min(window.innerHeight * 0.34, 380);
    var w0 = h0 * (r.width / Math.max(r.height, 1));
    fly.style.width = w0 + 'px';
    fly.style.height = h0 + 'px';
    fly.style.left = ((window.innerWidth - w0) / 2) + 'px';
    fly.style.top = ((window.innerHeight - h0) / 2) + 'px';
    /* Read the layout back, so the starting style is computed and the change
       below transitions away from it instead of collapsing into one recalc.
       This is what the old two-frame wait was for, and it does not need the
       browser to be painting. */
    void fly.getBoundingClientRect();
    var left = false;
    function depart(){
      if (left) { return; }
      left = true;
      var r2 = node.getBoundingClientRect();
      fly.classList.add('go');
      fly.style.transform = 'translate(' +
        (r2.left - (window.innerWidth - w0) / 2) + 'px,' +
        (r2.top - (window.innerHeight - h0) / 2) + 'px) scale(' +
        (r2.width / w0) + ',' + (r2.height / h0) + ')';
      fly.style.opacity = '0';
      /* counted from the departure, not from the arrival, or a late start
         would have the work removed while it is still in the air */
      window.setTimeout(function(){
        if (fly.parentNode) { fly.parentNode.removeChild(fly); }
      }, 1050);
    }
    /* A frame first, so the rail has glided a little and the work flies to
       where the tile actually is. A tab the browser is not painting never
       delivers that frame, and the work would hang in the middle of the
       screen and then vanish - so leave anyway on a timer. */
    window.requestAnimationFrame(depart);
    window.setTimeout(depart, 50);
  }

  function land(node){
    var r = node.getBoundingClientRect();
    var railR = rail.getBoundingClientRect();
    var to = rail.scrollLeft + (r.left - railR.left) - (rail.clientWidth / 2) + (r.width / 2);
    var max = rail.scrollWidth - rail.clientWidth;
    if (to < 0) { to = 0; }
    if (to > max) { to = max; }
    /* Arrive, then settle the last stretch. Gliding the whole way would mean
       fourteen screens of travel before the visitor sees what they clicked,
       and it would not happen at all in a tab the browser is not painting. */
    rail.scrollLeft = (to > 160) ? (to - 150) : 0;
    aim = to; shown = rail.scrollLeft;
    if (!running) { running = true; window.requestAnimationFrame(glide); }
    node.classList.add('found');
    var im = node.querySelector('img');
    if (im) { flyIn(node, im.getAttribute('src')); }
    window.setTimeout(function(){ node.classList.add('letgo'); }, 5000);
    window.setTimeout(function(){
      node.classList.remove('found'); node.classList.remove('letgo');
    }, 5800);
  }
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', find);
  } else { find(); }
})();
})();
