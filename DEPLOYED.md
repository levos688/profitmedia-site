# Profit Media site – last production deploy

## 2027-01-01: www redirects to the main address

- `functions/_middleware.ts`: GET and HEAD on `www.profitmedia.co.il` return 301 to `profitmedia.co.il` with path and query kept. Bing had dropped Russian articles in favour of the www copy.

## 2027-01-01: article about paid advertising rewritten

- `/blog/kampeinim-memumanim-madrich/` and `/ru/blog/kontekstnaya-reklama/`. Click and inquiry prices are from our own ad accounts (2026); market ranges checked 2027-01-01, rounded, with no competitor names or links.

## 2027-01-01: article about the price of a WhatsApp bot

- `/blog/kama-ole-bot-whatsapp/` and `/ru/blog/skolko-stoit-whatsapp-bot/`. Market prices and Meta rates were checked on 2027-01-01; recheck them when updating.
- This article shows its own button and form texts about the bot (`isBotArticle` in `BlogArticleLayout.astro`).
- `scripts/ping-indexnow.mjs` now submits every URL of the live sitemap.

## 2027-01-01: page about the WhatsApp bot, `/whatsapp-bot/` and `/ru/whatsapp-bot/`

- Generated: edit the texts in `scripts/whatsapp-bot/build.py`, run it, commit the result. Prices must match `demo.ts` and `texts.ts` in pm-crm.
- Demo buttons send a code `9-XXXX`; pm-crm `attribution.ts` labels the lead with the source (`utm_source` or the referrer). They send no Meta Lead and no Ads conversion, only the GA4 event `bot_demo_click`.
- `node scripts/ping-indexnow.mjs` also submits these pages.

## 2027-01-01: short link `/bot`

- `functions/bot.ts` redirects to WhatsApp (055-254-6445) with a ready phrase that starts the bot demo. For TikTok and other places where a link is typed by hand.

## 2027-01-01: booking page `/book/`

- `functions/book.ts` and `functions/api/public/booking.ts` pass the booking page and its requests through to the CRM (address from `PM_CRM_INTAKE_URL`). Edit the page itself in the CRM repo. The Google Business Profile links to `/book/?src=gbp`.

## 2026-12-31: blog back on the home page, inner pages in the home design, `pm-release` = `2026-12-31-blog`

- Home (he, ru): blog link in the menu and a 3-article section `#blog` before the FAQ. Static HTML: update the cards by hand.
- Blog, about and legal pages take the home look from the style block in `src/components/Header.astro`. Their contact block is `src/components/SiteContactForm.astro`; leads from articles are recorded with source `blog`.
- Every internal URL, canonical and sitemap entry ends with `/` (Cloudflare answers 308 without it). Paths live in `src/i18n/routes.ts`.
- Article images are served as WebP (`node scripts/convert-webp.mjs` after adding a PNG); the PNG stays for social previews.

## 2026-12-19: new home page (v2), `pm-release` = `2026-12-19-home-v2`

- The home pages are now static files: `public/index.html` and `public/ru/index.html`, with `public/assets/`. `src/pages/index.astro` and `src/pages/ru/index.astro` were removed on purpose; do not restore them, they would collide with the static files.
- Keep the new A/B names in `functions/api/home-ab-stats-core.ts` (`quiz_cta`, `hero_second`, `auto_popup`, `offer_cta: quote/how_much`).
- Meta Lead and the Google Ads conversion are fired only by `/thank-you` and `/ru/thank-you`, once per lead.
- Previous home page: git commit `c67d6e7`.
- Deploy from a clean checkout: untracked drafts in `src/pages/v2..v10` would otherwise be published.

## 2026-12-22: ad landing pages `/lp/deal-check/`, `/lp/leads-check/`, `/lp/pilot-check/`

- Static files in `public/lp/*/index.html`, noindex, each with its own quiz. They use `/assets/redesign.css` and `/assets/v2.css`, so changes there affect them too.
- They are generated: edit the sources in `profit media/2026 12 Meta Ads/landing/src/`, run `python3 build.py`, copy `publish/*` here.
- A WhatsApp or phone tap on these pages does not send a Meta `Lead` (removed in `build.py`); only the thank-you page does.

## 2026-12-23: phone and WhatsApp moved to the bot number 055-254-6445

- Home (he, ru), `/ai-crm_4/` and the three `/lp/` pages: tel and wa.me links point to the WhatsApp bot number, with a 24/7 instant-reply label on WhatsApp buttons.

## 2026-12-23: WhatsApp consent in all forms, "3–4x more deals" wording

- The consent checkbox in every Profit Media form now covers a reply by phone and WhatsApp. The pm-crm bot sends the first WhatsApp message after a form on that basis: do not shorten this text.
- The kitchen chain result is worded as "3–4x more deals from advertising" on home (he, ru) and the `/lp/` pages. The 2-to-9 charts were removed from home (he, ru) and the `/lp/` pages: do not bring them back.

## 2026-12-23: landing page `/lp/5-every-deal/`

- Same content as `/lp/4-every-deal/`, numbered 5 for ad 5 (the 3-4x video): own leads label and A/B numbers (`functions/lib/land-ab.ts` accepts pages 1-5).
- 2026-12-24: its headline now repeats the ad's promise (3-4x more deals from advertising). Page 4 keeps the old headline.

## Earlier notes

**Do not deploy an older local tree or `profitmedia-site-ru` over this.** Always:

1. Work from `/Users/lev/Desktop/work/profitmedia-site` on `main` (not `profitmedia-site-ru`)
2. `git fetch origin && git checkout main && git pull --ff-only`
3. Confirm `git rev-parse HEAD` equals `origin/main`
4. Confirm this file lists the Donhin page design test (or newer) and `pm-release` matches Layout
5. Prefer `npm run ship -- "message"` (build + Pages deploy + live `pm-release` check)
6. Or: `npm run build` then `npx wrangler pages deploy dist --project-name=profitmedia-site`

| Field | Value |
|-------|--------|
| Git commit | `25fb754` |
| Feature | Donhin page design A/B on the main URL: current vs quiet. Hero photo/video stays separate. Stats include the new test. Cache bust `donhin-ab.js?v=20261019pagedesign` |
| `pm-release` pin | `2026-10-19-donhin-page-design` |
| Cloudflare Pages deploy | `https://641c8b9c.profitmedia-site.pages.dev` |
| Deployed at (IL) | 2026-10-19 |
| Do not roll back past | Any tree older than `2026-10-19-donhin-page-design`. Keep arms `sum` / `reply` / `claim`, the two-form difference rule, and the page design test `current` / `quiet` |
| Live check | https://profitmedia.co.il/adv_lp3/ and https://profitmedia.co.il/donhin/ include `pm-release` = `2026-10-19-donhin-page-design` and `donhin-ab.js?v=20261019pagedesign` |

If production looks old, check live HTML for `<meta name="pm-release" content="2026-10-19-donhin-page-design">`. Never promote a Cloudflare preview from `feature/russian-localization` or a stale checkout over this pin.

## 2026-12-23 landing 4

`/lp/4-every-deal/`: no-pilot page for video 4 (built by `2026 12 Meta Ads/landing/build.py`).

## 2026-12-23 phone number, budgets, pilot

Visible phone number removed from all pages (WhatsApp stays); budget ranges are up to 3,000 / 3-5 / 5-10 / above 10,000; no pilot text on landings 1 and 2.

## 2026-12-23 WhatsApp source code

WhatsApp buttons add a short code to the first message and send it to crm.profitmedia.co.il/api/public/wa-click, so the CRM knows the page and ad.

## 2026-12-23 landing A/B tests

Popups and A/B tests on the four numbered landings (/api/land-ab, /api/land-ab-stats); results are shown in the CRM on /ab-home.

## 2026-12-23 WhatsApp wording

The contact block and related phrases say the WhatsApp is answered by the automatic assistant.

## 2026-12-23 bot button everywhere

The contact WhatsApp button on home, ru and ai-crm_4 invites to try the bot; ai-crm_4 now tags chats with the source code.

## 2026-12-23 no pilot

Pilot wording removed from home, ru and ai-crm_4; setup time there is 3-7 working days.

## 2026-12-23 budget line

Home and ru now say the service suits budgets from 3,000 a month (was 8,000).
