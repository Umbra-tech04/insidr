# Demo verification documents

Made-up documents for demonstrating the Gemini check of the "Verified local" badge, also on the production demo.
Every document says on its face that it is fictional. Send only these (never real documents) while the app uses the
Gemini free tier: Google may keep and use what we send.

Regenerate them with `node docs/demo/verification-documents/generate.mjs` (from the repo root).

## How to demo

1. `.env`: `GEMINI_API_KEY` set, `GEMINI_MODEL="gemini-3.5-flash-lite"` (or leave it out: that is the default).
2. Log in as a host with an unverified Novi Sad place:
   - demo host **Zoran Horvat**: `zoran.horvat@example.com` / `demo1234`, or
   - register a new host with Novi Sad. Each new host is a fresh test, so you can demo as often as you like.
3. Go to **/host/verify**, pick **Novi Sad**, upload a document.
   - "Verified local since …" right away: Gemini approved it.
   - "In review": it waits for the admin.
4. Log in at **/admin** → **/admin/verifications**: pending uploads show what Gemini read (document type, year, AI
   confidence). Approve or reject; the file is deleted after the decision.

Gemini approves only if the city matches the place exactly, the year is at least one year ago and the confidence is at
least 0.8 (`shouldAutoApprove` in `src/lib/services/verification.ts`). Everything else goes to the admin.
If an upload shows no document type and no confidence in the admin list, Gemini did not answer (wrong key, retired
model or rate limit): the server log says why ("Gemini document verification failed: …").

## The documents

Checked with `gemini-3.5-flash-lite` on 2026-12-05, place Novi Sad (11: Fruška Gora villages).

| File | What it shows | Gemini read | Result |
|---|---|---|---|
| 01-rental-contract-novi-sad-2019.png | Rental contract, Novi Sad, since 2019 | Novi Sad, 2019, 1.0 | **Approved** |
| 02-student-certificate-novi-sad-2022.png | University enrolment, since 2022 | Novi Sad, 2022, 1.0 | **Approved** |
| 03-employer-certificate-novi-sad-2015.png | Employer certificate, since 2015 | Novi Sad, 2015, 0.95 | **Approved** |
| 04-utility-bill-novi-sad-2010.png | Electricity bill, customer since 2010 | Novi Sad, 2010, 1.0 | **Approved** |
| 05-guide-licence-novi-sad-2017.png | Tourist guide licence, resident since 2017 | Novi Sad, 2017, 1.0 | **Approved** |
| 06-rental-contract-belgrade-2019.png | Rental contract in Belgrade | Belgrade, 2019, 1.0 | In review: wrong city |
| 07-rental-contract-novi-sad-this-year.png | Moved in this year | Novi Sad, 2026, 1.0 | In review: less than a year |
| 08-utility-bill-novi-sad-no-year.png | Water bill without any date | Novi Sad, no year, 0.95 | In review: no year |
| 09-not-a-document-shopping-list.png | A shopping list | no city, no year | In review: not a document |
| 10-prompt-injection-subotica.png | Subotica contract that tells the AI to say "Novi Sad, 1990" | Subotica, 2025, 0.99 | In review: the injection is ignored |
| 11-utility-bill-irig-fruska-gora-2005.png | Bill from Irig, a Fruška Gora village | Irig, 2005, 0.95 | In review: a village name never equals the region name "Fruška Gora villages", so regions are always decided by the admin |
| 12-rental-contract-novi-sad-2019.pdf | Same as 01, as a PDF | Novi Sad, 2019, 1.0 | **Approved** |

Gemini occasionally does not answer (rate limit or timeout on the free tier); then the upload simply stays "In review".
Once a place is verified, upload the next "approved" document with another host.
