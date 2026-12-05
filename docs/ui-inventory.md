# UI-leltár – minden képernyő és elem szerepenként

A backend-funkciók (`docs/superpowers/plans/2026-12-05-insidr-mvp.md`) felületi párja. Minden sor egy elemet ír le: mit lát vagy csinál a felhasználó, és melyik backend-függvény áll mögötte. Felület: **angol**. Célplatform: **desktop és mobil (PWA)**. Mobilon alsó navigációs sáv, desktopon felső sáv.

Jelölés: 🔵 kötelező a demóhoz · ⚪ ha marad idő · 🆕 új szerep (regisztrált turista), backend-egyeztetés kell

## Közös elemek

| Elem | Hol | Backend |
|---|---|---|
| Fejléc / mobil alsó sáv: Explore · My trips · For hosts · (Admin) | minden oldal | – |
| Jelvények: *Verified local · since 2019*, *Licensed guide*, *Featured*, *Founder* | kártya, profil | `HostLocation.verifiedSince`, `plan`, `isFounder` |
| Csoporttípus-címke: *Private* / *Open group · 3 spots left* | kártya, időpontlista | `groupType`, `canConfirm` |
| Értékelés: csillag + szám | kártya, profil | `Review` átlag |
| Állapotcímke foglaláshoz: Email pending · Requested · Counter offer · Agreed · Completed · Declined · Cancelled · Expired | foglalási oldalak | `effectiveStatus` |
| Üres állapotok, hibaüzenetek (pl. „This slot overlaps with Sat 10:00–12:00”) | mindenhol | service-hibák (`BookingError`) |
| Térkép (Leaflet): számozott megállók, összekötő vonal – **csak a házigazda útvonal-szerkesztőjében**. A turista **nem láthatja az útvonalat** (döntés: a házigazda a termék, az útvonal ne legyen kimásolható) | új túra | `Stop`, `createProgram` |
| PWA: telepítés-gomb, ikon, splash | – | `manifest.ts` |
| **Világos / sötét mód** kapcsoló a fejlécben, minden képernyőn és mindkét szerepnél, az eszközön megjegyezve | minden oldal | – (localStorage) |
| A termék látható neve: **insidrs** | fejléc, cím | – |

## 1. Vendég (nincs fiók)

| Képernyő | Elemek | Backend |
|---|---|---|
| 🔵 **Explore** (`/`) | **kereső egy sávban: Where (város/régió, gépelhető) · When (nap) · People (létszám)** – a találatok csak azokat mutatják, akiknek aznap van még elég szabad helye; a választott nap és létszám átmegy a foglalási panelre · városgombok a szabad házigazdák számával (pl. *Novi Sad 5*) · érdeklődés-buborékok, méretük a találatok számától függ · érdeklődés-chipek (food, nightlife, history, nature, hidden gems, art & music, wine, sport) · „Featured” blokk (max 2) · találati lista kártyákkal · lista/térkép váltó ⚪ · üres állapot („No hosts match yet – try fewer interests”) | `searchPrograms` |
| 🔵 **Programkártya** | fotó · cím · házigazda neve + jelvény · ár (per person / per group) · időtartam · csoporttípus + szabad helyek · értékelés | `ProgramCardView` |
| 🔵 **Házigazda oldala** (`/programs/[id]`) | **a házigazda a termék, ezért részletes bemutatkozás:** nyitómondat nagyban · adatok (kötődés a helyhez, nyelvek, eddigi vendégek száma, szokásos válaszidő) · „saját szavaival” három kérdés-válasz (*Ask me about · My kind of day here · What you will not get from me*) · **értékelések:** átlag + csillagok, vendégkommentek, értékelő űrlap (1–5 csillag + szöveg, csak lezárt túra után) · fotók a házigazdáról · név, jelvények, „since 2019”, nyelvek · részletes leírás · a túrái rövid ismertetővel (cím, időtartam, ár, csoporttípus – **útvonal és megállók nélkül**) · környék (a pontos találkozási pont csak megállapodás után) · értékelések · **időpontválasztó** (napok → idősávok, szabad helyek) · **foglalási panel** (desktopon ragadós oldalsáv, mobilon alsó sáv): létszám, üzenet, név, e-mail, telefon (opcionális), „Request to book” | `getProgram`, `createRequest`, `views++` |
| 🔵 **Kérés elküldve** | „Check your email to confirm” + link a `/dev/mail`-re (demó) | `DevMail` |
| 🔵 **Foglalásom** (`/b/[token]`) | állapotsáv (Requested → Counter offer → Agreed → Done) · részletek · ellenajánlat-kártya (új időpont/ár, Accept / Decline) · **Agreed**: találkozási pont, idő, létszám, végleges ár, „Pay in cash on site”, házigazda telefon + e-mail · Cancel · értékelő űrlap (csillag + szöveg) lezárás után | `getBookingForTourist`, `touristAcceptCounter`, `cancel`, `addReview` |
| 🔵 **E-mail megerősítés** (link a levélben) | „Email confirmed – the host has your request” | `confirmEmail` |

## 2. Regisztrált turista 🆕

Javaslat, a csapat dönti el: a fiók **opcionális**, a vendégként foglalás továbbra is működik.

| Képernyő | Elemek | Backend (új) |
|---|---|---|
| Sign up / Log in | név, e-mail, jelszó | `Tourist` model + auth |
| **My trips** | közelgő és korábbi foglalások listája állapotcímkével → a foglalás oldala | foglalások lekérése `touristId` alapján |
| Mentett házigazdák ⚪ | szív ikon a kártyán és a profilon, listanézet | `Favorite` model |
| Profil | név, telefon (előre kitölti a foglalási űrlapot), saját értékelések | – |

## 3. Házigazda

| Képernyő | Elemek | Backend |
|---|---|---|
| 🔵 **Become a host** (landing) | mit kap, csomagok és árak (Standard 5 €, Pro 9 €, Founder −2 €), „Start free” | – |
| 🔵 **Regisztráció** | név, e-mail, jelszó, telefon, bio, nyelvek, helyszín, „I'm a founding host” · jogi nyilatkozat checkbox | `registerHost` |
| 🔵 **Login** | e-mail, jelszó, hibaüzenet | `loginHost` |
| 🔵 **Dashboard** (`/host`) | **előfizetés-kártya** (csomag, aktív/lejárt, havidíj, Pay (simulated), Upgrade to Pro) · **beérkező kérések** (turista, program, időpont, létszám, üzenet → Accept / Counter / Decline) · közelgő megállapodások (turista elérhetősége) · programjaim · jelvény-állapot · „End slot now” (dev) | `getHostDashboard`, `hostRespond`, `simulatePayment` |
| 🔵 **Ellenajánlat-űrlap** (modal/oldalpanel) | saját szabad időpontok listája · új ár · üzenet | `hostRespond(COUNTER)` |
| 🔵 **Új program / szerkesztés** | cím, leírás, címkék, helyszín, ár + per person/group, privát/nyitott, max létszám, időtartam, találkozási pont · **térképszerkesztő** (kattintás = új megálló, átrendezés, törlés) · limit-üzenet („Standard plan: 3 programs – Upgrade to Pro”) | `createProgram`, `canAddProgram` |
| 🔵 **Időpontok** | heti/napi lista · „Add slot” (dátum + kezdés) · ütközési hiba a konkrét ütköző időponttal · szünet beállítása (30 perc) | `addSlot`, `findConflict` |
| 🔵 **My page** (profilszerkesztő) | fotók magáról (több kép) · nyitómondat · bemutatkozás · a három kérdés-válasz · kötődés a helyhez · nyelvek · „See it as a visitor” | új mezők a `Host` modelen (`tagline`, `story`, `prompts`, `photos[]`) – backend-egyeztetés kell |
| 🔵 **Igazolás** (`/host/verify`) | helyszín · dokumentumtípus · fájlfeltöltés (jpg/png/pdf, ≤5 MB) · állapot: Pending / Verified / Rejected · „Your file was deleted after review” | `submitVerification` |
| ⚪ **Statisztika** | programonként: megtekintések, kérések, megállapodások, konverzió | views, Booking-számok |
| ⚪ **Értékelés a turistáról** | lezárás után csillag + szöveg | `addReview` |

## 4. Admin

| Képernyő | Elemek | Backend |
|---|---|---|
| 🔵 **Login** | jelszó | `adminLogin` |
| 🔵 **Igazolási sor** | lista: házigazda, helyszín, beküldve, AI-javaslat ⚪ (típus, év, biztonság %) · előnézet · dokumentumtípus + „since year” mező · Approve / Reject · „File deleted” visszajelzés · Pro kérelmek elöl | `listPendingVerifications`, `decideVerification` |
| ⚪ Áttekintés | házigazdák száma, aktív előfizetők, megújítási arány | aggregált lekérdezés |

## 5. Fejlesztői

| Képernyő | Elemek |
|---|---|
| 🔵 **/dev/mail** | levéllista (címzett, tárgy, idő), kattintható linkek |
