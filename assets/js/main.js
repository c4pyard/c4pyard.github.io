/* ==========================================================================
   CAP YARD — main.js
   Vanilla ES2018. No dependencies. Every module is opt-in: it only runs if the
   markup it needs is present on the page, so the same file serves every page.
   ========================================================================== */

(function () {
  'use strict';

  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

  var $  = function (sel, ctx) { return (ctx || document).querySelector(sel); };
  var $$ = function (sel, ctx) { return Array.prototype.slice.call((ctx || document).querySelectorAll(sel)); };

  /* ------------------------------------------------------------------
     1. Header — glass on scroll, hide on scroll-down, show on scroll-up
     ------------------------------------------------------------------ */
  function initHeader() {
    var header = $('.header');
    if (!header) return;

    var last = window.scrollY;
    var ticking = false;

    function update() {
      var y = window.scrollY;

      header.classList.toggle('is-stuck', y > 24);

      // Never hide while the mobile menu is open or near the very top.
      var menuOpen = document.body.classList.contains('is-locked');
      if (!menuOpen && y > 400 && y > last + 6) {
        header.classList.add('is-hidden');
      } else if (y < last - 6 || y < 400) {
        header.classList.remove('is-hidden');
      }

      last = y;
      ticking = false;
    }

    window.addEventListener('scroll', function () {
      if (!ticking) {
        ticking = true;
        window.requestAnimationFrame(update);
      }
    }, { passive: true });

    update();
  }

  /* ------------------------------------------------------------------
     2. Mobile menu — focus trapped, Esc to close, scroll locked
     ------------------------------------------------------------------ */
  function initMenu() {
    var burger = $('.burger');
    var menu = $('.menu');
    if (!burger || !menu) return;

    var links = $$('.menu__link', menu);

    // Stagger the link reveal without hardcoding a delay per item in the HTML.
    links.forEach(function (link, i) {
      link.style.setProperty('--reveal-delay', (80 + i * 70) + 'ms');
    });

    function setOpen(open) {
      burger.setAttribute('aria-expanded', String(open));
      menu.classList.toggle('is-open', open);
      menu.setAttribute('aria-hidden', String(!open));
      document.body.classList.toggle('is-locked', open);
      if (open) {
        // Let the transition start before moving focus in.
        window.setTimeout(function () { if (links[0]) links[0].focus(); }, 120);
      } else {
        burger.focus();
      }
    }

    burger.addEventListener('click', function () {
      setOpen(burger.getAttribute('aria-expanded') !== 'true');
    });

    menu.addEventListener('click', function (e) {
      if (e.target.closest('a')) setOpen(false);
    });

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && burger.getAttribute('aria-expanded') === 'true') setOpen(false);
    });

    // Reset state if the viewport grows past the mobile breakpoint.
    window.matchMedia('(min-width: 900px)').addEventListener('change', function (e) {
      if (e.matches && burger.getAttribute('aria-expanded') === 'true') setOpen(false);
    });
  }

  /* ------------------------------------------------------------------
     3. Scroll reveal — IntersectionObserver, unobserved once played
     ------------------------------------------------------------------ */
  function initReveal() {
    var items = $$('.reveal');
    if (!items.length) return;

    if (reduced || !('IntersectionObserver' in window)) {
      items.forEach(function (el) { el.classList.add('is-in'); });
      return;
    }

    var fired = false;

    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        fired = true;
        entry.target.classList.add('is-in');
        io.unobserve(entry.target);
      });
    }, { rootMargin: '0px 0px -12% 0px', threshold: 0.08 });

    // Safety net: observers are suspended in background tabs and in headless
    // renderers (social-preview and screenshot bots). If nothing has been
    // delivered by now, show everything rather than leave the page blank.
    window.setTimeout(function () {
      if (fired) return;
      items.forEach(function (el) { el.classList.add('is-in'); });
      io.disconnect();
    }, 2000);

    items.forEach(function (el, i) {
      // Elements inside the same group stagger; `data-delay` overrides.
      var explicit = el.getAttribute('data-delay');
      if (explicit) {
        el.style.setProperty('--reveal-delay', explicit + 'ms');
      } else if (el.parentElement && el.parentElement.children.length > 1) {
        var index = Array.prototype.indexOf.call(el.parentElement.children, el);
        el.style.setProperty('--reveal-delay', Math.min(index, 6) * 90 + 'ms');
      } else {
        el.style.setProperty('--reveal-delay', Math.min(i, 4) * 60 + 'ms');
      }
      io.observe(el);
    });
  }

  /* ------------------------------------------------------------------
     4. Hero entrance — word-by-word rise on first paint
     ------------------------------------------------------------------ */
  function initHero() {
    var hero = $('.hero');
    if (!hero) return;

    $$('.word', hero).forEach(function (word, i) {
      word.style.setProperty('--reveal-delay', (140 + i * 110) + 'ms');
    });

    function ready() { hero.classList.add('is-ready'); }

    // Two frames so the initial styles are committed before the transition runs.
    // The timeout is the fallback: rAF is suspended in a background tab and in
    // headless captures, and the hero must never stay invisible.
    window.requestAnimationFrame(function () { window.requestAnimationFrame(ready); });
    window.setTimeout(ready, 400);
  }

  /* ------------------------------------------------------------------
     5. Scroll progress rail
     ------------------------------------------------------------------ */
  function initProgress() {
    var bar = $('.progress');
    if (!bar) return;

    var ticking = false;

    function update() {
      var doc = document.documentElement;
      var max = doc.scrollHeight - window.innerHeight;
      var ratio = max > 0 ? Math.min(window.scrollY / max, 1) : 0;
      bar.style.transform = 'scaleX(' + ratio + ')';
      ticking = false;
    }

    window.addEventListener('scroll', function () {
      if (!ticking) { ticking = true; window.requestAnimationFrame(update); }
    }, { passive: true });
    window.addEventListener('resize', update, { passive: true });

    update();
  }

  /* ------------------------------------------------------------------
     6. Card spotlight — gold light follows the cursor. Desktop only.
     ------------------------------------------------------------------ */
  function initSpotlight() {
    if (!fine || reduced) return;

    $$('.card:not(.card--empty)').forEach(function (card) {
      card.addEventListener('pointermove', function (e) {
        var r = card.getBoundingClientRect();
        card.style.setProperty('--mx', ((e.clientX - r.left) / r.width * 100) + '%');
        card.style.setProperty('--my', ((e.clientY - r.top) / r.height * 100) + '%');
      });
    });
  }

  /* ------------------------------------------------------------------
     7. Magnetic buttons — a few pixels of pull, nothing more
     ------------------------------------------------------------------ */
  function initMagnetic() {
    if (!fine || reduced) return;

    $$('[data-magnetic]').forEach(function (el) {
      var strength = parseFloat(el.getAttribute('data-magnetic')) || 0.22;

      el.addEventListener('pointermove', function (e) {
        var r = el.getBoundingClientRect();
        var x = (e.clientX - r.left - r.width / 2) * strength;
        var y = (e.clientY - r.top - r.height / 2) * strength;
        el.style.transform = 'translate3d(' + x.toFixed(2) + 'px,' + y.toFixed(2) + 'px,0)';
      });

      el.addEventListener('pointerleave', function () { el.style.transform = ''; });
      el.addEventListener('blur', function () { el.style.transform = ''; });
    });
  }

  /* ------------------------------------------------------------------
     8. Anchor scrolling with a fixed-header offset
     ------------------------------------------------------------------ */
  function initAnchors() {
    document.addEventListener('click', function (e) {
      var link = e.target.closest('a[href^="#"]');
      if (!link) return;

      var id = link.getAttribute('href');
      if (!id || id === '#') return;

      var target = document.getElementById(id.slice(1));
      if (!target) return;

      e.preventDefault();

      var header = $('.header');
      var offset = (header ? header.offsetHeight : 0) + 16;
      var top = target.getBoundingClientRect().top + window.scrollY - offset;

      window.scrollTo({ top: top, behavior: reduced ? 'auto' : 'smooth' });
      history.replaceState(null, '', id);

      // Keep keyboard focus with the visual position.
      target.setAttribute('tabindex', '-1');
      target.focus({ preventScroll: true });
    });
  }

  /* ------------------------------------------------------------------
     9. Scroll-spy — highlights the section in view (nav + doc sidebar)
     ------------------------------------------------------------------ */
  function initSpy() {
    var links = $$('[data-spy] a[href^="#"]');
    if (!links.length || !('IntersectionObserver' in window)) return;

    var map = {};
    var targets = [];

    links.forEach(function (link) {
      var el = document.getElementById(link.getAttribute('href').slice(1));
      if (!el) return;
      map[el.id] = link;
      targets.push(el);
    });

    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        var link = map[entry.target.id];
        if (!link) return;
        if (entry.isIntersecting) {
          links.forEach(function (l) {
            l.classList.remove('is-active');
            if (l.hasAttribute('aria-current')) l.removeAttribute('aria-current');
          });
          link.classList.add('is-active');
          if (link.closest('.nav')) link.setAttribute('aria-current', 'true');
        }
      });
    }, { rootMargin: '-25% 0px -60% 0px', threshold: 0 });

    targets.forEach(function (t) { io.observe(t); });
  }

  /* ------------------------------------------------------------------
     10. Ticker — duplicate the group so the marquee loops seamlessly
     ------------------------------------------------------------------ */
  function initTicker() {
    $$('.ticker__track').forEach(function (track) {
      var group = track.firstElementChild;
      if (!group || track.children.length > 1) return;
      var clone = group.cloneNode(true);
      clone.setAttribute('aria-hidden', 'true');
      track.appendChild(clone);
    });
  }

  /* ------------------------------------------------------------------
     11. Contact form — no backend, so it composes a mailto: draft
     ------------------------------------------------------------------ */
  function initForm() {
    var form = $('[data-mailto]');
    if (!form) return;

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (!form.reportValidity()) return;

      var data = new FormData(form);
      var subject = '[' + (data.get('topic') || 'General') + '] ' + (data.get('subject') || 'Message to Cap Yard');
      var body =
        'Name: ' + (data.get('name') || '') + '\n' +
        'Email: ' + (data.get('email') || '') + '\n' +
        '------------------------------------\n\n' +
        (data.get('message') || '');

      window.location.href =
        'mailto:' + form.getAttribute('data-mailto') +
        '?subject=' + encodeURIComponent(subject) +
        '&body=' + encodeURIComponent(body);

      var status = $('#form-status', form);
      if (status) status.textContent = 'Opening your email client with the message ready to send.';
    });
  }

  /* ------------------------------------------------------------------
     12. Year stamp — keeps the footer copyright honest
     ------------------------------------------------------------------ */
  function initYear() {
    $$('[data-year]').forEach(function (el) {
      el.textContent = String(new Date().getFullYear());
    });
  }

  /* ------------------------------------------------------------------
     Boot
     ------------------------------------------------------------------ */
  function boot() {
    initHeader();
    initMenu();
    initTicker();
    initReveal();
    initHero();
    initProgress();
    initSpotlight();
    initMagnetic();
    initAnchors();
    initSpy();
    initForm();
    initYear();
    document.documentElement.classList.add('js-ready');
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
