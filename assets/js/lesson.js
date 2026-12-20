/* Lesson pages: reading progress, contents scrollspy, and read-to-the-end part tracking. */
(function () {
  'use strict';

  function initReadingProgress() {
    var bar = document.querySelector('[data-read-progress]');
    if (!bar) return;
    var queued = false;

    function update() {
      var scrollable = document.documentElement.scrollHeight - window.innerHeight;
      var ratio = scrollable > 0 ? Math.min(1, window.scrollY / scrollable) : 0;
      bar.style.transform = 'scaleX(' + ratio.toFixed(4) + ')';
      queued = false;
    }

    function queue() {
      if (queued) return;
      queued = true;
      requestAnimationFrame(update);
    }

    window.addEventListener('scroll', queue, { passive: true });
    window.addEventListener('resize', queue);
    update();
  }

  function initScrollSpy() {
    var links = Array.prototype.slice.call(document.querySelectorAll('[data-toc-link]'));
    var targets = Array.prototype.slice.call(document.querySelectorAll('[data-spy]'));
    if (!links.length || !('IntersectionObserver' in window)) return;

    function activate(id) {
      links.forEach(function (link) {
        var on = link.getAttribute('href') === '#' + id;
        link.classList.toggle('is-active', on);
        if (on) link.setAttribute('aria-current', 'location');
        else link.removeAttribute('aria-current');
      });
    }

    var visible = new Set();
    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) visible.add(entry.target);
        else visible.delete(entry.target);
      });
      var current = targets.filter(function (t) { return visible.has(t); }).pop();
      if (current) activate(current.id);
    }, { rootMargin: '-35% 0px -55% 0px' });

    targets.forEach(function (target) { observer.observe(target); });
  }

  /*
    data-track-read="<part>" marks that chapter part done once the reader has scrolled to
    the end of the element (a lesson, an endings chart).
  */
  function initReadTracking() {
    var items = document.querySelectorAll('[data-track-read]');
    if (!items.length || !('IntersectionObserver' in window)) return;
    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        observer.unobserve(entry.target);
        if (window.CuratoresProgress) window.CuratoresProgress.markPart(entry.target.getAttribute('data-part'));
      });
    });
    items.forEach(function (item) {
      var end = document.createElement('span');
      end.className = 'track-end';
      end.setAttribute('aria-hidden', 'true');
      end.setAttribute('data-part', item.getAttribute('data-track-read'));
      item.appendChild(end);
      observer.observe(end);
    });
  }

  initReadingProgress();
  initScrollSpy();
  initReadTracking();
})();
