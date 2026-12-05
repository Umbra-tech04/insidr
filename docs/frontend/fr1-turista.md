# FR1 – turista oldal

Előbb olvasd el: `00-kozos.md`, `docs/services.md`, `docs/views.md`, `src/lib/views.ts`, és nyisd meg a `design/prototype.html`-t.

- **Munkafa:** `C:\hackathon\projects\insidr-fr1` · **ág:** `feature/fr1-tourist` · **port:** 3001 (`npm run dev -- -p 3001`)
- **Fájljaid** (csak ezekben dolgozz): `src/app/page.tsx`, `src/app/programs/**`, `src/app/b/**`, `src/components/tourist/**`, `src/lib/ui/guides.ts`, `src/lib/ui/guides.test.ts`
- **Cél:** a turista megnyitja az appot, pár kattintással talál egy helyi embert, elolvassa a bemutatkozását, kérést küld, és a saját foglalási oldalán végigviszi a megállapodásig és az értékelésig.

## 1. feladat – Kereső (`/`)

**Adat és logika: `src/lib/ui/guides.ts`**

A backend programonként ad kártyát, nekünk házigazdánként kell. Ezért:

```ts
export type GuideCard = {
  host: HostSummaryView;
  location: LocationView;      // az első (legjobb helyezésű) program helyszíne
  firstProgramId: string;      // ide visz a kártya: /programs/<firstProgramId>
  tourCount: number;
  tags: Tag[];                 // a programok címkéinek uniója, az első előfordulás sorrendjében
  fromPriceEur: number;        // a legolcsóbb program ára
  priceMode: PriceMode;        // a legolcsóbb programé
  nextSlot: SlotView | null;   // a legkorábbi a programok nextSlot-jai közül
  badges: BadgesView;          // featured = bármelyik programja featured; a többi az első programé
  avgRating: number | null;    // reviewCount-tal súlyozott átlag, 1 tizedesre; null, ha nincs értékelés
  reviewCount: number;         // összeg
};

/** Egy házigazda = egy kártya. A bemenet sorrendje megmarad (az első programja helyén áll). */
export function groupByGuide(cards: ProgramCardView[]): GuideCard[];

export type SearchInput = { where?: string; date?: string; people: number; tags: Tag[] };
export type SearchResult = {
  guides: GuideCard[];                                   // a where szűrő után, featured elöl
  places: { location: LocationView; guides: number }[];  // minden helyszín, a where szűrő ELŐTTI szabad házigazdák számával
  total: number;                                         // szabad házigazdák száma helyszíntől függetlenül
  tagCounts: Record<Tag, number>;                        // címkénként hány házigazda szabad (nap + létszám szűrő után, címkeszűrő nélkül)
};
export async function searchGuides(input: SearchInput): Promise<SearchResult>;
```

`searchGuides` lépései:
1. `searchPrograms({ kind: "BOTH", tags: input.tags })` → `[...featured, ...organic]` (ez a sorrend marad).
2. Létszám: csak az marad, ahol `maxGuests >= people`.
3. Nap (ha van `date`): programonként `getProgram(id)`, és csak az marad, amelyiknek van olyan időpontja, ahol `dayKey(slot.startsAt) === date && slot.spotsLeft >= people`; a kártya `nextSlot`-ja ez az időpont lesz. `// shortcut: N+1 lekérdezés, cserélni, amikor a backend tud napra szűrni`.
4. `places` és `total` ebből a listából (helyszínenként a különböző `host.id`-k száma; a helyszínek listája a találatokból jön, név szerint rendezve), utána a `where` (`location.slug`) szűrő, végül `groupByGuide`.
5. `tagCounts`: még egy `searchPrograms({ kind: "BOTH", tags: [] })` hívás, ugyanazzal a létszám- és nap-szűrővel, címkénként a különböző házigazdák száma.

**Teszt (`guides.test.ts`, előbb a teszt, aztán a kód):** `groupByGuide`
- két program ugyanattól a házigazdától → egy kártya, `tourCount: 2`, `fromPriceEur` a kisebb ár, `reviewCount` az összeg, `avgRating` súlyozott (4.0 × 1 és 5.0 × 3 → 4.8);
- `featured` igaz, ha bármelyik programja az;
- két házigazda sorrendje a bemenet szerinti;
- értékelés nélkül `avgRating: null`.

**Oldal: `src/app/page.tsx`** – az állapot az URL-ben van, hogy megosztható és szerveren renderelt legyen:
`/?where=novi-sad&date=2026-12-12&people=2&tags=food,wine`. Ismeretlen `where`/`tags` értéket hagyj figyelmen kívül, a `people` 1 és 12 közé essen (alap: 2), a múltbeli `date`-et ejtsd el.

Felülről lefelé (prototípus `#/`):
1. Nagy „insidrs” felirat a háttérben, címsor: **Knock on a local's door.**, alatta: „Bakers, students, winemakers, fishermen. People who live here and have time for you. Say where, when and how many of you.”
2. **Keresősáv** egy sorban, tömör (a prototípusban `fg` háttér, `on` szöveg): **Where** – saját lenyíló (Client Component): minden sor a helyszín neve, a típusa („City” / „Countryside”) és a szabad házigazdák száma, első sor „Anywhere” a `total`-lal; nyíl gombokkal, Enterrel és Esc-kel is kezelhető, kattintásra bezár. **When** – natív `<input type="date">`, `min` = ma. **People** – léptető (− szám +). A sáv egy GET `<form action="/">`, JavaScript nélkül is működik (a lenyíló értéke rejtett mezőben megy), a változás azonnal frissíti a találatokat.
3. **Helyszíngombok** a darabszámmal (`Novi Sad 5`), a kiválasztott `amber` kitöltésű, plusz egy „Anywhere” gomb. Linkek (`<Link>`), amik a `where` paramétert állítják.
4. **Érdeklődés-buborékok** (kerek, ez az egyetlen kerek elem): a 8 címke, benne a darabszám; átmérő `98 + 26 × darab / legnagyobb darab` px, 0 darabnál 90 px és nem kattintható. Linkek, amik a `tags` paramétert kapcsolják.
5. Címsor: „Doors in Novi Sad” (helyszín nélkül: „Doors open now”), jobbra: „5 locals free for 2 people” (+ „on Sat 12 Dec”, ha van nap).
6. **Kártyarács** (`src/components/tourist/GuideCard.tsx`): a fotó tölti ki a kártyát (`host.photoUrl`; ha nincs, `card` hátterű mező a név kezdőbetűjével), rajta alul a **név** nagyban (`.display`), alatta: helyszín · „✓ Verified local since 2016” (ha `badges.verifiedSince`) / „✓ Licensed guide” · címkék · „4.8 ★ (12 reviews)” vagy „New here” · „3 tours” · a következő időpont („Sat 12 Dec 18:00”). Bal felül „Featured” címke, ha az. **Jobb alul az ár**: `.price`, felette kicsiben „from”, alatta `priceModeLabel`. Az egész kártya link: `/programs/<firstProgramId>?date=…&people=…`. A fotón a szöveg színe fix világos (`#F6F3EE`), alatta sötét átmenet, hogy világos módban is olvasható legyen. Hover: csak 2 px keret.
7. Üres állapot: „No one is free then. Try another day, fewer people or fewer interests.” + „Clear filters” link.

- [ ] teszt megírva és bukik → `groupByGuide` → zöld → `searchGuides` → oldal
- [ ] `npx tsc --noEmit && npm run lint && npm test`, majd `curl -s "localhost:3001/?where=novi-sad&people=2"` – benne vannak a seedelt nevek
- [ ] commit · **Jelents (FR1-1)**

## 2. feladat – A házigazda oldala (`/programs/[id]`)

**Adat: `src/lib/ui/guides.ts`**

```ts
/** Amit a turista láthat egy programból: útvonal és találkozási pont nélkül. */
export type PublicProgram = Omit<ProgramDetailView, "stops" | "meetingPoint">;
export function toPublicProgram(p: ProgramDetailView): PublicProgram;   // a két kulcs NINCS az eredményben

export type GuidePage = {
  program: PublicProgram;            // a megnyitott túra, a foglalható időpontjaival
  otherTours: ProgramCardView[];     // ugyanennek a házigazdának a többi túrája
  reviews: ReviewView[];             // a házigazda összes túrájának turista-értékelése
  avgRating: number | null;          // ezekből, 1 tizedesre
};
export async function getGuidePage(programId: string): Promise<GuidePage | null>;  // null → notFound()
```

`getGuidePage`: `getProgram(id)`; a többi túra `searchPrograms({ kind: "BOTH", tags: [] })`-ból, `host.id` szerint szűrve; az értékelésekhez a többi túrára is `getProgram`, és azok `reviews` listája hozzáfűzve.

**Teszt:** `toPublicProgram` eredményében `"stops" in r === false` és `"meetingPoint" in r === false`, a többi mező változatlan.

**Oldal** (prototípus `#/in/<id>`): balra a bemutatkozás, jobbra ragadós foglalási panel (mobilon a tartalom alatt, a „Request to book” gomb alul rögzítve).

Bemutatkozás – a házigazda a termék, ez a rész legyen a leghangsúlyosabb:
1. Fotó nagyban, név (`.display`), jelvények: „✓ Verified local since 2016” (`host.verifiedSince`), „✓ Licensed guide” (`host.licensedGuide`), „Founding host” (`host.isFounder`), „Featured”.
2. **Nyitómondat** nagy idézetként: a `host.bio` első mondata. A bio többi része alatta, „About {keresztnév}” címmel.
3. **Adatok** (`<dl>`): Local → „{location.name}, since {verifiedSince}” (év nélkül csak a hely) · Speaks → `host.languages` · Reviews → „4.8 ★ from 12 guests” / „No reviews yet”.
4. **„What we can do together”** – a túrái: cím, `durationLabel`, ár + `priceModeLabel`, „Private, just your group” / „Open group, up to {maxGuests}”, címkék, a leírás (`description`) csak a megnyitott túránál. A megnyitott ki van emelve, a többi link a saját `/programs/<id>`-jára (a `date` és `people` megmarad). **Megállók, útvonal, térkép: nincs.**
5. **„Where you meet”**: „In {location.name}. You get the exact meeting point and {keresztnév}'s phone number once you both agree.”
6. **Értékelések**: nagy átlag + darab, alatta a kommentek (csillagok, szöveg, `authorName`). Alatta egy mondat: „Guests rate their host after the tour, from their booking page.” (Az értékelő űrlap a 3. feladatban, a foglalási oldalon van – csak lezárt túra után lehet értékelni.)

Foglalási panel (Client Component a választáshoz, az elküldés Server Action):
- Időpontválasztó a `program.slots`-ból: napok (`dayLabel`), alattuk idősávok (`timeLabel`), mindegyiken „3 places left” (OPEN) vagy „Private” (PRIVATE). Ha az URL-ben van `date`, az a nap van előre kiválasztva.
- Létszám-léptető: 1 … `min(maxGuests, a választott időpont spotsLeft-je)`, alap az URL `people` értéke.
- Fizetendő: `totalPrice(priceEur, priceMode, guests)` – „€45 in cash, on the day”.
- Mezők: Your name*, Email*, Phone (optional – „{keresztnév} only sees it after you both agree”), Message („Anything {keresztnév} should know?”).
- Gomb: **Request to book** (`.btn-accent`). Alatta: „No payment now. {keresztnév} answers first.”
- Ha nincs foglalható időpont: „{keresztnév} has no free times right now.” és nincs űrlap.

Action (`src/app/programs/[id]/actions.ts`): `createRequest({ slotId, touristName, touristEmail, touristPhone, guests, message })` → siker után `redirect("/b/" + token)`. `BookingError` → az űrlap felett `errorText(code)`, a beírt adatok megmaradnak (`useActionState`).

**Szivárgás-szabály:** a `ProgramDetailView`-t a szerveren azonnal alakítsd `PublicProgram`-má, és csak azt add tovább. Az oldal HTML-jében és az RSC-válaszban sem szerepelhet megálló neve vagy a `meetingPoint`.

- [ ] teszt → kód → oldal → action
- [ ] ellenőrzés: `curl -s localhost:3001/programs/<id>` kimenetében nincs benne a program `meetingPoint`-ja és egyik megálló neve sem (az értékeket a `prisma/seedContent.ts`-ből nézd ki)
- [ ] kérés elküldése böngészőből vagy teszt-hívással → átirányít a `/b/<token>`-re
- [ ] commit · **Jelents (FR1-2)**

## 3. feladat – A turista foglalási oldala (`/b/[token]`, `/b/[token]/confirm`)

**`src/app/b/[token]/confirm/route.ts`** (GET – ez a link van a megerősítő levélben): `confirmEmail(token)`, aztán `redirect("/b/" + token)`. `BookingError` esetén is oda irányít (az oldal megmutatja a valós állapotot, ismeretlen tokennél a „nem található” oldalt). Kétszeri megnyitás nem hiba.

**`src/app/b/[token]/page.tsx`**: `getBookingForTourist(token)`; `NOT_FOUND` → `notFound()` + saját `not-found.tsx` („We could not find this booking. Check the link in your email.”).

Közös fejrész minden állapotban: a házigazda fotója és neve, a túra címe, `dayLabel` + `timeLabel`, létszám, és egy **állapotsáv**: Requested → Agreed → Done (ellenajánlatnál a kettő között „New offer”); a mostani lépés kiemelve. Lezárt ágaknál (`DECLINED`, `CANCELLED`, `EXPIRED`) sáv helyett egy mondat.

| Állapot | Mit lát | Mit tehet |
|---|---|---|
| `EMAIL_PENDING` | „Check your email. We sent a link to {touristEmail}. Your request goes to {host} once you open it.” Ha `process.env.DEV_TOOLS === "true"`: „Demo: open the mailbox” link a `/dev/mail`-re. | – |
| `REQUESTED` | „{host} has your request. Hosts usually answer within a day.” + az üzenete | **Cancel request** (ha `canCancel`) |
| `COUNTER_OFFERED` | „{host} suggests something else”: új időpont (`counterOffer.slot`, ha van), új teljes ár (`counterOffer.priceEur`, ha van), az üzenete (`hostReply`); mellette az eredeti kérés | **Accept** → `touristAcceptCounter(token)` · **No, thanks** → `cancel({ token }, id)` |
| `CONFIRMED` | „You are in.” **Találkozási pont** (`program.meetingPoint`), nap és idő, létszám, **végleges ár** (`finalPriceEur`) „in cash, on the day”, a házigazda telefonja (`contact.hostPhone`, lehet `null` → csak e-mail) és e-mailje | **Cancel** (ha `canCancel`) |
| `COMPLETED` | „How was it with {host}?” | ha `canReview`: **értékelő űrlap** – 1–5 csillag (rádiógombok, billentyűzettel is), szöveg (lehet üres), „Send review” → `addReview({ token }, id, rating, text)`; ha már értékelt: a saját értékelése (`reviews.tourist`) |
| `DECLINED` | „{host} could not take this one.” + `hostReply` | link: „Find another local” → `/` |
| `CANCELLED` | „This request was cancelled.” | ugyanaz a link |
| `EXPIRED` | „This request ran out of time before it was answered.” | ugyanaz a link |

**Szivárgás-szabály:** a `BookingView.program.meetingPoint` minden állapotban benne van az adatban, de **csak `CONFIRMED` és `COMPLETED` állapotban jelenhet meg**. A `contact` csak `CONFIRMED`-nél jön. Más állapotban a HTML-ben se legyen benne.

Actionök (`src/app/b/[token]/actions.ts`): a token az action kötött argumentuma (`action.bind(null, token)`), a foglalás `id`-ját a szerveren olvasd újra a tokenből, ne a klienstől fogadd el. Minden action után `revalidatePath("/b/" + token)`. `BookingError` → `errorText(code)`. `FULL` az elfogadásnál: a foglalás `DECLINED` lesz – az oldal újratöltve ezt mutatja, az üzenet: „That time filled up in the meantime, so this request was closed.”

- [ ] route + oldal + actionök
- [ ] ellenőrzés a két seedelt linkkel (`npm run setup` kiírja): a „Pending request” `REQUESTED`-et mutat és lemondható; a „Past booking to review” értékelhető, másodszorra már az értékelést mutatja
- [ ] teljes kör a saját portodon: kérés az 1–2. feladat oldalairól → a megerősítő link a `DevMail` táblából (`/dev/mail` az FR2-nél készül; addig olvasd ki: `npx prisma studio` helyett egy rövid node/tsx olvasással, vagy vedd a tokent az átirányítás URL-jéből és nyisd meg a `/b/<token>/confirm`-ot) → `REQUESTED`
- [ ] commit · **Jelents (FR1-3)**

## 4. feladat – Lezárás

- [ ] Mindhárom oldal 390 px szélesen: nincs vízszintes görgetés, a foglalás gombja elérhető.
- [ ] Mindhárom oldal világos módban (`localStorage["insidrs-theme"] = "light"`): minden szöveg olvasható, nincs fix szín.
- [ ] Saját `error.tsx` a `programs/[id]` és a `b/[token]` szakaszhoz: „Something went wrong on our side. Reload the page.”
- [ ] `metadata` címek: „Explore”, a házigazda neve, „Your booking”.
- [ ] commit · **Jelents (FR1-4)** – és írd meg, mit látsz még gyengének.

## Amit NE csinálj

Turista-regisztráció, „My trips”, kedvencek, térkép a turistának, megtekintés-számláló, fizetés, valódi e-mail, új függőség, a közös alap vagy a backend módosítása.
