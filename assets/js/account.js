/*
  Accounts on every page: the header shows who is signed in, and chapter progress is
  copied to the account so it follows the student to any device.
  The Supabase library (about 220 KB) is only fetched when someone is signed in, is
  arriving from an email link, or is on the account page.
  Exposes window.CuratoresAccount for account-page.js.

  Shared computers: a log-in lasts until the browser closes (sessionStorage) unless the
  student ticks "Keep me logged in"; logging out clears this browser's progress; and
  progress left here by someone else only joins an account that was just made.
*/
(function () {
  'use strict';

  var config = window.CURATORES_SUPABASE || {};
  var rules = window.AccountRules;
  var SDK_SRC = 'assets/js/vendor/supabase-2.119.0.min.js';
  var AUTH_KEY = 'curatores:auth';
  var NAME_KEY = 'curatores:username';
  var REMEMBER_KEY = 'curatores:remember';
  var OWNER_KEY = 'curatores:progress-owner';
  var PUSH_DELAY_MS = 800;
  var enabled = Boolean(config.url && config.anonKey);
  var onAccountPage = Boolean(document.querySelector('[data-account-page]'));

  function store(name) {
    try { return window[name]; } catch (error) { return null; }
  }
  var local = store('localStorage');
  var session = store('sessionStorage');

  function read(key) {
    try { return local ? local.getItem(key) : null; } catch (error) { return null; }
  }
  function write(key, value) {
    try {
      if (!local) return;
      if (value === null) local.removeItem(key);
      else local.setItem(key, value);
    } catch (error) { /* private mode: nothing is remembered between visits */ }
  }

  /**
   * Where the session (and the cached username) live: localStorage when the student chose
   * "Keep me logged in", otherwise sessionStorage, which the browser empties when it closes.
   */
  var authStorage = {
    getItem: function (key) {
      try {
        var value = session ? session.getItem(key) : null;
        return value !== null ? value : read(key);
      } catch (error) { return null; }
    },
    setItem: function (key, value) {
      try {
        if (read(REMEMBER_KEY) === '1' || !session) {
          write(key, value);
          if (session) session.removeItem(key);
        } else {
          session.setItem(key, value);
          write(key, null);
        }
      } catch (error) { /* storage full or blocked: the session lasts for this page only */ }
    },
    removeItem: function (key) {
      try { if (session) session.removeItem(key); } catch (error) { /* nothing to remove */ }
      write(key, null);
    }
  };

  // ---------------------------------------------------------------- the header
  function showUser(name) {
    document.querySelectorAll('[data-account-login], [data-account-join]').forEach(function (el) { el.hidden = Boolean(name); });
    document.querySelectorAll('[data-account-user]').forEach(function (el) { el.hidden = !name; });
    document.querySelectorAll('[data-account-name]').forEach(function (el) { el.textContent = name || ''; });
  }

  // ---------------------------------------------------------------- progress sync
  var core = window.ProgressCore;
  var sessionUser = null;   // the signed-in account
  var syncedUser = null;    // set once its first sync is done; live saving waits for it
  var pending = {};

  function toRow(userId, chapter, state) {
    return { user_id: userId, chapter: chapter, parts: state.parts, quiz_best: state.quizBest, pretest: state.pretest, updated_at: new Date().toISOString() };
  }

  /**
   * Merges the account's copy of every chapter with this browser's and saves the result to
   * both. This browser's copy only counts when it belongs to this account (see claimsLocalProgress);
   * otherwise it is replaced by the account's.
   */
  function syncAll(client, user) {
    if (!core || !rules) return Promise.resolve();
    var claim = rules.claimsLocalProgress({ userId: user.id, owner: read(OWNER_KEY), createdAt: user.created_at, now: Date.now() });
    return client.from('progress').select('chapter, parts, quiz_best, pretest').then(function (res) {
      if (res.error) throw res.error;
      var remote = {};
      res.data.forEach(function (row) { remote[row.chapter] = row; });
      var uploads = [];
      core.CHAPTER_IDS.forEach(function (id) {
        var api = core.forChapter(id);
        var current = local ? api.load(local) : api.empty();
        var row = remote[id];
        var theirs = row ? api.sanitize({ parts: row.parts, quizBest: row.quiz_best, pretest: row.pretest }) : api.empty();
        var merged = api.merge(claim ? current : api.empty(), theirs);
        if (local && !core.sameProgress(merged, current)) api.save(local, merged);
        if (!core.sameProgress(merged, theirs)) uploads.push(toRow(user.id, id, merged));
      });
      write(OWNER_KEY, user.id);
      if (window.CuratoresProgress) window.CuratoresProgress.reload();
      if (!uploads.length) return null;
      return client.from('progress').upsert(uploads, { onConflict: 'user_id,chapter' }).then(function (up) {
        if (up.error) throw up.error;
      });
    });
  }

  function pushChapter(client, chapter, state) {
    clearTimeout(pending[chapter]);
    pending[chapter] = setTimeout(function () {
      delete pending[chapter];
      if (!syncedUser) return;
      client.from('progress').upsert([toRow(syncedUser, chapter, state)], { onConflict: 'user_id,chapter' }).then(function (res) {
        if (res.error) console.error('Could not save progress to the account', res.error.message);
      });
    }, PUSH_DELAY_MS);
  }

  /** Removes this browser's copy of the chapters, so the next person on a shared computer starts clean. */
  function clearLocalProgress() {
    if (!core || !local) return;
    core.CHAPTER_IDS.forEach(function (id) { write(core.forChapter(id).KEY, null); });
    write(OWNER_KEY, null);
    if (window.CuratoresProgress) window.CuratoresProgress.reload();
  }

  // ---------------------------------------------------------------- the session
  var clientPromise = null;
  var currentUser = null;
  var listeners = [];

  function loadSdk() {
    if (window.supabase) return Promise.resolve(window.supabase);
    return new Promise(function (resolve, reject) {
      var script = document.createElement('script');
      script.src = SDK_SRC;
      script.onload = function () { resolve(window.supabase); };
      script.onerror = function () { reject(new Error('The sign-in library did not load.')); };
      document.head.appendChild(script);
    });
  }

  function getClient() {
    if (!enabled) return Promise.resolve(null);
    if (!clientPromise) {
      clientPromise = loadSdk().then(function (sdk) {
        var client = sdk.createClient(config.url, config.anonKey, {
          auth: {
            persistSession: true, autoRefreshToken: true, detectSessionInUrl: true,
            flowType: 'implicit', storageKey: AUTH_KEY, storage: authStorage
          }
        });
        client.auth.onAuthStateChange(function (event, current) {
          // Supabase holds its own lock while this runs; the work waits until it is released.
          setTimeout(function () { handleSession(client, event, current); }, 0);
        });
        return client;
      });
    }
    return clientPromise;
  }

  function profileName(client, userId) {
    return client.from('profiles').select('username').eq('id', userId).maybeSingle().then(function (res) {
      if (res.error) throw res.error;
      return res.data ? res.data.username : null;
    });
  }

  function handleSession(client, event, current) {
    var user = current && current.user;
    currentUser = user || null;
    if (!user) {
      sessionUser = null;
      syncedUser = null;
      authStorage.removeItem(NAME_KEY);
      showUser(null);
    } else if (sessionUser !== user.id) {
      sessionUser = user.id;
      syncedUser = null;
      profileName(client, user.id).then(function (name) {
        var shown = name || 'Your account';
        authStorage.setItem(NAME_KEY, shown);
        showUser(shown);
      }).catch(function (error) { console.error('Could not read the profile', error.message || error); });
      syncAll(client, user).then(function () {
        if (sessionUser === user.id) syncedUser = user.id;
        window.dispatchEvent(new CustomEvent('curatores:synced'));
      }).catch(function (error) { console.error('Could not sync progress', error.message || error); });
    }
    listeners.forEach(function (fn) { fn(event, current); });
  }

  window.addEventListener('curatores:progress', function (event) {
    if (!syncedUser || !clientPromise) return;
    clientPromise.then(function (client) { pushChapter(client, event.detail.chapter, event.detail.state); });
  });

  window.CuratoresAccount = Object.freeze({
    enabled: enabled,
    getClient: getClient,
    /** Calls fn(event, session) on every change. */
    onChange: function (fn) { listeners.push(fn); },
    /** "Keep me logged in": set before signing in; the session is then saved where it says. */
    setRemember: function (on) { write(REMEMBER_KEY, on ? '1' : null); },
    /** Saves everything to the account, signs out, and clears this browser's copy. */
    signOut: function () {
      return getClient().then(function (client) {
        if (!client) return null;
        var flush = syncedUser && currentUser ? syncAll(client, currentUser).catch(function () { return null; }) : Promise.resolve();
        return flush.then(function () { return client.auth.signOut(); }).then(function () {
          clearLocalProgress();
          write(REMEMBER_KEY, null);
        });
      });
    }
  });

  // ---------------------------------------------------------------- start
  if (!enabled) {
    // Until Supabase is set up, the header works as before: no "Log in", and "Join" leads to the consultation form.
    document.querySelectorAll('[data-account-login]').forEach(function (el) { el.hidden = true; });
    document.querySelectorAll('a[data-account-join], [data-account-join] a').forEach(function (a) { a.setAttribute('href', 'contact.html'); });
    return;
  }
  var hasSession = Boolean(authStorage.getItem(AUTH_KEY));
  var cachedName = authStorage.getItem(NAME_KEY);
  if (hasSession && cachedName) showUser(cachedName);
  var arrivingFromEmail = /access_token=|error_description=|type=recovery/.test(window.location.hash);
  if (hasSession || arrivingFromEmail || onAccountPage) {
    getClient().catch(function (error) { console.error(error.message); });
  }
})();
