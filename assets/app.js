(function () {
  'use strict';
  var d = document, w = window;
  var qs = function (s, r) { return (r || d).querySelector(s); };
  var qsa = function (s, r) { return Array.prototype.slice.call((r || d).querySelectorAll(s)); };
  var isStatic = /[?&]static\b/.test(location.search);
  if (isStatic) d.documentElement.classList.add('static');
  var mq = w.matchMedia('(prefers-reduced-motion: reduce)');
  var reduce = function () { return isStatic || mq.matches; };

  /* ---------- header, menu, hero ---------- */
  var onScroll = function () { d.body.classList.toggle('scrolled', w.scrollY > 40); var sb = d.querySelector('.stickybar'), hb = d.querySelector('.thero-cta .btn-white'); if (sb && hb) { var dt = d.getElementById('dates'), r = dt ? dt.getBoundingClientRect() : null; sb.classList.toggle('off', hb.getBoundingClientRect().bottom > 0 || (r && r.top < w.innerHeight * 0.8 && r.bottom > 0) || (d.querySelector('.site-footer').getBoundingClientRect().top < w.innerHeight)); } };
  onScroll(); w.addEventListener('scroll', onScroll, { passive: true });
  requestAnimationFrame(function () { requestAnimationFrame(function () { d.body.classList.add('loaded'); }); });

  var mb = qs('.menu-btn'), mn = qs('#mnav');
  function setMenu(open) {
    if (!mb || !mn) return;
    mn.hidden = !open; mb.setAttribute('aria-expanded', String(open));
    d.body.classList.toggle('menu-open', open);
    qs('span', mb).textContent = open ? 'Close' : 'Menu';
  }
  if (mb) {
    mb.addEventListener('click', function () { setMenu(mn.hidden); });
    mn.addEventListener('click', function (e) { if (e.target.closest('a')) setMenu(false); });
    d.addEventListener('keydown', function (e) { if (e.key === 'Escape') setMenu(false); });
    w.matchMedia('(min-width: 981px)').addEventListener('change', function () { setMenu(false); });
  }

  var hb = qs('.hero-bg');
  if (hb && !reduce() && w.gsap && w.matchMedia('(pointer: fine)').matches) {
    var tx = 0, ty = 0, cx = 0, cy = 0;
    w.addEventListener('mousemove', function (e) {
      var hw = w.innerWidth / 2, hh = w.innerHeight / 2;
      tx = ((e.clientX - hw) / hw) * 20; ty = ((e.clientY - hh) / hh) * 20;
    });
    w.gsap.ticker.add(function () {
      cx += (tx - cx) * 0.06; cy += (ty - cy) * 0.06;
      w.gsap.set(hb, { x: -cx, y: -cy });
    });
  }

  /* ---------- route (signature element) ---------- */
  function initRoute(el) {
    var mode = el.dataset.mode;
    var svg = qs('.routemap', el);
    var segs = qsa('.seg', svg), done = qsa('.segdone', svg), me = qs('.me', svg), stops = qsa('.stop', svg);
    var imgs = qsa('.route-photo img', el), chips = qsa('.chip', el);
    var cap = qs('.photo-cap', el), cards = qsa('.day-card', el), days = qsa('.day', el);
    var lens = segs.map(function (s) { return s.getTotalLength(); });
    done.forEach(function (p, i) { p.style.strokeDasharray = lens[i]; p.style.strokeDashoffset = lens[i]; });
    var n = stops.length, state = { t: 0 }, active = -1;
    var places = stops.map(function (s) { return qs('text', s).textContent; });
    var titles = days.length ? days.map(function (x) { return qs('h3', x).textContent; }) : cards.map(function (x) { return qs('h3', x).textContent; });

    function place(t) {
      t = Math.max(0, Math.min(n - 1, t));
      var i = Math.min(Math.floor(t), segs.length - 1), f = t - i;
      var pt = segs[i].getPointAtLength(lens[i] * f);
      me.setAttribute('transform', 'translate(' + pt.x.toFixed(2) + ' ' + pt.y.toFixed(2) + ')');
      done.forEach(function (p, k) { var pr = k < i ? 1 : k === i ? f : 0; p.style.strokeDashoffset = (lens[k] * (1 - pr)).toFixed(2); });
    }
    function setActive(i) {
      if (i === active) return; active = i;
      imgs.forEach(function (im) { im.classList.toggle('on', +im.dataset.i === i); });
      chips.forEach(function (c) { var on = +c.dataset.i === i; c.classList.toggle('on', on); c.setAttribute('aria-selected', String(on)); });
      stops.forEach(function (s) { s.classList.toggle('on', +s.dataset.i === i); });
      cards.forEach(function (c) { c.hidden = +c.dataset.i !== i; });
      days.forEach(function (x) { x.classList.toggle('on', +x.dataset.i === i); });
      if (cap) { qs('b', cap).textContent = ''; qs('span', cap).textContent = places[i]; }
    }
    place(0); setActive(0);
    var tl = qs('[role=tablist]', el); if (tl) tl.addEventListener('keydown', function (e) { var k = e.key, i = active; if (k === 'ArrowRight' || k === 'ArrowDown') i = (active + 1) % n; else if (k === 'ArrowLeft' || k === 'ArrowUp') i = (active - 1 + n) % n; else if (k === 'Home') i = 0; else if (k === 'End') i = n - 1; else return; e.preventDefault(); chips[i].focus(); chips[i].click(); });

    if (mode === 'tabs') {
      chips.forEach(function (c) {
        c.addEventListener('click', function () {
          var i = +c.dataset.i; setActive(i);
          if (reduce() || !w.gsap) { state.t = i; place(i); return; }
          w.gsap.to(state, { t: i, duration: 0.9, ease: 'power2.inOut', overwrite: true, onUpdate: function () { place(state.t); } });
        });
      });
      return;
    }
    // scroll mode: the dot follows scroll between day blocks
    var target = 0, raf = 0;
    function measure() {
      var vc = w.innerHeight * (w.innerWidth < 900 ? 0.68 : 0.5);
      var cs = days.map(function (x) { var r = x.getBoundingClientRect(); return r.top + r.height / 2; });
      var t;
      if (vc <= cs[0]) t = 0;
      else if (vc >= cs[n - 1]) t = n - 1;
      else { for (var i = 0; i < n - 1; i++) { if (vc >= cs[i] && vc <= cs[i + 1]) { t = i + (vc - cs[i]) / (cs[i + 1] - cs[i]); break; } } }
      target = t == null ? 0 : t;
      setActive(Math.round(target));
    }
    function frame() {
      raf = 0;
      state.t = reduce() ? target : state.t + (target - state.t) * 0.3;
      if (Math.abs(target - state.t) < 0.002) state.t = target;
      place(state.t);
      if (state.t !== target) raf = requestAnimationFrame(frame);
    }
    function tick() { measure(); if (!raf) raf = requestAnimationFrame(frame); }
    w.addEventListener('scroll', tick, { passive: true });
    w.addEventListener('resize', tick);
    tick();
    chips.forEach(function (c) {
      c.addEventListener('click', function () {
        var i = +c.dataset.i;
        days[i].scrollIntoView({ behavior: reduce() ? 'auto' : 'smooth', block: w.innerWidth < 900 ? 'end' : 'center' });
        if (reduce()) tick();
      });
    });
  }
  qsa('[data-route]').forEach(initRoute);

  /* ---------- catalog filters ---------- */
  var results = qs('#results');
  if (results) {
    var cardsEl = qsa('.tcard', results), count = qs('#count-n'), empty = qs('#empty');
    var st = { region: '', days: '', level: '', month: '', sort: 'date' };
    var params = new URLSearchParams(location.search);
    Object.keys(st).forEach(function (k) { if (params.get(k)) st[k] = params.get(k); });
    ['region', 'days', 'level'].forEach(function (k) { if (st[k] && !qs('.fchips[data-f="' + k + '"] .fchip[data-v="' + st[k] + '"]')) st[k] = ''; });
    if (st.month && !qs('#f-month option[value="' + st.month + '"]')) st.month = '';
    var mSel = qs('#f-month'), sSel = qs('#f-sort');
    function paint() {
      qsa('.fchips').forEach(function (g) { qsa('.fchip', g).forEach(function (b) { b.classList.toggle('on', b.dataset.v === st[g.dataset.f]); b.setAttribute('aria-pressed', String(b.dataset.v === st[g.dataset.f])); }); });
      mSel.value = st.month; sSel.value = st.sort;
    }
    function apply() {
      var shown = cardsEl.filter(function (c) {
        var ok = true;
        if (st.region && c.dataset.region !== st.region) ok = false;
        if (st.level && c.dataset.level !== st.level) ok = false;
        if (st.days) { var p = st.days.split('-').map(Number), dd = +c.dataset.days; if (dd < p[0] || dd > p[1]) ok = false; }
        if (st.month && c.dataset.months.split(' ').indexOf(st.month) < 0) ok = false;
        c.classList.toggle('is-hidden', !ok); return ok;
      });
      var key0 = { date: function (c) { return c.dataset.first; }, 'price-asc': function (c) { return +c.dataset.price; }, 'price-desc': function (c) { return -c.dataset.price; }, days: function (c) { return +c.dataset.days; } }[st.sort]; var key = key0 || function (c) { return c.dataset.first; };
      cardsEl.slice().sort(function (a, b) { var x = key(a), y = key(b); return x < y ? -1 : x > y ? 1 : 0; }).forEach(function (c) { results.appendChild(c); });
      count.textContent = shown.length; count.nextSibling.textContent = shown.length === 1 ? ' trip' : ' trips';
      results.hidden = !shown.length; empty.hidden = !!shown.length;
      var q = new URLSearchParams(); Object.keys(st).forEach(function (k) { if (st[k] && !(k === 'sort' && st[k] === 'date')) q.set(k, st[k]); });
      try { history.replaceState(null, '', q.toString() ? '?' + q : location.pathname); } catch (e) { }
      paint();
    }
    qsa('.fchips').forEach(function (g) { g.addEventListener('click', function (e) { var b = e.target.closest('.fchip'); if (!b) return; st[g.dataset.f] = b.dataset.v; apply(); }); });
    mSel.addEventListener('change', function () { st.month = mSel.value; apply(); });
    sSel.addEventListener('change', function () { st.sort = sSel.value; apply(); });
    qs('#reset').addEventListener('click', function () { st = { region: '', days: '', level: '', month: '', sort: 'date' }; apply(); });
    apply();
  }

  /* ---------- helpers for forms ---------- */
  function setErr(id, msg) {
    var p = qs('.err[data-for="' + id + '"]'); if (!p) return;
    p.textContent = msg || '';
    var f = p.closest('.field'); if (f) f.classList.toggle('bad', !!msg);
    var el = d.getElementById(id); if (el) { if (msg) el.setAttribute('aria-invalid', 'true'); else el.removeAttribute('aria-invalid'); if (msg) el.setAttribute('aria-describedby', p.id || (p.id = 'e-' + id)); }
  }
  var emailRe = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  function phoneOk(v) { var s = v.replace(/[\s\-().]/g, ''); return /^\+?\d{7,15}$/.test(s) && /^\+/.test(s); }
  var money = function (n) { return '$' + Math.round(n).toLocaleString('en-US'); };

  /* ---------- booking ---------- */
  var bf = qs('#bform');
  if (bf && w.ORRIN) {
    var O = w.ORRIN, byslug = {}; O.tours.forEach(function (t) { byslug[t.slug] = t; });
    var S = { step: 1, tour: O.tours[0].slug, date: '', n: 2, room: 'twin' };
    var q = new URLSearchParams(location.search);
    if (byslug[q.get('tour')]) S.tour = q.get('tour');
    var tourSel = qs('#f-tour'), dateBox = qs('#f-date'), out = qs('#n-out'), plus = qs('#n-plus'), minus = qs('#n-minus');
    tourSel.value = S.tour;
    var T = function () { return byslug[S.tour]; };
    var dep = function () { var t = T(); for (var i = 0; i < t.deps.length; i++) if (t.deps[i].d === S.date) return t.deps[i]; return null; };
    var MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    function minus60(iso) { var p = iso.split('-'), t = new Date(Date.UTC(+p[0], +p[1] - 1, +p[2] - 60)); return t.getUTCDate() + ' ' + MON[t.getUTCMonth()] + ' ' + t.getUTCFullYear(); }

    function renderDates() {
      var t = T(); dateBox.innerHTML = '';
      t.deps.forEach(function (x) {
        var lab = d.createElement('label'); lab.className = 'radio' + (x.s === 0 ? ' off' : '');
        lab.innerHTML = '<input type="radio" name="date" value="' + x.d + '"' + (x.s === 0 ? ' disabled' : '') + '><span><b>' + x.label + '</b><small>' + (x.s === 0 ? 'Sold out' : x.s + (x.s === 1 ? ' place left' : ' places left')) + '</small></span>';
        dateBox.appendChild(lab);
      });
      var want = q.get('date');
      if (!S.date || !dep() || dep().s === 0) S.date = (want && t.deps.some(function (x) { return x.d === want && x.s > 0; })) ? want : '';
      var inp = qs('input[value="' + S.date + '"]', dateBox); if (inp) inp.checked = true;
    }
    function clampN() {
      var x = dep(), max = x ? Math.min(O.tours[0] && T().max, x.s) : T().max;
      if (S.n > max) S.n = Math.max(1, max); if (S.n < 1) S.n = 1;
      out.textContent = S.n; plus.disabled = S.n >= max; minus.disabled = S.n <= 1;
      qs('#n-hint').textContent = x ? (x.s + ' ' + (x.s === 1 ? 'place' : 'places') + ' left on this date. Groups are 4 to 8 people.') : 'Choose a date first.';
      qs('#single-hint').textContent = 'Single supplement: +' + money(T().single) + ' per person for the whole trip.';
    }
    function totals() {
      var t = T(), per = t.price, sup = S.room === 'single' ? t.single : 0;
      var total = (per + sup) * S.n; return { per: per, sup: sup, total: total, dep: total * O.deposit };
    }
    function renderSummary() {
      var t = T(), x = dep(), tt = totals();
      var h = '<p class="sum-t">' + t.title + '</p><p class="sum-d">' + t.days + ' days' + (x ? ' · ' + x.label : ' · date not chosen yet') + '</p>';
      h += '<div class="sline"><span>' + money(tt.per) + ' × ' + S.n + (S.n === 1 ? ' traveller' : ' travellers') + '</span><span>' + money(tt.per * S.n) + '</span></div>';
      if (S.room === 'single') h += '<div class="sline"><span>Own room, ' + money(tt.sup) + ' × ' + S.n + '</span><span>' + money(tt.sup * S.n) + '</span></div>';
      h += '<div class="sline total"><span>Total</span><span>' + money(tt.total) + '</span></div>';
      h += '<div class="sline"><span>Deposit (20%), after we confirm</span><span>' + money(tt.dep) + '</span></div>';
      if (x) h += '<div class="sline"><span>Balance due</span><span>' + minus60(x.d) + '</span></div>';
      qs('#sum-body').innerHTML = h;
    }
    function review(target) {
      var t = T(), x = dep(), tt = totals(), v = function (id) { return (qs('#' + id) || {}).value || ''; };
      var rows = [['Trip', t.title], ['Dates', x ? x.label : ''], ['Travellers', S.n], ['Room', S.room === 'single' ? 'Own room' : 'Twin share'], ['Total', money(tt.total) + ' (deposit ' + money(tt.dep) + ')'], ['Name', v('f-name')], ['Country', v('f-country')], ['Email', v('f-email')], ['Phone', v('f-phone')]];
      if (v('f-notes').trim()) rows.push(['Notes', v('f-notes')]);
      target.innerHTML = '';
      rows.forEach(function (r) { var div = d.createElement('div'), a = d.createElement('dt'), b = d.createElement('dd'); a.textContent = r[0]; b.textContent = r[1]; div.appendChild(a); div.appendChild(b); target.appendChild(div); });
    }
    function validate(step) {
      var ok = true, first = null;
      function bad(id, msg) { setErr(id, msg); if (!first) first = d.getElementById(id); ok = false; }
      if (step === 1) { setErr('f-date', ''); if (!dep() || dep().s === 0) bad('f-date', 'Choose a departure date to continue.'); }
      if (step === 2) { setErr('n-out', ''); var x = dep(); if (!x || S.n < 1 || S.n > x.s) bad('n-out', 'Choose between 1 and ' + (x ? x.s : 0) + ' travellers.'); }
      if (step === 3) {
        var name = qs('#f-name').value.trim(); setErr('f-name', ''); if (name.length < 2 || !/[A-Za-zÀ-ɏ]/.test(name)) bad('f-name', 'Enter the lead traveller’s full name.');
        setErr('f-country', ''); if (qs('#f-country').value.trim().length < 2) bad('f-country', 'Enter your country of residence.');
        setErr('f-email', ''); var em = qs('#f-email').value.trim(); if (!em) bad('f-email', 'Enter your email address.'); else if (!emailRe.test(em)) bad('f-email', 'This email address looks incomplete. Example: name@example.com');
        setErr('f-phone', ''); var ph = qs('#f-phone').value.trim(); if (!ph) bad('f-phone', 'Enter a phone number we can reach you on.'); else if (!phoneOk(ph)) bad('f-phone', 'Use digits with the country code, for example +44 7700 900123.');
        setErr('f-ins', ''); if (!qs('#f-ins').checked) bad('f-ins', 'Please confirm you will have travel insurance.');
        setErr('f-privacy', ''); if (!qs('#f-privacy').checked) bad('f-privacy', 'Please accept the privacy policy to send your request.');
      }
      if (!ok && first) first.focus({ preventScroll: false });
      return ok;
    }
    function show(step, quiet) {
      S.step = step;
      qsa('.step', bf).forEach(function (f) { f.hidden = +f.dataset.s !== step; });
      qsa('.steps li', bf).forEach(function (li) { var s = +li.dataset.s; li.classList.toggle('on', s === step); li.classList.toggle('ok', s < step); if (s === step) li.setAttribute('aria-current', 'step'); else li.removeAttribute('aria-current'); });
      qs('#b-back').hidden = step === 1;
      qs('#b-next').textContent = step === 4 ? 'Send request' : 'Continue';
      if (step === 4) review(qs('#review'));
      var fs = qs('.step[data-s="' + step + '"]', bf); fs.setAttribute('tabindex', '-1');
      if (quiet) return;
      var top = bf.getBoundingClientRect().top + w.scrollY - 110; w.scrollTo({ top: Math.max(0, top), behavior: reduce() ? 'auto' : 'smooth' });
      if (step > 1) fs.focus({ preventScroll: true });
    }
    tourSel.addEventListener('change', function () { S.tour = tourSel.value; S.date = ''; q.delete('date'); renderDates(); clampN(); renderSummary(); setErr('f-date', ''); });
    dateBox.addEventListener('change', function (e) { if (e.target.name === 'date') { S.date = e.target.value; setErr('f-date', ''); clampN(); renderSummary(); } });
    plus.addEventListener('click', function () { S.n++; clampN(); renderSummary(); });
    minus.addEventListener('click', function () { S.n--; clampN(); renderSummary(); });
    qsa('input[name="room"]', bf).forEach(function (r) { r.addEventListener('change', function () { S.room = r.value; renderSummary(); }); });
    qsa('input,textarea', bf).forEach(function (el) { el.addEventListener('input', function () { if (el.id) setErr(el.id, ''); }); });
    qs('#b-back').addEventListener('click', function () { show(S.step - 1); });
    qs('#b-next').addEventListener('click', function () {
      if (!validate(S.step)) return;
      if (S.step < 4) { show(S.step + 1); return; }
      var ref = 'OT-27-' + String(Math.floor(1000 + Math.random() * 9000));
      qs('#ref').textContent = ref; qs('#done-mail').textContent = qs('#f-email').value.trim();
      review(qs('#done-sum')); bf.hidden = true; qs('#summary').hidden = true;
      var dn = qs('#done'); dn.hidden = false; dn.focus(); w.scrollTo({ top: Math.max(0, dn.getBoundingClientRect().top + w.scrollY - 120), behavior: reduce() ? 'auto' : 'smooth' });
    });
    qs('#b-change').addEventListener('click', function () { qs('#done').hidden = true; bf.hidden = false; qs('#summary').hidden = false; show(3); });
    renderDates(); clampN(); renderSummary(); show(1, true);
    if (S.date) { /* came from a date button: skip straight to travellers? keep step 1 so the choice is visible */ }
  }

  /* ---------- contact form ---------- */
  var cf = qs('#cform');
  if (cf) {
    var sent = qs('#c-sent');
    cf.addEventListener('submit', function (e) {
      e.preventDefault(); var ok = true, first = null;
      function bad(id, m) { setErr(id, m); if (!first) first = d.getElementById(id); ok = false; }
      setErr('c-name', ''); setErr('c-email', ''); setErr('c-msg', '');
      if (qs('#c-name').value.trim().length < 2) bad('c-name', 'Enter your name.');
      var em = qs('#c-email').value.trim(); if (!em) bad('c-email', 'Enter your email address.'); else if (!emailRe.test(em)) bad('c-email', 'This email address looks incomplete. Example: name@example.com');
      if (qs('#c-msg').value.trim().length < 10) bad('c-msg', 'Write at least a sentence so we can help.');
      if (!ok) { first.focus(); return; }
      qsa('.field,button[type=submit]', cf).forEach(function (x) { x.hidden = true; }); sent.hidden = false;
    });
    qs('#c-again').addEventListener('click', function () { cf.reset(); qsa('.field,button[type=submit]', cf).forEach(function (x) { x.hidden = false; }); sent.hidden = true; qs('#c-name').focus(); });
    qsa('input,textarea', cf).forEach(function (el) { el.addEventListener('input', function () { setErr(el.id, ''); }); });
  }
})();
