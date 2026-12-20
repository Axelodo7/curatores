const test = require('node:test');
const assert = require('node:assert/strict');
const rules = require('../assets/js/account-rules.js');

test('usernames are 3 to 20 letters, numbers or underscores', () => {
  assert.equal(rules.usernameProblem('livia_d'), '');
  assert.equal(rules.usernameProblem('Cicero63'), '');
  assert.match(rules.usernameProblem(''), /Choose a username/);
  assert.match(rules.usernameProblem('ab'), /3 to 20/);
  assert.match(rules.usernameProblem('a'.repeat(21)), /3 to 20/);
  assert.match(rules.usernameProblem('livia d'), /letters, numbers/);
  assert.match(rules.usernameProblem('livia@rome'), /letters, numbers/);
});

test('any well-formed email address is accepted, not only Gmail', () => {
  assert.equal(rules.emailProblem('livia@gmail.com'), '');
  assert.equal(rules.emailProblem('livia.d@school.k12.us'), '');
  assert.match(rules.emailProblem(''), /Enter your email/);
  assert.match(rules.emailProblem('livia@gmail'), /like name@example.com/);
  assert.match(rules.emailProblem('livia gmail.com'), /like name@example.com/);
  assert.match(rules.emailProblem(`${'a'.repeat(250)}@x.com`), /like name@example.com/);
});

test('passwords are 8 to 72 characters', () => {
  assert.equal(rules.passwordProblem('salve123'), '');
  assert.match(rules.passwordProblem(''), /Choose a password/);
  assert.match(rules.passwordProblem('short'), /at least 8/);
  assert.match(rules.passwordProblem('x'.repeat(73)), /72 characters or fewer/);
});

test('sign-up checks every field and that the passwords match', () => {
  const ok = { username: 'livia_d', email: 'livia@gmail.com', password: 'salve123', confirm: 'salve123' };
  assert.deepEqual(rules.signUpProblems(ok), {});
  assert.deepEqual(Object.keys(rules.signUpProblems({})).sort(), ['email', 'password', 'username']);
  assert.match(rules.signUpProblems({ ...ok, confirm: 'salve124' }).confirm, /don’t match/);
  // whitespace around a username or email is forgiven; a password is taken as typed
  assert.deepEqual(rules.signUpProblems({ ...ok, username: ' livia_d ', email: ' livia@gmail.com ' }), {});
});

test('the log-in box takes a username or an email', () => {
  assert.deepEqual(rules.loginTarget('livia@gmail.com'), { kind: 'email', value: 'livia@gmail.com' });
  assert.deepEqual(rules.loginTarget('  Livia_D '), { kind: 'username', value: 'Livia_D' });
  assert.deepEqual(rules.loginTarget('no spaces allowed'), { kind: 'invalid', value: 'no spaces allowed' });
  assert.deepEqual(rules.loginTarget(''), { kind: 'invalid', value: '' });
});

test('a confirmation link for an older, re-sent sign-up asks for a new password', () => {
  const at = (iso) => ({ created_at: '2026-11-19T10:00:00Z', confirmation_sent_at: iso });
  // the usual case: the link was sent when the account was made
  assert.equal(rules.needsNewPassword(at('2026-11-19T10:00:02Z'), true), false);
  // someone signed up with this email hours earlier; the link was re-sent to its owner now
  assert.equal(rules.needsNewPassword(at('2026-11-19T14:00:00Z'), true), true);
  // only when the page was reached from a sign-up link, and never on missing data
  assert.equal(rules.needsNewPassword(at('2026-11-19T14:00:00Z'), false), false);
  assert.equal(rules.needsNewPassword({ created_at: '2026-11-19T10:00:00Z' }, true), false);
  assert.equal(rules.needsNewPassword(null, true), false);
});

test('progress in this browser joins only its owner’s account or a brand-new one', () => {
  const now = Date.parse('2026-11-19T12:00:00Z');
  const base = { userId: 'u1', now };
  assert.equal(rules.claimsLocalProgress({ ...base, owner: 'u1', createdAt: '2025-01-01T00:00:00Z' }), true);
  assert.equal(rules.claimsLocalProgress({ ...base, owner: 'u2', createdAt: '2026-11-19T11:59:00Z' }), false);
  // nobody owns it yet: a new account takes it, an existing account on a shared computer doesn't
  assert.equal(rules.claimsLocalProgress({ ...base, owner: null, createdAt: '2026-11-19T11:30:00Z' }), true);
  assert.equal(rules.claimsLocalProgress({ ...base, owner: null, createdAt: '2026-11-18T09:00:00Z' }), false);
  assert.equal(rules.claimsLocalProgress({ ...base, owner: null, createdAt: undefined }), false);
});
