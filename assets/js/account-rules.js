/*
  Account form rules with no DOM access, shared by the browser (window.AccountRules),
  the log-in function (api/login.js) and the Node tests (module.exports).
*/
(function (root, factory) {
  var api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.AccountRules = api;
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var USERNAME = /^[A-Za-z0-9_]+$/;
  var EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  var LIMITS = Object.freeze({ usernameMin: 3, usernameMax: 20, email: 254, passwordMin: 8, passwordMax: 72 });

  /** @param {string} name @returns {string} a message, or '' when the username is fine */
  function usernameProblem(name) {
    var v = String(name || '').trim();
    if (!v) return 'Choose a username.';
    if (v.length < LIMITS.usernameMin || v.length > LIMITS.usernameMax) return 'Usernames are 3 to 20 characters long.';
    if (!USERNAME.test(v)) return 'Use only letters, numbers and underscores.';
    return '';
  }

  /** Any address is accepted: school Google accounts often don't end in @gmail.com. */
  function emailProblem(email) {
    var v = String(email || '').trim();
    if (!v) return 'Enter your email address.';
    if (v.length > LIMITS.email || !EMAIL.test(v)) return 'Enter an email address like name@example.com.';
    return '';
  }

  /** 72 is the most a bcrypt password hash reads, so longer passwords would be cut silently. */
  function passwordProblem(password) {
    var v = String(password || '');
    if (!v) return 'Choose a password.';
    if (v.length < LIMITS.passwordMin) return 'Use at least 8 characters.';
    if (v.length > LIMITS.passwordMax) return 'Use 72 characters or fewer.';
    return '';
  }

  /**
   * @param {{username?: string, email?: string, password?: string, confirm?: string}} values
   * @returns {Object<string, string>} field name to message; empty when every field is fine
   */
  function signUpProblems(values) {
    var v = values || {};
    var problems = {};
    var checks = { username: usernameProblem(v.username), email: emailProblem(v.email), password: passwordProblem(v.password) };
    Object.keys(checks).forEach(function (field) {
      if (checks[field]) problems[field] = checks[field];
    });
    if (!problems.password && v.confirm !== undefined && v.confirm !== v.password) {
      problems.confirm = 'The passwords don’t match.';
    }
    return problems;
  }

  /**
   * What the log-in box holds: an email goes straight to Supabase, a username goes
   * through /api/login, which looks the email up without ever showing it.
   * @returns {{kind: 'email'|'username'|'invalid', value: string}}
   */
  function loginTarget(identifier) {
    var v = String(identifier || '').trim();
    if (v.indexOf('@') !== -1) return { kind: emailProblem(v) ? 'invalid' : 'email', value: v };
    return { kind: usernameProblem(v) ? 'invalid' : 'username', value: v };
  }

  // A sign-up link re-sent this long after the account was made means the address was used
  // to sign up twice. Supabase keeps the first sign-up's password, so whoever opens the link
  // (the email's real owner) must choose a new one.
  var RESIGNUP_GAP_MS = 30 * 60 * 1000;
  // Progress nobody owns yet joins an account made within this time: the student who was
  // learning before signing up. An older account on a shared computer doesn't take it.
  var NEW_ACCOUNT_MS = 2 * 60 * 60 * 1000;

  /**
   * @param {{created_at?: string, confirmation_sent_at?: string}|null} user the signed-in Supabase user
   * @param {boolean} fromSignupLink whether the page was opened from a sign-up confirmation link
   */
  function needsNewPassword(user, fromSignupLink) {
    if (!fromSignupLink || !user) return false;
    var created = Date.parse(user.created_at);
    var sent = Date.parse(user.confirmation_sent_at);
    if (!isFinite(created) || !isFinite(sent)) return false;
    return sent - created > RESIGNUP_GAP_MS;
  }

  /**
   * Whether this browser's chapter progress may be merged into the account signing in.
   * @param {{userId: string, owner: (string|null), createdAt: (string|undefined), now: number}} o
   *   owner is the account the progress was last synced with, if any
   */
  function claimsLocalProgress(o) {
    if (o.owner) return o.owner === o.userId;
    var created = Date.parse(o.createdAt);
    return isFinite(created) && o.now - created < NEW_ACCOUNT_MS;
  }

  return Object.freeze({
    LIMITS: LIMITS,
    needsNewPassword: needsNewPassword,
    claimsLocalProgress: claimsLocalProgress,
    usernameProblem: usernameProblem,
    emailProblem: emailProblem,
    passwordProblem: passwordProblem,
    signUpProblems: signUpProblems,
    loginTarget: loginTarget
  });
});
