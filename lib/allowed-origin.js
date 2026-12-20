/*
  Which sites may call the /api functions: ivcuratores.org, this Vercel project's own
  addresses (production and its preview deployments, which end in the team's name),
  and local development. Any other curatores-*.vercel.app name could be registered by
  anyone, so it doesn't count. Used for refusing requests only; it is never sent back
  as a CORS header.
*/
'use strict';

module.exports = Object.freeze({
  ALLOWED_ORIGIN: /^(https:\/\/(www\.)?ivcuratores\.org|https:\/\/curatores(-[a-z0-9]+-ayyan-zeeshan-s-projects)?\.vercel\.app|http:\/\/(127\.0\.0\.1|localhost)(:\d+)?)$/
});
