/*
  Capitulum I quiz: Introduction and the Nominative Case. Wrap Latin in *asterisks* to set it in italics.
  `answer` is the index of the correct option. A chapter page loads one quiz
  data file, so every chapter's file sets the same global.
*/
(function (root, data) {
  if (typeof module === 'object' && module.exports) module.exports = data;
  else root.CURATORES_QUIZ = data;
})(typeof self !== 'undefined' ? self : this, Object.freeze([
  {
    prompt: 'What does *puella* mean?',
    options: ['Boy', 'Girl', 'Woman', 'Island'],
    answer: 1,
    note: '*Puella* is girl. Boy is *puer*.'
  },
  {
    prompt: 'Which word means woman?',
    options: ['*Vir*', '*Villa*', '*Femina*', '*Insula*'],
    answer: 2,
    note: '*Femina* is woman, as in feminine. *Vir* is man.'
  },
  {
    prompt: 'What does *oppidum* mean?',
    options: ['River', 'House', 'Island', 'City'],
    answer: 3,
    note: '*Oppidum* is a city or town. River is *fluvius*, and house is *villa*.'
  },
  {
    prompt: 'How do you say goodbye to a group of people?',
    options: ['*Salve*', '*Salvete*', '*Vale*', '*Valete*'],
    answer: 3,
    note: '*Valete* says goodbye to more than one person, and *vale* to one. *Salve* and *salvete* say hello.'
  },
  {
    prompt: 'Which of these is not one of the three main traits of a noun?',
    options: ['Case', 'Number', 'Tense', 'Declension and gender'],
    answer: 2,
    note: 'A noun has a case, a declension and gender, and a number. Tense is not one of them.'
  },
  {
    prompt: 'What does the nominative case show?',
    options: ['The subject and the subject complement', 'The direct object', 'Possession', 'The person being spoken to'],
    answer: 0,
    note: 'The nominative shows the subject, and the subject complement that refers back to it.'
  },
  {
    prompt: 'In *Marcus est puer*, what is *puer*?',
    options: ['The subject', 'The subject complement', 'The linking verb', 'An adjective'],
    answer: 1,
    note: '*Marcus* is the subject, and *est* links it to *puer*, the subject complement.'
  },
  {
    prompt: 'Which word is a linking verb?',
    options: ['*Est*', '*Puer*', '*Non*', '*Laetus*'],
    answer: 0,
    note: '*Est*, is, links the subject to its complement. Its plural is *sunt*, are.'
  },
  {
    prompt: 'Which word completes *Puerī ___ sunt*, “The boys are angry”?',
    options: ['*Iratus*', '*Irata*', '*Iratī*', '*Iratum*'],
    answer: 2,
    note: '*Puerī* is masculine and plural, so its adjective is too: *Puerī iratī sunt*.'
  },
  {
    prompt: 'What is the plural of *oppidum*?',
    options: ['*Oppidī*', '*Oppida*', '*Oppidae*', '*Oppidum*'],
    answer: 1,
    note: 'Second-declension neuter nouns end in -um in the singular and -a in the plural.'
  }
]));
