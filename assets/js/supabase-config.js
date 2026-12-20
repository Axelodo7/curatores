/*
  The Supabase project behind accounts (Supabase dashboard → Project Settings → API).
  Both values are public by design: they ship to every browser, and the database's
  row-level security decides what each person may read or write. The secret key is
  never put here; it lives only in Vercel's environment for /api/login.
  While these are empty, accounts are switched off and the site works as before.
*/
window.CURATORES_SUPABASE = Object.freeze({
  url: '',
  anonKey: ''
});
