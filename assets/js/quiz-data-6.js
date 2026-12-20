/*
  Capitulum VI quiz: Question Words. Wrap Latin in *asterisks* to set it in italics.
  `answer` is the index of the correct option. A chapter page loads one quiz
  data file, so every chapter's file sets the same global.
*/
(function (root, data) {
  if (typeof module === 'object' && module.exports) module.exports = data;
  else root.CURATORES_QUIZ = data;
})(typeof self !== 'undefined' ? self : this, Object.freeze([
  {
    prompt: 'What does *quid* mean?',
    options: ['What?', 'Who?', 'Why?', 'Because'],
    answer: 0,
    note: '*Quid* asks what. *Quis* asks who, and *cur* asks why.'
  },
  {
    prompt: 'Which word asks “why?”',
    options: ['*Quis*', '*Cur*', '*Quia*', '*Num*'],
    answer: 1,
    note: '*Cur* asks why. *Quia*, because, answers it.'
  },
  {
    prompt: 'What does *quia* mean?',
    options: ['But', 'Why?', 'Surely', 'Because'],
    answer: 3,
    note: '*Quia* is because: it gives the reason a *cur* question asks for.'
  },
  {
    prompt: 'What does *Quis est Iulius?* ask for?',
    options: ['Where Iulius is', 'What Iulius has', 'Who Iulius is', 'Why Iulius is here'],
    answer: 2,
    note: '*Quis* asks who: information about the subject, such as their name.'
  },
  {
    prompt: 'A question that starts with *num* expects the answer…',
    options: ['Yes', 'No', 'Because', 'A name'],
    answer: 1,
    note: '*Num* expects no: *Num Iulius puella est?* Surely Iulius is not a girl?'
  },
  {
    prompt: 'A question that starts with *nonne* expects the answer…',
    options: ['No', 'A reason', 'Yes', 'A number'],
    answer: 2,
    note: '*Nonne* expects yes: *Nonne Iulius vir est?* Surely Iulius is a man?'
  },
  {
    prompt: 'What does *Estne Iulius vir?* ask?',
    options: ['Is Iulius a man?', 'Who is Iulius?', 'Why is Iulius a man?', 'Surely Iulius is not a man?'],
    answer: 0,
    note: 'The ending -ne turns *est* into a yes-or-no question: Is Iulius a man?'
  },
  {
    prompt: 'Which word best begins the reason in an answer to a *cur* question?',
    options: ['*Sed*', '*Quis*', '*Quia*', '*Quid*'],
    answer: 2,
    note: '*Quia*, because: *Iulia plorat quia Marcus Iuliam pulsat*.'
  },
  {
    prompt: 'Complete the answer: *Iulius non puella est, ___ vir.*',
    options: ['*Quia*', '*Sed*', '*Cur*', '*Num*'],
    answer: 1,
    note: '*Sed*, but: Iulius is not a girl, but a man.'
  },
  {
    prompt: 'What does *Cur Iulia plorat?* mean?',
    options: ['Is Iulia crying?', 'Who is crying?', 'Surely Iulia is not crying?', 'Why is Iulia crying?'],
    answer: 3,
    note: '*Cur* asks why, and *plorat* means cries.'
  }
]));
