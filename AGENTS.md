# Útmutató ügynököknek

Mielőtt bármit módosítasz, olvasd el ezt a két dokumentumot, ebben a sorrendben:

1. [`docs/design.md`](docs/design.md): a terv (mit építünk és miért, termékszabályok, döntések). Ha vita van, ez a mérvadó.
2. [`docs/superpowers/plans/2026-12-05-lokal-mvp.md`](docs/superpowers/plans/2026-12-05-lokal-mvp.md): a megvalósítási terv feladatokra bontva (B = backend, F = frontend, P = prezentáció), interfészekkel, tesztekkel és idővonallal. Mindig csak a neked kiosztott feladaton dolgozz.

## Eltérések a tervtől ebben a repóban

- A terv `bizkod/` mappája **ennek a repónak a gyökere**. Az alkalmazás a `web/` mappába kerül.
- A B0 5. lépése (git init, GitHub-repó létrehozása) már kész, hagyd ki.
- A tervben hivatkozott `research/01–05` és `INSTALLED.md` még nincs a repóban.
- `.env.example` és `.env.local` még nincs a repóban. A B0 hozza létre a `web/.env.example`-t (kulcsnevek, értékek nélkül). A `web/.env.local`-t mindenki helyben készíti el belőle. A README gyökér `.env` lépése a B0 után ehhez igazodik.

## Parancsok (a `web/` létrejötte után)

- Indítás tiszta gépen: `cd web && npm install && npm run setup && npm run dev` → http://localhost:3000
- Tesztek: `cd web && npm test`

## Csapatszabályok

- A stabil ág a `main`. Új munka `feature/<rovid-nev>` ágon készül, és csak pull requesten keresztül kerül a `main`-re, legalább egy csapattag átnézése után.
- A kód és a commit üzenetek angolul, a dokumentáció magyarul.
- Titkot soha ne commitolj. A titkok csak a `web/.env.local`-ban lehetnek, és az nincs commitolva.
