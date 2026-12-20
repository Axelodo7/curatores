/* Shared behaviour: header state, header dropdowns, mobile menu, headline split, scroll reveals. */
(function () {
  'use strict';

  var root = document.documentElement;
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  var HIDE_AFTER_PX = 320;
  var SCROLL_JITTER_PX = 6;
  var DROP_CLOSE_DELAY_MS = 220;
  var closeNavDrops = function () {}; // set by initNavDrops

  function initHeader() {
    var header = document.querySelector('[data-header]');
    if (!header) return;

    var lastY = window.scrollY;
    var queued = false;

    function update() {
      var y = window.scrollY;
      header.classList.toggle('is-scrolled', y > 24);
      if (Math.abs(y - lastY) > SCROLL_JITTER_PX) {
        var goingDown = y > lastY && y > HIDE_AFTER_PX;
        var hide = goingDown && !root.classList.contains('menu-open');
        // A dropdown would otherwise stay drawn over the page after the header slides away.
        if (hide) closeNavDrops();
        header.classList.toggle('is-hidden', hide);
        lastY = y;
      }
      queued = false;
    }

    window.addEventListener('scroll', function () {
      if (queued) return;
      queued = true;
      requestAnimationFrame(update);
    }, { passive: true });

    header.addEventListener('focusin', function () {
      header.classList.remove('is-hidden');
    });
    update();
  }

  /*
    Header dropdowns (Capitula, Explore). A mouse opens one by hovering and it closes
    shortly after the pointer leaves; a click, a tap, Enter, or tabbing into it pins it open
    until Escape, a click elsewhere, a link inside it, focus moving out, or the header
    sliding away on scroll.
  */
  function initNavDrops() {
    var drops = Array.prototype.slice.call(document.querySelectorAll('[data-nav-drop]'));
    if (!drops.length) return;

    function setOpen(drop, open, how) {
      drop.classList.toggle('is-open', open);
      drop.querySelector('[data-nav-drop-toggle]').setAttribute('aria-expanded', String(open));
      drop.setAttribute('data-opened-by', open ? how : '');
    }

    function closeOthers(keep) {
      drops.forEach(function (drop) { if (drop !== keep) setOpen(drop, false); });
    }

    closeNavDrops = function () { closeOthers(null); };

    drops.forEach(function (drop) {
      var toggle = drop.querySelector('[data-nav-drop-toggle]');
      var timer = null;

      drop.addEventListener('pointerenter', function (event) {
        if (event.pointerType !== 'mouse') return;
        clearTimeout(timer);
        if (drop.classList.contains('is-open')) return;
        closeOthers(drop);
        setOpen(drop, true, 'hover');
      });
      drop.addEventListener('pointerleave', function (event) {
        if (event.pointerType !== 'mouse' || drop.getAttribute('data-opened-by') !== 'hover') return;
        timer = setTimeout(function () {
          // keyboard focus inside keeps it open, so the focused link never disappears
          if (!drop.contains(document.activeElement)) setOpen(drop, false);
        }, DROP_CLOSE_DELAY_MS);
      });
      // Tabbing into a panel opened by hovering pins it (clicking the toggle is handled below).
      drop.addEventListener('focusin', function (event) {
        if (event.target !== toggle && drop.getAttribute('data-opened-by') === 'hover') drop.setAttribute('data-opened-by', 'click');
      });
      drop.querySelectorAll('.nav-drop__panel a').forEach(function (link) {
        link.addEventListener('click', function () { setOpen(drop, false); });
      });
      toggle.addEventListener('click', function () {
        clearTimeout(timer);
        if (drop.getAttribute('data-opened-by') === 'hover') {
          drop.setAttribute('data-opened-by', 'click');
          return;
        }
        var open = !drop.classList.contains('is-open');
        closeOthers(drop);
        setOpen(drop, open, 'click');
      });
      drop.addEventListener('focusout', function (event) {
        if (event.relatedTarget && !drop.contains(event.relatedTarget)) setOpen(drop, false);
      });
    });

    // Escape closes an open dropdown wherever focus is (one opened by hovering too).
    document.addEventListener('keydown', function (event) {
      if (event.key !== 'Escape') return;
      drops.forEach(function (drop) {
        if (!drop.classList.contains('is-open')) return;
        var hadFocus = drop.contains(document.activeElement);
        setOpen(drop, false);
        if (hadFocus) drop.querySelector('[data-nav-drop-toggle]').focus();
      });
    });

    document.addEventListener('click', function (event) {
      drops.forEach(function (drop) { if (!drop.contains(event.target)) setOpen(drop, false); });
    });
  }

  /** Visible and reachable: not hidden, and not inside a closed <details> (its summary aside). */
  function isShown(el) {
    if (el.tagName !== 'SUMMARY' && el.closest('details:not([open])')) return false;
    return el.getClientRects().length > 0;
  }

  function initMenu() {
    var button = document.querySelector('[data-menu-button]');
    var menu = document.querySelector('[data-menu]');
    if (!button || !menu) return;

    var label = button.querySelector('.menu-button__label');
    var links = Array.prototype.slice.call(menu.querySelectorAll('a'));

    function setOpen(open) {
      button.setAttribute('aria-expanded', String(open));
      label.textContent = open ? 'Close' : 'Menu';
      root.classList.toggle('menu-open', open);
      if (open) {
        menu.hidden = false;
        requestAnimationFrame(function () {
          menu.classList.add('is-open');
        });
        links[0].focus();
      } else {
        menu.classList.remove('is-open');
        menu.hidden = true;
      }
    }

    button.addEventListener('click', function () {
      setOpen(button.getAttribute('aria-expanded') !== 'true');
    });

    links.forEach(function (link) {
      link.addEventListener('click', function () {
        setOpen(false);
      });
    });

    document.addEventListener('keydown', function (event) {
      if (!root.classList.contains('menu-open')) return;
      if (event.key === 'Escape') {
        setOpen(false);
        button.focus();
        return;
      }
      if (event.key !== 'Tab') return;
      // Keep focus inside the open menu: the toggle button plus whatever it shows right now.
      var focusables = [button].concat(Array.prototype.slice.call(menu.querySelectorAll('a, summary')).filter(isShown));
      var first = focusables[0];
      var last = focusables[focusables.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    });

    // The menu button is only there below the width where the full header fits (66rem).
    window.matchMedia('(min-width: 66.0625rem)').addEventListener('change', function (query) {
      if (query.matches && root.classList.contains('menu-open')) setOpen(false);
    });
  }

  function wordSpan(word, index) {
    var outer = document.createElement('span');
    var inner = document.createElement('span');
    outer.className = 'word';
    outer.setAttribute('aria-hidden', 'true');
    inner.className = 'word__inner';
    inner.style.setProperty('--w', String(index));
    inner.textContent = word;
    outer.appendChild(inner);
    return outer;
  }

  /** Wraps each word in its own mask, keeping any elements (like a styled subtitle) around them. */
  function splitWords(el) {
    var index = 0;
    el.setAttribute('aria-label', el.textContent.trim().replace(/\s+/g, ' '));
    (function walk(node) {
      Array.prototype.slice.call(node.childNodes).forEach(function (child) {
        if (child.nodeType === 1) return walk(child);
        if (child.nodeType !== 3) return;
        var pieces = document.createDocumentFragment();
        child.textContent.split(/(\s+)/).forEach(function (part) {
          if (!part) return;
          pieces.appendChild(/^\s+$/.test(part) ? document.createTextNode(' ') : wordSpan(part, index++));
        });
        node.replaceChild(pieces, child);
      });
    })(el);
    el.classList.add('is-split');
  }

  function initSplit() {
    if (reduceMotion.matches) return;
    document.querySelectorAll('[data-split]').forEach(splitWords);
  }

  function initReveal() {
    var items = document.querySelectorAll('[data-reveal]');
    if (!('IntersectionObserver' in window) || reduceMotion.matches) {
      items.forEach(function (el) { el.classList.add('is-in'); });
      return;
    }
    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('is-in');
        observer.unobserve(entry.target);
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0 });
    items.forEach(function (el) { observer.observe(el); });
  }

  // Home page: the header logo appears once the hero scroll has left the viewport.
  function initBrandReveal() {
    var header = document.querySelector('.site-header--home');
    var heroLogo = document.querySelector('[data-hero-logo]');
    if (!header || !heroLogo) return;
    if (!('IntersectionObserver' in window)) {
      header.classList.add('show-brand');
      return;
    }
    new IntersectionObserver(function (entries) {
      header.classList.toggle('show-brand', !entries[0].isIntersecting);
    }, { rootMargin: '-72px 0px 0px 0px' }).observe(heroLogo);
  }

  function initYear() {
    document.querySelectorAll('[data-year]').forEach(function (el) {
      el.textContent = String(new Date().getFullYear());
    });
  }

  initHeader();
  initNavDrops();
  initMenu();
  initSplit();
  initReveal();
  initBrandReveal();
  initYear();
})();
