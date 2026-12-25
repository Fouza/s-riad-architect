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
  // JS-driven scroll effects (parallax, scaling, glow) lag and jitter → CSS drives them there.
  const lite = mq('(hover: none)') || mq('(pointer: coarse)');
  const canAnimate = typeof Element !== 'undefined' && 'animate' in Element.prototype;
  const root = document.documentElement;
  if (lite) root.classList.add('is-lite');
  const power3Out = t => 1 - Math.pow(1 - t, 3);
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  const WA = '213793058834';
  const MAIL = 's.riad.architect@gmail.com';

  /* =========================================================
     Languages — French is the page itself; English and Arabic are
     dictionaries (lang/en.js, lang/ar.js) applied before anything animates.
     ========================================================= */
  const LANG = window.SR_LANG || 'fr';
  const FR = {
    'js.err.name': 'Indiquez votre nom et prénom.',
    'js.err.phone': 'Indiquez un numéro de téléphone valide.',
    'js.msg.hello': 'Bonjour, je m’appelle {name}.',
    'js.msg.quote': 'Je souhaite obtenir un devis pour mon projet.',
    'js.msg.rdv': 'Bonjour, je souhaite prendre rendez-vous avec le cabinet S.Riad Architect.',
    'js.msg.ref': 'J’ai consulté votre projet « {name} ».',
    'js.l.phone': 'Téléphone', 'js.l.email': 'E-mail', 'js.l.type': 'Type de projet', 'js.l.prest': 'Prestation',
    'js.l.area': 'Surface', 'js.l.place': 'Lieu', 'js.l.msg': 'Message',
    'js.mail.contact': 'Demande de contact – {name}', 'js.mail.quote': 'Demande de devis – {name}',
    'js.count.one': '{n} projet', 'js.count.many': '{n} projets',
    'js.fd.res': 'Villas, appartements', 'js.fd.resto': 'Cafés, restaurants, pâtisseries, hôtels', 'js.fd.com': 'Boutiques, showrooms',
    'js.fd.pro': 'Bureaux, agences, administrations', 'js.fd.sport': 'Salles de sport, centres de bien-être',
    'js.shots': '{n} rendus', 'js.open': 'Voir le projet', 'js.alt': '{name} – rendu {i}',
    'js.video': 'Vidéo du projet'
  };
  let DICT = {};
  const t = (k, vars) => {
    let s = DICT[k] != null ? DICT[k] : (FR[k] != null ? FR[k] : k);
    if (vars) for (const v in vars) s = s.split('{' + v + '}').join(vars[v]);
    return s;
  };
  const tr = o => (o && (o[LANG] || o.fr)) || '';

  function applyLang() {
    if (LANG !== 'fr') {
      $$('[data-i18n]').forEach(el => { const v = DICT[el.dataset.i18n]; if (v != null) el.innerHTML = v; });
      $$('[data-i18n-alt]').forEach(el => { const v = DICT[el.dataset.i18nAlt]; if (v != null) el.alt = v; });
      $$('[data-i18n-aria]').forEach(el => { const v = DICT[el.dataset.i18nAria]; if (v != null) el.setAttribute('aria-label', v); });
      if (DICT['meta.title']) document.title = DICT['meta.title'];
      const md = $('meta[name="description"]'); if (md && DICT['meta.desc']) md.content = DICT['meta.desc'];
    }
    $$('[data-lang]').forEach(b => b.setAttribute('aria-pressed', b.dataset.lang === LANG));
  }
  $$('[data-lang]').forEach(b => b.addEventListener('click', () => {
    const l = b.dataset.lang;
    if (l === LANG) return;
    try { localStorage.setItem('sr-lang', l); } catch (e) {}
    location.href = location.pathname + (l === 'fr' ? '' : '?lang=' + l);
  }));

  function boot() {
    if (LANG === 'fr') return start();
    const s = document.createElement('script');
    s.src = 'lang/' + LANG + '.js';
    s.onload = () => { DICT = window.SR_I18N || {}; start(); };
    s.onerror = start;                      // dictionary unreachable → the French page still works
    document.head.appendChild(s);
  }

  function start() {
    applyLang();

    /* ---------- split headings into words ---------- */
    $$('[data-split]').forEach(el => {
      let i = 0;
      const walk = node => {
        [...node.childNodes].forEach(n => {
          if (n.nodeType === 3) {
            const frag = document.createDocumentFragment();
            n.textContent.split(/([ \t\n\r]+)/).forEach(part => {      // keep non-breaking spaces glued to their word
              if (!part) return;
              if (/^[ \t\n\r]+$/.test(part)) { frag.append(' '); return; }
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
      const words = statement.textContent.trim().split(/[ \t\n\r]+/);
      statement.innerHTML = words.map(w => `<span class="sw">${esc(w)}</span>`).join(' ');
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
    }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' }) : {
      observe(el) { el.classList.add('is-in'); },
      unobserve() {}
    };

    function countUp(el) {
      if (el.dataset.done || reduce) return; el.dataset.done = 1;
      const end = +el.dataset.count, suf = el.dataset.suffix || '', dur = 1800, t0 = performance.now();
      const tick = now => {
        const p = clamp((now - t0) / dur, 0, 1);
        el.textContent = Math.round(end * power3Out(p)) + suf;
        if (p < 1) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    }

    /* =========================================================
       slidePill — the pill is a full-size layer clipped with inset();
       each edge tweens on its own: the edge in the direction of travel
       (lead) moves fast, the other (trail) follows later → elastic stretch.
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
        if (!target) {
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
        const fwd = to.l > this.st.l;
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
        if (lite) return;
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
    const syncPills = () => pills.forEach(p => p.sync(true));
    addEventListener('resize', syncPills);
    document.fonts && document.fonts.ready && document.fonts.ready.then(syncPills);

    /* ---------- preloader ---------- */
    const loader = $('.loader');
    const bar = $('.loader__bar span');
    const imgs = $$('img').filter(i => i.loading !== 'lazy' && !i.closest('.sheet, .lb'));
    let loaded = 0;
    const bump = () => { loaded++; bar.style.transform = `scaleX(${loaded / imgs.length})`; };
    const ready = Promise.all(imgs.map(i => i.complete ? (bump(), 1) : new Promise(r => { i.addEventListener('load', () => { bump(); r(); }, { once: true }); i.addEventListener('error', r, { once: true }); })));
    const minTime = new Promise(r => setTimeout(r, reduce ? 0 : 1700));
    const failSafe = new Promise(r => setTimeout(r, 4500));
    Promise.race([Promise.all([ready, minTime]), failSafe]).then(() => {
      bar.style.transform = 'scaleX(1)';
      setTimeout(() => {
        loader.classList.add('is-done');
        document.body.classList.remove('is-loading');
        document.body.classList.add('is-ready');
        $$('[data-reveal], [data-split]').forEach(el => io.observe(el));
        setTimeout(() => loader.remove(), 1400);
        requestAnimationFrame(syncPills);
        openFromHash();
      }, 250);
    });

    /* ---------- helpers ---------- */
    const jumpBy = d => {                  // scroll without animation, whatever scroll-behavior says
      if (!d) return;
      const prev = root.style.scrollBehavior; root.style.scrollBehavior = 'auto';
      window.scrollBy(0, d); root.style.scrollBehavior = prev;
    };
    const goTo = (el, offset = 100) => {
      const y = scrollY + el.getBoundingClientRect().top - offset;
      try { scrollTo({ top: y, behavior: reduce ? 'auto' : 'smooth' }); } catch (e) { scrollTo(0, y); }
    };

    /* ---------- expand / collapse in place ---------- */
    const setXp = (host, open) => {
      host.classList.toggle('is-open', open);
      $$('[data-xp-toggle]', host).forEach(b => b.setAttribute('aria-expanded', open));
    };
    $$('[data-xp]').forEach(host => {
      $$('[data-xp-toggle]', host).forEach(b => b.addEventListener('click', () => setXp(host, !host.classList.contains('is-open'))));
      $$('[data-xp-close]', host).forEach(b => b.addEventListener('click', () => {
        setXp(host, false);
        // the heading stays where the reader is: bring it back only if it left the screen
        if (host.getBoundingClientRect().top < 80) goTo(host, 104);
        const tg = $('[data-xp-toggle]', host); tg && tg.focus({ preventScroll: true });
      }));
    });

    /* ---------- method: 8 steps, one open at a time ---------- */
    const mList = $('.method__list');
    if (mList) {
      const steps = $$('.mstep', mList);
      const shots = $$('.method__frame img');
      const num = $('[data-step-num]'), kw = $('[data-step-kw]');
      if (kw) kw.innerHTML = $('.mcard p', steps[0]).innerHTML;
      const setStep = (li, open) => {
        li.classList.toggle('is-open', open);
        $('.mstep__head', li).setAttribute('aria-expanded', open);
      };
      steps.forEach((li, idx) => $('.mstep__head', li).addEventListener('click', () => {
        const head = $('.mstep__head', li);
        if (li.classList.contains('is-open')) { setStep(li, false); return; }
        // close the previous step instantly and cancel the shift, so the tapped title does not move
        const before = head.getBoundingClientRect().top;
        mList.classList.add('no-anim');
        steps.forEach(s => s !== li && setStep(s, false));
        const diff = head.getBoundingClientRect().top - before;
        jumpBy(diff);
        void mList.offsetHeight;
        mList.classList.remove('no-anim');
        setStep(li, true);
        shots.forEach((im, k) => im.classList.toggle('is-on', k === idx));
        if (num) num.textContent = String(idx + 1).padStart(2, '0');
        if (kw) kw.innerHTML = $('.mcard p', li).innerHTML;
      }));
    }

    /* =========================================================
       Projects — cards, filters, sheet, lightbox
       ========================================================= */
    const P = window.SR_PROJECTS || [];
    const list = $('.projects__list');
    const moreBtn = $('[data-more]');
    const hint = $('[data-filter-hint]');
    const STEP = 6;
    let filter = 'all', limit = STEP, projs = [];
    const catName = c => { const b = $(`.filters [data-filter="${c}"]`); return b ? b.textContent.trim() : ''; };
    const pad = n => String(n).padStart(2, '0');
    const src = (p, i, small) => `assets/projects/${p.slug}/${pad(i)}${small ? '-s' : ''}.jpg`;
    const order = p => [p.cover, ...p.dims.map((_, k) => k + 1).filter(k => k !== p.cover)];

    const card = (p, n) => {
      const [w, h] = p.dims[p.cover - 1];
      const name = esc(tr(p.name));
      return `<article class="proj" data-slug="${p.slug}">
        <div class="proj__copy">
          <span class="proj__num">${pad(n)} · ${esc(catName(p.cat))}</span>
          <h3>${name}</h3>
          <p>${esc(tr(p.text))}</p>
          <ul class="tags">
            <li><svg class="ico"><use href="#i-tag"/></svg>${esc(tr(p.type))}</li>
            <li><svg class="ico"><use href="#i-pin"/></svg>${esc(tr(p.place))}</li>
            <li><svg class="ico"><use href="#i-area"/></svg><span dir="ltr">${esc(p.area)} m²</span></li>
          </ul>
          <a href="#projet/${p.slug}" class="btn btn--sm" data-open="${p.slug}"><span>${esc(t('js.open'))}</span></a>
        </div>
        <a href="#projet/${p.slug}" class="proj__open frame" data-open="${p.slug}" tabindex="-1" aria-hidden="true">
          <img src="${src(p, p.cover, true)}" srcset="${src(p, p.cover, true)} 760w, ${src(p, p.cover)} ${w}w" sizes="(max-width: 980px) 92vw, 560px" width="${w}" height="${h}" alt="${name}" loading="lazy" decoding="async" />
        </a>
      </article>`;
    };

    function render(animate) {
      const items = P.filter(p => filter === 'all' || p.cat === filter);
      const shown = items.slice(0, limit);
      list.innerHTML = shown.map((p, k) => card(p, k + 1)).join('');
      projs = $$('.proj', list);
      if (animate && !reduce) projs.forEach((el, k) => {
        if (k > 5) return;
        el.style.setProperty('--k', k); el.classList.add('is-entering');
        el.addEventListener('animationend', () => el.classList.remove('is-entering'), { once: true });
      });
      fitCards();
      moreBtn.hidden = items.length <= limit;
      if (hint) hint.textContent = (filter === 'all' ? '' : t('js.fd.' + filter) + ' · ') + t(items.length > 1 ? 'js.count.many' : 'js.count.one', { n: items.length });
    }
    // A stacked card taller than the screen would hide its own button under the next card:
    // such a card sticks by its bottom edge instead. Measured on render / rotation only, never on scroll.
    function fitCards() {
      const vh = innerHeight;
      projs.forEach(el => {
        el.style.top = '';
        const base = parseFloat(getComputedStyle(el).top) || 0;
        const max = vh - el.offsetHeight - 72;      // keeps the button clear of the bottom edge (and of a host badge there)
        if (max < base) el.style.top = Math.round(max) + 'px';
      });
    }
    let lastW = innerWidth;
    addEventListener('resize', () => { if (innerWidth !== lastW) { lastW = innerWidth; fitCards(); } });
    if (list) {
      render(false);
      let filtering = false;
      filterPill && filterPill.items.forEach(btn => btn.addEventListener('click', () => {
        if (filtering || btn === filterPill.active) return;
        filtering = true;
        filterPill.setActive(btn);
        try { btn.scrollIntoView({ block: 'nearest', inline: 'center', behavior: 'smooth' }); } catch (e) {}
        filter = btn.dataset.filter; limit = STEP;
        projs.forEach(p => p.classList.add('is-leaving'));
        setTimeout(() => {
          render(true);
          const top = list.getBoundingClientRect().top;
          if (top < 0) goTo(list, 190);
          filtering = false;
        }, reduce ? 0 : 380);
      }));
      moreBtn.addEventListener('click', () => {
        const from = projs.length;
        limit = Infinity; render(false);
        if (!reduce) projs.slice(from).forEach((el, k) => {
          el.style.setProperty('--k', Math.min(k, 3)); el.classList.add('is-entering');
          el.addEventListener('animationend', () => el.classList.remove('is-entering'), { once: true });
        });
      });
      list.addEventListener('click', e => {
        const c = e.target.closest('.proj');           // the whole card opens its project
        if (!c) return;
        e.preventDefault();
        lastOpener = $('.btn[data-open]', c);
        pushLayer({ sr: 'sheet', slug: c.dataset.slug });
      });
    }

    /* ----- layers (sheet, lightbox) live in browser history so the phone's Back button closes them ----- */
    const sheet = $('#sheet'), lb = $('#lb'), lbTrack = $('.lb__track'), lbCount = $('.lb__count');
    let cur = null, lastOpener = null, afterClose = null, lbProj = null;
    const baseUrl = () => location.pathname + location.search;

    function pushLayer(st) {
      const url = baseUrl() + '#projet/' + st.slug;
      try { history.pushState(st, '', url); } catch (e) {}
      sync(st);
    }
    function closeLayer() {
      const st = history.state;
      if (st && st.sr) history.back(); else sync(null);
    }
    addEventListener('popstate', e => sync(e.state));

    function sync(st) {
      const kind = st && st.sr;
      if (kind === 'sheet' || kind === 'lb') {
        showSheet(st.slug);
        if (kind === 'lb') showLb(st.i); else hideLb();
      } else {
        hideLb(); hideSheet();
        if (afterClose) { const f = afterClose; afterClose = null; f(); }
      }
    }

    function showSheet(slug) {
      const p = P.find(x => x.slug === slug);
      if (!p) return hideSheet();
      if (cur !== p) {
        cur = p;
        const f = k => $(`[data-f="${k}"]`, sheet);
        f('cat').textContent = catName(p.cat);
        f('name').textContent = tr(p.name);
        f('type').textContent = tr(p.type);
        f('place').textContent = tr(p.place);
        f('area').textContent = p.area + ' m²';
        f('text').textContent = tr(p.text);
        f('count').textContent = '· ' + t('js.shots', { n: p.dims.length });
        // optional video, played on demand only
        const v = f('video');
        if (p.video) {
          v.hidden = false;
          v.innerHTML = `<video controls playsinline preload="none"${p.poster ? ` poster="${esc(p.poster)}"` : ''} aria-label="${esc(t('js.video'))}"><source src="${esc(p.video)}" /></video>`;
        } else { v.hidden = true; v.innerHTML = ''; }
        const name = tr(p.name);
        f('shots').innerHTML = order(p).map((i, k) => {
          const [w, h] = p.dims[i - 1];
          return `<button type="button" class="shot" data-shot="${k}" aria-label="${esc(t('js.alt', { name, i: k + 1 }))}">
            <img src="${src(p, i, true)}" srcset="${src(p, i, true)} 760w, ${src(p, i)} ${w}w" sizes="(max-width: 600px) 94vw, ${k ? '580px' : '1180px'}" width="${w}" height="${h}" alt="" ${k > 1 ? 'loading="lazy"' : ''} decoding="async" style="object-position:50% ${h > w ? 35 : 50}%" />
          </button>`;
        }).join('');
        $('.sheet__scroll', sheet).scrollTop = 0;
      }
      if (sheet.hidden) {
        sheet.classList.remove('is-closing');
        sheet.hidden = false;
        document.body.classList.add('is-locked');
        $('.sheet__back', sheet).focus({ preventScroll: true });
      }
    }
    function hideSheet() {
      if (sheet.hidden) return;
      const done = () => { sheet.hidden = true; sheet.classList.remove('is-closing'); };
      document.body.classList.remove('is-locked');
      const v = $('video', sheet); v && v.pause && v.pause();
      if (reduce || afterClose) done(); else { sheet.classList.add('is-closing'); setTimeout(done, 280); }
      if (lastOpener && document.contains(lastOpener)) lastOpener.focus({ preventScroll: true });
    }
    $$('[data-close]', sheet).forEach(b => b.addEventListener('click', closeLayer));
    $('.shots', sheet).addEventListener('click', e => {
      const b = e.target.closest('[data-shot]');
      if (!b || !cur) return;
      const st = { sr: 'lb', slug: cur.slug, i: +b.dataset.shot };
      try { history.pushState(st, '', location.href); } catch (err) {}
      sync(st);
    });

    function showLb(i) {
      if (lbProj !== cur) {
        lbProj = cur;
        const name = tr(cur.name);
        lbTrack.innerHTML = order(cur).map((n, k) => {
          const [w, h] = cur.dims[n - 1];
          // the small version (usually already in cache) shows at once at the final size; the sharp one replaces it when it arrives
          return `<div class="lb__slide"><img src="${src(cur, n, true)}" data-full="${src(cur, n)}" width="${w}" height="${h}" style="--w:${w}px;--r:${(w / h).toFixed(4)}" alt="${esc(t('js.alt', { name, i: k + 1 }))}" loading="lazy" decoding="async" /></div>`;
        }).join('');
      }
      const wasHidden = lb.hidden;
      lb.hidden = false;
      if (wasHidden) { lbTrack.scrollLeft = i * lbTrack.clientWidth; $('.lb__close', lb).focus({ preventScroll: true }); }
      lbUpdate();
    }
    function hideLb() { if (!lb.hidden) { lb.hidden = true; } }
    const lbIndex = () => Math.round(lbTrack.scrollLeft / Math.max(1, lbTrack.clientWidth));
    const lbSharpen = i => {
      const img = lbTrack.children[i] && lbTrack.children[i].firstElementChild;
      if (!img || !img.dataset.full) return;
      const full = new Image(), url = img.dataset.full;
      delete img.dataset.full;
      full.onload = () => { img.src = url; };
      full.src = url;
    };
    const lbUpdate = () => {
      if (!lbProj) return;
      const i = lbIndex();
      lbCount.textContent = `${i + 1} / ${lbProj.dims.length}`;
      lbSharpen(i); lbSharpen(i + 1); lbSharpen(i - 1);
    };
    const lbGo = d => {
      const x = clamp(lbIndex() + d, 0, lbProj.dims.length - 1) * lbTrack.clientWidth;
      try { lbTrack.scrollTo({ left: x, behavior: reduce ? 'auto' : 'smooth' }); } catch (e) { lbTrack.scrollLeft = x; }
    };
    lbTrack.addEventListener('scroll', lbUpdate, { passive: true });
    $('[data-lb-prev]', lb).addEventListener('click', () => lbGo(-1));
    $('[data-lb-next]', lb).addEventListener('click', () => lbGo(1));
    $('[data-lb-close]', lb).addEventListener('click', closeLayer);
    lbTrack.addEventListener('click', e => { if (!e.target.closest('img')) closeLayer(); });
    addEventListener('resize', () => { if (!lb.hidden) { const i = lbIndex(); lbTrack.scrollLeft = i * lbTrack.clientWidth; } });

    // keyboard: Escape closes the top layer, arrows move in the lightbox, Tab stays inside the open dialog
    addEventListener('keydown', e => {
      const top = !lb.hidden ? lb : (!sheet.hidden ? sheet : null);
      if (e.key === 'Escape') {
        if (top) { e.preventDefault(); closeLayer(); }
        else if (menu.classList.contains('is-open')) setMenu(false);
        return;
      }
      if (!top) return;
      if (top === lb && (e.key === 'ArrowRight' || e.key === 'ArrowLeft')) { e.preventDefault(); lbGo(e.key === 'ArrowRight' ? 1 : -1); return; }
      if (e.key === 'Tab') {
        const f = $$('a[href], button:not([disabled]), video, [tabindex]:not([tabindex="-1"])', top).filter(x => x.offsetParent !== null);
        if (!f.length) return;
        const first = f[0], last = f[f.length - 1];
        if (!top.contains(document.activeElement)) { e.preventDefault(); first.focus(); }
        else if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    });

    function openFromHash() {
      const m = /^#projet\/([\w-]+)$/.exec(location.hash);
      if (!m || !P.some(p => p.slug === m[1])) return;
      try { history.replaceState(null, '', baseUrl()); } catch (e) {}
      pushLayer({ sr: 'sheet', slug: m[1] });
    }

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
          d.open = true;
          const h = body.scrollHeight;
          body.animate([{ height: '0px', opacity: 0 }, { height: h + 'px', opacity: 1 }], { duration: 520, easing: 'cubic-bezier(.22,1,.36,1)' });
        }
      });
    });

    /* ---------- mobile menu ---------- */
    const burger = $('.nav__burger'), menu = $('.mobile-menu');
    function setMenu(open) {
      burger.setAttribute('aria-expanded', open); menu.classList.toggle('is-open', open);
      menu.setAttribute('aria-hidden', !open); document.body.classList.toggle('is-locked', open);
    }
    burger.addEventListener('click', () => setMenu(burger.getAttribute('aria-expanded') !== 'true'));
    $$('a', menu).forEach(a => a.addEventListener('click', () => setMenu(false)));

    /* =========================================================
       Contact — the form writes a message the visitor reviews and sends
       from WhatsApp (first choice) or their mail app. Nothing is sent from here.
       ========================================================= */
    const form = $('.form');
    const waUrl = text => 'https://wa.me/' + WA + '?text=' + encodeURIComponent(text);
    $$('[data-wa="rdv"]').forEach(a => { a.href = waUrl(t('js.msg.rdv')); });

    if (form) {
      const el = n => form.elements[n];
      const more = $('.more', form);
      const err = $('.form__err', form);
      const optText = n => { const s = el(n); return s.value ? s.options[s.selectedIndex].textContent.trim() : ''; };
      const lock = (box, input) => {
        const f = () => { el(input).disabled = el(box).checked; if (el(box).checked) el(input).value = ''; };
        el(box).addEventListener('change', f); f();
      };
      lock('area_unknown', 'area'); lock('place_unknown', 'place');

      const compose = () => {
        const v = n => el(n).value.trim();
        const L = [t('js.msg.hello', { name: v('name') })];
        if (el('quote').checked) L.push(t('js.msg.quote'));
        L.push('');
        const add = (k, val) => { if (val) L.push(t(k) + ' : ' + val); };
        add('js.l.phone', v('phone'));
        add('js.l.email', v('email'));
        add('js.l.type', optText('type'));
        add('js.l.prest', optText('prestation'));
        add('js.l.area', el('area_unknown').checked ? $('[data-i18n="fm.areaun"]', form).textContent.trim() : (v('area') ? v('area').replace(/\s*m(2|²)?$/i, '') + ' m²' : ''));
        add('js.l.place', el('place_unknown').checked ? $('[data-i18n="fm.placeun"]', form).textContent.trim() : v('place'));
        add('js.l.msg', v('message'));
        return L.join('\n').replace(/\n+$/, '');
      };
      const validate = () => {
        const name = el('name'), phone = el('phone');
        const okN = name.value.trim().length >= 2;
        const okP = phone.value.replace(/\D/g, '').length >= 8;
        name.setAttribute('aria-invalid', !okN); phone.setAttribute('aria-invalid', !okP);
        if (okN && okP) { err.hidden = true; return true; }
        err.textContent = t(okN ? 'js.err.phone' : 'js.err.name'); err.hidden = false;
        const bad = okN ? phone : name;
        if (canAnimate && !reduce) bad.animate([{ transform: 'translateX(0)' }, { transform: 'translateX(-6px)' }, { transform: 'translateX(6px)' }, { transform: 'translateX(0)' }], { duration: 300 });
        bad.focus();
        return false;
      };
      ['name', 'phone'].forEach(n => el(n).addEventListener('input', () => { el(n).removeAttribute('aria-invalid'); err.hidden = true; }));

      form.addEventListener('submit', e => {
        e.preventDefault();
        if (!validate()) return;
        const url = waUrl(compose());
        const w = window.open(url, '_blank');
        if (w) { try { w.opener = null; } catch (x) {} } else location.href = url;   // in-app browsers often refuse new tabs
      });
      $('[data-send="mail"]', form).addEventListener('click', () => {
        if (!validate()) return;
        const name = el('name').value.trim();
        const subject = t(el('quote').checked ? 'js.mail.quote' : 'js.mail.contact', { name });
        const a = document.createElement('a');
        a.href = 'mailto:' + MAIL + '?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(compose());
        a.hidden = true; document.body.appendChild(a); a.click(); a.remove();
      });

      const toForm = () => goTo(form, 96);
      // "Demander un devis" → same form, quote request pre-ticked (and still editable)
      $$('[data-quote]').forEach(a => a.addEventListener('click', e => {
        e.preventDefault(); el('quote').checked = true; toForm();
        const c = el('quote').closest('.check');
        if (canAnimate && !reduce) c.animate([{ background: 'rgba(235,36,39,.28)' }, { background: 'transparent' }], { duration: 1400 });
      }));
      // service detail → form with that service preselected (and still editable)
      $$('[data-prestation]').forEach(a => a.addEventListener('click', e => {
        e.preventDefault(); el('prestation').value = a.dataset.prestation; setXp(more, true); toForm();
      }));
      // project sheet → close it, then land on the form with the project named in the message
      $$('[data-sheet-contact]').forEach(a => a.addEventListener('click', e => {
        e.preventDefault();
        const name = cur ? tr(cur.name) : '';
        afterClose = () => {
          if (name && !el('message').value.trim()) { el('message').value = t('js.msg.ref', { name }); setXp(more, true); }
          setTimeout(toForm, 60);
        };
        closeLayer();
      }));
    }

    /* ---------- gallery: duplicate for a seamless loop ---------- */
    const track = $('[data-drift]');
    if (track) track.append(...[...track.children].map(n => { const c = n.cloneNode(true); c.setAttribute('aria-hidden', 'true'); return c; }));

    /* ---------- scroll + pointer loop ---------- */
    const nav = $('.nav');
    const sections = $$('[data-section]', nav).map(a => ({ a, el: document.getElementById(a.dataset.section) }));
    const parallax = $$('[data-parallax]');
    const glow = $('.glow');
    let mx = innerWidth / 2, my = innerHeight / 2, gx = mx, gy = my;
    let lastY = scrollY, drift = 0, lastT = performance.now(), prevY = scrollY, dirAcc = 0, navHidden = false, scrolled = null, lastN = -1;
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
        let cur2 = null;
        sections.forEach(s => { if (s.el && s.el.getBoundingClientRect().top < vh * 0.45) cur2 = s.a; });
        if (y < vh * 0.5) cur2 = null;
        if (cur2 !== navPill.active) navPill.setActive(cur2);
      }

      // statement scrub — classes change only when the count changes
      if (scrubWords.length) {
        const r = statement.getBoundingClientRect();
        if (r.bottom > -200 && r.top < vh + 200) {
          const p = clamp((vh * 0.82 - r.top) / (r.height + vh * 0.3), 0, 1);
          const n = Math.round(p * scrubWords.length);
          if (n !== lastN) { lastN = n; scrubWords.forEach((w, i) => w.classList.toggle('on', i < n)); }
        }
      }

      if (!reduce && lite) {
        // touch / in-app browsers: gallery moves on time only, nothing tied to scroll
        if (track) {
          drift += dt * 0.03;
          const half = track.scrollWidth / 2;
          if (half) track.style.transform = `translate3d(${-(drift % half)}px,0,0)`;
        }
      } else if (!reduce) {
        parallax.forEach(img => {
          const r = img.parentElement.getBoundingClientRect();
          if (r.bottom < -100 || r.top > vh + 100) return;
          const off = clamp((r.top + r.height / 2 - vh / 2) * -(+img.dataset.parallax), -r.height * 0.07, r.height * 0.07);
          img.style.translate = `0 ${off.toFixed(1)}px`;
        });

        // gallery drift: constant motion + scroll velocity
        if (track) {
          drift += dt * 0.03 + Math.min(40, Math.abs(y - prevY)) * 0.35;
          const half = track.scrollWidth / 2;
          if (half) track.style.transform = `translate3d(${-(drift % half)}px,0,0)`;
        }
        prevY = y;

        // stacked project cards scale back as the next one arrives
        for (let i = 0; i < projs.length; i++) {
          const p = projs[i], next = projs[i + 1];
          if (!next) { if (p.style.scale) p.style.scale = ''; continue; }
          const pr = p.getBoundingClientRect();
          if (pr.bottom < -200 || pr.top > vh + 200) continue;
          const d = next.getBoundingClientRect().top - pr.top;
          const prog = clamp(1 - d / p.offsetHeight, 0, 1);
          p.style.scale = (1 - prog * 0.06).toFixed(4);
        }

        // cursor glow
        gx += (mx - gx) * 0.08; gy += (my - gy) * 0.08;
        glow.style.transform = `translate3d(${gx}px, ${gy}px, 0)`;
      }
      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  }

  boot();
})();
