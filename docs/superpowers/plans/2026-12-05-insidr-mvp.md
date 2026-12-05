# Insidr MVP – megvalósítási terv és feladatlista

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Cél:** egy localhoston futó PWA. A turista érdeklődés alapján helyi házigazdát és programot talál, időpontot kér, és megállapodik vele. A házigazda előfizet, programot és időpontot hirdet, igazolja magát, és kezeli a kéréseket.

**Architektúra:** egyetlen Next.js 16 (App Router) alkalmazás a repó gyökerében. Az üzleti szabályok **tiszta függvényekben** vannak (`src/lib/domain`, unit teszttel). Az adatbázis-műveletek **service-ekben** (`src/lib/services`, Prisma-tranzakciókkal), a felület pedig server componentekből és server actionökből áll.

**Tech stack:** Next.js + TypeScript, Tailwind, Prisma + SQLite, Vitest, Leaflet/react-leaflet (OpenStreetMap), bcryptjs, @google/genai (opcionális).

**Spec:** `docs/design.md`. Minden résztvevő olvassa el, a szabályok ott vannak.

## Global Constraints

- Indítás tiszta gépen: `npm install && npm run setup && npm run dev`. A `setup` (`migrate deploy`, `generate`, `db seed`) nem töröl adatot. A teljes újraépítés `npm run db:reset`, ezt **ember** futtassa: a Prisma 7 egy AI agentnek nem engedi a `migrate reset`-et kifejezett felhasználói engedély nélkül, és ezt nem kerüljük meg.
- **Prisma 7** (eltér a régi verzióktól):
  - a kliens importja `@/generated/prisma/client`, a `src/lib/db.ts`-ből vedd az exportált `prisma`-t;
  - a `.env`-et a `prisma.config.ts` tölti be;
  - a seed nem fut le migráció után magától, ezért szerepel külön a `setup`-ban;
  - SQLite-on a Prisma enumokat nem kényszeríti ki, ezért string mezőket használunk.
- **Next.js 16:** az API eltérhet a betanult tudástól. Kódírás előtt olvasd el a `node_modules/next/dist/docs/` releváns részét (lásd `AGENTS.md`).
- Ágak: mindenki `feature/<név>` ágon dolgozik. A `main`-re csak PR-ral kerül kód, egy csapattag átnézése után.
- Árak: Standard **5 €**, Pro **9 €**, alapító Standard **3 €**, alapító Pro **7 €**. Alapító: az első 90 nap **0 €**, az ár csak akkor marad meg, ha két időszak között **legfeljebb 30 nap** a szünet.
- Csomaglimitek: Standard **1 város, 3 program**. Pro **3 város, korlátlan program**, „Kiemelt” hely.
- Két időpont között **30 perc** az alapértelmezett szünet, házigazdánként állítható, városoktól függetlenül.
- Létszámba csak a `CONFIRMED` foglalás számít. Privát programnál egy időpontra egy megállapodás jöhet létre.
- Elérhetőség (telefon, e-mail) csak `CONFIRMED` állapotban jelenik meg.
- A „Kiemelt” blokkban **legfeljebb 2** Pro program van, „Kiemelt” címkével. Egy program nem jelenik meg kétszer.
- Az igazolás fájlja a döntés után **törlődik**. Elfogadott formátum: jpg, png, pdf, legfeljebb **5 MB**.
- A titkok csak a `.env`-ban lehetnek (`GEMINI_API_KEY`, `GEMINI_MODEL`, `DATABASE_URL`, `ADMIN_PASSWORD`). A `.env` nincs commitolva.
- **Az app felülete angol nyelvű** (a csapat döntése), mert a felhasználók külföldi turisták. A kód és a commit üzenetek angolul, a dokumentáció és a prezentáció magyarul készül.
- Időzóna: a szerver és a megjelenítés is `Europe/Belgrade`. *shortcut: a `datetime-local` mezőket a szerver helyi idejeként értelmezzük, ezért a demógépnek közép-európai időzónában kell lennie. Éles üzemhez explicit időzóna-konverzió kell.*

## Review Focus

1. **Két turista egyszerre kéri az utolsó helyet, vagy a házigazda két kérést fogad el egymás után** → a második elfogadás hibát ad, nem lépi túl a létszámot. Teszt: B3.
2. **Valaki más foglalásán próbál műveletet végezni** (másik házigazda vagy rossz token) → 403 vagy 404, nem fut le a művelet. Teszt: B3.
3. **A megerősítő linkre kétszer kattint, vagy elfogadja az ellenajánlatot, miután az időpont betelt** → az első kattintás után a második nem változtat semmit, az ellenajánlatnál pedig egy érthető hibaüzenet jön, és a kérés `DECLINED` lesz. Teszt: B3.
4. **Múltbeli időpont, vagy időpont lejárt előfizetésű házigazdánál** → nem jelenik meg, és nem lehet rá kérést küldeni. Teszt: B2 (`isBookable`).
5. **Rossz fájl** (exe, 20 MB-os kép) **vagy a Gemini elszáll** → elutasítjuk a fájlt, illetve a kérelem `PENDING`-be kerül. Teszt: B5.

---

## Ki mit csinál – idővonal (T0 = kezdés, kb. 8 óra)

**Szerepek:**
- **Backend 1 (BE1):** adatmodell, seed, foglalás-service. Ág: `feature/data-bookings`.
- **Backend 2 (BE2):** domain-szabályok, lekérdezések, auth, igazolás, előfizetés. Ág: `feature/domain-services`.
- **Frontend (FE), Norbert és a Claude-ja:** F1–F7, `feature/frontend-*` ágakon. A prezentációs anyagokat (P1–P4) az FE gépén háttér-agentek készítik.

**A B0 kész:** projekt, csomagok, Prisma 7 konfiguráció, scriptek. A `feature/scaffold` ágon van, a `main`-be merge után mindenki innen ágazik le.

| Idő | BE1 | BE2 | FE |
|---|---|---|---|
| T0–0:30 | B1 séma | B2 domain-tesztek (nem kell hozzá adatbázis) | F1 layout, téma, PWA; háttérben: P1 seed-tartalom |
| 0:30–1:40 | B1 seed (a P1 tartalmából) | B2 implementáció, majd `queries.ts` + `*View` típusok | F1 komponensek, F2 kereső (mock adattal, ugyanazokkal a típusokkal) |
| 1:40–3:00 | B3 foglalás-service + B4 dev mail | B6 auth | F2 → valódi `queries`, F3 programoldal |
| 3:00–4:00 | B3 befejezése, tesztek | B5 házigazda- és programszolgáltatás (limitek, ütközés) | F4 turista foglalási oldal; háttérben: P2 diák, P3 pénzügyi modell |
| **4:00** | **M1: a turista útja végig működik** | | |
| 4:00–5:30 | segít a B5-ben (előfizetés: `simulatePayment`) | B5 igazolás + admin | F5 házigazda-felület, F6 admin, `/dev/mail` |
| **5:30** | **M2: mindkét oldal működik → FUNKCIÓSTOP 6:30-kor** | | |
| 5:30–6:30 | hibajavítás | B7 AI-előszűrés (opcionális) | F7 statisztika (opcionális), csiszolás; P4 demóforgatókönyv |
| 6:30–7:15 | README kiegészítése | hibajavítás | **P5 tartalékvideó (OBS)** |
| 7:15–8:00 | leadás: kód | | leadás: diák, `docs/research/` |

**PR-ok óránként, kicsiben.** A másik backendes vagy az FE nézze át őket. A BE2 `queries.ts` típusai a backend és a frontend közötti szerződés, ezért kb. 1:40-ig a `main`-ben kell lenniük.

Mindenki a saját Claude Code licencével dolgozzon, és a saját feladatát adja oda neki: *„Use superpowers:executing-plans to implement task B… from docs/superpowers/plans/2026-12-05-insidr-mvp.md”*. A legerősebb modellt (Max licenc) az egyedi logikára tartogassátok (B2, B3). Rutinmunkához (seed-szöveg, CSS) elég a Sonnet.

---

## Fájlszerkezet

```
insidr/                          (a repó gyökere = a Next.js app)
  docs/ design.md, superpowers/plans/…, research/ 01–05
  prisma.config.ts  .env (titok, nincs commitolva)  .env.example
    prisma/ schema.prisma, seed.ts, migrations/
    src/generated/prisma/        Prisma kliens (generált, nincs commitolva)
    src/lib/
      db.ts                      Prisma kliens (singleton)
      domain/                    TISZTA függvények + *.test.ts
        plans.ts pricing.ts slots.ts capacity.ts bookingStatus.ts ranking.ts tags.ts
      services/                  DB-műveletek (Prisma tranzakciók)
        bookings.ts hosts.ts programs.ts verification.ts subscription.ts mail.ts auth.ts queries.ts
      ai/verifyDocument.ts       Gemini (opcionális)
    src/app/
      page.tsx                   kereső (turista)
      programs/[id]/page.tsx     programoldal + foglalási űrlap
      b/[token]/page.tsx         a turista foglalási oldala
      host/ register, login, page.tsx (dashboard), programs/new, programs/[id], verify, stats
      admin/ page.tsx, login
      dev/mail/page.tsx
      manifest.ts                PWA
    src/components/              Map, TagChips, ProgramCard, Badge, StatusTimeline, …
```

---

## Backend

### B0: Projekt, repó, indítószkriptek

**KÉSZ** (a `feature/scaffold` ágon):
- Next.js 16.5 + React 19 + Tailwind 4;
- Prisma 7.10 + `@prisma/adapter-better-sqlite3`, a `src/lib/db.ts` singleton, egy üres `prisma/seed.ts`;
- Vitest (`@` alias);
- a `setup`, `db:reset`, `test` és `postinstall` scriptek;
- `.env.example`, és a `.gitignore` kiegészítve (`.env`, `*.db`, `src/generated/`, `uploads/`).

Ellenőrizve: `npm run setup`, `npm test`, `npm run lint` és `npm run build` hiba nélkül lefut.

### B1: Adatmodell és seed

**Files:** Modify: `prisma/schema.prisma`, `prisma/seed.ts` (a `src/lib/db.ts` már kész a B0-ból)

**Interfaces – Produces (minden más feladat ezt használja):**
Az állapotok `String` mezők, és a TS-ben union típusok határozzák meg őket, mert a SQLite-hoz nem használunk Prisma enumot.

| Model | Mezők |
|---|---|
| `Location` | id, slug, name, kind `"CITY"\|"REGION"` |
| `Host` | id, email @unique, passwordHash, name, phone, bio, languages (vesszővel), photoUrl, bufferMinutes=30, isFounder, plan `"STANDARD"\|"PRO"`, licensedGuide Boolean, createdAt |
| `HostLocation` | hostId, locationId, verifiedSince Int?, verifiedDocType String? (@@unique hostId+locationId) |
| `SubscriptionPeriod` | id, hostId, plan, startsAt, endsAt, pricePaid Float, isFounder |
| `Program` | id, hostId, locationId, title, description, tags (vesszővel), priceEur Float, priceMode `"PER_PERSON"\|"PER_GROUP"`, groupType `"PRIVATE"\|"OPEN"`, maxGuests, durationMinutes, meetingPoint, views Int=0 |
| `Stop` | id, programId, order, name, lat, lng, note |
| `Slot` | id, programId, startsAt, endsAt |
| `Booking` | id, token @unique, slotId, touristName, touristEmail, touristPhone?, guests, message, status, emailVerified Boolean, counterSlotId?, counterPriceEur?, finalPriceEur?, hostReply?, createdAt, updatedAt |
| `Review` | id, bookingId, author `"TOURIST"\|"HOST"`, rating 1–5, text (@@unique bookingId+author) |
| `Verification` | id, hostId, locationId, filePath?, docType?, sinceYear?, aiConfidence Float?, status `"PENDING"\|"APPROVED"\|"REJECTED"`, decidedBy `"AI"\|"ADMIN"`?, createdAt |
| `Session` | id, token @unique, hostId, expiresAt |
| `DevMail` | id, to, subject, body, link?, createdAt |

- [ ] **1.** Séma és `npx prisma migrate dev --name init`.
- [ ] **2.** A seed a **P1 tartalmából** dolgozik. Amíg az nincs kész, 2 ideiglenes házigazdával fut.
  - 2 helyszín: `novi-sad` (CITY) és `fruska-gora-villages` (REGION).
  - 8–10 házigazda, köztük 2 Pro, 3 alapító, 1 **lejárt** előfizetésű és 1 engedélyes vezető.
  - 12–15 program, legalább 2 megállóval, valós koordinátákkal.
  - Időpontok a következő 14 napra.
  - Egy **múltbeli `CONFIRMED`** foglalás (ezen az értékelés mutatható), egy függő kérés és pár értékelés.
  - A demóhoz egy belépési adat: `demo@Insidr.app` / `demo1234`.
- [ ] **3.** Ellenőrzés: `npm run setup` hiba nélkül lefut, és `npx prisma studio`-ban látszanak az adatok. Commit.

### B2: Domain-szabályok (TDD)

**Files:** Create: `src/lib/domain/{plans,pricing,slots,capacity,bookingStatus,ranking,tags}.ts` és mindegyikhez egy `*.test.ts`

**Interfaces – Produces:**
```ts
// tags.ts
export const TAGS = ["food","nightlife","history","nature","hidden-gems","art-music","wine","sport"] as const
export type Tag = typeof TAGS[number]
// plans.ts
export type Plan = "STANDARD" | "PRO"
export const PLAN_LIMITS: Record<Plan, { locations: number; programs: number }>  // PRO.programs = Infinity
export function canAddProgram(plan: Plan, current: number): boolean
export function canAddLocation(plan: Plan, current: number): boolean
// pricing.ts
export type Period = { startsAt: Date; endsAt: Date; plan: Plan; isFounder: boolean }
export const FOUNDER_TRIAL_DAYS = 90, GRACE_DAYS = 30
export function isActive(periods: Period[], now: Date): boolean
export function monthlyPrice(periods: Period[], plan: Plan, isFounder: boolean, signupAt: Date, now: Date): number
// slots.ts
export type Interval = { startsAt: Date; endsAt: Date }
export function overlapsWithBuffer(a: Interval, b: Interval, bufferMinutes: number): boolean
export function findConflict(candidate: Interval, existing: Interval[], bufferMinutes: number): Interval | null
export function isBookable(slot: Interval, hostActive: boolean, now: Date): boolean
// capacity.ts
export function canConfirm(p: { groupType: "PRIVATE"|"OPEN"; maxGuests: number }, confirmedGuests: number, confirmedCount: number, requested: number): boolean
// bookingStatus.ts
export type BookingStatus = "EMAIL_PENDING"|"REQUESTED"|"COUNTER_OFFERED"|"CONFIRMED"|"COMPLETED"|"DECLINED"|"CANCELLED"|"EXPIRED"
export function effectiveStatus(stored: BookingStatus, slot: Interval, now: Date): BookingStatus
// ranking.ts
export type RankInput = { id: string; tags: Tag[]; plan: Plan; verified: boolean; avgRating: number | null }
export function rankPrograms(items: RankInput[], selected: Tag[]): { featured: RankInput[]; organic: RankInput[] }
```

- [ ] **1. Írd meg a bukó teszteket** (a pontos értékek a spec-ből):
  - pricing:
    - Standard `5`, Pro `9`, alapító Standard `3`, alapító Pro `7`;
    - alapító a regisztráció utáni 89. napon `0`, a 91. napon `3`;
    - alapító 30 nap szünet után `3`, 31 nap szünet után `5`;
    - `isActive`: az időszakon belül `true`, utána `false`.
  - slots, 30 perc szünettel:
    - 10:00–12:00 és 12:20–13:00 → ütközik;
    - 10:00–12:00 és 12:30–13:00 → nem ütközik;
    - teljes átfedés → ütközik;
    - `isBookable`: múltbeli időpont → `false`, inaktív házigazda → `false`.
  - capacity:
    - privát program, már van 1 megerősítés → `false`;
    - nyitott program, max 6, 4 megerősítve + 2 kért → `true`;
    - ugyanez + 3 kért → `false`.
  - bookingStatus:
    - `REQUESTED` a kezdés után → `EXPIRED`;
    - `COUNTER_OFFERED` a kezdés után → `EXPIRED`;
    - `CONFIRMED` a vég után → `COMPLETED`;
    - `CONFIRMED` a vég előtt → `CONFIRMED`;
    - `DECLINED` → változatlan.
  - ranking:
    - 3 egyező Pro programból 2 kerül a `featured`-be, a harmadik az `organic`-ba;
    - egy program sosem szerepel mindkettőben;
    - ha van kiválasztott címke, a 0 egyezésű kimarad;
    - az organikus pontszám: `3*egyező címkék + 2*(igazolt) + (átlagértékelés ?? 0)`, csökkenő sorrendben.
- [ ] **2.** `npm test` → mind FAIL.
- [ ] **3.** Írd meg a függvényeket. A `monthlyPrice` a legutolsó szünetet nézi: ha bármelyik szünet nagyobb 30 napnál, az alapítói ár elveszik. A `featured` csak `plan==="PRO"` és legalább 1 egyezés esetén.
- [ ] **4.** `npm test` → mind PASS. Commit: `feat: domain rules`.

### B3: Foglalás-service (megállapodás)

**Files:** Create: `src/lib/services/bookings.ts`, `src/lib/services/bookings.test.ts` (minden futás egy új, egyedi nevű adatbázisfájlt kap, például `DATABASE_URL="file:./tmp/test-<random>.db"`, és arra `prisma migrate deploy` fut. Így nem kell `reset`, és a dev adatbázis érintetlen marad. A `tmp/` mappa kerüljön a `.gitignore`-ba.)

**Interfaces – Consumes:** B2. **Produces:**
```ts
export class BookingError extends Error { code: "NOT_FOUND"|"FORBIDDEN"|"FULL"|"NOT_BOOKABLE"|"BAD_STATE" }
createRequest(i: { slotId; touristName; touristEmail; touristPhone?; guests; message }): Promise<{ token: string }>   // EMAIL_PENDING + DevMail(megerősítő link)
confirmEmail(token): Promise<void>                    // EMAIL_PENDING→REQUESTED; ismételt hívásra nem változik semmi
hostRespond(hostId, bookingId, a: { kind: "ACCEPT" } | { kind: "DECLINE"; reply? } | { kind: "COUNTER"; slotId?; priceEur?; reply? }): Promise<void>
touristAcceptCounter(token): Promise<void>            // újraellenőrzés; ha nincs hely → DECLINED + BookingError("FULL")
cancel(by: { hostId } | { token }, bookingId): Promise<void>
addReview(by: { hostId } | { token }, bookingId, rating: number, text: string): Promise<void>  // csak COMPLETED
getBookingForTourist(token): Promise<BookingView>     // a contact mezők csak CONFIRMED-nél kitöltöttek
```
Az ACCEPT és a counter-accept egy `prisma.$transaction`-ben fut: újraszámolja a létszámot (`canConfirm`), privát programnál pedig ugyanannak az időpontnak a többi `REQUESTED`/`COUNTER_OFFERED` kérését `DECLINED`-re állítja. Minden állapotváltás küld egy `DevMail`-t.

- [ ] **1. Bukó tesztek:**
  - elfogadás után a privát időpont többi kérése `DECLINED`;
  - nyitott program, max 2: a második elfogadás 2+1 főre `FULL`;
  - másik házigazda `hostRespond`-ja → `FORBIDDEN`;
  - rossz token → `NOT_FOUND`;
  - a `confirmEmail` kétszer hívva is `REQUESTED`;
  - ha az ellenajánlat időpontja közben betelt, az elfogadás után `DECLINED` lesz, és `FULL`-t dob;
  - `REQUESTED` foglalásnál a `getBookingForTourist` nem adja vissza a telefonszámot, `CONFIRMED`-nél igen;
  - értékelés `CONFIRMED`, de még nem lezárt foglalásra → `BAD_STATE`.
- [ ] **2.** FAIL → **3.** implementáció → **4.** PASS. Commit.

### B4: Fejlesztői postafiók

**Files:** Create: `src/lib/services/mail.ts` (`sendMail(to, subject, body, link?)` → `DevMail` sor)
- [ ] Ezt már a B3 használja. Commit a B3-mal együtt.

### B5: Igazolás, admin, előfizetés

**Files:** Create: `src/lib/services/{verification,subscription,hosts,programs}.ts`, `verification.test.ts`

**Produces:**
```ts
submitVerification(hostId, locationId, file: File): Promise<{ id: string; status: "PENDING"|"APPROVED" }> // típus: jpg/png/pdf, ≤5MB, különben Error; fájl: uploads/<uuid>
decideVerification(id, d: { approve: boolean; docType?: string; sinceYear?: number }, by: "AI"|"ADMIN"): Promise<void> // a fájlt TÖRLI, filePath=null; jóváhagyásnál HostLocation.verifiedSince/DocType kitöltve
listPendingVerifications(): Promise<…>
simulatePayment(hostId, plan: Plan): Promise<void>     // +30 nap SubscriptionPeriod, pricePaid = monthlyPrice(...)
registerHost(i), createProgram(hostId, i), addSlot(hostId, programId, startsAt): Promise<void> // limitek (plans.ts) + findConflict → hibaüzenet
// queries.ts – az F ezekből olvas; csak isActive házigazda és isBookable időpont jelenik meg
searchPrograms(f: { kind: "CITY"|"REGION"|"BOTH"; locationSlug?: string; tags: Tag[] }): Promise<{ featured: ProgramCardView[]; organic: ProgramCardView[] }>
getProgram(id): Promise<ProgramDetailView | null>      // host, jelvények, stops, reviews, foglalható slotok maradék hellyel
getHostDashboard(hostId): Promise<HostDashboardView>   // előfizetés + monthlyPrice, kérések (effectiveStatus), megállapodások contacttal, programok
```
**A `queries.ts` és a `*View` típusok a B2 után azonnal készülnek el (kb. 1:40-ig), mert az F2–F3 ezekre épül.** Az időpontot a táblázat a B5 sorában jelzi, de előre kell hozni. Amíg nincs kész, az F mock adatokkal dolgozik, ugyanezekkel a típusokkal.
- [ ] **1. Bukó tesztek:**
  - 6 MB-os fájl → hiba;
  - `.exe` → hiba;
  - jóváhagyás után a fájl nem létezik, és `filePath===null`;
  - Standard házigazdánál a 4. program → hiba;
  - átfedő időpont → hiba, ami megnevezi az ütköző időpontot.
- [ ] **2.** FAIL → **3.** implementáció → **4.** PASS. Commit.

### B6: Auth

**Files:** Create: `src/lib/services/auth.ts`
**Produces:**
- `loginHost(email, pw)` → `Session`, httpOnly cookie `Insidr_session`, 7 nap;
- `currentHost(): Promise<Host|null>`;
- `requireHost()`: ha nincs belépve, átirányít a `/host/login`-ra;
- `adminLogin(pw)`: összeveti az `ADMIN_PASSWORD`-del, cookie `Insidr_admin`;
- `requireAdmin()`.

A jelszót `bcryptjs` hasheli, költség 10.
- [ ] Ellenőrzés kézzel: helyes és helytelen jelszó, kijelentkezés. Commit.

### B7 (opcionális, M2 után): AI-előszűrés

**Files:** Create: `src/lib/ai/verifyDocument.ts`
**Produces:** `verifyDocument(filePath, expectedCity): Promise<{ docType: string|null; city: string|null; sinceYear: number|null; confidence: number } | null>`. Hiba vagy hiányzó kulcs esetén `null`-t ad.
- [ ] A Gemini JSON-sémás válaszát egy, a `GEMINI_MODEL`-lel futó hívás adja. Ha a város egyezik, `sinceYear <= jelenlegi év - 1`, és `confidence >= 0.8`, akkor `decideVerification(..., by "AI")`. Minden más esetben a kérelem `PENDING` marad.
- [ ] Ellenőrzés: egy kitalált igazolás automatikusan jóváhagyódik, egy friss papír `PENDING` marad, kulcs nélkül is `PENDING` marad. Commit.

---

## Frontend

A felület mobilra készül, angol nyelvű, Tailwinddel. A Leaflet csak a kliensen fut (`dynamic(() => import(...), { ssr: false })`).

### F0: Indulás
- [ ] Klónozd a B0 repót, másold be a `.env`-t, és futtasd: `npm install && npm run setup && npm run dev`.

### F1: Alap
**Files:** `src/app/layout.tsx`, `src/app/manifest.ts`, `public/icons/*`, `src/components/{TagChips,ProgramCard,Badge,Map,StatusTimeline,Button}.tsx`
- [ ] Navigáció: Explore · For hosts · (Admin). Színvilág és logó (a nevet a P-vel egyeztesd).
- [ ] PWA: `manifest.ts` (name, icons 192/512, `display: "standalone"`, `theme_color`). Ellenőrzés: a Chrome felajánlja a telepítést.
- [ ] `Badge` változatok: „Verified local · since 2019”, „Licensed guide”, „Featured”.
- [ ] `Map`: megállók számozott jelölővel és összekötő vonallal (react-leaflet `Polyline`). Szerkesztő módban a térképre kattintva új megálló kerül fel. Commit.

### F2: Kereső (`/`)
- [ ] City / Countryside / Both váltó, helyszínválasztó, címkék. Az eredmény a B `queries.searchPrograms(filter)` függvényéből jön, ami `{ featured, organic }`-ot ad.
- [ ] A „Featured” blokk külön, címkével, alatta a többi kártya: fotó, cím, házigazda, jelvény, ár, „Private / Open group · N spots left”, értékelés. Commit.

### F3: Programoldal (`/programs/[id]`)
- [ ] Házigazda-profil, jelvények, leírás, térkép a megállókkal, értékelések.
- [ ] A szabad időpontok listája a maradék helyekkel.
- [ ] Foglalási űrlap: időpont, létszám, üzenet, név, e-mail, telefon (opcionális; a házigazda csak a megállapodás után látja) → `createRequest`. Utána egy üzenet: „Check your email” (a `/dev/mail`-ra mutató linkkel).
- [ ] Megnyitáskor a `views` értéke eggyel nő. Commit.

### F4: A turista foglalási oldala (`/b/[token]`)
- [ ] `StatusTimeline`: Requested → (Counter offer) → Agreed → Done.
- [ ] Ellenajánlatnál a turista látja az új időpontot és árat, és elfogadhatja vagy elutasíthatja.
- [ ] **Agreed** állapotban: találkozási pont, időpont, létszám, végleges ár, „Pay in cash on site”, és a házigazda telefonja.
- [ ] Lezárt foglalásnál értékelő űrlap. Lemondás gomb. Commit.

### F5: Házigazda-felület (`/host/...`)
- [ ] `register`: név, e-mail, jelszó, telefon, bio, helyszín, „alapító vagyok”, és egy nyilatkozat a jogszerű működésről. Regisztráció után a `login` oldalra visz.
- [ ] Dashboard:
  - előfizetés-kártya: csomag, aktív-e, havidíj (`monthlyPrice`), „Pay (simulated)” és „Upgrade to Pro” gomb;
  - **beérkező kérések**: Accept / Counter (időpontválasztó a saját szabad időpontjaiból + ár) / Decline;
  - közelgő megállapodások a turista elérhetőségével;
  - a programjaim, „New program” gombbal (limit esetén a hibaüzenet és egy „Upgrade” ajánlat).
- [ ] `programs/new`: űrlap + térképszerkesztő a megállókhoz.
- [ ] `programs/[id]`: új időpont felvétele. Ütközésnél piros hibaüzenet az ütköző időponttal.
- [ ] `verify`: helyszínválasztó, fájlfeltöltés, majd az állapot és a jelvény.
- [ ] Fejlesztői módban egy „End slot now” gomb a megállapodásnál. Commit.

### F6: Admin (`/admin`)
- [ ] Belépés jelszóval. A függő igazolások listája előnézettel: típus, „since year”, jóváhagyás vagy elutasítás. A döntés után egy szöveg jelzi: „File deleted”. Commit.

### F7 (opcionális): Statisztika (`/host/stats`) és `/dev/mail`
- [ ] A `/dev/mail` kötelező, mert a demó használja: levéllista kattintható linkekkel.
- [ ] Statisztika: megtekintések, kérések, megállapodások, konverzió programonként. Commit.

---

## Prezentáció és üzlet

Ezeket az FE gépén háttér-agentek írják, és Norbert ellenőrzi őket. A P1-et a BE1 kapja meg `docs/seed-content.json` néven.

### P1: Seed-tartalom (T0–1:00, átadás a B-nek)
- [ ] 8–10 házigazda (név, bio, nyelvek, típus) és 12–15 program angolul. A programok **valós helyeken** vannak, és mindegyikhez kell a megállók koordinátája (Google Maps → jobb klikk → koordináta). Újvidéken például a Petrovaradini erőd, a Duna utca, a Štrand. A vidéki régióban Sremski Karlovci és a Fruška Gora kolostorai. A „pacsséri rózsaszín tavat” csak akkor vegyétek fel, ha forrás igazolja.
- [ ] Formátum: egy JSON vagy táblázat, amit a B a `seed.ts`-be tölt.

### P2: Diák (a feladat öt kérdése szerint)
- [ ] A szerkezetet a `docs/design.md` 9. pontja adja. Minden számnál szerepeljen a forrás a `docs/research/`-ből.
- [ ] Versenytárs-tábla: GetYourGuide, Viator, Airbnb, Withlocals, és mi.

### P3: Első éves pénzügyi modell (táblázat)
- [ ] A bevétel kiszámítása: fizető házigazdák száma hónaponként × átlagos havidíj, az alapítói és a Pro aránnyal. Ezt két városra kell felrajzolni (Újvidék, majd Belgrád a 7. hónaptól).
- [ ] Költségek: tárhely, domain, Gemini fizetős keret, ID-ellenőrzés (Stripe Identity kb. €1,25 per ellenőrzés), marketing (Facebook CPI kb. $7–29), részmunkaidős fejlesztő (`docs/research/04`), cégalapítás (DOO kb. €50–80).
- [ ] Fedezet: alapítók, Innovációs Alap mini grant (legfeljebb 70%, `docs/research/04`).
- [ ] Minden feltevés legyen külön sorban, hogy elmagyarázható legyen. A fő mutató a **megújítási arány**.

### P4: Demóforgatókönyv (4–5 perc)
- [ ] (1) A turista keres: City + food + nightlife. (2) Megnyit egy programot, és foglalást kér. (3) A `/dev/mail`-ban megerősíti az e-mailjét. (4) Házigazdaként belép, és ellenajánlatot tesz. (5) Turistaként elfogadja → **Agreed**, megjelenik az elérhetőség. (6) A múltbeli foglalásnál értékel. (7) Röviden: házigazda-regisztráció, előfizetés, ütköző időpont hibaüzenettel. (8) Videó: az AI-ellenőrzés és az admin.

### P5: Tartalékvideó (6:30–7:15, OBS) és leadás
- [ ] Vedd fel a teljes P4-et, és mellé az AI-ellenőrzést kitalált igazolással.
- [ ] Leadás: a diák, a `docs/research/` mappa és a repó linkje vagy zipje. A **`.env` nélkül**, a README-ben az indítási paranccsal.
