/*
  Chapter progress saved in this browser (localStorage), one key per chapter.
  The pure functions are shared with the Node tests; the browser part keeps
  every [data-progress-*] element on the page in step with the saved state.
  An element belongs to the chapter named by its closest [data-chapter]
  ancestor, or to Capitulum I when there is none.
*/
(function (root, factory) {
  var api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.ProgressCore = api;
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var MAX_SCORE = 1000;
  var DEFAULT_CHAPTER = 'capitulum-1';
  // The course was rewritten in its second edition; progress saved before that belonged to
  // different chapters, so this edition saves under new keys and the old ones are removed.
  var KEY_PREFIX = 'curatores:v2:';
  var LEGACY_KEYS = Object.freeze(['curatores:capitulum-1', 'curatores:capitulum-2']);

  function chapter(numeral, topic, parts) {
    return Object.freeze({ numeral: numeral, topic: topic, parts: Object.freeze(parts), quizTotal: 10 });
  }

  var CASE_PARTS = ['vocabulary', 'lesson', 'endings', 'quiz'];
  var CHAPTERS = Object.freeze({
    'capitulum-1': chapter('I', 'Introduction and the Nominative Case', CASE_PARTS),
    'capitulum-2': chapter('II', 'The Accusative Case', CASE_PARTS),
    'capitulum-3': chapter('III', 'The Genitive Case', CASE_PARTS),
    'capitulum-4': chapter('IV', 'The Ablative Case', CASE_PARTS),
    'capitulum-5': chapter('V', 'The Dative Case', CASE_PARTS),
    'capitulum-6': chapter('VI', 'Question Words', ['questions', 'lesson', 'quiz'])
  });

  /** @returns {{parts: Object<string, boolean>, quizBest: (number|null), pretest: (number|null)}} */
  function empty() {
    return { parts: {}, quizBest: null, pretest: null };
  }

  function isScore(value) {
    return Number.isInteger(value) && value >= 0 && value <= MAX_SCORE;
  }

  /** True when two chapter states hold the same parts and scores. */
  function sameProgress(a, b) {
    var keys = function (p) { return Object.keys(p.parts).filter(function (k) { return p.parts[k] === true; }).sort().join(','); };
    return keys(a) === keys(b) && a.quizBest === b.quizBest && a.pretest === b.pretest;
  }

  /** The store for one chapter: its storage key, its parts, and pure updates. */
  function forChapter(id) {
    if (!Object.prototype.hasOwnProperty.call(CHAPTERS, id)) throw new RangeError('unknown chapter: ' + id);
    var KEY = KEY_PREFIX + id;
    var PARTS = CHAPTERS[id].parts;
    var TOTAL = CHAPTERS[id].quizTotal;

    /** A score this chapter's quiz can actually give. */
    function isChapterScore(value) {
      return isScore(value) && value <= TOTAL;
    }

    /** Accepts anything parsed from storage and keeps only known, well-typed fields. */
    function sanitize(raw) {
      if (!raw || typeof raw !== 'object') return empty();
      var parts = {};
      PARTS.forEach(function (part) {
        if (raw.parts && raw.parts[part] === true) parts[part] = true;
      });
      return { parts: parts, quizBest: isChapterScore(raw.quizBest) ? raw.quizBest : null, pretest: isChapterScore(raw.pretest) ? raw.pretest : null };
    }

    function withPart(progress, part) {
      if (PARTS.indexOf(part) === -1) throw new RangeError('unknown part: ' + part);
      var parts = Object.assign({}, progress.parts);
      parts[part] = true;
      return { parts: parts, quizBest: progress.quizBest, pretest: progress.pretest };
    }

    function withQuizScore(progress, score) {
      if (!isChapterScore(score)) throw new RangeError('bad score');
      var marked = withPart(progress, 'quiz');
      var best = progress.quizBest === null ? score : Math.max(progress.quizBest, score);
      return { parts: marked.parts, quizBest: best, pretest: progress.pretest };
    }

    /** The warm-up quiz at the start of a chapter: its latest score, kept apart from the quiz part. */
    function withPretest(progress, score) {
      if (!isChapterScore(score)) throw new RangeError('bad score');
      return { parts: Object.assign({}, progress.parts), quizBest: progress.quizBest, pretest: score };
    }

    /**
     * Combines this browser's copy with the account's copy. Parts only ever get done and the
     * best score only rises, so the union and the maximum lose nothing; the warm-up keeps
     * `a`'s score (this browser's) when it has one.
     */
    function merge(a, b) {
      var x = sanitize(a), y = sanitize(b);
      var parts = Object.assign({}, y.parts, x.parts);
      var best = x.quizBest === null ? y.quizBest : y.quizBest === null ? x.quizBest : Math.max(x.quizBest, y.quizBest);
      return { parts: parts, quizBest: best, pretest: x.pretest !== null ? x.pretest : y.pretest };
    }

    function countDone(progress) {
      return PARTS.filter(function (part) { return progress.parts[part] === true; }).length;
    }

    function load(storage) {
      try {
        return sanitize(JSON.parse(storage.getItem(KEY)));
      } catch (error) {
        return empty();
      }
    }

    function save(storage, progress) {
      try {
        storage.setItem(KEY, JSON.stringify(progress));
        return true;
      } catch (error) {
        return false;
      }
    }

    return Object.freeze({
      ID: id,
      KEY: KEY,
      NUMERAL: CHAPTERS[id].numeral,
      TOPIC: CHAPTERS[id].topic,
      PARTS: PARTS,
      QUIZ_TOTAL: TOTAL,
      empty: empty,
      sanitize: sanitize,
      withPart: withPart,
      withQuizScore: withQuizScore,
      withPretest: withPretest,
      merge: merge,
      countDone: countDone,
      load: load,
      save: save
    });
  }

  // The module itself is Capitulum I's store, plus the way to reach the others.
  return Object.freeze(Object.assign({}, forChapter(DEFAULT_CHAPTER), {
    DEFAULT_CHAPTER: DEFAULT_CHAPTER,
    LEGACY_KEYS: LEGACY_KEYS,
    CHAPTER_IDS: Object.freeze(Object.keys(CHAPTERS)),
    forChapter: forChapter,
    sameProgress: sameProgress
  }));
});

/* Browser: the shared stores and the elements that display them. */
(function () {
  'use strict';
  if (typeof window === 'undefined' || !window.ProgressCore) return;

  var core = window.ProgressCore;
  var storage = null;
  try {
    storage = window.localStorage;
  } catch (error) {
    storage = null;
  }
  try {
    if (storage) core.LEGACY_KEYS.forEach(function (key) { storage.removeItem(key); });
  } catch (error) { /* nothing to clean up */ }

  /** Chapter id -> { api, state }, filled the first time a chapter is needed. */
  var stores = {};
  var pageChapter = document.body.getAttribute('data-chapter') || core.DEFAULT_CHAPTER;

  function storeFor(id) {
    if (!stores[id]) {
      var api = core.forChapter(id);
      stores[id] = { api: api, state: storage ? api.load(storage) : api.empty() };
    }
    return stores[id];
  }

  function chapterOf(el) {
    var scope = el.closest('[data-chapter]');
    return scope ? scope.getAttribute('data-chapter') : core.DEFAULT_CHAPTER;
  }

  function labelFor(done, total) {
    if (done === 0) return 'Not started';
    if (done === total) return 'Chapter complete';
    return done + ' of ' + total + ' parts done';
  }

  /** Calls fn(element, store, doneCount) for every element matching selector. */
  function each(selector, fn) {
    document.querySelectorAll(selector).forEach(function (el) {
      var store = storeFor(chapterOf(el));
      fn(el, store, store.api.countDone(store.state));
    });
  }

  function render() {
    each('[data-progress-meter], [data-progress-ring]', function (el, store, done) {
      el.style.setProperty('--value', String(done / store.api.PARTS.length));
    });
    each('[data-progress-label]', function (el, store, done) {
      el.textContent = labelFor(done, store.api.PARTS.length);
    });
    each('[data-progress-count]', function (el, store, done) {
      el.textContent = String(done);
    });
    each('[data-progress-go]', function (el, store, done) {
      var total = store.api.PARTS.length;
      el.textContent = done === 0 ? 'Start chapter' : done === total ? 'Review chapter' : 'Continue';
    });
    each('[data-progress-part]', function (el, store) {
      var isDone = store.state.parts[el.getAttribute('data-progress-part')] === true;
      el.classList.toggle('is-done', isDone);
      var status = el.querySelector('[data-progress-status]');
      if (status) status.textContent = isDone ? 'done' : 'not done';
    });
    each('[data-progress-best]', function (el, store) {
      var best = store.state.quizBest;
      el.textContent = best === null ? 'Not taken yet' : best + ' of ' + store.api.QUIZ_TOTAL;
    });
    each('[data-progress-pretest]', function (el, store) {
      var score = store.state.pretest;
      el.textContent = score === null ? 'Not taken yet' : score + ' of ' + store.api.QUIZ_TOTAL;
    });
  }

  // account.js listens for this to copy the change to the signed-in account.
  function announce(id, state) {
    window.dispatchEvent(new CustomEvent('curatores:progress', { detail: { chapter: id, state: state } }));
  }

  function commit(next) {
    var store = storeFor(pageChapter);
    stores[pageChapter] = { api: store.api, state: next };
    if (storage) store.api.save(storage, next);
    render();
    announce(pageChapter, next);
  }

  // Lesson scripts report to the chapter the page belongs to.
  window.CuratoresProgress = Object.freeze({
    get: function () { return storeFor(pageChapter).state; },
    markPart: function (part) {
      var store = storeFor(pageChapter);
      if (store.state.parts[part] !== true) commit(store.api.withPart(store.state, part));
    },
    recordQuiz: function (score) {
      var store = storeFor(pageChapter);
      commit(store.api.withQuizScore(store.state, score));
    },
    recordPretest: function (score) {
      var store = storeFor(pageChapter);
      commit(store.api.withPretest(store.state, score));
    },
    /** Re-reads every chapter from storage, after account.js has merged the account's copy in. */
    reload: function () {
      Object.keys(stores).forEach(function (id) {
        var api = stores[id].api;
        stores[id] = { api: api, state: storage ? api.load(storage) : stores[id].state };
      });
      render();
    }
  });

  // Another tab may finish a part; keep this page in step.
  window.addEventListener('storage', function (event) {
    if (!storage) return;
    Object.keys(stores).forEach(function (id) {
      var api = stores[id].api;
      if (event.key === api.KEY) stores[id] = { api: api, state: api.load(storage) };
    });
    render();
  });

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', render);
  else render();
})();
