/*
  Capitulum IV quiz: The Ablative Case. Wrap Latin in *asterisks* to set it in italics.
  `answer` is the index of the correct option. A chapter page loads one quiz
  data file, so every chapter's file sets the same global.
*/
(function (root, data) {
  if (typeof module === 'object' && module.exports) module.exports = data;
  else root.CURATORES_QUIZ = data;
})(typeof self !== 'undefined' ? self : this, Object.freeze([
  {
    prompt: 'What does *hortus* mean?',
    options: ['Garden', 'House', 'River', 'Island'],
    answer: 0,
    note: '*Hortus* is garden, as in horticulture.'
  },
  {
    prompt: 'What does *magister* mean?',
    options: ['Student', 'Homeland', 'Teacher', 'Stick'],
    answer: 2,
    note: '*Magister* is teacher. Student is *discipulus*.'
  },
  {
    prompt: 'In SIDSPACE, which preposition does the D stand for?',
    options: ['*Dat*', '*Dē*', '*Decem*', '*Discedit*'],
    answer: 1,
    note: '*Dē*, down from or about: *Quintus dē fenestrā cadit*.'
  },
  {
    prompt: 'What does *sine* mean?',
    options: ['Under', 'For', 'With', 'Without'],
    answer: 3,
    note: '*Sine* is without, and *cum* is with.'
  },
  {
    prompt: 'What does *Marcus ab villā ambulat* mean?',
    options: ['Marcus walks into the house.', 'Marcus walks in the house.', 'Marcus walks away from the house.', 'Marcus walks under the house.'],
    answer: 2,
    note: '*Ab* means away from, and *villā* is ablative after it.'
  },
  {
    prompt: 'Which preposition means “out of”?',
    options: ['*In*', '*Ex*', '*Sub*', '*Cum*'],
    answer: 1,
    note: '*Ex*, out of: *Puellae ex cubiculō discedunt*.'
  },
  {
    prompt: 'In *Puer in hortō est*, which word is in the ablative?',
    options: ['*Puer*', '*In*', '*Hortō*', '*Est*'],
    answer: 2,
    note: '*Hortō* is ablative after the preposition *in*: the boy is in the garden.'
  },
  {
    prompt: 'What is the ablative singular of *rosa*?',
    options: ['*Rosā*', '*Rosam*', '*Rosae*', '*Rosīs*'],
    answer: 0,
    note: 'First-declension nouns end in a long -ā in the ablative singular.'
  },
  {
    prompt: 'In the ablative plural, both declensions end in…',
    options: ['*-ae*', '*-ōs*', '*-ārum*', '*-īs*'],
    answer: 3,
    note: '*Rosīs*, *hortīs*, *baculīs*: the ablative plural ends in -īs.'
  },
  {
    prompt: 'The ablative revolves around starting point, togetherness and…',
    options: ['Possession', 'The subject', 'The direct object', 'Position'],
    answer: 3,
    note: 'Starting point, togetherness and position: *ab villā*, *cum rosā*, *in hortō*.'
  }
]));
