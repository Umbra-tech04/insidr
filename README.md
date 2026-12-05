# Insidr

Digitális platform, amely összeköti azokat a turistákat, akik nem a szokásos látnivalókat keresik, a helyi házigazdákkal és idegenvezetőkkel. Segít nekik egymásra találni, megállapodni és megbízni egymásban. BizKod 9.1 versenyfeladat.

**Az ötlet röviden:** nálunk a helyi ember a termék, nem egy túra. A turista érdeklődés alapján (gasztró, éjszakai élet, történelem, természet, rejtett helyek…) talál házigazdát. A programot és az útvonalat a házigazda tervezi. A két fél egy időpontról, létszámról és árról állapodik meg, a fizetés készpénzben, a helyszínen történik. Jutalékot nem vonunk le: a házigazda kis havidíjat fizet azért, hogy megjelenjen. Indulás: **Újvidék** (város) és a **Fruška Gora környéki falvak** (vidék).

- Terv (mit és miért): [`docs/design.md`](docs/design.md)
- Feladatlista (ki mit, hogyan): [`docs/superpowers/plans/2026-12-05-insidr-mvp.md`](docs/superpowers/plans/2026-12-05-insidr-mvp.md)
- Kutatás és források: [`docs/research/`](docs/research/)

## Indítás

Kell hozzá: Node.js 24+, npm.

1. Klónozás: `git clone https://github.com/Umbra-tech04/insidr.git && cd insidr`
2. Függőségek telepítése: `npm install` (a Prisma kliens ekkor generálódik)
3. Beállítás: másold a `.env.example`-t `.env` néven, és töltsd ki (`ADMIN_PASSWORD`, opcionálisan `GEMINI_API_KEY`)
4. Adatbázis és demo adat: `npm run setup` (migrációk, kliens, seed; adatot nem töröl)
5. Indítás: `npm run dev` (cím: http://localhost:3000)

Az adatbázis újraépítése nulláról: `npm run db:reset`. Ez minden helyi adatot töröl, ezért ember futtassa: a Prisma 7 AI agentnek kifejezett engedély nélkül nem engedi.

> ⚠️ Fontos: a demo adatok és fiókok csak fejlesztéshez és bemutatóhoz valók, élesben ne használd őket.

Tesztek futtatása: `npm test` (Vitest). Lint: `npm run lint`.

## Felépítés

- `src/app/` – oldalak (Next.js App Router): kereső, programoldal, a turista foglalási oldala, házigazda-felület, admin, `/dev/mail`
- `src/components/` – UI-komponensek (térkép, kártyák, jelvények, állapotsáv)
- `src/lib/domain/` – üzleti szabályok tiszta függvényekben, unit tesztekkel (árazás, ütközés, létszám, foglalási állapot, rangsor)
- `src/lib/services/` – adatbázis-műveletek (Prisma, tranzakciók), auth, levelezés
- `src/lib/db.ts` – Prisma kliens (Prisma 7, SQLite adapter)
- `prisma/` – adatmodell, migrációk, demo adat (`seed.ts`)
- `docs/` – tervek, specifikációk, kutatási források

## Adatbázis

SQLite, Prisma 7-tel. A fő adatok:

- **Host:** a házigazda
- **Location:** város vagy vidéki régió
- **SubscriptionPeriod:** előfizetési időszakok
- **Program:** a házigazda élménye, megállókkal (`Stop`)
- **Slot:** egy meghirdetett időpont
- **Booking:** a turista kérése, majd megállapodás
- **Review:** kétirányú értékelés
- **Verification:** a helyi lakos igazolása

A pontos mezőket a feladatlista B1 pontja írja le.

Fő szabályok:
- Egy házigazdának nem lehet két átfedő időpontja, és két program között legalább 30 perc szünet van.
- Létszámba csak a megerősített foglalás számít.
- Az elérhetőségek csak megállapodás után látszanak.
- Értékelni csak egy lezárt foglalást lehet.

## Bemutató adatok

Betöltés: `npm run setup`

| Fiók | Szerep | Mit lehet vele látni |
|------|--------|----------------------|
| nincs fiók (név + e-mail a foglalásnál) | Turista | böngészés, foglalás kérése, a megállapodás és az értékelés a foglalás titkos linkjén (`/b/<token>`) |
| `demo@insidr.app` / `demo1234` | Idegenvezető / házigazda | előfizetés, programok, időpontok, beérkező kérések, igazolás |
| `/admin`, jelszó: az `ADMIN_PASSWORD` a `.env`-ben | Admin | az igazolások jóváhagyása |

A demóban nem megy ki valódi e-mail: minden levél a `/dev/mail` oldalon jelenik meg, kattintható linkekkel.

## Működés

### Turista felől
Regisztráció nélkül böngészik: választ, hogy várost vagy vidéket keres-e, és megadja az érdeklődési köreit. Rangsorolt listát kap: legfeljebb 2 „Featured” (Pro) program felül, címkével, alatta a többi a címke-egyezés, az igazolt jelvény és az értékelés alapján. Egy programot megnyitva látja a házigazdát, a megállókat a térképen, az értékeléseket és a szabad időpontokat.

### Idegenvezető / házigazda felől
Regisztrál, kiválasztja a városát, és előfizet:

| Csomag | Ár | Mit kap |
|---|---|---|
| Standard | 5 €/hó | 1 város, 3 program, statisztika |
| Pro | 9 €/hó | 3 város, korlátlan program, „Featured” hely, elsőbbség az ellenőrzésnél |
| Alapító (az első ~50 fő) | 2 €-val olcsóbb mindkét csomag, 3 hónapig ingyen | csak folyamatos előfizetéssel, 30 nap türelmi idővel |

A demóban a fizetés szimulált. A házigazda programot hoz létre (megállók a térképen, ár, privát vagy nyitott csoport, maximális létszám), és időpontokat hirdet. Csak aktív előfizetéssel jelenik meg a listában.

### Egymásra találás és megállapodás
1. A turista kiválaszt egy szabad időpontot, és foglalást kér: létszám, üzenet, név, e-mail.
2. Megerősíti az e-mailjét.
3. A házigazda elfogadja, másik szabad időpontot vagy árat javasol, vagy elutasítja.
4. A turista elfogadja, és létrejön a **megállapodás**: időpont, találkozási pont, létszám, végleges ár, fizetés készpénzben a helyszínen.

Az ellenajánlat nem foglal le időpontot. Elfogadáskor a rendszer újra ellenőrzi, hogy van-e még hely.

### Bizalom (értékelések, ellenőrzés)
- **Igazolt helyi jelvény:** a házigazda feltölt egy dokumentumot (hallgatói vagy munkáltatói igazolás, bérleti szerződés, idegenvezetői igazolvány). Ebből kiderül, hogy legalább 1 éve az adott városban él. Az admin hagyja jóvá, opcionálisan egy AI-előszűréssel (Gemini). **A fájlt a döntés után töröljük**, csak az eredmény marad meg.
- **Az elérhetőség csak a megállapodás után látszik**, így nem lehet a vendéget a platformon kívül lehalászni.
- **Kétirányú értékelés**, de csak lezárt, valódi foglalás után, így nem hamisítható.

## Biztonság

- **Felhasználói adatok:**
  - a turistától csak név és e-mail, a telefonszám opcionális, és csak megállapodás után látható;
  - a házigazda jelszava hashelve (bcrypt), a munkamenet httpOnly cookie-ban;
  - a turista a foglalását egy egyedi, kitalálhatatlan tokenes linken éri el.
- **Igazoló dokumentumok:** ellenőrzés után azonnal töröljük őket, csak a típus és az évszám marad meg (GDPR és a szerb adatvédelmi törvény alapján). Az ingyenes Gemini-keretben a Google felhasználhatja a beküldött adatot, ezért oda csak kitalált tesztdokumentum mehet. Élesben fizetős keret kell.
- **Fizetés:** a platform nem kezel kártyaadatot. A turista készpénzben fizet a helyszínen, a havidíj a demóban szimulált.
- **Helyadatok:** csak a programok nyilvános megállóit és a találkozási pontot tároljuk, a felhasználó helyzetét nem.
- **Titkok:** csak a `.env`-ben, ami nincs commitolva.
- **Elfogadott kockázatok a 12 órás keret miatt:**
  - nincs rate limit;
  - nincs valódi e-mail-ellenőrzés, helyette a `/dev/mail` van;
  - az időzóna-kezelés egyszerűsített (a szerver közép-európai időben fut);
  - nincs külső személyazonosság-ellenőrzés (KYC).

## Üzembe helyezés

Élesben ezek kellenek:
- **Adatbázis:** SQLite helyett egy menedzselt adatbázis (például PostgreSQL), a Prisma-adapter cseréjével.
- **Környezeti változók:** `DATABASE_URL`, `ADMIN_PASSWORD` (erős jelszó), `GEMINI_API_KEY` (fizetős kerettel).
- **Szolgáltatások:**
  - valódi e-mail-küldő a `/dev/mail` helyett;
  - fizetési szolgáltató az előfizetéshez (szerb házigazdáknak a Stripe Connect nem fizet ki, ezt a `docs/research/03` írja le);
  - fájltárolás az igazolásokhoz, automatikus törléssel;
  - HTTPS.
- **Titkok:** egy titokkezelőben, nem fájlban.

## Csapatmunka

- Ágkezelés: a stabil ág a `main`, új munka `feature/<rovid-nev>` ágon készül
- Pull request és merge szabály: `main`-re csak PR-on keresztül, legalább egy csapattag átnézése után
- Nyelvi szabály: a kód, a commit üzenetek és a **felület angolul**, a dokumentáció magyarul
- Titkot soha ne commitolj
