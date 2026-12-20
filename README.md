# Curatores

A guided introduction to Latin: its words, its grammar, and the places it still turns up in English.

**Live site:** https://ivcuratores.org (also at https://curatores.vercel.app)

Curatores is a static website built with plain HTML, CSS and JavaScript. There is no framework and no build step, so the pages open straight from disk or from any static host.

## What's on the site

| Page | What it does |
| --- | --- |
| `index.html` | Home. The Curatores scroll logo unrolls in the hero. Visitors can try the English-to-Latin word explorer, read the About section and the "four steps" overview, and see the six chapter cards with their saved progress. |
| `capitulum-1.html` | Capitulum I: Introduction and the Nominative Case. Greetings and 18 flashcards, nouns, the nominative case, linking verbs, adjectives, and the nominative endings chart. |
| `capitulum-2.html` | Capitulum II: The Accusative Case. 29 flashcards (family, transitive and intransitive verbs, the numbers one to ten), verbs and direct objects, a 3rd-person conjugation chart, and the accusative endings chart. |
| `capitulum-3.html` | Capitulum III: The Genitive Case. Relation and possession, with the genitive endings chart. |
| `capitulum-4.html` | Capitulum IV: The Ablative Case. The SIDSPACE chart of ablative prepositions, each preposition with examples, and the ablative endings chart. |
| `capitulum-5.html` | Capitulum V: The Dative Case. The indirect object, with the dative endings chart. |
| `capitulum-6.html` | Capitulum VI: Question Words. A chart of the question words (what each means and asks for), and worked questions and answers with *quis*, *num*, *nonne* and *cur*. |
| `etymology.html` | Explore › Etymology: Latin in medicine, law, architecture and paleontology (44 terms). |
| `worksheets.html` | Printable worksheets, one section per chapter. Each chapter shows a "coming soon" card until its files are added. |
| `account.html` | Create an account (username, email, password), log in with a username or email, reset a forgotten password, and see the progress saved to the account. |
| `contact.html` | The "Request a private consultation" form, with inline validation. Requests are emailed to ivcuratores@gmail.com. |
| `team.html` | The Team: the founders, top contributors and contributors. |

Other details:

- **Header:** "Capitula" opens a dropdown of chapters I–VI, and "Explore" one with the Etymology page and its four fields. A mouse opens them by hovering; a click, a tap or Enter keeps one open until Escape or a click elsewhere. In the phone menu they open in place.
- **Chapters:** every chapter has the same shape: a warm-up, the vocabulary flashcards, the lesson (the team's text, with each example's words labelled by their job), an endings chart for the 1st and 2nd declensions in that chapter's case, and a ten-question quiz. Capitulum VI has its question-word chart instead of flashcards and an endings chart.
- **Warm-up quiz:** each chapter opens with the same questions as its final quiz. It never says which answers were right or wrong, only the score at the end, and that score is kept as the chapter's warm-up score. The final quiz then mentions how far the student has come.
- **Progress:** saved in the visitor's browser (`localStorage`, one key per chapter: `curatores:v2:capitulum-1` and so on; the `v2` started with the six-chapter course, and progress from the old two chapters is cleared). A part counts as done when every flashcard has been flipped, the reader has scrolled to the end of the lesson or chart (`data-track-read`), or the quiz is finished. The quiz also keeps the best score and the warm-up score. A chapter's parts are listed in `CHAPTERS` in `assets/js/progress.js`; the page says which chapter it is with `<body data-chapter="…">`, and each card on the home page with its own `data-chapter`.
- **Accounts:** a signed-in student's progress is also saved to their account, so it follows them to any device (see [Accounts](#accounts)). Logging out clears the browser's copy, so the next person on a shared computer starts clean.
- **Accessibility:**
  - Everything works from the keyboard, including the header dropdowns.
  - `prefers-reduced-motion` gets a still version.
  - Lighthouse scores 100 for accessibility.
- **Page transitions:** Chromium browsers fade between pages using cross-document view transitions. Other browsers navigate normally.

## Running it locally

Node 22 or newer is needed for the tools and tests. The site itself needs nothing.

```bash
npm install          # dev tools only (puppeteer-core for screenshots)
npm run serve        # http://127.0.0.1:4190
npm test             # unit tests (quiz logic, form and account rules, progress store, log-in function, pages)
```

You can also open `index.html` directly in a browser.

### Visual checks

`tools/shoot.mjs` drives the system Chrome with puppeteer-core. It saves screenshots, and it reports console errors and any horizontal overflow at 1440px, 390px and 320px wide.

```bash
npm run shoot -- pages --out .shots                              # every page, all widths
npm run shoot -- quiz --out .shots                               # plays through the quiz
npm run shoot -- quiz --page capitulum-4.html --out .shots       # the same for another chapter
npm run shoot -- nav --out .shots                                # the header dropdowns: hover, click, Escape
npm run shoot -- pages --url https://ivcuratores.org/ --out .shots       # check the live site
```

Other modes are `hero`, `explore`, `lesson`, `contact`, `menu`, `nav` and `all`. If Chrome isn't in the default location, set `CHROME_PATH`.

## Deploying

The site is deployed to Vercel with the CLI:

```bash
vercel deploy --prod --yes
```

`.vercelignore` keeps the dev files out of the deployment (`node_modules`, `tools`, `tests`, `package*.json`, this README). Pushing to GitHub does **not** deploy.

## Accounts

Accounts run on [Supabase](https://supabase.com) (free tier). Supabase keeps each account's email and a hashed password; the database adds a username and the progress for each chapter, and row-level security lets each person read and write only their own rows.

- **Sign-up** asks for a username (3 to 20 letters, numbers or underscores), any email address, and a password of 8 to 72 characters. Supabase emails a link to confirm the address.
- **Security headers** for every page are set in `vercel.json`, and `/api/login` answers are never cached.
- **Log-in** takes a username or an email. An email goes straight from the browser to Supabase. A username goes through `/api/login` (`api/login.js`), which looks the email up with the secret key and hands back only the session, so nobody's email ever reaches the browser.
- **Progress** (`assets/js/account.js`): after sign-in, the browser's copy and the account's copy are merged (parts done are combined, the best score is kept), and each new part or score is saved within a second.
- The Supabase library (`assets/js/vendor/supabase-2.119.0.min.js`, MIT licence) is fetched only for someone signed in or on the account page.

While `assets/js/supabase-config.js` is empty, accounts are off: the account page says they're opening soon, and the rest of the site works as before.

### One-time setup

1. Create a free project at [supabase.com](https://supabase.com) (name it `curatores`, pick the region nearest your students, and keep the database password somewhere safe).
2. **SQL Editor → New query:** paste all of `supabase/schema.sql` and click **Run**. Then do the same with `supabase/purge-unconfirmed.sql`, which deletes sign-ups that never confirm their email after a day, so nobody can hold someone else's email or a username. If it says `pg_cron` is missing, turn it on under **Database → Extensions** first.
3. **Authentication → Sign In / Providers:**
   - Email: keep **Confirm email**, **Secure email change** and **Secure password change** on, and set the minimum password length to 8.
   - Leave every other sign-in method off, including anonymous sign-ins. New accounts need a username, which only the site's form sends.
   - Leave CAPTCHA off: the forms don't send one yet.
4. **Authentication → URL Configuration:** set the Site URL to `https://ivcuratores.org`, and list exactly these Redirect URLs: `https://ivcuratores.org/account.html` and `https://www.ivcuratores.org/account.html`. Don't add a `*.vercel.app` wildcard: anyone can register a matching name and catch password-reset links. To try accounts locally, add `http://127.0.0.1:4190/account.html` for the session and remove it afterwards.
5. **Authentication → Emails → SMTP Settings:** turn on custom SMTP. Supabase's built-in sender only delivers to the project's own team members. Host `smtp.resend.com`, port `465`, username `resend`, password a Resend API key with sending access to ivcuratores.org, sender `accounts@ivcuratores.org`, sender name `Curatores`.
6. **Authentication → Rate Limits:** size them for a whole class behind one school's internet address, for example 100 sign-ins and sign-ups per 5 minutes. Username log-ins reach Supabase from Vercel's servers; `/api/login` passes each student's own address along in `Sb-Forwarded-For`, which Supabase uses once the project setting `security_sb_forwarded_for_enabled` is on (Supabase Management API). Until then, those log-ins share one limit.
7. **Authentication → Sessions:** turn on **Detect and revoke potentially compromised refresh tokens**.
8. **Project Settings → API Keys:** copy the Project URL and the **publishable** key (`sb_publishable_…`) into `assets/js/supabase-config.js`. Both are public by design.
9. Add three environment variables to the Vercel project, for **Production only**: `SUPABASE_URL` (the Project URL), `SUPABASE_ANON_KEY` (the publishable key) and `SUPABASE_SERVICE_ROLE_KEY` (the **secret** key, `sb_secret_…`, marked Sensitive). The secret key goes only here, never in the code. Production only, so preview deployments can't touch the live accounts.
10. Redeploy with `vercel deploy --prod --yes`.

To try accounts locally, start the server with the three variables set, for example `SUPABASE_URL=… SUPABASE_ANON_KEY=… SUPABASE_SERVICE_ROLE_KEY=… npm run serve`, and fill in `supabase-config.js`.

### Looking after accounts

- **Shared computers:** a log-in lasts until the browser closes unless the student ticks "Keep me logged in". Logging out clears that browser's progress. Progress left in a browser by someone else is only added to an account made in the last two hours; an older account gets its own progress instead.
- **The same email signed up twice:** Supabase keeps the first sign-up's password. When the confirmation link reaches the real owner long after that first sign-up, the account page makes them choose a new password before going on.
- **Deleting an account:** Supabase dashboard → **Authentication → Users**, then delete the user. Its profile and progress go with it.
- **Changing a username:** usernames can't be changed from the site. Edit the `profiles` row in **Table Editor** if needed.

## The contact form

Consultation requests are emailed to **ivcuratores@gmail.com** in an email styled like the site: the scroll logo, the red, parchment and gold colours, the message, and a "Reply" button. Replying to it answers the visitor directly.

How it works:

1. The form posts to `/api/consultation`, a Vercel serverless function in `api/consultation.js`. The function checks the input with the same rules as the form, refuses other websites and repeated bursts, and ignores bots caught by the hidden `_honey` field.
2. It renders the email with `lib/consultation-email.js` and sends it through [Resend](https://resend.com) (free tier).
3. If the site has no Resend key yet, the function answers `not-configured`. The form then falls back to [FormSubmit](https://formsubmit.co) (`data-fallback-endpoint` in `contact.html`), which sends a plain, unthemed email.

### One-time setup for the themed email

The email is sent from `consultations@ivcuratores.org`, so Resend has to be allowed to send for ivcuratores.org. Do the steps in this order: a key added before the domain is verified makes every send fail.

1. Create a free account at [resend.com](https://resend.com). Making it with ivcuratores@gmail.com keeps it with Curatores, but any address works.
2. In Resend, open **Domains** → **Add Domain**, enter `ivcuratores.org`, and keep the suggested region.
3. Resend lists a few DNS records, normally an MX and a TXT named `send` and a TXT named `resend._domainkey`. Add each one in GoDaddy (**My Products → ivcuratores.org → DNS → Add New Record**). Copy the values exactly, and type only the part shown as the Name, because GoDaddy adds `.ivcuratores.org` itself. Leave the existing `_dmarc` record as it is.
4. Back in Resend, click **Verify DNS Records** and wait until the domain shows **Verified**. This usually takes minutes, but can take a few hours.
5. Open **API Keys** → **Create API Key**. Choose **Sending access**, limit it to `ivcuratores.org`, and copy the key (`re_…`).
6. Add the key to Vercel. Either use the dashboard (project **curatores** → **Settings → Environment Variables**, name `RESEND_API_KEY`, environment Production, marked Sensitive), or run this from this folder and paste the key when asked:

   ```bash
   vercel env add RESEND_API_KEY production
   ```

7. Redeploy with `vercel deploy --prod --yes`, so the function picks up the key.

The email arrives at ivcuratores@gmail.com from "Curatores website &lt;consultations@ivcuratores.org&gt;", with the subject "Consultation request from &lt;name&gt;". Nobody needs to read that address: replies go to the visitor. If Gmail puts the first one in Spam, mark it **Not spam**.

### FormSubmit fallback

Until the key is set, FormSubmit carries the requests. The first request makes FormSubmit email ivcuratores@gmail.com an "Activate Form" link, and nothing is delivered until someone clicks it. Until then, the form tells visitors their request didn't send rather than pretending it did.

### Previewing and testing

- `node tools/email-preview.mjs` writes `.shots/email-preview.html`: a sample request exactly as it arrives, with the logo and links pointing at ivcuratores.org. Open it in a browser. To try image changes before deploying, run `npm run serve` and set `PREVIEW_SITE=http://127.0.0.1:4190`.
- `npm test` covers the email template and every response of the function, with Resend faked.
- `npm run shoot -- contact` answers both senders itself, so the check never sends real email.
- To test real sending locally, start the server with the key set: `RESEND_API_KEY=re_… npm run serve`.

## Editing content

| To change | Edit |
| --- | --- |
| Vocabulary cards, lesson text, examples, endings charts | `capitulum-1.html` … `capitulum-6.html` (plain HTML). If you add or remove flashcards, update the "N words" fact and the "of N cards seen" count; `npm test` checks both. In an example, a word with its job written under it is a `<span class="w w--gold">` (gold for the chapter's own case; `sage`, `clay` and `muted` for the rest), and `<span class="end">` marks an ending. |
| Etymology entries | `etymology.html`: copy a root card into a field's list and update the "44 terms" fact; `npm test` checks the count. |
| Quiz questions | `assets/js/quiz-data-1.js` … `quiz-data-6.js`, one per chapter. Wrap Latin in `*asterisks*` to italicise it; `answer` is the index of the correct option. `npm test` checks every question, and that each quiz uses all four answer positions. |
| Chapter titles and parts | `CHAPTERS` in `assets/js/progress.js` (numeral, topic, parts, number of quiz questions). The header dropdown reads the titles from there, so run `node tools/partials.mjs` after changing one, and update the page's `<title>` and heading to match; `npm test` checks they agree. |
| Word explorer pairs (home page) | `PAIRS` in `assets/js/explore.js` |
| Header links, dropdowns and mobile menu | `LINKS` (and `FIELDS` for the Explore dropdown) in `tools/partials.mjs`, then run `node tools/partials.mjs`; it writes every page's header and menu and marks the current page |
| Footer and icon sprite | `tools/partials/footer.html` and `tools/partials/sprite.html`, then run `node tools/partials.mjs` to copy them into every page |
| Worksheets | Put the file in `assets/worksheets/` and copy the commented card at the top of `worksheets.html` into that chapter's list, removing its "coming soon" card. `npm test` checks every download link points to a file that exists. |
| Colours, type sizes, spacing | `assets/css/tokens.css` |
| Team members | `team.html`: replace the role, name and introduction in each card, or copy a `<li class="member card">` block to add someone. Add contributors as `<li>Name</li>` in the empty `<ul class="contributors">`; the placeholder note hides itself once names are listed. |
| Team photos | Put the image in `assets/img/team/` (portrait, about 800px wide) and replace the card's `<span class="member__initial">` line with `<img src="assets/img/team/photo.jpg" alt="Portrait of Name" loading="lazy">` |

## Project layout

```
index.html, capitulum-1.html … capitulum-6.html, etymology.html, worksheets.html, contact.html, team.html, account.html
assets/
  css/     tokens, base, components, nav (header and dropdowns), motion, lesson + grammar (chapters),
           plus one stylesheet per page and fonts.css
  js/      site.js (header, dropdowns, menu, scroll reveals), explore.js, lesson.js, flashcards.js,
           quiz.js + quiz-core.js + quiz-data-1.js … quiz-data-6.js, progress.js, contact.js + form-rules.js,
           account.js + account-page.js + account-rules.js + supabase-config.js, vendor/ (supabase-js)
  fonts/   self-hosted woff2 files
  img/     logo (1x and 2x WebP), favicon, email/logo.png (PNG for email clients)
tests/     node --test unit tests
tools/     serve.mjs (local server + /api), shoot.mjs (screenshots), email-preview.mjs,
           partials.mjs (+ partials/)
api/       consultation.js: emails consultation requests; login.js: signs in with a username
supabase/  schema.sql (the accounts database) and purge-unconfirmed.sql (hourly clean-up),
           run once in the Supabase SQL Editor (not deployed)
vercel.json  security headers for every page
lib/       consultation-email.js: the themed email template; allowed-origin.js: which sites may call /api
```

## Credits

- **Logo:** the Curatores hand-drawn scroll.
- **Fonts:** Marcellus (display), EB Garamond (text) and Hanken Grotesk (interface), all under the SIL Open Font License and self-hosted. Licence texts are in `assets/licenses/OFL-*.txt`.
- **Icons:** [Lucide](https://lucide.dev), ISC License. The licence text is in `assets/licenses/LICENSE-lucide.txt`.
- **Accounts library:** [supabase-js](https://github.com/supabase/supabase-js) 2.119.0, MIT License. The licence text is in `assets/licenses/LICENSE-supabase-js.txt`.
