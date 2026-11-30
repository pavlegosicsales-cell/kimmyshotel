/* Kimmiy Hotel. Motion engine ported from the Linden template's Motion.js,
   plus room slivers, stay tabs, distance ring, mobile menu and the booking wizard. */

// Paste the Apps Script URL here after running Skill 03
const ENDPOINT = '';

(function () {
  'use strict';
  const reduce = (() => { try { return window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } })();

  /* ---------------- Linden motion: scroll-driven CSS variables ---------------- */
  const clamp = v => v < 0 ? 0 : v > 1 ? 1 : v;
  const ease = t => 1 - Math.pow(1 - t, 2);
  // --q goes 0 -> 1 while the element travels from the bottom of the screen to 35% of the way up.
  function progress(el, top, h, vh, rem, delay) {
    if (!el.getAttribute('data-ld')) el.setAttribute('data-ld', top < vh * .85 ? 'in' : 'live');
    if (el.getAttribute('data-ld') === 'in') return 1;
    const span = Math.max(1, Math.min(.35 * (vh + h), vh - top + rem));
    const lin = clamp((vh - top) / span);
    return ease(clamp((lin - delay) / (1 - delay)));
  }
  function setQ(el, q, dist) { el.style.setProperty('--q', q.toFixed(4)); el.__ldTy = (1 - q) * dist; }
  const SEL = '.ld-reveal,.ld-stagger,.ld-drop,.ld-ink,.ld-wipe,.ld-clip,.ld-gapl,.ld-gapr,.ld-par,.ld-drift,.ld-drift-2,.ld-drift-3,.ld-arch,.ld-archimg,.ld-dissolve,.ld-nav';
  let nodes = [];
  function tick() {
    const vh = window.innerHeight || 800;
    const y = window.scrollY || 0;
    const rem = Math.max(0, (document.documentElement.scrollHeight || 0) - (y + vh));
    nodes.forEach(el => {
      const c = el.classList;
      if (c.contains('ld-nav')) { el.setAttribute('data-ld-s', y > 60 ? '1' : '0'); const max = document.documentElement.scrollHeight - vh; el.style.setProperty('--sp', max > 0 ? Math.min(1, y / max).toFixed(4) : '0'); return; }
      if (c.contains('ld-arch') || c.contains('ld-archimg') || c.contains('ld-dissolve')) {
        // hero pin: 0 at the top of the page, 1 after scrolling 85% of a screen
        el.style.setProperty('--x', ease(clamp(y / (vh * .85))).toFixed(4)); return;
      }
      if (c.contains('ld-par') || c.contains('ld-drift') || c.contains('ld-drift-2') || c.contains('ld-drift-3')) {
        const box = c.contains('ld-par') ? (el.parentElement || el) : el;
        const r = box.getBoundingClientRect(); if (r.height < 1) return;
        el.style.setProperty('--p', clamp((vh - r.top) / (vh + r.height)).toFixed(4)); return;
      }
      if (c.contains('ld-stagger') || c.contains('ld-drop')) {
        const kids = Array.prototype.slice.call(el.children); const tops = [];
        kids.forEach((k, i) => {
          const r = k.getBoundingClientRect(); tops[i] = r.top - (k.__ldTy || 0); if (r.height < 1) return;
          let col = 0; for (let j = 0; j < i; j++) if (Math.abs(tops[j] - tops[i]) < 12) col++;
          setQ(k, progress(k, tops[i], r.height, vh, rem, Math.min(col, 4) * .08), c.contains('ld-drop') ? 160 : 80);
        });
        return;
      }
      const r = el.getBoundingClientRect(); if (r.height < 1) return;
      const top = r.top - (el.__ldTy || 0);
      setQ(el, progress(el, top, r.height, vh, rem, 0), c.contains('ld-reveal') ? 64 : 0);
    });
  }
  function startMotion() {
    nodes = Array.prototype.slice.call(document.querySelectorAll(SEL));
    if (reduce) { const n = document.querySelector('.ld-nav'); const f = () => { if (!n) return; n.setAttribute('data-ld-s', window.scrollY > 60 ? '1' : '0'); const m = document.documentElement.scrollHeight - innerHeight; n.style.setProperty('--sp', m > 0 ? Math.min(1, scrollY / m).toFixed(4) : '0'); }; window.addEventListener('scroll', f, { passive: true }); f(); return; }
    let raf = 0;
    const on = () => { if (raf) return; raf = requestAnimationFrame(() => { raf = 0; tick(); }); };
    window.addEventListener('scroll', on, { passive: true });
    window.addEventListener('resize', on);
    setInterval(tick, 200);
    tick();
  }

  /* ---------------- Mobile menu ---------------- */
  function initMenu() {
    const nav = document.getElementById('nav'), btn = document.getElementById('menuBtn');
    if (!nav || !btn) return;
    const set = open => { nav.classList.toggle('open', open); btn.setAttribute('aria-expanded', open ? 'true' : 'false'); btn.setAttribute('aria-label', open ? 'Close menu' : 'Open menu'); };
    btn.addEventListener('click', () => set(!nav.classList.contains('open')));
    nav.querySelectorAll('.drawer a').forEach(a => a.addEventListener('click', () => set(false)));
    document.addEventListener('keydown', e => { if (e.key === 'Escape') set(false); });
    window.addEventListener('resize', () => { if (window.innerWidth > 1199) set(false); });
  }

  /* ---------------- In-page anchors (JS, never CSS scroll-behavior) ---------------- */
  function initAnchors() {
    document.addEventListener('click', e => {
      const a = e.target.closest('a[href*="#"]'); if (!a) return;
      const url = new URL(a.href, location.href);
      if (url.pathname !== location.pathname || !url.hash) return;
      const t = document.querySelector(url.hash); if (!t) return;
      e.preventDefault();
      const y = t.getBoundingClientRect().top + window.scrollY - (window.innerWidth < 810 ? 68 : 84) + 1;
      window.scrollTo({ top: y, behavior: reduce ? 'auto' : 'smooth' });
      history.replaceState(null, '', url.hash);
    });
  }

  /* ---------------- Room slivers (template RoomSlivers component) ---------------- */
  function initSlivers() {
    const wrap = document.getElementById('slivers'); if (!wrap) return;
    const items = Array.prototype.slice.call(wrap.children);
    const total = String(items.length).padStart(2, '0');
    items.forEach((s, i) => {
      const d = s.dataset;
      s.innerHTML =
        `<div class="sl-img" style="background-image:url('${d.img}')" aria-hidden="true"></div>` +
        `<div class="sl-grad" aria-hidden="true"></div>` +
        `<div class="sl-vt" aria-hidden="true">${d.title}</div>` +
        `<div class="sl-open"><div class="sl-top mono"><span>${d.kind}</span><span>${String(i + 1).padStart(2, '0')} / ${total}</span></div>` +
        `<div class="sl-bot"><div><div class="sl-title">${d.title}</div><div class="sl-det mono">${d.details}</div></div>` +
        `<div class="sl-right"><span class="sl-rate mono">${d.rate}</span><a class="sl-link" href="${d.slug ? d.slug + '.html' : 'rooms.html'}">View room →</a></div></div></div>`;
      s.setAttribute('aria-label', d.title);
    });
    let active = 0, hover = false;
    const show = i => { active = i; items.forEach((s, k) => s.classList.toggle('on', k === i)); };
    items.forEach((s, i) => { s.addEventListener('mouseenter', () => show(i)); s.addEventListener('click', () => show(i)); });
    wrap.addEventListener('mouseenter', () => hover = true);
    wrap.addEventListener('mouseleave', () => hover = false);
    show(0);
    if (!reduce) setInterval(() => { if (!hover && !document.hidden) show((active + 1) % items.length); }, 5000);
  }

  /* ---------------- Ways to stay tabs ---------------- */
  const STAYS = [
    { title: 'Stopover', italic: 'one night between flights', s1: 'Check-in around the clock  ·  check-out 12:00', s2: 'Airport transfer · €15 each way', btn: 'Plan a stopover', img: 'images/stay-1.jpg', alt: 'Attic room with a double bed and skylight', img2: 'images/stay-1s.jpg', alt2: 'Coffee and tea tray set out in the room' },
    { title: 'Business', italic: 'a desk, fast Wi-Fi and quiet', s1: 'Deluxe rooms with a work desk  ·  fiber Wi-Fi', s2: 'Invoices on request · free parking', btn: 'Book for work', img: 'images/stay-2.jpg', alt: 'Twin room with a long work desk and office chair', img2: 'images/stay-2s.jpg', alt2: 'Desk lamp, wireless charger and water on the work desk' },
    { title: 'Family', italic: 'room for four, breakfast for all', s1: 'Deluxe family suite  ·  two double beds', s2: 'Children of all ages welcome', btn: 'Ask about the suite', img: 'images/stay-3.jpg', alt: 'Deluxe room with towel swans on a large bed', img2: 'images/stay-3s.jpg', alt2: 'Pastries and fruit on the breakfast buffet' }
  ];
  function initTabs() {
    const tabs = document.querySelectorAll('.tab'); const card = document.querySelector('.card');
    if (!tabs.length || !card) return;
    const f = k => card.querySelector(`[data-f="${k}"]`);
    let cur = 0, timer = 0;
    tabs.forEach(t => t.addEventListener('click', () => {
      const i = +t.dataset.tab; if (i === cur) return; cur = i;
      tabs.forEach(b => { const on = b === t; b.classList.toggle('is-on', on); b.setAttribute('aria-selected', on ? 'true' : 'false'); });
      const d = STAYS[i];
      [d.img, d.img2].forEach(src => { const im = new Image(); im.src = src; });
      card.classList.add('swapping'); clearTimeout(timer);
      timer = setTimeout(() => {
        f('title').textContent = d.title; f('italic').textContent = d.italic;
        f('s1').textContent = d.s1; f('s2').textContent = d.s2;
        f('btn').firstChild.textContent = d.btn;
        f('img').src = d.img; f('img').alt = d.alt; f('img2').src = d.img2; f('img2').alt = d.alt2;
        requestAnimationFrame(() => card.classList.remove('swapping'));
      }, reduce ? 0 : 320);
    }));
  }

  /* ---------------- Distance ring (draws when it scrolls into view) ---------------- */
  function initRing() {
    const el = document.getElementById('ring'); if (!el || reduce) return;
    if (el.getBoundingClientRect().top < window.innerHeight * .9) return; // already on screen: stay drawn
    el.classList.add('undrawn');
    const check = () => { if (el.getBoundingClientRect().top < window.innerHeight * .8) { el.classList.remove('undrawn'); window.removeEventListener('scroll', check); clearInterval(t); } };
    const t = setInterval(check, 200);
    window.addEventListener('scroll', check, { passive: true });
  }

  /* ---------------- Booking wizard (contact page) ---------------- */
  function initWizard() {
    const form = document.getElementById('wizard'); if (!form) return;
    const steps = Array.prototype.slice.call(form.querySelectorAll('.step'));
    const bar = form.querySelector('.wiz-bar'); const count = form.querySelector('[data-count]');
    const back = form.querySelector('[data-back]'); const next = form.querySelector('[data-next]'); const submit = form.querySelector('[data-submit]');
    const err = form.querySelector('.err'); const done = document.getElementById('done'); const nav = form.querySelector('.wiz-nav');
    const data = {};
    form.querySelectorAll('.choices').forEach(g => { const s = g.querySelector('.choice.sel'); if (s) data[g.dataset.name] = s.dataset.value; });
    let i = 0;
    function render(dir) {
      steps.forEach((s, k) => { s.classList.toggle('on', k === i); s.classList.toggle('back', k === i && dir < 0); });
      bar.style.setProperty('--p', ((i + 1) / steps.length).toFixed(3));
      count.textContent = `Step ${i + 1} of ${steps.length}`;
      back.hidden = i === 0;
      const last = i === steps.length - 1;
      submit.hidden = !last;
      const isChoice = !!steps[i].querySelector('.choices');
      next.hidden = last || (isChoice && !steps[i].querySelector('.choice.sel'));
      err.textContent = '';
    }
    function go(d) { i = Math.max(0, Math.min(steps.length - 1, i + d)); render(d); const top = form.getBoundingClientRect().top + window.scrollY - 120; if (window.scrollY > top) window.scrollTo({ top, behavior: reduce ? 'auto' : 'smooth' }); }
    form.querySelectorAll('.choices').forEach(group => {
      group.addEventListener('click', e => {
        const c = e.target.closest('.choice'); if (!c) return;
        group.querySelectorAll('.choice').forEach(b => { b.classList.toggle('sel', b === c); b.setAttribute('aria-pressed', b === c ? 'true' : 'false'); });
        data[group.dataset.name] = c.dataset.value;
        setTimeout(() => go(1), reduce ? 0 : 260); // single choice auto-advances
      });
    });
    form.querySelectorAll('.counter').forEach(ct => {
      const out = ct.querySelector('output'); const min = +ct.dataset.min, max = +ct.dataset.max;
      ct.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; const v = Math.max(min, Math.min(max, +out.value + (+b.dataset.step))); out.value = v; out.textContent = v; });
    });
    back.addEventListener('click', () => go(-1));
    next.addEventListener('click', () => {
      const s = steps[i];
      const bad = Array.prototype.slice.call(s.querySelectorAll('input[required]')).find(f => !f.value);
      if (bad) { err.textContent = 'Please fill in the highlighted field.'; bad.focus(); return; }
      const ci = s.querySelector('[name=checkin]'), co = s.querySelector('[name=checkout]');
      if (ci && co && ci.value && co.value && co.value <= ci.value) { err.textContent = 'Check-out has to be after check-in.'; co.focus(); return; }
      go(1);
    });
    const today = new Date().toISOString().slice(0, 10);
    form.querySelectorAll('input[type=date]').forEach(d => d.min = today);
    form.addEventListener('submit', async e => {
      e.preventDefault();
      const s = steps[i];
      const bad = Array.prototype.slice.call(s.querySelectorAll('input[required]')).find(f => !f.value || (f.type === 'email' && !/^\S+@\S+\.\S+$/.test(f.value)));
      if (bad) { err.textContent = bad.type === 'email' ? 'Please check your email address.' : 'Please fill in the highlighted field.'; bad.focus(); return; }
      const fd = new FormData(form);
      Object.keys(data).forEach(k => fd.set(k, data[k]));
      form.querySelectorAll('.counter').forEach(ct => fd.set(ct.dataset.name, ct.querySelector('output').value));
      fd.set('page', location.pathname);
      submit.disabled = true; submit.firstChild.textContent = 'Sending';
      try {
        if (ENDPOINT) { await fetch(ENDPOINT, { method: 'POST', body: fd, mode: 'no-cors' }); }
        else {
          const lines = []; fd.forEach((v, k) => { if (v) lines.push(`${k}: ${v}`); });
          window.location.href = 'mailto:kimmiy.hotel@gmail.com?subject=' + encodeURIComponent('Booking enquiry') + '&body=' + encodeURIComponent(lines.join('\n'));
        }
        steps.forEach(st => st.classList.remove('on')); nav.hidden = true; form.querySelector('.wiz-progress').hidden = true; done.classList.add('on');
      } catch (x) {
        err.textContent = 'Something went wrong. Please call or WhatsApp us on +381 69 865 6666.';
        submit.disabled = false; submit.firstChild.textContent = 'Send request';
      }
    });
    render(1);
  }

  /* ---------------- FAQ accordion (template FAQ Item, one open at a time) ---------------- */
  function initFaq() {
    document.querySelectorAll('.faq-list').forEach(list => {
      list.addEventListener('click', e => {
        const row = e.target.closest('.faq-row'); if (!row) return;
        const item = row.parentElement; const open = !item.classList.contains('open');
        list.querySelectorAll('.faq-item.open').forEach(o => { if (o !== item) { o.classList.remove('open'); o.querySelector('.faq-row').setAttribute('aria-expanded', 'false'); } });
        item.classList.toggle('open', open); row.setAttribute('aria-expanded', open ? 'true' : 'false');
      });
    });
  }

  /* ---------------- Preselect a room in the wizard from ?room=slug ---------------- */
  /* ---------------- Lift ride (Mezzanine Lift.js, vanilla port) ----------------
     Scrolling through the pinned section rides from level to level. The shown value eases toward the
     scroll goal (exp, 120ms) and snaps to the nearest level once scrolling has been idle for 170ms. */
  function initLift() {
    const sec = document.querySelector('.lift'); if (!sec) return;
    const pin = sec.querySelector('.lf-pin'); const n = +sec.dataset.n || 1;
    const infos = sec.querySelectorAll('.lf-info'), slots = sec.querySelectorAll('.lf-slot'), photos = sec.querySelectorAll('.lf-photo');
    const st = { shown: 0, goal: 0, raf: 0, last: 0, moved: 0, on: -1 };
    const topGap = () => parseFloat(getComputedStyle(sec).getPropertyValue('--lf-top')) || 84;
    const measure = () => {
      const box = sec.getBoundingClientRect(); const travel = box.height - pin.offsetHeight;
      st.goal = travel > 4 ? Math.max(0, Math.min(1, (topGap() - box.top) / travel)) * (n - 1) : 0;
    };
    const paint = () => {
      sec.style.setProperty('--lf-p', st.shown.toFixed(4));
      const on = Math.round(st.shown);
      photos.forEach((p, k) => p.classList.toggle('near', Math.abs(k - st.shown) < 1.02));
      if (on !== st.on) { st.on = on; infos.forEach((el, k) => el.classList.toggle('on', k === on)); slots.forEach((el, k) => { el.classList.toggle('on', k === on); el.setAttribute('aria-current', k === on ? 'true' : 'false'); }); }
    };
    const tick = now => {
      const dt = Math.min(64, now - (st.last || now)); st.last = now;
      const idle = now - st.moved > 170; const goal = idle ? Math.round(st.goal) : st.goal;
      st.shown = reduce ? goal : st.shown + (goal - st.shown) * (1 - Math.exp(-dt / 120));
      if (Math.abs(goal - st.shown) < 6e-4) st.shown = goal;
      paint();
      st.raf = st.shown !== goal || !idle ? requestAnimationFrame(tick) : 0;
      if (!st.raf) st.last = 0;
    };
    const onScroll = () => { measure(); st.moved = performance.now(); if (!st.raf) st.raf = requestAnimationFrame(tick); };
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    slots.forEach((b, k) => b.addEventListener('click', () => {
      const box = sec.getBoundingClientRect(); const travel = box.height - pin.offsetHeight;
      const y = window.scrollY + box.top - topGap() + (n > 1 ? k / (n - 1) * travel : 0);
      window.scrollTo({ top: Math.round(y) + 1, behavior: reduce ? 'auto' : 'smooth' });
    }));
    measure(); st.shown = Math.round(st.goal); paint();
  }

  /* ---------------- Chapters (Noire about timeline) ---------------- */
  function initChapters() {
    const sec = document.querySelector('.chapters'); if (!sec) return;
    const n = +sec.dataset.n || 1; const desk = sec.querySelector('.ch-desk'); const sticky = sec.querySelector('.ch-sticky');
    const gos = sec.querySelectorAll('.ch-go'), bigs = sec.querySelectorAll('.ch-mask .ch-big'), copies = sec.querySelectorAll('.ch-copy'), imgs = sec.querySelectorAll('.ch-img');
    const mob = sec.querySelector('.ch-mob'), lineFill = sec.querySelector('.ch-line-fill'), ms = sec.querySelectorAll('.ch-ms');
    let cur = -1, raf = 0;
    const update = () => {
      raf = 0; const vh = window.innerHeight;
      if (desk.offsetParent !== null) {
        const r = desk.getBoundingClientRect(); const total = Math.max(1, desk.offsetHeight - sticky.offsetHeight);
        const prog = Math.max(0, Math.min(1, -r.top / total)) * n;
        const k = Math.min(n - 1, Math.floor(prog)); const frac = prog >= n ? 1 : prog - k;
        gos.forEach((g, i) => g.style.setProperty('--f', i < k ? 1 : i === k ? frac.toFixed(4) : 0));
        if (k !== cur) {
          cur = k;
          gos.forEach((g, i) => { g.classList.toggle('on', i === k); g.setAttribute('aria-current', i === k ? 'true' : 'false'); });
          bigs.forEach((b, i) => { b.classList.toggle('on', i === k); b.classList.toggle('past', i < k); });
          copies.forEach((c, i) => c.classList.toggle('on', i === k));
          imgs.forEach((im, i) => im.classList.toggle('on', i === k));
        }
      } else if (mob) {
        const r = mob.getBoundingClientRect(); const mark = vh * 0.6;
        lineFill.style.setProperty('--lf', Math.max(0, Math.min(1, (mark - r.top) / r.height)).toFixed(4));
        ms.forEach(m => m.classList.toggle('on', m.getBoundingClientRect().top + 28 < mark));
      }
    };
    const on = () => { if (!raf) raf = requestAnimationFrame(update); };
    window.addEventListener('scroll', on, { passive: true }); window.addEventListener('resize', on);
    gos.forEach((g, i) => g.addEventListener('click', () => {
      const r = desk.getBoundingClientRect(); const total = desk.offsetHeight - sticky.offsetHeight;
      window.scrollTo({ top: Math.round(window.scrollY + r.top + (i + 0.02) / n * total), behavior: reduce ? 'auto' : 'smooth' });
    }));
    update();
  }

  /* ---------------- Rooms filter tabs (Noire layout) ---------------- */
  function initRoomFilter() {
    const tabs = document.querySelectorAll('.nx-tab'); const grid = document.getElementById('roomGrid');
    if (!tabs.length || !grid) return;
    tabs.forEach(t => t.addEventListener('click', () => {
      const f = t.dataset.filter;
      tabs.forEach(b => { const on = b === t; b.classList.toggle('is-on', on); b.setAttribute('aria-selected', on ? 'true' : 'false'); });
      grid.querySelectorAll('.nx-card').forEach(c => {
        const show = f === 'all' || c.dataset.cat === f;
        c.classList.toggle('is-hidden', !show);
        if (show) { c.style.setProperty('--q', '1'); c.animate([{ opacity: 0, translate: '0 24px' }, { opacity: 1, translate: '0 0' }], { duration: reduce ? 0 : 600, easing: 'cubic-bezier(.22,1,.36,1)' }); }
      });
    }));
  }

  function preselectRoom() {
    const qs = new URLSearchParams(location.search);
    const set = (id, v) => { const el = document.getElementById(id); if (el && v) el.value = v; };
    set('checkin', qs.get('in')); set('checkout', qs.get('out'));
    const g = qs.get('guests'); const out = document.querySelector('.counter[data-name="guests"] output');
    if (out && g) { out.value = g; out.textContent = g; }
    const slug = qs.get('room'); if (!slug) return;
    const name = slug.split('-').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');
    const btn = Array.prototype.slice.call(document.querySelectorAll('[data-name="room"] .choice')).find(c => c.dataset.value === name);
    if (btn) { btn.classList.add('sel'); btn.setAttribute('aria-pressed', 'true'); btn.dataset.pre = '1'; }
  }

  document.addEventListener('DOMContentLoaded', () => {
    preselectRoom(); initRoomFilter(); initLift(); initChapters(); initSlivers(); initMenu(); initAnchors(); initTabs(); initRing(); initFaq(); initWizard(); startMotion();
  });
})();
