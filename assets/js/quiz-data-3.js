/*
  Capitulum III quiz: The Genitive Case. Wrap Latin in *asterisks* to set it in italics.
  `answer` is the index of the correct option. A chapter page loads one quiz
  data file, so every chapter's file sets the same global.
*/
(function (root, data) {
  if (typeof module === 'object' && module.exports) module.exports = data;
  else root.CURATORES_QUIZ = data;
})(typeof self !== 'undefined' ? self : this, Object.freeze([
  {
    prompt: 'What does *malum* mean?',
    options: ['Table', 'Apple', 'Bread', 'Garden'],
    answer: 1,
    note: '*Malum* is apple. Its plural is *mala*.'
  },
  {
    prompt: 'What does *mensa* mean?',
    options: ['Table', 'Window', 'Money', 'House'],
    answer: 0,
    note: '*Mensa* is table: *Mensa Iuliī magna est*.'
  },
  {
    prompt: 'One use of the genitive case is to show…',
    options: ['The subject', 'The direct object', 'Relation or possession', 'The person spoken to'],
    answer: 2,
    note: 'The genitive shows how two nouns are related, or who owns something.'
  },
  {
    prompt: 'Which English words often translate the genitive?',
    options: ['To or for', 'With or by', 'In or on', '’s or of'],
    answer: 3,
    note: 'The genitive is usually ’s or “of”: Iulius’s table, the daughter of Iulius.'
  },
  {
    prompt: 'In *Iulia est filia Iuliī*, which word is in the genitive?',
    options: ['*Iuliī*', '*Iulia*', '*Est*', '*Filia*'],
    answer: 0,
    note: '*Iuliī*, of Iulius: Iulia is the daughter of Iulius.'
  },
  {
    prompt: 'What does *Mensa Iuliī magna est* mean?',
    options: ['Iulius is at the big table.', 'Iulius’s table is big.', 'Iulius has a big house.', 'The big table belongs to Iulia.'],
    answer: 1,
    note: '*Iuliī* is genitive, so the table is Iulius’s, and *magna* says it is big.'
  },
  {
    prompt: 'What is the genitive singular of *puella*?',
    options: ['*Puellam*', '*Puellā*', '*Puellae*', '*Puellārum*'],
    answer: 2,
    note: '*Puellae*, of the girl. *Puellārum* is the plural, of the girls.'
  },
  {
    prompt: 'Which form means “of the boys”?',
    options: ['*Puerī*', '*Puerōrum*', '*Puerōs*', '*Puerum*'],
    answer: 1,
    note: '*Puerōrum* is the genitive plural. *Puerī* is the genitive singular, of the boy.'
  },
  {
    prompt: 'In *Mala puerī parva sunt*, what does *puerī* mean?',
    options: ['The boys', 'To the boy', 'With the boy', 'Of the boy'],
    answer: 3,
    note: 'Here *puerī* is genitive singular: the boy’s apples are small.'
  },
  {
    prompt: 'What is the genitive plural of *mensa*?',
    options: ['*Mensae*', '*Mensās*', '*Mensārum*', '*Mensīs*'],
    answer: 2,
    note: 'First-declension nouns end in -ārum in the genitive plural: of the tables.'
  }
]));
