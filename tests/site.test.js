const test = require('node:test');
const assert = require('node:assert/strict');
const { existsSync, readFileSync } = require('node:fs');
const { join } = require('node:path');

const progress = require('../assets/js/progress.js');

const ROOT = join(__dirname, '..');
const CHAPTER_PAGES = progress.CHAPTER_IDS.map((id) => `${id}.html`);
const PAGES = ['index.html', ...CHAPTER_PAGES, 'etymology.html', 'worksheets.html', 'contact.html', 'team.html', 'account.html'];
const read = (file) => readFileSync(join(ROOT, file), 'utf8');

test('every page has the shared header links, including the account links', () => {
  for (const page of PAGES) {
    const html = read(page);
    assert.match(html, /<!-- NAV:start -->[\s\S]*data-account-login[\s\S]*data-account-join[\s\S]*<!-- NAV:end -->/, page);
    assert.match(html, /<!-- MENU:start -->[\s\S]*href="worksheets\.html"[\s\S]*<!-- MENU:end -->/, page);
    assert.match(html, /<!-- MENU:start -->[\s\S]*<summary>Capitula[\s\S]*href="capitulum-6\.html"[\s\S]*<summary>Explore[\s\S]*<!-- MENU:end -->/, page);
    assert.match(html, /<link rel="stylesheet" href="assets\/css\/nav\.css">/, page);
    assert.match(html, /<!-- FOOTER:start -->/, page);
  }
});

test('the header has a Capitula dropdown with chapters I to VI and an Explore dropdown with Etymology', () => {
  for (const page of PAGES) {
    const nav = read(page).match(/<!-- NAV:start -->([\s\S]*)<!-- NAV:end -->/)[1];
    const capitula = nav.match(/aria-controls="nav-capitula"[^>]*>Capitula[\s\S]*?<\/ul>/);
    assert.ok(capitula, `${page} Capitula`);
    progress.CHAPTER_IDS.forEach((id) => {
      const { NUMERAL, TOPIC } = progress.forChapter(id);
      assert.match(capitula[0], new RegExp(`href="${id}\.html"[^>]*>.*Capitulum ${NUMERAL}</span><span class="nav-drop__desc">${TOPIC}</span>`), `${page} ${id}`);
    });
    const explore = nav.match(/aria-controls="nav-explore"[^>]*>Explore[\s\S]*?<\/div>/);
    assert.ok(explore, `${page} Explore`);
    assert.match(explore[0], /<a class="nav-drop__link" href="etymology\.html"[^>]*>[\s\S]*?class="nav-drop__label">Etymology</, page);
    for (const field of ['medicine', 'law', 'architecture', 'paleontology']) {
      assert.match(nav, new RegExp(`href="(etymology\.html)?#${field}"`), `${page} ${field}`);
    }
    // the old one-link-per-chapter header is gone
    assert.doesNotMatch(nav, /class="site-nav__link" href="capitulum-/, page);
  }
});

test('each page marks itself as the current one in the header', () => {
  for (const page of CHAPTER_PAGES) {
    const nav = read(page).match(/<!-- NAV:start -->([\s\S]*)<!-- NAV:end -->/)[1];
    assert.match(nav, /data-nav-drop-toggle data-here>Capitula/, page);
    assert.match(nav, new RegExp(`href="${page.replace('.', '\.')}" aria-current="page"`), page);
  }
  const etymology = read('etymology.html').match(/<!-- NAV:start -->([\s\S]*)<!-- NAV:end -->/)[1];
  assert.match(etymology, /data-nav-drop-toggle data-here>Explore/);
});

test('every page loads progress, the account rules, the Supabase settings, then accounts', () => {
  for (const page of PAGES) {
    const html = read(page);
    const at = (src) => html.indexOf(`src="assets/js/${src}"`);
    assert.ok(at('progress.js') > 0, `${page} loads progress.js`);
    assert.ok(at('progress.js') < at('account-rules.js') && at('account-rules.js') < at('supabase-config.js') && at('supabase-config.js') < at('account.js'), `${page} script order`);
  }
});

test('the account page has every state and form its script looks for', () => {
  const html = read('account.html');
  for (const state of ['loading', 'off', 'unavailable', 'signed-out', 'forgot', 'check-email', 'recovery', 'signed-in']) {
    assert.match(html, new RegExp(`data-state="${state}"`), state);
  }
  for (const form of ['create', 'login', 'forgot', 'recovery']) assert.match(html, new RegExp(`data-form="${form}"`), form);
  assert.ok(html.indexOf('account-rules.js') < html.indexOf('account-page.js'));
});

test('the Supabase settings are both empty (accounts off) or both set', () => {
  const src = read('assets/js/supabase-config.js');
  const url = src.match(/url:\s*'([^']*)'/)[1];
  const key = src.match(/anonKey:\s*'([^']*)'/)[1];
  assert.equal(Boolean(url), Boolean(key));
  if (url) assert.match(url, /^https:\/\/[a-z0-9]+\.supabase\.co$/);
  // the secret key never belongs in the browser
  assert.doesNotMatch(src, /sb_secret_|service_role/);
});

test('every worksheet download points to a file that exists', () => {
  const html = read('worksheets.html').replace(/<!--[\s\S]*?-->/g, '');
  const links = [...html.matchAll(/href="(assets\/worksheets\/[^"]+)"/g)].map((m) => m[1]);
  for (const href of links) assert.ok(existsSync(join(ROOT, href)), `${href} is missing`);
});
