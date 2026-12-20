/*
  POST /api/login (Vercel serverless function)
  Signs in with a username and password. Supabase signs people in by email, and every
  account's email stays private: it is looked up here with the secret key, never sent to
  the browser, and only the new session's tokens come back. (Signing in with an email
  goes from the browser straight to Supabase.)

  Needs SUPABASE_URL, SUPABASE_ANON_KEY (the publishable key) and SUPABASE_SERVICE_ROLE_KEY
  (the secret key) on Vercel. Until they are set, it answers 503 "not-configured".
*/
'use strict';

const { usernameProblem, LIMITS } = require('../assets/js/account-rules.js');
const { ALLOWED_ORIGIN } = require('../lib/allowed-origin.js');

// Failed attempts, counted per address and username and per address alone. Per instance: a
// serverless instance is short-lived, so this slows guessing; Supabase's own sign-in limits
// sit behind it (told each student's address through Sb-Forwarded-For).
const THROTTLE = Object.freeze({ perUser: 10, perIp: 30, windowMs: 10 * 60 * 1000, tracked: 5000 });

function parseBody(body) {
  if (body && typeof body === 'object') return body;
  if (typeof body !== 'string') return null;
  try {
    const parsed = JSON.parse(body);
    return parsed && typeof parsed === 'object' ? parsed : null;
  } catch (error) {
    return null;
  }
}

function clientIp(req) {
  return String(req.headers['x-forwarded-for'] || '').split(',')[0].trim() || 'unknown';
}

/** New Supabase keys go in the apikey header alone; legacy JWT keys also need the bearer token. */
function keyHeaders(key) {
  const headers = { apikey: key };
  if (key.startsWith('eyJ')) headers.Authorization = `Bearer ${key}`;
  return headers;
}

/**
 * Builds the handler with its outside dependencies, so tests can supply fakes.
 * @param {{fetchImpl: Function, env: Object, now: () => number, log: Function}} deps
 */
function createHandler(deps) {
  const { fetchImpl, env, now, log } = deps;
  const failures = new Map();

  function recentFailures(key) {
    const cutoff = now() - THROTTLE.windowMs;
    return (failures.get(key) || []).filter((time) => time > cutoff);
  }

  function noteFailure(...keys) {
    keys.forEach((key) => {
      const times = recentFailures(key).concat(now());
      failures.delete(key); // re-inserted last, so the oldest entries are the ones evicted
      failures.set(key, times);
    });
    while (failures.size > THROTTLE.tracked) failures.delete(failures.keys().next().value);
  }

  function reply(res, status, body) {
    res.setHeader('Cache-Control', 'no-store');
    res.status(status).json(body);
  }

  async function findUserId(base, secret, username) {
    const url = `${base}/rest/v1/profiles?select=id&username=eq.${encodeURIComponent(username)}&limit=1`;
    const response = await fetchImpl(url, { headers: keyHeaders(secret) });
    if (!response.ok) throw new Error(`profiles lookup answered ${response.status}`);
    const rows = await response.json();
    return Array.isArray(rows) && rows[0] ? rows[0].id : null;
  }

  async function findEmail(base, secret, id) {
    const response = await fetchImpl(`${base}/auth/v1/admin/users/${encodeURIComponent(id)}`, { headers: keyHeaders(secret) });
    if (response.status === 404) return null;
    if (!response.ok) throw new Error(`user lookup answered ${response.status}`);
    const user = await response.json();
    return user && typeof user.email === 'string' ? user.email : null;
  }

  return async function handler(req, res) {
    if (req.method !== 'POST') {
      res.setHeader('Allow', 'POST');
      return reply(res, 405, { success: false, error: 'method-not-allowed' });
    }
    const origin = req.headers.origin;
    if (origin && !ALLOWED_ORIGIN.test(origin)) {
      return reply(res, 403, { success: false, error: 'forbidden-origin' });
    }

    const body = parseBody(req.body);
    const username = body ? String(body.username || '').trim() : '';
    const password = body && typeof body.password === 'string' ? body.password : '';
    if (usernameProblem(username) || !password || password.length > LIMITS.passwordMax) {
      return reply(res, 400, { success: false, error: 'invalid' });
    }

    const base = String(env.SUPABASE_URL || '').replace(/\/+$/, '');
    const publicKey = env.SUPABASE_ANON_KEY;
    const secret = env.SUPABASE_SERVICE_ROLE_KEY;
    if (!base || !publicKey || !secret) return reply(res, 503, { success: false, error: 'not-configured' });

    const ip = clientIp(req);
    const key = `${ip}|${username.toLowerCase()}`;
    if (recentFailures(key).length >= THROTTLE.perUser || recentFailures(ip).length >= THROTTLE.perIp) {
      return reply(res, 429, { success: false, error: 'rate-limited' });
    }

    try {
      const id = await findUserId(base, secret, username);
      const email = id ? await findEmail(base, secret, id) : null;
      if (!email) {
        noteFailure(key, ip);
        return reply(res, 401, { success: false, error: 'invalid-login' });
      }

      // A new-style secret key may tell Supabase the student's address, so its sign-in limit
      // counts each student instead of every username log-in arriving from Vercel's servers.
      const forwards = secret.startsWith('sb_secret_') && ip !== 'unknown';
      const response = await fetchImpl(`${base}/auth/v1/token?grant_type=password`, {
        method: 'POST',
        headers: { ...keyHeaders(forwards ? secret : publicKey), ...(forwards ? { 'Sb-Forwarded-For': ip } : {}), 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password })
      });
      const data = await response.json().catch(() => ({}));
      if (response.ok && data.access_token && data.refresh_token) {
        failures.delete(key);
        return reply(res, 200, { success: true, session: { access_token: data.access_token, refresh_token: data.refresh_token } });
      }
      const code = data.error_code || data.error || '';
      if (code === 'email_not_confirmed') return reply(res, 403, { success: false, error: 'email-not-confirmed' });
      if (response.status === 429 || code === 'over_request_rate_limit') return reply(res, 429, { success: false, error: 'rate-limited' });
      if (response.status === 400 || response.status === 401) {
        noteFailure(key, ip);
        return reply(res, 401, { success: false, error: 'invalid-login' });
      }
      log('Supabase refused the sign-in', response.status, code);
      return reply(res, 502, { success: false, error: 'sign-in-failed' });
    } catch (error) {
      log('Could not reach Supabase', error instanceof Error ? error.message : error);
      return reply(res, 502, { success: false, error: 'sign-in-failed' });
    }
  };
}

module.exports = createHandler({
  fetchImpl: (...args) => fetch(...args),
  env: process.env,
  now: () => Date.now(),
  log: (...args) => console.error(...args)
});
module.exports.createHandler = createHandler;
