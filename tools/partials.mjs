// Sync shared markup into every page: node tools/partials.mjs
// A page marks a slot with <!-- NAME --> once; after the first run the slot is
// kept as <!-- NAME:start --> ... <!-- NAME:end --> so it can be refreshed.
// SPRITE and FOOTER come from tools/partials; NAV (the header links) and MENU (the
// mobile menu) are built here for each page, with that page marked as current; the
// Capitula and Explore dropdowns list the chapters from progress.js and the Etymology fields.
import { readFile, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const progress = createRequire(import.meta.url)('../assets/js/progress.js');
const FILES = { SPRITE: 'sprite.html', FOOTER: 'footer.html' };

// The chapters' numerals and topics live in progress.js, next to their parts.
const CHAPTERS = progress.CHAPTER_IDS.map((id) => {
  const api = progress.forChapter(id);
  return { href: `${id}.html`, numeral: api.NUMERAL, topic: api.TOPIC };
});
const FIELDS = [
  { label: 'Medicine', id: 'medicine', icon: 'heart-pulse' },
  { label: 'Law', id: 'law', icon: 'scale' },
  { label: 'Architecture', id: 'architecture', icon: 'landmark' },
  { label: 'Paleontology', id: 'paleontology', icon: 'bone' }
];
const PAGES = ['index.html', ...CHAPTERS.map((c) => c.href), 'etymology.html', 'worksheets.html', 'contact.html', 'team.html', 'account.html'];

// `home` is the link used on the page it points into, so that page scrolls instead of reloading.
// `drop` items open a dropdown (Capitula, Explore) built below.
const LINKS = [
  { label: 'Course', href: 'index.html#course', homePage: 'index.html', home: '#course' },
  { label: 'Capitula', drop: 'capitula' },
  { label: 'Explore', drop: 'explore' },
  { label: 'Worksheets', href: 'worksheets.html' },
  { label: 'About', href: 'index.html#about', homePage: 'index.html', home: '#about' },
  { label: 'The Team', href: 'team.html' }
];
const icon = (name, cls = 'icon') => `<svg class="${cls}" aria-hidden="true"><use href="#i-${name}"/></svg>`;
const ARROW = icon('arrow-right');
const CHEVRON = icon('chevron-down', 'icon nav-drop__chevron');

const current = (href, page) => (href === page ? ' aria-current="page"' : '');
const hrefOn = (link, page) => (link.homePage === page ? link.home : link.href);
const fieldHref = (field, page) => (page === 'etymology.html' ? `#${field.id}` : `etymology.html#${field.id}`);

/** Each dropdown: its items, and whether the page is one of them. */
function drop(name, page) {
  if (name === 'capitula') {
    return {
      here: CHAPTERS.some((c) => c.href === page),
      items: CHAPTERS.map((c) => ({ href: c.href, current: current(c.href, page), numeral: c.numeral, label: `Capitulum ${c.numeral}`, desc: c.topic }))
    };
  }
  return {
    here: page === 'etymology.html',
    items: [{ href: 'etymology.html', current: current('etymology.html', page), icon: 'sprout', label: 'Etymology', desc: 'Latin at work in English, field by field' }]
      .concat(FIELDS.map((f) => ({ href: fieldHref(f, page), current: '', icon: f.icon, label: f.label, field: true })))
  };
}

function navDrop(link, page) {
  const { here, items } = drop(link.drop, page);
  const id = `nav-${link.drop}`;
  const lead = items.filter((item) => !item.field);
  const fields = items.filter((item) => item.field);
  const entry = (item) => {
    const mark = item.numeral ? `<span class="nav-drop__num" aria-hidden="true">${item.numeral}</span>` : `<span class="nav-drop__icon">${icon(item.icon)}</span>`;
    return `        <li><a class="nav-drop__link" href="${item.href}"${item.current}>${mark}<span class="nav-drop__text"><span class="nav-drop__label">${item.label}</span><span class="nav-drop__desc">${item.desc}</span></span></a></li>`;
  };
  return [
    `  <div class="nav-drop nav-drop--${link.drop}" data-nav-drop>`,
    `    <button class="site-nav__link nav-drop__toggle" type="button" aria-expanded="false" aria-controls="${id}" data-nav-drop-toggle${here ? ' data-here' : ''}>${link.label}${CHEVRON}</button>`,
    `    <div class="nav-drop__panel" id="${id}">`,
    '      <ul class="nav-drop__list">',
    ...lead.map(entry),
    '      </ul>',
    ...(fields.length ? [
      '      <ul class="nav-drop__fields" aria-label="Etymology by field">',
      ...fields.map((f) => `        <li><a href="${f.href}">${icon(f.icon)}${f.label}</a></li>`),
      '      </ul>'
    ] : []),
    '    </div>',
    '  </div>'
  ].join('\n');
}

// The account links: account.js hides "Log in" and "Join" and shows the username once someone signs in.
function nav(page) {
  const here = page === 'account.html' ? ' aria-current="page"' : '';
  return [
    '<nav class="site-nav" aria-label="Main">',
    ...LINKS.map((l) => (l.drop ? navDrop(l, page) : `  <a class="site-nav__link" href="${hrefOn(l, page)}"${current(l.href, page)}>${l.label}</a>`)),
    `  <a class="site-nav__link" href="account.html" data-account-login${here}>Log in</a>`,
    `  <a class="site-nav__link site-nav__user" href="account.html" data-account-user hidden${here}>${icon('user')}<span data-account-name></span></a>`,
    '  <a class="btn btn--primary btn--sm" href="account.html#create" data-account-join>Join Curatores</a>',
    '</nav>'
  ].join('\n');
}

/** The mobile menu shows each dropdown as a section that opens in place. */
function menuDrop(link, page) {
  const { here, items } = drop(link.drop, page);
  const entry = (item) => {
    const mark = item.numeral ? `<span class="menu__sub-num" aria-hidden="true">${item.numeral}</span><span><span class="sr-only">${item.label}: </span>${item.desc}</span>` : `${icon(item.icon)}<span>${item.label}</span>`;
    return `        <li><a href="${item.href}"${item.current}>${mark}</a></li>`;
  };
  return [
    `<details class="menu__drop"${here ? ' open' : ''}>`,
    `      <summary>${link.label} ${icon('chevron-down')}</summary>`,
    `      <ul class="menu__sub menu__sub--${link.drop}">`,
    ...items.map(entry),
    '      </ul>',
    '    </details>'
  ].join('\n');
}

function menu(page) {
  const here = page === 'account.html' ? ' aria-current="page"' : '';
  // [attributes for the <li>, its contents]: account.js shows and hides whole items
  const items = LINKS.map((l) => (l.drop ? [' class="menu__group"', menuDrop(l, page)] : ['', `<a href="${hrefOn(l, page)}"${current(l.href, page)}>${l.label} ${ARROW}</a>`])).concat([
    [' data-account-login', `<a href="account.html"${here}>Log in ${ARROW}</a>`],
    [' data-account-user hidden', `<a href="account.html"${here}>Your account · <span data-account-name></span> ${ARROW}</a>`],
    [' data-account-join', `<a href="account.html#create">Join Curatores ${ARROW}</a>`]
  ]);
  return [
    '<nav aria-label="Menu">',
    '  <ol class="menu__list">',
    ...items.map(([attrs, link], i) => `    <li style="--i:${i}"${attrs}>${link}</li>`),
    '  </ol>',
    '</nav>'
  ].join('\n');
}

for (const page of PAGES) {
  const path = join(ROOT, page);
  let html = await readFile(path, 'utf8');
  const blocks = {
    NAV: nav(page),
    MENU: menu(page)
  };
  for (const [name, file] of Object.entries(FILES)) {
    blocks[name] = (await readFile(join(ROOT, 'tools/partials', file), 'utf8')).trim();
  }
  for (const [name, content] of Object.entries(blocks)) {
    const block = `<!-- ${name}:start -->\n${content}\n<!-- ${name}:end -->`;
    const kept = new RegExp(`<!-- ${name}:start -->[\\s\\S]*?<!-- ${name}:end -->`);
    if (kept.test(html)) html = html.replace(kept, block);
    else if (html.includes(`<!-- ${name} -->`)) html = html.replace(`<!-- ${name} -->`, block);
    else throw new Error(`${page} has no ${name} slot`);
  }
  await writeFile(path, html);
  process.stdout.write(`synced ${page}\n`);
}
