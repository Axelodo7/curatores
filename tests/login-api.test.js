const test = require('node:test');
const assert = require('node:assert/strict');
const { createHandler } = require('../api/login.js');

const ENV = {
  SUPABASE_URL: 'https://abcd1234.supabase.co/',
  SUPABASE_ANON_KEY: 'sb_publishable_test',
  SUPABASE_SERVICE_ROLE_KEY: 'sb_secret_test'
};
const USER_ID = '7d1c7c0e-2f43-4c5e-9c1a-1b2c3d4e5f60';

/** Fakes Supabase: a profiles lookup, the admin user lookup and the password grant. */
function setup(options = {}) {
  const calls = [];
  const logs = [];
  let clock = 0;
  const json = (status, data) => ({ ok: status >= 200 && status < 300, status, json: async () => data, text: async () => JSON.stringify(data) });
  const handler = createHandler({
    fetchImpl: async (url, init = {}) => {
      calls.push({ url, init });
      if (options.fetchThrows) throw new Error('network down');
      if (url.includes('/rest/v1/profiles')) return json(200, options.noSuchUser ? [] : [{ id: USER_ID }]);
      if (url.includes('/auth/v1/admin/users/')) return json(200, { id: USER_ID, email: 'livia@gmail.com' });
      if (url.includes('/auth/v1/token')) return options.tokenResponse || json(200, { access_token: 'at', refresh_token: 'rt', expires_in: 3600, user: { email: 'livia@gmail.com' } });
      throw new Error('unexpected url ' + url);
    },
    env: 'env' in options ? options.env : ENV,
    now: () => clock,
    log: (...args) => logs.push(args)
  });
  return { handler, calls, logs, advance: (ms) => { clock += ms; } };
}

function request(overrides = {}) {
  return {
    method: overrides.method || 'POST',
    headers: { origin: 'https://ivcuratores.org', 'x-forwarded-for': '203.0.113.7', ...overrides.headers },
    body: 'body' in overrides ? overrides.body : { username: 'Livia_D', password: 'salve123' }
  };
}

async function call(handler, req) {
  const res = { statusCode: 200, headers: {}, payload: undefined };
  res.setHeader = (k, v) => { res.headers[k] = v; };
  res.status = (code) => { res.statusCode = code; return res; };
  res.json = (data) => { res.payload = data; return res; };
  await handler(req, res);
  return res;
}

test('a username and password sign in, and only the session comes back', async () => {
  const { handler, calls } = setup();
  const res = await call(handler, request());
  assert.equal(res.statusCode, 200);
  assert.deepEqual(res.payload, { success: true, session: { access_token: 'at', refresh_token: 'rt' } });
  assert.doesNotMatch(JSON.stringify(res.payload), /livia@gmail\.com/);
  assert.equal(calls[0].url, 'https://abcd1234.supabase.co/rest/v1/profiles?select=id&username=eq.Livia_D&limit=1');
  assert.equal(calls[0].init.headers.apikey, 'sb_secret_test');
  assert.equal(calls[1].url, `https://abcd1234.supabase.co/auth/v1/admin/users/${USER_ID}`);
  assert.equal(calls[2].url, 'https://abcd1234.supabase.co/auth/v1/token?grant_type=password');
  assert.deepEqual(JSON.parse(calls[2].init.body), { email: 'livia@gmail.com', password: 'salve123' });
  // with a secret key, Supabase is told the student's own address, so its sign-in limits
  // count each student rather than every username log-in coming from Vercel
  assert.equal(calls[2].init.headers.apikey, 'sb_secret_test');
  assert.equal(calls[2].init.headers['Sb-Forwarded-For'], '203.0.113.7');
  assert.equal(res.headers['Cache-Control'], 'no-store');
});

test('a legacy JWT key is sent as the bearer token, and the sign-in uses the public key', async () => {
  const { handler, calls } = setup({ env: { ...ENV, SUPABASE_SERVICE_ROLE_KEY: 'eyJhbGciOi.service' } });
  await call(handler, request());
  assert.equal(calls[0].init.headers.Authorization, 'Bearer eyJhbGciOi.service');
  assert.equal(calls[2].init.headers.apikey, 'sb_publishable_test');
  assert.equal(calls[2].init.headers['Sb-Forwarded-For'], undefined);
});

test('an unknown username and a wrong password get the same answer', async () => {
  const unknown = setup({ noSuchUser: true });
  const a = await call(unknown.handler, request());
  assert.equal(a.statusCode, 401);
  assert.deepEqual(a.payload, { success: false, error: 'invalid-login' });
  assert.equal(unknown.calls.some((c) => c.url.includes('/token')), false);

  const wrong = setup({ tokenResponse: { ok: false, status: 400, json: async () => ({ error_code: 'invalid_credentials', msg: 'Invalid login credentials' }) } });
  const b = await call(wrong.handler, request());
  assert.equal(b.statusCode, 401);
  assert.deepEqual(b.payload, a.payload);
});

test('an unconfirmed email is reported so the page can say to check the inbox', async () => {
  const { handler } = setup({ tokenResponse: { ok: false, status: 400, json: async () => ({ error_code: 'email_not_confirmed' }) } });
  const res = await call(handler, request());
  assert.equal(res.statusCode, 403);
  assert.deepEqual(res.payload, { success: false, error: 'email-not-confirmed' });
});

test('Supabase rate limits and outages are passed on, not mistaken for a wrong password', async () => {
  const limited = setup({ tokenResponse: { ok: false, status: 429, json: async () => ({ error_code: 'over_request_rate_limit' }) } });
  assert.equal((await call(limited.handler, request())).statusCode, 429);
  const down = setup({ fetchThrows: true });
  const res = await call(down.handler, request());
  assert.equal(res.statusCode, 502);
  assert.equal(down.logs.length, 1);
});

test('repeated failures for one username from one address are slowed down', async () => {
  const { handler, calls, advance } = setup({ noSuchUser: true });
  for (let i = 0; i < 10; i++) assert.equal((await call(handler, request())).statusCode, 401);
  const before = calls.length;
  assert.equal((await call(handler, request())).statusCode, 429);
  assert.equal(calls.length, before, 'no Supabase call while throttled');
  // other usernames are not affected, and the limit lifts after the window
  assert.equal((await call(handler, request({ body: { username: 'Marcus', password: 'salve123' } }))).statusCode, 401);
  advance(10 * 60 * 1000 + 1);
  assert.equal((await call(handler, request())).statusCode, 401);
});

test('bad requests are refused before Supabase is asked', async () => {
  const { handler, calls } = setup();
  assert.equal((await call(handler, request({ method: 'GET' }))).statusCode, 405);
  assert.equal((await call(handler, request({ headers: { origin: 'https://evil.example' } }))).statusCode, 403);
  assert.equal((await call(handler, request({ body: { username: 'x', password: 'salve123' } }))).statusCode, 400);
  // a username can't smuggle extra query parameters into the lookup
  assert.equal((await call(handler, request({ body: { username: 'a&username=neq.x', password: 'salve123' } }))).statusCode, 400);
  assert.equal((await call(handler, request({ body: { username: 'Livia_D', password: '' } }))).statusCode, 400);
  assert.equal((await call(handler, request({ body: { username: 'Livia_D', password: 'x'.repeat(73) } }))).statusCode, 400);
  assert.equal((await call(handler, request({ body: '{not json' }))).statusCode, 400);
  assert.equal(calls.length, 0);
});

test('without the Supabase settings the function says it is not configured', async () => {
  const { handler } = setup({ env: {} });
  const res = await call(handler, request());
  assert.equal(res.statusCode, 503);
  assert.deepEqual(res.payload, { success: false, error: 'not-configured' });
});

test('one address trying many usernames is slowed down too', async () => {
  const { handler, calls } = setup({ noSuchUser: true });
  for (let i = 0; i < 30; i++) {
    const res = await call(handler, request({ body: { username: `guess_${i}`, password: 'password1' } }));
    assert.equal(res.statusCode, 401);
  }
  const before = calls.length;
  const res = await call(handler, request({ body: { username: 'guess_30', password: 'password1' } }));
  assert.equal(res.statusCode, 429);
  assert.equal(calls.length, before);
  // another address is unaffected
  assert.equal((await call(handler, request({ headers: { 'x-forwarded-for': '198.51.100.9' }, body: { username: 'guess_31', password: 'password1' } }))).statusCode, 401);
});

test('only the site and this project’s own Vercel addresses may call it', async () => {
  const { handler } = setup();
  for (const origin of ['https://ivcuratores.org', 'https://www.ivcuratores.org', 'https://curatores.vercel.app', 'https://curatores-5l222sxpx-ayyan-zeeshan-s-projects.vercel.app', 'http://127.0.0.1:4190']) {
    assert.equal((await call(handler, request({ headers: { origin } }))).statusCode, 200, origin);
  }
  for (const origin of ['https://curatores-evil.vercel.app', 'https://curatores-x-someone-else.vercel.app', 'https://ivcuratores.org.evil.example']) {
    assert.equal((await call(handler, request({ headers: { origin } }))).statusCode, 403, origin);
  }
});
