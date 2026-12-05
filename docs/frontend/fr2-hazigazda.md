# FR2 – házigazda-, fejlesztői és admin-oldalak

Előbb olvasd el: `00-kozos.md`, `docs/services.md`, `docs/views.md`, `src/lib/views.ts`, és nyisd meg a `design/prototype.html#/host`-ot (fülek: `?tab=knocks|guests|times|page` a `#` előtt).

- **Munkafa:** `C:\hackathon\projects\insidr-fr2` · **ág:** `feature/fr2-host` · **port:** 3002 (`npm run dev -- -p 3002`)
- **Fájljaid** (csak ezekben dolgozz): `src/app/host/**`, `src/app/dev/**`, `src/app/admin/**`, `src/components/host/**`, `src/lib/ui/session.ts`, `src/lib/ui/hostData.ts`, `src/lib/ui/pending.ts`, `src/lib/ui/devMail.ts` és ezek tesztjei
- **Cél:** a házigazda belép, egy helyen látja a kéréseket és egy másikon a megbeszélt túrákat, egyszerűen válaszol, és az appban tervezi meg az időpontjait és a túráit.
- **Hangnem:** egyszerű munkafelület. A felhasználó az előző változatra azt mondta: „mintha sört árulnánk, lelketlen, nem világos, mi hol van”. Tehát: semmi dísz, világos cím minden oldalon, egy mondat arról, mi a teendő, logikus csoportosítás (időpont szerint), nagy és egyértelmű gombok. Minden oldal legkülső eleme `plain` osztályú.

## Útvonalak és szerkezet

```
src/app/host/(auth)/login/page.tsx      /host/login
src/app/host/(auth)/start/page.tsx      /host/start      (Become a host)
src/app/host/(auth)/register/page.tsx   /host/register
src/app/host/(app)/layout.tsx           belépés-ellenőrzés + oldalsáv
src/app/host/(app)/page.tsx             /host            Requests
src/app/host/(app)/agreed/page.tsx      /host/agreed     Agreed tours
src/app/host/(app)/times/page.tsx       /host/times      My times
src/app/host/(app)/tours/page.tsx       /host/tours      My tours
src/app/host/(app)/tours/new/page.tsx   /host/tours/new  új túra + útvonal-szerkesztő
src/app/host/(app)/profile/page.tsx     /host/profile    My page
src/app/host/(app)/plan/page.tsx        /host/plan       előfizetés
src/app/host/(app)/verify/page.tsx      /host/verify     igazolás
src/app/dev/mail/page.tsx               /dev/mail
```

A levelekben a házigazdának szóló link `/host`, ezért a Requests a `/host` címen van.

## 1. feladat – Belépés, keret, Requests, /dev/mail

**`src/lib/ui/session.ts`** – a backend belépése (terv B6) még nincs kész, ezért ideiglenesen itt van, de rendes megoldásként:

```ts
export async function signIn(email: string, password: string): Promise<boolean>;
// Host e-mail alapján, bcryptjs.compare a Host.passwordHash-sel. Siker: Session sor
// (token = randomBytes(32).toString("base64url"), expiresAt = most + 7 nap) prisma.$transaction-ben,
// és httpOnly, sameSite "lax", path "/" süti "insidrs_session" néven. Hibánál false, süti nélkül.
export async function signOut(): Promise<void>;                 // Session sor törlése ($transaction) + süti törlése
export async function currentHostId(): Promise<string | null>;  // süti → nem lejárt Session → hostId
export async function requireHostId(): Promise<string>;         // ha nincs: redirect("/host/login")
```

A fájl tetejére: `// shortcut: temporary login until the backend's services/auth.ts is merged; then these four functions call it and the database access here goes away`.
Ez az egyetlen hely, ahol frontend kód az adatbázisba ír. A `hostId` innen jön mindenhova, sehonnan máshonnan.

**Teszt (`session.test.ts`, a `src/test/setupDb.ts` mintájára, ahogy a backend tesztjei csinálják):** a `signIn` helyes jelszóval `true` és létrejön egy Session sor; rossz jelszóval és ismeretlen e-maillel `false` és nem jön létre. (A sütit kezelő részt válaszd le úgy, hogy a jelszó-ellenőrzés + Session-létrehozás külön függvényben tesztelhető legyen.)

**`src/lib/ui/hostData.ts`**: `export const getDashboard = cache(async () => getHostDashboard(await requireHostId()))` (React `cache`), hogy a keret és az oldal egy kérésen belül egyszer kérdezzen.

**`/host/login`**: e-mail, jelszó, „Log in”. Hibánál egyetlen üzenet: „That email and password do not match.” (ne áruld el, melyik rossz). Siker → `redirect("/host")`. Alatta: „New here? See what hosting on insidrs means” → `/host/start`. Ha `process.env.DEV_TOOLS === "true"`: egy sor a demó-belépéssel (`demo@insidr.app` / `demo1234`).

**Keret (`(app)/layout.tsx`)** – prototípus bal oszlopa: a házigazda fotója, neve; navigáció darabszámokkal: **Requests** (`requests.length`) · **Agreed tours** (`agreements.length`) · **My times** (a közelgő időpontok száma) · **My tours** (`programs.length`) · **My page**; alatta kis előfizetés-kártya („Standard plan, active · €3 a month as a founding host · Next payment 5 Jan” → `/host/plan`); „See my page as a visitor” (→ `/programs/<első program id>`, ha van); „Log out”. Az aktív menüpont `fg` hátterű. Mobilon a navigáció vízszintesen görgethető sáv a tartalom felett.

**Requests (`/host`)** – `getDashboard().requests`:
- Cím: „Requests”, alatta egy mondat: „3 requests are waiting for your answer.” / „Nothing is waiting. New requests show up here.”
- **Időpont szerint csoportosítva** (`slot.id`), időrendben. A csoport feje: idő nagyban (`timeLabel`), nap (`dayLabel`), a túra címe, jobbra a maradék hely az időponton (a `programs[].upcomingSlots`-ból `slot.id` szerint: „3 places left”). Ha egy időpontra több kérés van: „2 requests for this time.”
- Egy kérés: a vendég neve (előtte kezdőbetűs négyzet), „2 people”, az üzenete idézetként, „Asked on Sat 5 Dec, 13:10” (`createdAt`).
- `REQUESTED`: három művelet – **Accept** (`.btn`) · **Suggest another time** (`.btn-line`, lenyitja az ajánlat-űrlapot) · **Decline** (`.link`, lenyit egy opcionális üzenetmezőt és egy „Decline request” gombot).
- Ajánlat-űrlap: „Another time” – a túra többi közelgő időpontja (`upcomingSlots`, a mostani nélkül, csak ahol `spotsLeft >= guests`), rádiógombok; „New total price (€)” – szám, opcionális; „Message” – opcionális; „Send offer”. Legalább új időpont vagy új ár kell.
- `COUNTER_OFFERED`: nincs Accept; felirat: „You suggested {új időpont / új ár}. Waiting for {név}.” + **Withdraw and decline**.

Actionök (`(app)/actions.ts`): `hostRespond(await requireHostId(), bookingId, action)` a három `kind`-dal, utána `revalidatePath("/host", "layout")`. `BookingError` → `errorText(code)` a kérés alatt (`useActionState`). `FULL` elfogadásnál: „There are not enough places left at this time.”

**`/dev/mail`** – `src/lib/ui/devMail.ts`: `listDevMail()` = `prisma.devMail.findMany({ orderBy: { createdAt: "desc" }, take: 100 })` (olvasás, szolgáltatás nincs rá). Az oldal `notFound()`, ha `process.env.DEV_TOOLS !== "true"`. Lista: címzett, tárgy, idő, a levél szövege (`whitespace-pre-wrap`), és a `link` kattintható `<a>`-ként – csak ha `/`-rel kezdődik. Cím: „Demo mailbox”, alatta: „Emails are not sent in the demo. They land here.”

- [ ] `session.test.ts` bukik → `session.ts` → zöld → login → keret → Requests → `/dev/mail`
- [ ] ellenőrzés a saját portodon: belépés `demo@insidr.app` / `demo1234`; látszik a seedelt függő kérés; Accept után eltűnik innen, megjelenik az Agreed toursnál (2. feladat), és a `/dev/mail`-ben ott a turistának ment levél; belépés nélkül a `/host` a loginra visz
- [ ] `npx tsc --noEmit && npm run lint && npm test` · commit · **Jelents (FR2-1)**

## 2. feladat – Agreed tours (`/host/agreed`)

`getDashboard().agreements`, időrendben, **nap szerint csoportosítva** (a csoport feje: `dayLabel`).
Egy megállapodás: idő (`timeLabel`), a túra címe, a vendég neve, „2 people”, telefon (`tel:` link; ha `null`: „No phone given”), e-mail (`mailto:`), **végleges ár**: „€45 in cash”.
Műveletek: **Cancel tour** – kétlépcsős (lenyíló megerősítés: „Cancel this tour? {név} gets an email.” + „Yes, cancel”) → `cancel({ hostId }, bookingId)`.
Ha `process.env.DEV_TOOLS === "true"`: **End tour now (demo)** → `endSlotNow(hostId, bookingId)`; utána a foglalás `COMPLETED`, és innen eltűnik (a turista ekkor tud értékelni).
Üres állapot: „No agreed tours yet. Accepted requests move here.”

- [ ] oldal + actionök, `revalidatePath("/host", "layout")`
- [ ] ellenőrzés: elfogadott kérés itt megjelenik a vendég elérhetőségével; „End tour now” után eltűnik
- [ ] commit · **Jelents (FR2-2)**

## 3. feladat – My times, My tours, útvonal-szerkesztő

A mentéshez szükséges backend-szolgáltatások még nincsenek meg. Ezért a hívások egy varratfájlon mennek át, amit az ellenőrző session cserél valódira, amint a backend megjön:

**`src/lib/ui/pending.ts`**

```ts
export class PendingBackendError extends Error {
  constructor(public service: string) { super(`${service} is not available yet`); }
}
export async function addSlot(hostId: string, programId: string, startsAt: Date): Promise<void>;
export type StopInput = { name: string; lat: number; lng: number; note: string | null };
export type ProgramInput = {
  title: string; description: string; locationId: string; tags: Tag[];
  priceEur: number; priceMode: PriceMode; groupType: GroupType; maxGuests: number;
  durationMinutes: number; meetingPoint: string; stops: StopInput[];
};
export async function createProgram(hostId: string, input: ProgramInput): Promise<{ id: string }>;
export type ProfileInput = { tagline: string; bio: string; answers: [string, string, string]; languages: string[]; photos: string[] };
export async function saveHostProfile(hostId: string, input: ProfileInput): Promise<void>;
export async function simulatePayment(hostId: string, plan: Plan): Promise<void>;
export async function submitVerification(hostId: string, locationId: string, file: File): Promise<{ id: string; status: "PENDING" | "APPROVED" }>;
export type RegisterInput = { name: string; email: string; password: string; phone: string; bio: string; languages: string[]; locationId: string; isFounder: boolean };
export async function registerHost(input: RegisterInput): Promise<void>;
```

Egyelőre mindegyik `throw new PendingBackendError("<név>")`. Az actionök ezt kapják el, és az űrlap felett ezt mutatják (`.note-bad`): „Not connected yet: this step needs the backend service {service}, which is still on its way. Nothing was saved.” A bemenet ellenőrzése (lent) ettől függetlenül már most fusson le a szerveren.

**My times (`/host/times`)**
- Cím: „My times”, mondat: „These are the times guests can ask for.”
- **Heti bontás:** a következő 7 nap sorban (`dayLabel`), mindegyik alatt az aznapi időpontok a `programs[].upcomingSlots`-ból: idő – túra címe – „3 places left” – és ha van rá kérés vagy megállapodás (`requests` / `agreements` ugyanazzal a `slot.id`-val): „2 requests” (link a `/host`-ra) / „Agreed with Anna”. Üres napnál: „Nothing planned.” A 7 napon túli időpontok alatta egy „Later” listában.
- **Új időpont** űrlap: túra (select a `programs`-ból), nap (natív date, `min` = ma), kezdés (natív `<input type="time">`), „Add time” → `addSlot(hostId, programId, new Date(`${date}T${time}`))`. Alatta: „We keep 30 minutes free between two of your times.” Szerveroldali ellenőrzés: a túra a házigazdáé (`programs` között van), az időpont a jövőben van.

**My tours (`/host/tours`)**
- A `programs` listája: cím, helyszín, ár, „{views} views”, „{n} upcoming times”. Gomb: **New tour** → `/host/tours/new`.
- Ha `limits.programs.max !== null && used >= max`: a gomb helyett „Your Standard plan covers 3 tours. Upgrade to Pro for unlimited tours.” + link a `/host/plan`-re.

**Új túra (`/host/tours/new`)**
- Mezők: Title* · „What happens” (leírás)* · Place* (select a `locations`-ból) · Interests (a 8 címke, jelölőnégyzetek, `tagLabel`, legalább 1) · Price (€)* + „per person / per group” · „Private (one group per time) / Open group” · Most guests* (1–30) · Length in minutes* (15–600) · Meeting point* („Guests only see this after you both agree.”).
- **Útvonal-szerkesztő** – `src/components/host/RouteEditor.tsx` (Client Component, a Leaflet-részt `next/dynamic` `ssr: false` tölti be):
  - props: `{ name: string; center: [number, number] }`; a megállókat JSON-ként egy rejtett `<input name={name}>` viszi az űrlappal (`StopInput[]`);
  - kattintás a térképre = új megálló a végére („Stop 3”); jobbra/alatta lista: név és megjegyzés mező, ↑ ↓ (sorrend), „Remove”; a jelölők **számozott, szögletes** `L.divIcon`-ok (ne a Leaflet alap PNG-ikonja – az csomagolóval eltörik), a megállókat sorrendben `Polyline` köti össze;
  - csempe: `https://tile.openstreetmap.org/{z}/{x}/{y}.png`, attribúció: „© OpenStreetMap contributors”; középpont a választott helyszín szerint (Novi Sad `[45.2671, 19.8335]`, Fruška Gora `[45.2025, 19.9339]`), nagyítás 14;
  - a lista billentyűzetről is kezelhető; a térkép felett egy mondat: „Click the map to add a stop. Only you see the route. Guests see who you are, not where you walk.”
- Mentés: `createProgram(hostId, input)`. Szerveroldali ellenőrzés az actionben, mielőtt a varratot hívod: kötelező mezők, számhatárok, a helyszín a házigazdáé, a `stops` JSON védekezően olvasva (tömb, legfeljebb 20 elem, `lat` −90…90, `lng` −180…180, név 1–80 karakter).

**Teszt (`src/app/host/(app)/tours/new/parse.test.ts` vagy a parse függvény mellett):** a megállók JSON-olvasója elfogad egy helyes listát; elutasítja a nem-tömböt, a 21 elemű listát, a rossz koordinátát és az üres nevet.

- [ ] `pending.ts` → My times → My tours → új túra + `RouteEditor`
- [ ] ellenőrzés böngészőben: a térkép betölt, kattintásra megálló kerül fel, átrendezhető, törölhető; mentésnél a „Not connected yet” üzenet jön és a beírt adatok megmaradnak
- [ ] commit · **Jelents (FR2-3)**

## 4. feladat – My page, előfizetés, igazolás, Become a host, regisztráció

**My page (`/host/profile`)** – ettől lesz a házigazda „termék”, ezt látja a turista:
- Mezők: „Your first line” (egy mondat, ami a neved alatt nagyban áll)* · „About you” (`bio`)* · három saját szavas válasz: **Ask me about** · **My kind of day here** · **What you will not get from me** · „Languages you speak” (vesszővel) · „Photos of you” (kép-URL-ek, soronként egy; az első a fő kép).
- Előtöltés: ami már van (`bio`, `languages`, `photoUrl`) az első programod `getProgram(id).host` adataiból.
- „Save my page” → `saveHostProfile` (varrat). „See my page as a visitor” → `/programs/<első program id>`.

**Előfizetés (`/host/plan`)** – `subscription` és `limits`: csomag, „Active until 5 Jan” / „Expired – guests cannot find you”, havidíj (`monthlyPrice`, alapítónál: „founding host price”), felhasználás: „2 of 3 tours · 1 of 1 places”. Gombok: „Pay this month (simulated)” és Standardnál „Upgrade to Pro – €{ár}” → `simulatePayment` (varrat). Rövid összehasonlítás: Standard 5 € (1 place, 3 tours) · Pro 9 € (3 places, unlimited tours, a Featured spot) · founding hosts: €2 off and the first 90 days free.

**Igazolás (`/host/verify`)** – a `locations` listája állapottal: „Verified local since 2016” / „In review” / „Not accepted – upload another document” / „Not verified yet”. Feltöltő űrlap: helyszín, fájl (`accept=".jpg,.jpeg,.png,.pdf"`), „Send for review”. Szerveren: típus jpg/png/pdf és legfeljebb 5 MB, különben „Use a JPG, PNG or PDF file up to 5 MB.” → `submitVerification` (varrat). Alatta: „We delete your file as soon as it is reviewed.”

**Become a host (`/host/start`)** – statikus oldal: mit kap a házigazda (saját oldal, kérések egy helyen, készpénz a helyszínen, jutalék nincs), a két csomag árral, alapító-ajánlat; gombok: „Start hosting” → `/host/register`, „Log in” → `/host/login`.

**Regisztráció (`/host/register`)** – név, e-mail, jelszó (legalább 8 karakter), telefon, bemutatkozás, nyelvek, helyszín, „I am one of the founding hosts”, kötelező jelölőnégyzet: „I confirm that I am allowed to host guests under my local rules.” → `registerHost` (varrat), siker után `/host/login`.

- [ ] commit oldalanként · **Jelents (FR2-4)**

## 5. feladat – Lezárás

- [ ] Minden oldal 390 px szélesen és világos módban is rendben.
- [ ] `metadata` címek („Requests”, „Agreed tours”, …).
- [ ] Saját `error.tsx` a `host/(app)` szakaszhoz.
- [ ] **Jelents (FR2-5)** – és írd meg, mit látsz még gyengének.

## Amit NE csinálj

**Admin (`/admin`)**: csak akkor kezdd el, ha az ellenőrző session szól, hogy megjött hozzá a backend. Statisztika-oldal, a vendég értékelése a házigazda részéről (nincs hozzá nézet), valódi e-mail, valódi fizetés, új függőség, a közös alap vagy a backend módosítása, a turista oldalai.
