const test = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const progress = require('../assets/js/progress.js');

const read = (file) => readFileSync(join(__dirname, '..', file), 'utf8');
const unique = (list) => [...new Set(list)];

const CHAPTERS = progress.CHAPTER_IDS.map((id, i) => ({
  id,
  n: i + 1,
  page: `${id}.html`,
  quiz: `quiz-data-${i + 1}.js`,
  store: progress.forChapter(id)
}));

test('the course has six chapters, I to VI', () => {
  assert.deepEqual(CHAPTERS.map((c) => c.store.NUMERAL), ['I', 'II', 'III', 'IV', 'V', 'VI']);
});

for (const chapter of CHAPTERS) {
  const html = read(chapter.page);
  const { store } = chapter;

  test(`${chapter.page} is titled "Capitulum ${store.NUMERAL}: ${store.TOPIC}"`, () => {
    assert.match(html, new RegExp(`<title>Capitulum ${store.NUMERAL}: ${store.TOPIC} · Curatores</title>`));
    const h1 = html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/)[1].replace(/<[^>]+>/g, '');
    assert.equal(h1, `Capitulum ${store.NUMERAL}: ${store.TOPIC}`);
  });

  test(`${chapter.page} tracks exactly its chapter's parts, each with a section`, () => {
    const parts = unique([...html.matchAll(/data-progress-part="([a-z]+)"/g)].map((m) => m[1]));
    assert.deepEqual(parts, [...store.PARTS]);
    for (const part of store.PARTS) assert.match(html, new RegExp(`<section class="block" id="${part}"`), part);
    const tracked = [...html.matchAll(/data-track(?:-read)?="([a-z]+)"/g)].map((m) => m[1]);
    tracked.forEach((part) => assert.ok(store.PARTS.includes(part), `unknown tracked part ${part}`));
    // every part but the vocabulary (flashcards) and the quiz is marked by reading to its end
    const readable = store.PARTS.filter((p) => p !== 'vocabulary' && p !== 'quiz');
    assert.deepEqual(unique(tracked).sort(), readable.sort());
    assert.match(html, new RegExp(`<span><b data-progress-count>0</b>/${store.PARTS.length}</span>`));
  });

  test(`${chapter.page} reports to its own store and loads its own quiz`, () => {
    const declared = html.match(/<body[^>]*data-chapter="([^"]+)"/);
    assert.equal(declared && declared[1], chapter.id);
    assert.match(html, new RegExp(`src="assets/js/${chapter.quiz.replace('.', '\\.')}"`));
    assert.equal((html.match(/src="assets\/js\/quiz-data/g) || []).length, 1);
    const quiz = require(`../assets/js/${chapter.quiz}`);
    assert.equal(quiz.length, store.QUIZ_TOTAL);
    assert.match(html, new RegExp(`</svg>${quiz.length} questions</li>`));
  });

  test(`${chapter.page} has the warm-up before its first part`, () => {
    assert.match(html, new RegExp(`data-quiz-mode="warmup" data-quiz-next="#${store.PARTS[0]}"`));
    assert.ok(html.indexOf('id="warmup"') < html.indexOf(`id="${store.PARTS[0]}"`));
  });

  test(`${chapter.page} counts its flashcards correctly`, () => {
    const cards = (html.match(/class="flashcard"/g) || []).length;
    assert.equal(cards > 0, store.PARTS.includes('vocabulary'));
    assert.equal(html.includes('flashcards.js'), cards > 0);
    if (!cards) return;
    assert.match(html, new RegExp(`of ${cards} cards seen`));
    assert.match(html, new RegExp(`</svg>${cards} words</li>`));
  });

  test(`${chapter.page} has no etymology section (it lives on etymology.html)`, () => {
    assert.doesNotMatch(html, /id="etymology"/);
  });

  test(`${chapter.page} links to the chapters either side of it`, () => {
    if (chapter.n > 1) assert.match(html, new RegExp(`class="lesson-next"[\\s\\S]*href="capitulum-${chapter.n - 1}\\.html"`));
    if (chapter.n < 6) assert.match(html, new RegExp(`class="lesson-next"[\\s\\S]*href="capitulum-${chapter.n + 1}\\.html"`));
  });
}

test('chapters I to V each have an endings chart for their case; VI has the question-word chart', () => {
  const cases = ['nominative', 'accusative', 'genitive', 'ablative', 'dative'];
  cases.forEach((name, i) => {
    const html = read(`capitulum-${i + 1}.html`);
    assert.match(html, new RegExp(`<h3 class="chart__title">The ${name}, 1st and 2nd declensions</h3>`));
    assert.match(html, /1st declension[\s\S]*2nd declension/);
  });
  const six = read('capitulum-6.html');
  assert.match(six, /<table class="qtable">/);
  for (const word of ['Quid', 'Quis / Quae', 'Estne / Suntne', 'Num', 'Nonne', 'Cur', 'Sed', 'Quia']) {
    assert.match(six, new RegExp(`<th scope="row" lang="la">${word}</th>`), word);
  }
});

test('Capitulum IV spells out SIDSPACE', () => {
  const html = read('capitulum-4.html');
  const letters = [...html.matchAll(/<span class="sidspace__letter" aria-hidden="true">([A-Z])<\/span>/g)].map((m) => m[1]).join('');
  assert.equal(letters, 'SIDSPACE');
});

test('the etymology page counts its terms and fields correctly', () => {
  const html = read('etymology.html');
  const terms = (html.match(/<li class="root">/g) || []).length;
  assert.match(html, new RegExp(`</svg>${terms} terms</li>`));
  const fields = [...html.matchAll(/<section class="block" id="([a-z]+)"/g)].map((m) => m[1]);
  assert.deepEqual(fields, ['medicine', 'law', 'architecture', 'paleontology']);
  assert.match(html, new RegExp(`</svg>${fields.length} fields</li>`));
  for (const field of fields) assert.match(html, new RegExp(`<a href="#${field}" data-toc-link>`), field);
});

test('every page loads Vercel Web Analytics', () => {
  for (const page of ['index.html', ...CHAPTERS.map((c) => c.page), 'etymology.html', 'worksheets.html', 'contact.html', 'team.html', 'account.html']) {
    assert.match(read(page), /<script defer src="\/_vercel\/insights\/script\.js"><\/script>/, page);
  }
});

test('the course page has a card for every chapter, scoped to its store, with its parts', () => {
  const html = read('index.html');
  for (const { id, page, store } of CHAPTERS) {
    const card = html.match(new RegExp(`data-chapter="${id}"[\\s\\S]*?</li>\\s*</ul>`));
    assert.ok(card, id);
    assert.match(card[0], new RegExp(`href="${page}"><span class="chapter__kicker">Capitulum ${store.NUMERAL}</span>${store.TOPIC}</a>`));
    const parts = [...card[0].matchAll(/data-progress-part="([a-z]+)"/g)].map((m) => m[1]);
    assert.deepEqual(parts, [...store.PARTS], id);
  }
});

test('the worksheets page has a section for every chapter', () => {
  const html = read('worksheets.html');
  for (const { page, store } of CHAPTERS) {
    assert.match(html, new RegExp(`<span class="sheets__kicker">Capitulum ${store.NUMERAL}</span>${store.TOPIC}</h2>`));
    assert.match(html, new RegExp(`href="${page}"`));
  }
});
