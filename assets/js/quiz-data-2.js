/*
  Capitulum II quiz: The Accusative Case. Wrap Latin in *asterisks* to set it in italics.
  `answer` is the index of the correct option. A chapter page loads one quiz
  data file, so every chapter's file sets the same global.
*/
(function (root, data) {
  if (typeof module === 'object' && module.exports) module.exports = data;
  else root.CURATORES_QUIZ = data;
})(typeof self !== 'undefined' ? self : this, Object.freeze([
  {
    prompt: 'What does *filia* mean?',
    options: ['Daughter', 'Son', 'Children', 'Mother'],
    answer: 0,
    note: '*Filia* is daughter, and *filius* is son.'
  },
  {
    prompt: 'What does *liberī* mean?',
    options: ['Books', 'Friends', 'Children', 'Sons'],
    answer: 2,
    note: '*Liberī* means children. It is always plural.'
  },
  {
    prompt: 'The accusative case is mainly used for…',
    options: ['The subject', 'The direct object', 'Possession', 'The indirect object'],
    answer: 1,
    note: 'The direct object: the person or thing receiving the action.'
  },
  {
    prompt: 'In *Puer puellam videt*, which word is the direct object?',
    options: ['*Videt*', '*Puer*', '*Puellam*', 'There is none'],
    answer: 2,
    note: '*Puellam* receives the action, so it takes the accusative ending -am.'
  },
  {
    prompt: 'Which verb is transitive, needing a direct object?',
    options: ['*Dormit*', '*Currit*', '*Ridet*', '*Verberat*'],
    answer: 3,
    note: '*Verberat*, beats, needs something to beat. The other three need no object.'
  },
  {
    prompt: 'Which verb is intransitive?',
    options: ['*Videt*', '*Audit*', '*Pulsat*', '*Ambulat*'],
    answer: 3,
    note: '*Ambulat*, walks, needs no direct object. The others act on one.'
  },
  {
    prompt: 'What is the accusative singular of *puella*?',
    options: ['*Puellam*', '*Puella*', '*Puellae*', '*Puellās*'],
    answer: 0,
    note: 'First-declension nouns end in -am in the accusative singular and -ās in the plural.'
  },
  {
    prompt: 'Which form means “the boys” as a direct object?',
    options: ['*Puerī*', '*Puerōs*', '*Puerum*', '*Puer*'],
    answer: 1,
    note: '*Puerōs* is the accusative plural. *Puerī* is the plural subject.'
  },
  {
    prompt: '*Ambulat* means “he walks.” How do you say “they walk”?',
    options: ['*Ambulant*', '*Ambulunt*', '*Ambulent*', '*Ambulat*'],
    answer: 0,
    note: 'First-conjugation verbs go from -at to -ant: *ambulat*, *ambulant*.'
  },
  {
    prompt: 'What number is *octo*?',
    options: ['Six', 'Seven', 'Eight', 'Nine'],
    answer: 2,
    note: '*Octo* is eight, VIII. October was the eighth month of the early Roman year.'
  }
]));
