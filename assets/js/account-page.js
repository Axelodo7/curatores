/*
  The account page: create an account (username, email, password), log in with a username
  or email, reset a forgotten password, and, once signed in, see the progress saved to
  the account. The session itself lives in account.js (window.CuratoresAccount).
*/
(function () {
  'use strict';

  var page = document.querySelector('[data-account-page]');
  var account = window.CuratoresAccount;
  var rules = window.AccountRules;
  if (!page || !account || !rules) return;

  var MESSAGES = {
    'invalid-login': 'That username or password isn’t right.',
    'email-not-confirmed': 'Confirm your email first: open the link we sent when you signed up.',
    'rate-limited': 'Too many tries. Wait a few minutes, then try again.',
    unavailable: 'We couldn’t reach the sign-in service. Try again in a moment.'
  };

  var panels = Array.prototype.slice.call(page.querySelectorAll('[data-state]'));
  var tabs = Array.prototype.slice.call(page.querySelectorAll('[data-tab]'));
  var recovering = false;
  // Read before the Supabase library tidies the address bar.
  var fromSignupLink = /(^|[#&])type=signup(&|$)/.test(window.location.hash);

  function show(state) {
    panels.forEach(function (panel) { panel.hidden = panel.getAttribute('data-state') !== state; });
    var heading = page.querySelector('[data-state="' + state + '"] [data-focus]');
    if (heading && document.activeElement !== document.body) heading.focus({ preventScroll: true });
  }

  function selectTab(name) {
    tabs.forEach(function (tab) {
      var on = tab.getAttribute('data-tab') === name;
      tab.setAttribute('aria-selected', String(on));
      tab.tabIndex = on ? 0 : -1;
      document.getElementById(tab.getAttribute('aria-controls')).hidden = !on;
    });
  }

  // ---------------------------------------------------------------- form helpers
  function field(form, name) {
    return form.elements[name];
  }

  function setErrors(form, errors) {
    form.querySelectorAll('[data-error-for]').forEach(function (p) {
      var name = p.getAttribute('data-error-for');
      var message = errors[name] || '';
      p.textContent = message;
      var input = field(form, name);
      if (input) {
        if (message) input.setAttribute('aria-invalid', 'true');
        else input.removeAttribute('aria-invalid');
      }
    });
    var first = Object.keys(errors)[0];
    if (first && field(form, first)) field(form, first).focus();
  }

  function setStatus(form, message) {
    form.querySelector('[data-status]').textContent = message || '';
  }

  function busy(form, on) {
    var button = form.querySelector('[type="submit"]');
    button.disabled = on;
    button.classList.toggle('is-busy', on);
  }

  function values(form) {
    var out = {};
    Array.prototype.forEach.call(form.elements, function (el) { if (el.name) out[el.name] = el.value; });
    return out;
  }

  function here() {
    return window.location.origin + window.location.pathname;
  }

  // ---------------------------------------------------------------- create an account
  function onSignUp(client, form) {
    form.addEventListener('submit', function (event) {
      event.preventDefault();
      var v = values(form);
      var problems = rules.signUpProblems(v);
      setErrors(form, problems);
      setStatus(form, '');
      if (Object.keys(problems).length) return;
      var username = v.username.trim();
      var email = v.email.trim();
      busy(form, true);
      client.rpc('username_available', { name: username }).then(function (res) {
        if (res.error) throw res.error;
        if (!res.data) {
          setErrors(form, { username: 'That username is taken. Try another.' });
          return null;
        }
        return client.auth.signUp({ email: email, password: v.password, options: { data: { username: username }, emailRedirectTo: here() } })
          .then(function (result) {
            if (result.error) {
              var message = String(result.error.message || '');
              if (/database error saving new user/i.test(message)) setErrors(form, { username: 'That username was just taken. Try another.' });
              else if (/registered|exists/i.test(message)) setErrors(form, { email: 'An account already uses that email. Log in instead.' });
              else if (/password/i.test(message)) setErrors(form, { password: message });
              else setStatus(form, MESSAGES.unavailable);
              return;
            }
            form.reset();
            if (!result.data.session) {
              page.querySelector('[data-sent-to]').textContent = email;
              show('check-email');
            }
          });
      }).catch(function () {
        setStatus(form, MESSAGES.unavailable);
      }).then(function () { busy(form, false); });
    });
  }

  // ---------------------------------------------------------------- log in
  function signInWithUsername(client, username, password) {
    return fetch('/api/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: username, password: password })
    }).then(function (response) {
      return response.json().catch(function () { return {}; }).then(function (body) {
        if (response.ok && body.session) return client.auth.setSession(body.session).then(function (res) { return res.error ? 'unavailable' : null; });
        return MESSAGES[body.error] ? body.error : 'unavailable';
      });
    });
  }

  function signInWithEmail(client, email, password) {
    return client.auth.signInWithPassword({ email: email, password: password }).then(function (res) {
      if (!res.error) return null;
      var code = res.error.code || '';
      if (code === 'email_not_confirmed') return 'email-not-confirmed';
      if (code === 'over_request_rate_limit' || res.error.status === 429) return 'rate-limited';
      if (code === 'invalid_credentials' || res.error.status === 400) return 'invalid-login';
      return 'unavailable';
    });
  }

  function onLogIn(client, form) {
    form.addEventListener('submit', function (event) {
      event.preventDefault();
      var v = values(form);
      var target = rules.loginTarget(v.identifier);
      var errors = {};
      if (target.kind === 'invalid') errors.identifier = target.value ? 'Enter your username or the email you signed up with.' : 'Enter your username or email.';
      if (!v.password) errors.password = 'Enter your password.';
      setErrors(form, errors);
      setStatus(form, '');
      if (Object.keys(errors).length) return;
      account.setRemember(form.elements.remember.checked);
      busy(form, true);
      var attempt = target.kind === 'email'
        ? signInWithEmail(client, target.value, v.password)
        : signInWithUsername(client, target.value, v.password);
      attempt.catch(function () { return 'unavailable'; }).then(function (problem) {
        busy(form, false);
        if (problem) setStatus(form, MESSAGES[problem]);
        else form.reset();
      });
    });
  }

  // ---------------------------------------------------------------- forgotten and new passwords
  function onForgot(client, form) {
    form.addEventListener('submit', function (event) {
      event.preventDefault();
      var email = values(form).email.trim();
      var problem = rules.emailProblem(email);
      setErrors(form, problem ? { email: problem } : {});
      if (problem) return;
      busy(form, true);
      client.auth.resetPasswordForEmail(email, { redirectTo: here() }).then(function (res) {
        busy(form, false);
        if (res.error && res.error.status === 429) return setStatus(form, MESSAGES['rate-limited']);
        // The same answer whether or not an account uses the address, so it can't be used to find accounts.
        form.reset();
        page.querySelector('[data-sent-to]').textContent = email;
        show('check-email');
      }).catch(function () {
        busy(form, false);
        setStatus(form, MESSAGES.unavailable);
      });
    });
  }

  function onNewPassword(client, form) {
    form.addEventListener('submit', function (event) {
      event.preventDefault();
      var v = values(form);
      var errors = {};
      var problem = rules.passwordProblem(v.password);
      if (problem) errors.password = problem;
      else if (v.password !== v.confirm) errors.confirm = 'The passwords don’t match.';
      setErrors(form, errors);
      if (Object.keys(errors).length) return;
      busy(form, true);
      client.auth.updateUser({ password: v.password }).then(function (res) {
        busy(form, false);
        if (res.error) return setStatus(form, /different/i.test(res.error.message) ? 'Choose a password you haven’t used before.' : MESSAGES.unavailable);
        recovering = false;
        fromSignupLink = false;
        page.querySelector('[data-resignup-note]').hidden = true;
        form.reset();
        client.auth.getSession().then(function (s) { render(client, s.data.session); });
      });
    });
  }

  // ---------------------------------------------------------------- signed in
  function chapterSummaries() {
    var core = window.ProgressCore;
    var list = page.querySelector('[data-saved-progress]');
    if (!core || !list) return;
    var storage = null;
    try { storage = window.localStorage; } catch (error) { storage = null; }
    list.innerHTML = core.CHAPTER_IDS.map(function (id) {
      var api = core.forChapter(id);
      var state = storage ? api.load(storage) : api.empty();
      var done = api.countDone(state);
      var score = function (n) { return n === null ? '–' : n + ' of ' + api.QUIZ_TOTAL; };
      return '<li><a href="' + id + '.html"><b>Capitulum ' + api.NUMERAL + '</b>' +
        '<span>' + done + ' of ' + api.PARTS.length + ' parts done</span>' +
        '<span>Warm-up ' + score(state.pretest) + ' · Best quiz ' + score(state.quizBest) + '</span></a></li>';
    }).join('');
  }

  function render(client, session) {
    if (session && fromSignupLink && rules.needsNewPassword(session.user, true)) {
      recovering = true;
      page.querySelector('[data-resignup-note]').hidden = false;
    }
    if (recovering) return show('recovery');
    if (!session) return show('signed-out');
    page.querySelector('[data-user-email]').textContent = session.user.email || '';
    page.querySelector('[data-user-name]').textContent = (session.user.user_metadata && session.user.user_metadata.username) || '';
    client.from('profiles').select('username').eq('id', session.user.id).maybeSingle().then(function (res) {
      if (res.data && res.data.username) page.querySelector('[data-user-name]').textContent = res.data.username;
    });
    chapterSummaries();
    show('signed-in');
  }

  // ---------------------------------------------------------------- start
  if (!account.enabled) {
    show('off');
    return;
  }
  selectTab(/create|join|signup/.test(window.location.hash) ? 'create' : 'login');
  tabs.forEach(function (tab) {
    tab.addEventListener('click', function () { selectTab(tab.getAttribute('data-tab')); });
    tab.addEventListener('keydown', function (event) {
      if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
      var next = tabs[(tabs.indexOf(tab) + 1) % tabs.length];
      selectTab(next.getAttribute('data-tab'));
      next.focus();
    });
  });
  page.querySelectorAll('[data-go]').forEach(function (link) {
    link.addEventListener('click', function (event) {
      event.preventDefault();
      var where = link.getAttribute('data-go');
      if (where === 'forgot') show('forgot');
      else { show('signed-out'); selectTab(where); }
    });
  });
  // The account's saved progress arrives a moment after sign-in.
  window.addEventListener('curatores:synced', chapterSummaries);

  account.getClient().then(function (client) {
    onSignUp(client, page.querySelector('[data-form="create"]'));
    onLogIn(client, page.querySelector('[data-form="login"]'));
    onForgot(client, page.querySelector('[data-form="forgot"]'));
    onNewPassword(client, page.querySelector('[data-form="recovery"]'));
    page.querySelector('[data-sign-out]').addEventListener('click', function () {
      account.signOut().then(function () { show('signed-out'); selectTab('login'); });
    });
    account.onChange(function (event, session) {
      if (event === 'PASSWORD_RECOVERY') recovering = true;
      render(client, session);
    });
    return client.auth.getSession().then(function (res) { render(client, res.data.session); });
  }).catch(function () {
    show('unavailable');
  });
})();
