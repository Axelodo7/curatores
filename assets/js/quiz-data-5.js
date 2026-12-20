/*
  Capitulum V quiz: The Dative Case. Wrap Latin in *asterisks* to set it in italics.
  `answer` is the index of the correct option. A chapter page loads one quiz
  data file, so every chapter's file sets the same global.
*/
(function (root, data) {
  if (typeof module === 'object' && module.exports) module.exports = data;
  else root.CURATORES_QUIZ = data;
})(typeof self !== 'undefined' ? self : this, Object.freeze([
  {
    prompt: 'What does *servus* mean?',
    options: ['Slave', 'Son', 'Student', 'Teacher'],
    answer: 0,
    note: '*Servus* is a slave or servant, as in servile.'
  },
  {
    prompt: 'What does *dat* mean?',
    options: ['Takes', 'Gives', 'Sees', 'Has'],
    answer: 1,
    note: '*Dat* is gives, and *dant* is they give.'
  },
  {
    prompt: 'What does *pecunia* mean?',
    options: ['Apple', 'Stick', 'Money', 'Table'],
    answer: 2,
    note: '*Pecunia* is money, as in pecuniary.'
  },
  {
    prompt: 'In this chapter, the dative case is used for the…',
    options: ['Subject', 'Direct object', 'Owner of something', 'Indirect object'],
    answer: 3,
    note: 'The indirect object: the one who receives or benefits from the action.'
  },
  {
    prompt: 'What is an indirect object?',
    options: ['The one doing the action', 'The recipient or beneficiary of an action', 'The owner of something', 'The thing being given'],
    answer: 1,
    note: 'The indirect object receives or benefits: in *Marcus Iuliae baculum dat*, Iulia receives the stick.'
  },
  {
    prompt: 'In *Marcus Iuliae baculum dat*, which word is the indirect object?',
    options: ['*Baculum*', '*Marcus*', '*Dat*', '*Iuliae*'],
    answer: 3,
    note: '*Iuliae* is dative: Iulia receives the stick. *Baculum*, the thing given, is the direct object.'
  },
  {
    prompt: 'What is the dative singular of *puella*?',
    options: ['*Puellae*', '*Puellam*', '*Puellā*', '*Puellīs*'],
    answer: 0,
    note: 'First-declension nouns end in -ae in the dative singular: to or for the girl.'
  },
  {
    prompt: 'What is the dative plural of *servus*?',
    options: ['*Servōs*', '*Servī*', '*Servīs*', '*Servōrum*'],
    answer: 2,
    note: '*Servīs*, to the slaves: *Puerī servīs pecuniās dant*.'
  },
  {
    prompt: 'What does *Iulius Aemiliae malum dat* mean?',
    options: ['Aemilia gives Iulius an apple.', 'Iulius gives Aemilia an apple.', 'Iulius takes Aemilia’s apple.', 'Iulius and Aemilia eat an apple.'],
    answer: 1,
    note: '*Aemiliae* is dative, so Aemilia receives the apple from Iulius.'
  },
  {
    prompt: 'Why is the verb *dant* plural in *Puerī servīs pecuniās dant*?',
    options: ['Because *servīs* is plural', 'Because *pecuniās* is plural', 'Because its subject, *puerī*, is plural', 'Because the dative needs a plural verb'],
    answer: 2,
    note: 'A verb agrees with its subject. *Puerī*, the boys, are doing the giving.'
  }
]));
