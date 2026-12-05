# Hackathon-anyagok (BizKod 9.1, 2026-12-05)

Minden, ami a kódon kívül a hackathonon készült. Archívum: a kód nem használja.

| Mi | Hol |
|---|---|
| A 6 perces prezentáció (végleges és a szerkesztés előtti mentés) | `presentation/*.pptx` |
| Előadói jegyzetek | `presentation/insidRS_speaker_notes*` |
| A prezentációt építő és a GIF-eket felvevő scriptek, képek, GIF-ek | `presentation/deck/` |
| A feladatkiírás | `task/` |
| A reggeli ötletelés táblája | `whiteboard.jpg` |
| A terv első változata (még „Lokal” néven; a végleges: `docs/design.md`) | `early-design-draft.md` |
| Demó-segédscript: Eva értékelhet egy most véget ért túrát | `eva-review-fixture.ts.txt` |

A `presentation/deck` futtatása: `npm install`, majd `node record.js` (a futó oldalról veszi fel a GIF-eket) és `node build.js`. A scriptekben a gépfüggő útvonalak (`C:/hackathon/...`) az eredeti gépre mutatnak.
