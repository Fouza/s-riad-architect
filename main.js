/* =========================================================
   S.Riad Architect — interactions
   No dependencies. Motion language:
   · slidePill  — stretchy sliding highlight (lead edge fast, trail edge late)
   · blur-up    — staggered blur + rise reveals
   · view swap  — filtered content leaves blurred, re-enters staggered
   ========================================================= */
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const mq = q => !!(window.matchMedia && matchMedia(q).matches);
  const reduce = mq('(prefers-reduced-motion: reduce)');
  // Touch devices & in-app browsers: scroll runs off the main thread, so
  // JS-driven scroll effects (parallax, scaling, glow) lag and jitter → skip them.
  const lite = mq('(hover: none)') || mq('(pointer: coarse)');
  const canAnimate = typeof Element !== 'undefined' && 'animate' in Element.prototype;
  if (lite) document.documentElement.classList.add('is-lite');
  const power3Out = t => 1 - Math.pow(1 - t, 3);

  /* ---------- split headings into words ---------- */
  $$('[data-split]').forEach(el => {
    let i = 0;
    const walk = node => {
      [...node.childNodes].forEach(n => {
        if (n.nodeType === 3) {
          const frag = document.createDocumentFragment();
          n.textContent.split(/(\s+)/).forEach(part => {
            if (!part) return;
            if (/^\s+$/.test(part)) { frag.append(' '); return; }
            const w = document.createElement('span'); w.className = 'w';
            const s = document.createElement('span'); s.textContent = part; s.style.setProperty('--i', i++);
            w.append(s); frag.append(w);
          });
          n.replaceWith(frag);
        } else if (n.nodeType === 1) walk(n);
      });
    };
    walk(el);
  });

  /* ---------- scroll-scrubbed statement ---------- */
  const statement = $('[data-scrub]');
  let scrubWords = [];
  if (statement) {
    const words = statement.textContent.trim().split(/\s+/);
    statement.innerHTML = words.map(w => `<span class="sw">${w}</span>`).join(' ');
    scrubWords = $$('.sw', statement);
  }

  /* ---------- reveal on view ---------- */
  const io = 'IntersectionObserver' in window ? new IntersectionObserver(entries => {
    entries.forEach(e => {
      if (!e.isIntersecting) return;
      e.target.classList.add('is-in');
      io.unobserve(e.target);
      $$('[data-count]', e.target).forEach(countUp);
      if (e.target.matches('[data-count]')) countUp(e.target);
    });
  }, { threshold: 0.15, rootMargin: '0px 0px -6% 0px' }) : {
    observe(el) { el.classList.add('is-in'); $$('[data-count]', el).forEach(countUp); if (el.matches('[data-count]')) countUp(el); },
    unobserve() {}
  };

  function countUp(el) {
    if (el.dataset.done) return; el.dataset.done = 1;
    const end = +el.dataset.count, suf = el.dataset.suffix || '', dur = 1800, t0 = performance.now();
    const tick = now => {
      const p = clamp((now - t0) / dur, 0, 1);
      el.textContent = Math.round(end * power3Out(p)) + suf;
      if (p < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }

  /* ---------- preloader ---------- */
  const loader = $('.loader');
  const bar = $('.loader__bar span');
  const imgs = $$('img').filter(i => !i.loading || i.loading !== 'lazy');
  let loaded = 0;
  const bump = () => { loaded++; bar.style.transform = `scaleX(${loaded / imgs.length})`; };
  const ready = Promise.all(imgs.map(i => i.complete ? (bump(), 1) : new Promise(r => { i.addEventListener('load', () => { bump(); r(); }, { once: true }); i.addEventListener('error', r, { once: true }); })));
  const minTime = new Promise(r => setTimeout(r, reduce ? 0 : 1900));
  const failSafe = new Promise(r => setTimeout(r, 5000));

  Promise.race([Promise.all([ready, minTime]), failSafe]).then(() => {
    bar.style.transform = 'scaleX(1)';
    setTimeout(() => {
      loader.classList.add('is-done');
      document.body.classList.remove('is-loading');
      document.body.classList.add('is-ready');
      $$('[data-reveal], [data-split], .step').forEach(el => io.observe(el));
      setTimeout(() => loader.remove(), 1400);
      requestAnimationFrame(() => { pills.forEach(p => p.sync(true)); });
    }, 250);
  });

  /* =========================================================
     slidePill — port of the reel's motion.ts idea.
     The pill is a full-size layer clipped with inset(); each edge
     tweens on its own: the edge in the direction of travel (lead)
     moves fast, the other (trail) follows later → elastic stretch.
     ========================================================= */
  class SlidePill {
    constructor(group) {
      this.group = group;
      this.pill = $('.pill', group);
      this.items = $$(':scope > a, :scope > button', group);
      this.st = { l: 4, t: 4, r: 9999, b: 4 };
      this.anims = {};
      this.active = this.items.find(i => i.classList.contains('is-active')) || null;
      this.raf = null;
      this.loop = this.loop.bind(this);
      this.paint();
    }
    edgesOf(target) {
      const W = this.group.offsetWidth, H = this.group.offsetHeight;
      if (!target) { // collapsed into the first item's left edge
        const f = this.items[0];
        return { l: f.offsetLeft + 12, t: f.offsetTop + 6, r: W - f.offsetLeft - 12, b: H - (f.offsetTop + f.offsetHeight) + 6 };
      }
      return { l: target.offsetLeft, t: target.offsetTop, r: W - (target.offsetLeft + target.offsetWidth), b: H - (target.offsetTop + target.offsetHeight) };
    }
    paint() {
      const { l, t, r, b } = this.st;
      this.pill.style.clipPath = `inset(${t}px ${r}px ${b}px ${l}px round 999px)`;
    }
    moveTo(target, instant = false) {
      const to = this.edgesOf(target);
      if (instant || reduce) { this.anims = {}; Object.assign(this.st, to); this.paint(); return; }
      const fwd = to.l > this.st.l;                       // travelling right?
      const [lead, trail] = fwd ? ['r', 'l'] : ['l', 'r'];
      const now = performance.now();
      const add = (k, dur, delay) => { this.anims[k] = { from: this.st[k], to: to[k], t0: now + delay * 1000, dur: dur * 1000 }; };
      add(lead, 0.36, 0);
      add(trail, 0.58, 0.07);
      add('t', 0.4, 0); add('b', 0.4, 0);
      if (!this.raf) this.raf = requestAnimationFrame(this.loop);
    }
    loop(now) {
      let live = false;
      for (const k in this.anims) {
        const a = this.anims[k];
        const p = clamp((now - a.t0) / a.dur, 0, 1);
        this.st[k] = a.from + (a.to - a.from) * power3Out(p);
        if (p < 1) live = true; else delete this.anims[k];
      }
      this.paint();
      this.raf = live ? requestAnimationFrame(this.loop) : null;
    }
    setActive(el) {
      if (el === this.active) return;
      this.items.forEach(i => { i.classList.toggle('is-active', i === el); if (i.hasAttribute('role')) i.setAttribute('aria-selected', i === el); });
      this.active = el;
      if (!this.group.hasAttribute('data-hover')) this.moveTo(el);
    }
    sync(instant) { this.moveTo(this.group.hasAttribute('data-hover') ? $('.is-hover', this.group) : this.active, instant); }
    bindHover() {
      this.items.forEach(i => i.addEventListener('mouseenter', () => {
        this.items.forEach(x => x.classList.toggle('is-hover', x === i));
        this.group.setAttribute('data-hover', '');
        this.moveTo(i);
      }));
      this.group.addEventListener('mouseleave', () => {
        this.items.forEach(x => x.classList.remove('is-hover'));
        this.group.removeAttribute('data-hover');
        this.moveTo(this.active);
      });
    }
  }
  const pills = $$('[data-pill-group]').map(g => new SlidePill(g));
  const navPill = pills.find(p => p.group.classList.contains('nav__links'));
  const filterPill = pills.find(p => p.group.classList.contains('filters'));
  pills.forEach(p => p.bindHover());
  addEventListener('resize', () => pills.forEach(p => p.sync(true)));
  document.fonts && document.fonts.ready.then(() => pills.forEach(p => p.sync(true)));

  /* ---------- project filter: view swap ---------- */
  const projs = $$('.proj');
  let filtering = false;
  filterPill && filterPill.items.forEach(btn => btn.addEventListener('click', () => {
    if (filtering || btn === filterPill.active) return;
    filtering = true;
    filterPill.setActive(btn);
    const f = btn.dataset.filter;
    const visible = projs.filter(p => !p.classList.contains('is-hidden'));
    visible.forEach(p => { p.classList.remove('is-entering'); p.classList.add('is-leaving'); });
    setTimeout(() => {
      let k = 0;
      projs.forEach(p => {
        p.classList.remove('is-leaving');
        const show = f === 'all' || p.dataset.cat === f;
        p.classList.toggle('is-hidden', !show);
        if (show) {
          p.style.setProperty('--k', k++);
          p.classList.remove('is-entering'); void p.offsetWidth; p.classList.add('is-entering');
          p.addEventListener('animationend', () => p.classList.remove('is-entering'), { once: true });
        }
      });
      const list = $('.projects__list');
      const top = list.getBoundingClientRect().top;
      if (top < 0) scrollTo({ top: scrollY + top - 180, behavior: reduce ? 'auto' : 'smooth' });
      filtering = false;
    }, reduce ? 0 : 380);
  }));

  /* ---------- FAQ smooth accordion ---------- */
  $$('.qa').forEach(d => {
    const s = $('summary', d), body = $('.qa__a', d);
    s.addEventListener('click', e => {
      e.preventDefault();
      if (reduce || !canAnimate) { d.open = !d.open; return; }
      if (d.open) {
        const a = body.animate([{ height: body.offsetHeight + 'px', opacity: 1 }, { height: '0px', opacity: 0 }], { duration: 420, easing: 'cubic-bezier(.65,0,.35,1)' });
        a.onfinish = () => (d.open = false);
      } else {
        $$('.qa[open]').forEach(o => o !== d && $('summary', o).click());
        d.open = true;
        const h = body.scrollHeight;
        body.animate([{ height: '0px', opacity: 0, filter: 'blur(6px)' }, { height: h + 'px', opacity: 1, filter: 'blur(0)' }], { duration: 560, easing: 'cubic-bezier(.22,1,.36,1)' });
      }
    });
  });

  /* ---------- mobile menu ---------- */
  const burger = $('.nav__burger'), menu = $('.mobile-menu');
  const setMenu = open => {
    burger.setAttribute('aria-expanded', open); menu.classList.toggle('is-open', open);
    menu.setAttribute('aria-hidden', !open); document.body.style.overflow = open ? 'hidden' : '';
  };
  burger.addEventListener('click', () => setMenu(burger.getAttribute('aria-expanded') !== 'true'));
  $$('a', menu).forEach(a => a.addEventListener('click', () => setMenu(false)));

  /* ---------- form (front-end only) ---------- */
  const form = $('.form');
  form.addEventListener('submit', e => {
    e.preventDefault();
    if (!form.name.value.trim() || !/^\S+@\S+\.\S+$/.test(form.email.value)) {
      [form.name, form.email].forEach(i => { if ((!i.value.trim() || (i.type === 'email' && !/^\S+@\S+\.\S+$/.test(i.value))) && canAnimate) i.animate([{ transform: 'translateX(0)' }, { transform: 'translateX(-6px)' }, { transform: 'translateX(6px)' }, { transform: 'translateX(0)' }], { duration: 300 }); i.focus(); });
      return;
    }
    // TODO: connect to a backend / form service (e.g. Formspree) to actually send.
    const ok = $('.form__ok', form); ok.hidden = false;
    if (canAnimate) ok.animate([{ opacity: 0, filter: 'blur(8px)' }, { opacity: 1, filter: 'blur(0)' }], { duration: 600, easing: 'ease-out' });
    form.reset();
  });

  $('[data-year]').textContent = new Date().getFullYear();

  /* ---------- gallery: duplicate for seamless loop ---------- */
  const track = $('[data-drift]');
  const qTrack = $('.marquee__track');
  if (qTrack) qTrack.append(...[...qTrack.children].map(n => { const c = n.cloneNode(true); c.setAttribute('aria-hidden', 'true'); return c; }));
  if (track) track.append(...[...track.children].map(n => { const c = n.cloneNode(true); c.setAttribute('aria-hidden', 'true'); return c; }));

  /* ---------- scroll + pointer loop ---------- */
  const nav = $('.nav');
  const sections = $$('[data-section]', nav).map(a => ({ a, el: document.getElementById(a.dataset.section) }));
  const parallax = $$('[data-parallax]');
  const glow = $('.glow');
  const giant = $('.footer__giant img');
  let mx = innerWidth / 2, my = innerHeight / 2, gx = mx, gy = my;
  let lastY = scrollY, drift = 0, lastT = performance.now(), prevY = scrollY, dirAcc = 0, navHidden = false, scrolled = null;
  addEventListener('pointermove', e => { mx = e.clientX; my = e.clientY; }, { passive: true });

  function frame(now) {
    const dt = Math.min(64, now - lastT); lastT = now;
    const y = scrollY, vh = innerHeight;

    // nav state — only write to the DOM when something actually changes.
    // Direction is accumulated so tiny jitters (mobile toolbar resizing) don't flip it.
    const isScrolled = y > 30;
    if (isScrolled !== scrolled) { scrolled = isScrolled; nav.classList.toggle('is-scrolled', isScrolled); }
    const dy = y - lastY; lastY = y;
    dirAcc = (dy > 0) === (dirAcc > 0) ? dirAcc + dy : dy;
    let hide = navHidden;
    if (menu.classList.contains('is-open') || y < 400) hide = false;
    else if (dirAcc > 40) hide = true;
    else if (dirAcc < -40) hide = false;
    if (hide !== navHidden) { navHidden = hide; nav.classList.toggle('is-hidden', hide); }

    // scroll-spy → pill
    if (navPill) {
      let cur = null;
      sections.forEach(s => { if (s.el && s.el.getBoundingClientRect().top < vh * 0.45) cur = s.a; });
      if (y < vh * 0.5) cur = null;
      if (cur !== navPill.active) navPill.setActive(cur);
    }

    // statement scrub
    if (scrubWords.length) {
      const r = statement.getBoundingClientRect();
      const p = clamp((vh * 0.82 - r.top) / (r.height + vh * 0.3), 0, 1);
      const n = Math.round(p * scrubWords.length);
      scrubWords.forEach((w, i) => w.classList.toggle('on', i < n));
    }

    if (!reduce && lite) {
      // touch / in-app browsers: gallery moves on time only, nothing tied to scroll
      if (track) {
        drift += dt * 0.03;
        const half = track.scrollWidth / 2;
        if (half) track.style.transform = `translate3d(${-(drift % half)}px,0,0)`;
      }
    } else if (!reduce) {
      // parallax
      parallax.forEach(img => {
        const r = img.parentElement.getBoundingClientRect();
        if (r.bottom < -100 || r.top > vh + 100) return;
        const off = (r.top + r.height / 2 - vh / 2) * -(+img.dataset.parallax);
        img.style.translate = `0 ${off.toFixed(1)}px`;
      });

      // gallery drift: constant motion + scroll velocity
      if (track) {
        drift += dt * 0.03 + Math.min(40, Math.abs(y - prevY)) * 0.35;
        const half = track.scrollWidth / 2;
        track.style.transform = `translate3d(${-(drift % half)}px,0,0)`;
      }
      prevY = y;

      // stacked project cards scale back as the next one arrives
      projs.forEach((p, i) => {
        const next = projs.slice(i + 1).find(n => !n.classList.contains('is-hidden'));
        if (!next || p.classList.contains('is-hidden')) { p.style.scale = ''; return; }
        const d = next.getBoundingClientRect().top - p.getBoundingClientRect().top;
        const prog = clamp(1 - d / p.offsetHeight, 0, 1);
        p.style.scale = (1 - prog * 0.06).toFixed(4);
      });

      // footer signature rises
      if (giant) {
        const r = giant.parentElement.getBoundingClientRect();
        const p = clamp((vh - r.top) / (r.height + 100), 0, 1);
        giant.style.setProperty('--gy', `${(1 - p) * 40}%`);
      }

      // cursor glow
      gx += (mx - gx) * 0.08; gy += (my - gy) * 0.08;
      glow.style.transform = `translate3d(${gx}px, ${gy}px, 0)`;
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
})();
