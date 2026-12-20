// Visual check: node tools/shoot.mjs <pages|hero|explore|lesson|quiz|contact|menu|nav|all> [--out dir] [--url base] [--page chapter.html]
// Needs the dev server (npm run serve) and puppeteer-core with the system Chrome.
import puppeteer from 'puppeteer-core';
import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';

const args = process.argv.slice(2);
const flag = (name, fallback) => {
  const i = args.indexOf(name);
  return i === -1 ? fallback : args[i + 1];
};
const MODE = args[0] && !args[0].startsWith('--') ? args[0] : 'all';
const OUT = flag('--out', '.shots');
const BASE = flag('--url', 'http://127.0.0.1:4190/');
const QUIZ_PAGE = flag('--page', 'capitulum-1.html');
const CHROME = process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const VIEWPORTS = {
  desktop: { width: 1440, height: 900 },
  mobile: { width: 390, height: 844, isMobile: true, hasTouch: true, deviceScaleFactor: 2 },
  small: { width: 320, height: 640, isMobile: true, hasTouch: true }
};
const CHAPTERS = [1, 2, 3, 4, 5, 6].map((n) => `capitulum-${n}.html`);
const PAGES = ['index.html', ...CHAPTERS, 'etymology.html', 'worksheets.html', 'contact.html', 'team.html', 'account.html'];
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const problems = [];

async function open(browser, path, viewport, { reducedMotion = false } = {}) {
  const page = await browser.newPage();
  await page.setViewport(viewport);
  if (reducedMotion) await page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }]);
  page.on('console', (msg) => {
    if (msg.type() === 'error' || msg.type() === 'warning') problems.push(`${path} console ${msg.type()}: ${msg.text()}`);
  });
  page.on('pageerror', (err) => problems.push(`${path} pageerror: ${err.message}`));
  await page.goto(BASE + path, { waitUntil: 'networkidle0' });
  await page.evaluate(() => document.fonts.ready);
  return page;
}

async function scrollThrough(page) {
  await page.evaluate(async () => {
    const step = window.innerHeight * 0.6;
    for (let y = 0; y < document.documentElement.scrollHeight; y += step) {
      window.scrollTo({ top: y, behavior: 'instant' });
      await new Promise((r) => setTimeout(r, 120));
    }
    window.scrollTo({ top: 0, behavior: 'instant' });
  });
  await sleep(1500);
}

async function checkOverflow(page, label) {
  const overflow = await page.evaluate(() => {
    const doc = document.documentElement;
    if (doc.scrollWidth <= doc.clientWidth) return null;
    const wide = [...document.querySelectorAll('body *')]
      .filter((el) => el.getBoundingClientRect().right > doc.clientWidth + 1)
      .slice(0, 5)
      .map((el) => `${el.tagName.toLowerCase()}.${[...el.classList].join('.')}`);
    return { scrollWidth: doc.scrollWidth, clientWidth: doc.clientWidth, wide };
  });
  if (overflow) problems.push(`${label} horizontal overflow: ${JSON.stringify(overflow)}`);
}

async function shootPages(browser) {
  for (const [name, viewport] of Object.entries(VIEWPORTS)) {
    for (const path of PAGES) {
      const page = await open(browser, path, viewport);
      await scrollThrough(page);
      await checkOverflow(page, `${path}@${name}`);
      await page.screenshot({ path: join(OUT, `${path.replace('.html', '')}-${name}.png`), fullPage: true });
      await page.close();
    }
  }
}

async function shootHero(browser) {
  const page = await open(browser, 'index.html', VIEWPORTS.desktop);
  for (const t of [350, 800, 1300, 2600]) {
    await sleep(t - (shootHero.last || 0));
    shootHero.last = t;
    await page.screenshot({ path: join(OUT, `hero-${t}ms.png`) });
  }
  await page.close();
  const mobile = await open(browser, 'index.html', VIEWPORTS.mobile);
  await sleep(4200);
  await mobile.screenshot({ path: join(OUT, 'hero-mobile.png') });
  await mobile.close();
  const reduced = await open(browser, 'index.html', VIEWPORTS.desktop, { reducedMotion: true });
  await sleep(800);
  await reduced.screenshot({ path: join(OUT, 'hero-reduced.png') });
  await reduced.close();
}

async function shootExplore(browser) {
  for (const [name, viewport] of [['desktop', VIEWPORTS.desktop], ['mobile', VIEWPORTS.mobile]]) {
    const page = await open(browser, 'index.html', viewport);
    await page.evaluate(() => document.querySelector('#explore').scrollIntoView({ behavior: 'instant' }));
    await sleep(3400);
    const section = await page.$('#explore');
    await section.screenshot({ path: join(OUT, `explore-${name}.png`) });
    if (name === 'desktop') {
      await page.click('#explore-tab-8');
      await sleep(2600);
      await section.screenshot({ path: join(OUT, 'explore-picked.png') });
    }
    await page.close();
  }
}

async function shootLesson(browser) {
  const page = await open(browser, 'capitulum-1.html', VIEWPORTS.desktop);
  // progress saved by the first edition of the course is removed on the next visit
  await page.evaluate(() => { localStorage.clear(); localStorage.setItem('curatores:capitulum-1', '{"parts":{"cases":true},"quizBest":14}'); });
  await page.reload({ waitUntil: 'networkidle0' });
  if (await page.evaluate(() => localStorage.getItem('curatores:capitulum-1')) !== null) problems.push('lesson: the old progress key was not removed');
  await page.evaluate(() => document.querySelector('#vocabulary').scrollIntoView({ behavior: 'instant' }));
  await sleep(1200);
  const cards = await page.$$('.flashcard');
  await cards[4].click();
  await cards[9].click();
  await sleep(900);
  await (await page.$('#vocabulary')).screenshot({ path: join(OUT, 'lesson-vocab.png') });
  await page.click('[data-flip-all]');
  await sleep(1500);
  // read the lesson and the chart to the end, a screen at a time
  await page.evaluate(async () => {
    const end = document.querySelector('#endings').getBoundingClientRect().bottom + window.scrollY;
    for (let y = document.querySelector('#lesson').offsetTop; y < end; y += window.innerHeight * 0.6) {
      window.scrollTo({ top: y, behavior: 'instant' });
      await new Promise((r) => setTimeout(r, 150));
    }
  });
  await sleep(1200);
  await (await page.$('#lesson')).screenshot({ path: join(OUT, 'lesson-grammar.png') });
  await (await page.$('#endings')).screenshot({ path: join(OUT, 'lesson-endings.png') });
  const progress = await page.evaluate(() => JSON.stringify(window.CuratoresProgress.get()));
  process.stdout.write(`progress after vocabulary, lesson and endings: ${progress}\n`);
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
  await sleep(1400);
  await page.screenshot({ path: join(OUT, 'lesson-hero.png') });
  await page.close();
}

async function shootQuiz(browser) {
  const page = await open(browser, QUIZ_PAGE, VIEWPORTS.desktop);
  await page.evaluate(() => document.querySelector('#quiz').scrollIntoView());
  await sleep(1400);
  const quiz = await page.$('#final-quiz'); // the end-of-chapter quiz, not the warm-up above it
  await quiz.screenshot({ path: join(OUT, 'quiz-start.png') });
  const answers = await page.evaluate(() => window.CURATORES_QUIZ.map((q) => q.answer));
  // Question 1: pick a wrong option to see the error state.
  await page.click(`#final-quiz .option[data-choice="${(answers[0] + 1) % 4}"]`);
  await sleep(700);
  await quiz.screenshot({ path: join(OUT, 'quiz-wrong.png') });
  for (let i = 1; i < answers.length; i++) {
    await page.click('#final-quiz .quiz__actions .btn');
    await sleep(750);
    // Miss question 9 too, answer the rest by keyboard.
    const choice = i === 8 ? (answers[i] + 1) % 4 : answers[i];
    await page.keyboard.press(String(choice + 1));
    await sleep(150);
    if (i === 1) await quiz.screenshot({ path: join(OUT, 'quiz-right.png') });
  }
  await page.click('#final-quiz .quiz__actions .btn');
  await sleep(2200);
  await quiz.screenshot({ path: join(OUT, 'quiz-result.png') });
  const result = await page.evaluate(() => document.querySelector('#final-quiz .quiz__honor').textContent + ' / ' + document.querySelector('#final-quiz .quiz__total').textContent);
  process.stdout.write(`quiz result: ${result}\n`);
  await page.close();
}

// The form reaches a real inbox, so both senders are answered here and nothing is sent.
// routes: { api: { status, body }, formsubmit: { status, body } }
async function mockSenders(page, routes) {
  const sent = { api: [], formsubmit: [] };
  await page.setRequestInterception(true);
  page.on('request', (request) => {
    const url = request.url();
    const route = url.includes('/api/consultation') ? 'api' : url.includes('formsubmit.co') ? 'formsubmit' : null;
    if (!route) {
      request.continue();
      return;
    }
    if (request.method() === 'POST') sent[route].push(JSON.parse(request.postData() || '{}'));
    const { status, body } = routes[route];
    request.respond({
      status,
      contentType: 'application/json',
      headers: { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': '*' },
      body: JSON.stringify(body)
    });
  });
  return sent;
}

async function fillContact(page) {
  await page.type('#first-name', 'Livia');
  await page.type('#last-name', 'Drusilla');
  await page.type('#email', 'livia@example.com');
  await page.type('#message', 'I would like to read Virgil in Latin.');
  await page.click('[data-submit]');
  await sleep(1600);
}

async function contactOutcome(page) {
  return page.evaluate(() => ({
    confirmed: !document.querySelector('[data-done]').hidden,
    error: document.querySelector('[data-status]').textContent
  }));
}

async function shootContact(browser) {
  const SENT = { status: 200, body: { success: true } };
  const NOT_CONFIGURED = { status: 503, body: { success: false, error: 'not-configured' } };
  const FS_OK = { status: 200, body: { success: 'true', message: 'The form was submitted successfully.' } };
  const FS_PENDING = { status: 200, body: { success: 'false', message: 'This form needs Activation.' } };

  // 1. The site's own sender works: themed email, FormSubmit untouched.
  const page = await open(browser, 'contact.html', VIEWPORTS.desktop);
  const sent = await mockSenders(page, { api: SENT, formsubmit: FS_OK });
  await scrollThrough(page);
  await page.click('[data-submit]');
  await sleep(400);
  await page.screenshot({ path: join(OUT, 'contact-errors.png') });
  await fillContact(page);
  await page.screenshot({ path: join(OUT, 'contact-done.png') });
  process.stdout.write(`contact/sender ok: ${JSON.stringify(await contactOutcome(page))} api=${JSON.stringify(sent.api[0])} formsubmit calls=${sent.formsubmit.length}\n`);
  await page.close();

  // 2. No email key yet: falls back to FormSubmit.
  const fallback = await open(browser, 'contact.html', VIEWPORTS.desktop);
  const fallbackSent = await mockSenders(fallback, { api: NOT_CONFIGURED, formsubmit: FS_OK });
  await fillContact(fallback);
  process.stdout.write(`contact/fallback: ${JSON.stringify(await contactOutcome(fallback))} formsubmit=${JSON.stringify(fallbackSent.formsubmit[0])}\n`);
  await fallback.close();

  // 3. Fallback not activated yet: the visitor is told it didn't send.
  const pending = await open(browser, 'contact.html', VIEWPORTS.desktop);
  await mockSenders(pending, { api: NOT_CONFIGURED, formsubmit: FS_PENDING });
  await fillContact(pending);
  process.stdout.write(`contact/unactivated: ${JSON.stringify(await contactOutcome(pending))}\n`);
  await pending.close();
}

async function shootMenu(browser) {
  const page = await open(browser, 'capitulum-3.html', VIEWPORTS.mobile);
  await sleep(1200);
  await page.click('[data-menu-button]');
  await sleep(900);
  await page.screenshot({ path: join(OUT, 'menu-mobile.png') });
  await page.click('.menu__drop:not([open]) summary');
  await sleep(500);
  await page.screenshot({ path: join(OUT, 'menu-mobile-explore.png') });
  await page.close();
}

// The header dropdowns: hover opens them, a click pins one, Escape closes it. Each step is checked.
async function shootNav(browser) {
  const page = await open(browser, 'capitulum-2.html', VIEWPORTS.desktop);
  await sleep(1500);
  const openStates = () => page.evaluate(() => [...document.querySelectorAll('[data-nav-drop]')].map((d) => d.classList.contains('is-open')).join(','));
  const expect = async (step, want) => {
    const got = await openStates();
    if (got !== want) problems.push(`nav: ${step}: expected open=${want}, got ${got}`);
  };

  await page.hover('[aria-controls="nav-capitula"]');
  await sleep(450);
  await page.screenshot({ path: join(OUT, 'nav-capitula.png'), clip: { x: 0, y: 0, width: 1440, height: 620 } });
  await expect('hover Capitula', 'true,false');
  await page.hover('[aria-controls="nav-explore"]');
  await sleep(450);
  await page.screenshot({ path: join(OUT, 'nav-explore.png'), clip: { x: 0, y: 0, width: 1440, height: 520 } });
  await expect('move to Explore', 'false,true');
  await page.mouse.move(700, 800);
  await sleep(600);
  await expect('pointer away', 'false,false');

  // a closed panel cannot be clicked through
  const linkBox = await page.evaluate(() => {
    const r = document.querySelector('#nav-capitula a').getBoundingClientRect();
    return { x: r.x + r.width / 2, y: r.y + r.height / 2 };
  });
  const under = await page.evaluate(({ x, y }) => Boolean(document.elementFromPoint(x, y).closest('.nav-drop__panel')), linkBox);
  if (under) problems.push('nav: a closed panel still takes clicks');

  // Escape closes a dropdown opened by hovering, with focus elsewhere
  await page.hover('[aria-controls="nav-capitula"]');
  await sleep(400);
  await page.keyboard.press('Escape');
  await sleep(300);
  await expect('Escape after hover', 'false,false');

  // tabbing into a hover-opened panel keeps it open when the pointer leaves
  await page.mouse.move(700, 800);
  await sleep(400);
  await page.hover('[aria-controls="nav-capitula"]');
  await sleep(400);
  await page.focus('#nav-capitula a');
  await page.mouse.move(700, 800);
  await sleep(600);
  await expect('focus inside, pointer away', 'true,false');
  const focusInside = await page.evaluate(() => Boolean(document.activeElement.closest('#nav-capitula')));
  if (!focusInside) problems.push('nav: focus lost when the pointer left');
  await page.keyboard.press('Escape');
  await sleep(300);
  await expect('Escape with focus inside', 'false,false');
  const back = await page.evaluate(() => document.activeElement.getAttribute('aria-controls'));
  if (back !== 'nav-capitula') problems.push(`nav: Escape left focus on ${back}`);

  // Enter pins it; scrolling the header away closes it
  await page.keyboard.press('Enter');
  await sleep(300);
  await expect('Enter', 'true,false');
  await page.evaluate(async () => {
    for (const y of [200, 500, 900]) {
      window.scrollTo({ top: y, behavior: 'instant' });
      await new Promise((r) => setTimeout(r, 200));
    }
  });
  await sleep(300);
  await expect('header scrolled away', 'false,false');
  process.stdout.write('nav: hover, switch, leave, click-through, Escape, focus and scroll checked\n');
  await page.close();
}

await mkdir(OUT, { recursive: true });
const browser = await puppeteer.launch({ executablePath: CHROME, headless: true, args: ['--hide-scrollbars'] });
try {
  if (MODE === 'pages' || MODE === 'all') await shootPages(browser);
  if (MODE === 'hero' || MODE === 'all') await shootHero(browser);
  if (MODE === 'explore' || MODE === 'all') await shootExplore(browser);
  if (MODE === 'lesson' || MODE === 'all') await shootLesson(browser);
  if (MODE === 'quiz' || MODE === 'all') await shootQuiz(browser);
  if (MODE === 'contact' || MODE === 'all') await shootContact(browser);
  if (MODE === 'menu' || MODE === 'all') await shootMenu(browser);
  if (MODE === 'nav' || MODE === 'all') await shootNav(browser);
} finally {
  await browser.close();
}
process.stdout.write(problems.length ? `PROBLEMS:\n${problems.join('\n')}\n` : 'No console errors or overflow.\n');
