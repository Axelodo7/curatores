const test = require('node:test');
const assert = require('node:assert/strict');
const progress = require('../assets/js/progress.js');

function memoryStorage(initial) {
  const data = new Map(Object.entries(initial || {}));
  return {
    getItem: (key) => (data.has(key) ? data.get(key) : null),
    setItem: (key, value) => data.set(key, String(value)),
    dump: () => Object.fromEntries(data)
  };
}

test('a fresh store has nothing done and no quiz score', () => {
  const state = progress.load(memoryStorage());
  assert.deepEqual(state, { parts: {}, quizBest: null, pretest: null });
  assert.equal(progress.countDone(state), 0);
});

test('withPart marks a part without touching the original', () => {
  const before = progress.empty();
  const after = progress.withPart(before, 'lesson');
  assert.deepEqual(before, { parts: {}, quizBest: null, pretest: null });
  assert.equal(after.parts.lesson, true);
  assert.equal(progress.countDone(after), 1);
});

test('withPart rejects unknown parts', () => {
  assert.throws(() => progress.withPart(progress.empty(), 'grammar'), RangeError);
  assert.throws(() => progress.withPart(progress.empty(), 'etymology'), RangeError);
});

test('withQuizScore keeps the best score and marks the quiz done', () => {
  let state = progress.withQuizScore(progress.empty(), 9);
  assert.equal(state.quizBest, 9);
  assert.equal(state.parts.quiz, true);
  state = progress.withQuizScore(state, 7);
  assert.equal(state.quizBest, 9);
  state = progress.withQuizScore(state, 10);
  assert.equal(state.quizBest, 10);
});

test('withQuizScore rejects impossible scores', () => {
  assert.throws(() => progress.withQuizScore(progress.empty(), -1), RangeError);
  assert.throws(() => progress.withQuizScore(progress.empty(), 2.5), RangeError);
  // more than the chapter's quiz has questions
  assert.throws(() => progress.withQuizScore(progress.empty(), progress.QUIZ_TOTAL + 1), RangeError);
  assert.throws(() => progress.withPretest(progress.empty(), progress.QUIZ_TOTAL + 1), RangeError);
});

test('save and load round-trip through storage', () => {
  const storage = memoryStorage();
  const state = progress.withQuizScore(progress.withPart(progress.empty(), 'vocabulary'), 8);
  assert.equal(progress.save(storage, state), true);
  assert.deepEqual(progress.load(storage), state);
});

test('corrupt or tampered storage falls back safely', () => {
  assert.deepEqual(progress.load(memoryStorage({ [progress.KEY]: '{not json' })), progress.empty());
  const tampered = memoryStorage({
    [progress.KEY]: JSON.stringify({ parts: { endings: true, grammar: true, quiz: 'yes' }, quizBest: '9', pretest: -3 })
  });
  assert.deepEqual(progress.load(tampered), { parts: { endings: true }, quizBest: null, pretest: null });
  // a score above the chapter's question count cannot be real
  const inflated = memoryStorage({ [progress.KEY]: JSON.stringify({ parts: {}, quizBest: 14, pretest: 11 }) });
  assert.deepEqual(progress.load(inflated), progress.empty());
});

test('save reports failure when storage throws', () => {
  const broken = { setItem: () => { throw new Error('quota'); } };
  assert.equal(progress.save(broken, progress.empty()), false);
});

test('the default store is Capitulum I under the second edition\'s key', () => {
  assert.equal(progress.KEY, 'curatores:v2:capitulum-1');
  assert.deepEqual(progress.PARTS, ['vocabulary', 'lesson', 'endings', 'quiz']);
  assert.equal(progress.QUIZ_TOTAL, 10);
  assert.equal(progress.NUMERAL, 'I');
  assert.equal(progress.TOPIC, 'Introduction and the Nominative Case');
});

test('the first edition\'s keys are listed for removal and never reused', () => {
  assert.deepEqual([...progress.LEGACY_KEYS], ['curatores:capitulum-1', 'curatores:capitulum-2']);
  for (const id of progress.CHAPTER_IDS) assert.ok(!progress.LEGACY_KEYS.includes(progress.forChapter(id).KEY), id);
});

test('each chapter has its own key and parts', () => {
  const sixth = progress.forChapter('capitulum-6');
  assert.equal(sixth.KEY, 'curatores:v2:capitulum-6');
  assert.deepEqual(sixth.PARTS, ['questions', 'lesson', 'quiz']);
  assert.equal(sixth.withPart(sixth.empty(), 'questions').parts.questions, true);
  assert.throws(() => sixth.withPart(sixth.empty(), 'endings'), RangeError);
  assert.throws(() => progress.withPart(progress.empty(), 'questions'), RangeError);
});

test('the six chapters are numbered I to VI', () => {
  assert.deepEqual(progress.CHAPTER_IDS.map((id) => progress.forChapter(id).NUMERAL), ['I', 'II', 'III', 'IV', 'V', 'VI']);
});

test('unknown chapters are rejected', () => {
  assert.throws(() => progress.forChapter('capitulum-9'), RangeError);
  assert.throws(() => progress.forChapter('__proto__'), RangeError);
});

test('chapters save to separate keys and do not overwrite each other', () => {
  const storage = memoryStorage();
  const first = progress.forChapter('capitulum-1');
  const second = progress.forChapter('capitulum-2');
  first.save(storage, first.withPart(first.empty(), 'lesson'));
  second.save(storage, second.withQuizScore(second.empty(), 7));
  assert.deepEqual(first.load(storage), { parts: { lesson: true }, quizBest: null, pretest: null });
  assert.deepEqual(second.load(storage), { parts: { quiz: true }, quizBest: 7, pretest: null });
});

test('the warm-up score is kept on its own and does not finish the quiz part', () => {
  const state = progress.withPretest(progress.empty(), 6);
  assert.equal(state.pretest, 6);
  assert.equal(state.parts.quiz, undefined);
  assert.equal(progress.withPretest(state, 9).pretest, 9);
  assert.throws(() => progress.withPretest(state, 1.5), RangeError);
  // the end-of-chapter quiz leaves the warm-up score alone
  assert.equal(progress.withQuizScore(state, 8).pretest, 6);
});

test('merge combines two copies of a chapter without losing anything', () => {
  const local = { parts: { vocabulary: true }, quizBest: 6, pretest: 4 };
  const remote = { parts: { lesson: true }, quizBest: 9, pretest: 7 };
  assert.deepEqual(progress.merge(local, remote), { parts: { vocabulary: true, lesson: true }, quizBest: 9, pretest: 4 });
  assert.deepEqual(progress.merge(progress.empty(), remote), remote);
  assert.deepEqual(progress.merge(local, progress.empty()), local);
  assert.equal(progress.merge({ parts: {}, quizBest: null, pretest: null }, { parts: {}, quizBest: 3, pretest: null }).quizBest, 3);
});

test('merge drops parts that do not belong to the chapter', () => {
  const merged = progress.forChapter('capitulum-6').merge(progress.empty(), { parts: { questions: true, endings: true }, quizBest: null, pretest: null });
  assert.deepEqual(merged.parts, { questions: true });
});

test('sameProgress tells whether a save is needed', () => {
  const a = { parts: { quiz: true, cases: true }, quizBest: 9, pretest: null };
  assert.equal(progress.sameProgress(a, { parts: { cases: true, quiz: true }, quizBest: 9, pretest: null }), true);
  assert.equal(progress.sameProgress(a, { ...a, pretest: 2 }), false);
  assert.equal(progress.sameProgress(a, { ...a, parts: { quiz: true } }), false);
});

test('every chapter id is listed for syncing', () => {
  assert.deepEqual(progress.CHAPTER_IDS, ['capitulum-1', 'capitulum-2', 'capitulum-3', 'capitulum-4', 'capitulum-5', 'capitulum-6']);
});
