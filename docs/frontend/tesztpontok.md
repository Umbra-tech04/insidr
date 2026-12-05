# Tesztpontok – az ellenőrző session listája

Az FR1 és FR2 minden „Jelents” pontjánál ezt futtatom végig az adott ágon, majd beolvasztom a `feature/frontend`-be, és ott újra a közös részt. A `main`-be semmi nem megy kérdés nélkül.

## A. Minden jelentésnél (az ág munkafájában)

| # | Ellenőrzés | Elvárt |
|---|---|---|
| A1 | `git status`, `git log feature/frontend..HEAD --stat` | csak a session saját mappái változtak; a közös alap és a backend fájljai érintetlenek; nincs `.env`, `dev.db`, `node_modules` a commitban |
| A2 | `npx tsc --noEmit` · `npm run lint` · `npm test` | mind hiba nélkül |
| A3 | `npm run build` (beolvasztás után a `feature/frontend`-en) | lefordul; nincs „blocking route / uncached data” hiba |
| A4 | `grep -rn "rounded" src/app src/components` | csak `rounded-full` a buborékokon |
| A5 | `grep -rnE "#[0-9a-fA-F]{3,6}\b|text-white|bg-black|bg-white" src/app src/components` | nincs fix szín, kivéve fotóra írt szöveg és az `amber` kitöltésen a `#111` |
| A6 | `grep -rni "insidr\b" src/app src/components` (az s nélküli név) | a látható szövegben mindenhol **insidrs** |
| A7 | `grep -rn "hostId" src/app src/components` | `hostId` csak szerveroldali kódban, a munkamenetből; nincs rejtett mezőben, URL-ben, kliens-propban |
| A8 | `grep -rn "\"use client\"" -l src` + a propok átnézése | kliens-komponens nem kap `stops`-ot, `meetingPoint`-ot, `contact`-ot jogosulatlanul |
| A9 | képernyőkép sötét + világos módban, 1280 px és 390 px szélesen | olvasható, nincs vízszintes görgetés, az ár jobb alul, nincs átlátszó vezérlő |
| A10 | billentyűzet: Tab végig az oldalon | minden vezérlő elérhető, a fókusz látszik |
| A11 | a szövegek | angol, mondatkezdő nagybetű, a gomb azt írja, ami történik |

## B. FR1 – turista oldal

| Pont | Ellenőrzés | Elvárt |
|---|---|---|
| FR1-1 | `/` szűrők nélkül | házigazdánként egy kártya (nincs duplán senki), Featured legfeljebb 2, Zoran Horvat nincs a listán |
| | `/?where=novi-sad` és a helyszíngombok | a darabszám megegyezik a kártyák számával; „Anywhere” az összeset mutatja |
| | `/?people=12`, `/?date=<nap, amikor nincs időpont>` | üres állapot a „Clear filters” linkkel, nem hiba |
| | `/?date=<nap, amikor van időpont>&people=2` | csak az aznap szabad házigazdák; a kártya linkje viszi tovább a napot és a létszámot |
| | `/?tags=food,wine`, buborékok | a buborék mérete a darabszámmal nő, 0-nál nem kattintható |
| | `/?where=nincs-ilyen&tags=xyz&people=-3&date=2020-01-01` | nem omlik össze, az érvénytelen értékeket elejti |
| | Where lenyíló | nyilakkal, Enterrel, Esc-kel kezelhető; JavaScript nélkül is elküldhető a sáv |
| FR1-2 | `/programs/<id>` | bemutatkozás elöl, túrák listája, értékelések, foglalási panel; a nap és a létszám előre ki van választva |
| | `curl -s /programs/<id>` + `grep` a seed megállóneveire és a `meetingPoint`-ra | **0 találat** (a HTML-ben és az RSC-adatban sem) |
| | `/programs/nincs-ilyen` | 404 oldal |
| | kérés: üres név, rossz e-mail, a létszám nagyobb a maradék helynél | érthető hibaüzenet az űrlapnál, a beírt adat megmarad |
| | sikeres kérés | átirányít a `/b/<token>`-re, állapot: „Check your email” |
| FR1-3 | `/b/<token>/confirm` kétszer egymás után | elsőre `REQUESTED`, másodszorra sincs hiba |
| | `/b/rossz-token` és `/b/rossz-token/confirm` | „We could not find this booking”, nem 500 |
| | `REQUESTED` oldal HTML-je | **nincs benne** a találkozási pont és a házigazda telefonja |
| | ellenajánlat: Accept / No, thanks | `CONFIRMED`, illetve `CANCELLED`; betelt időpontnál érthető üzenet és `DECLINED` |
| | `CONFIRMED` | találkozási pont, idő, létszám, végleges ár, „in cash”, telefon és e-mail |
| | „Past booking to review” link | értékelhető 1–5 csillaggal; újratöltve a saját értékelést mutatja; második beküldés nem megy át |
| | az értékelés megjelenik a házigazda oldalán | igen, az átlag is frissül |

## C. FR2 – házigazda oldal

| Pont | Ellenőrzés | Elvárt |
|---|---|---|
| FR2-1 | `/host` belépés nélkül | a `/host/login`-ra visz |
| | belépés rossz jelszóval / ismeretlen e-maillel | ugyanaz az egy hibaüzenet |
| | a munkamenet-süti | `httpOnly`, `sameSite=lax`; a `Session` sor `$transaction`-ben jön létre; kijelentkezés törli |
| | Requests `demo@insidr.app`-pal | a seedelt függő kérés látszik, időpont szerint csoportosítva |
| | Accept → `/dev/mail` | a kérés átkerül az Agreed tourshoz, a turista levelet kapott; a turista oldalán `CONFIRMED` |
| | Suggest another time (új idő / új ár / egyik sem) | az első kettő átmegy, a harmadik érthető hibát ad |
| | Decline üzenettel | a turista oldalán `DECLINED` az üzenettel |
| | másik házigazda foglalásának `bookingId`-ja az actionben (kézzel hívva) | `FORBIDDEN` → érthető hiba, nem történik semmi |
| | `/dev/mail`, ha `DEV_TOOLS` nem `"true"` | 404 |
| FR2-2 | Agreed tours | nap szerint csoportosítva, elérhetőséggel, végleges árral |
| | Cancel tour | kétlépcsős; utána a turista oldalán `CANCELLED` |
| | End tour now (demo) | eltűnik innen; a turista oldalán `COMPLETED` és értékelhető |
| FR2-3 | My times | a következő 7 nap, kérések/megállapodások jelölve |
| | Új túra: útvonal-szerkesztő | a térkép betölt (nincs SSR-hiba a konzolon), megálló hozzáadható, átrendezhető, törölhető, billentyűzetről is |
| | mentés a varraton át | a valódi backend menti; hibás bemenetnél a backend üzenete jelenik meg, a beírt adat megmarad |
| | Standard házigazda 3 túrával | „New tour” helyett a csomag-üzenet |
| FR2-4 | My page, Plan, Verify, Start, Register | az űrlapok ellenőrzése működik (6 MB-os fájl, `.exe`, 7 karakteres jelszó, be nem jelölt nyilatkozat → érthető hiba) |

## D. Teljes kör a `feature/frontend`-en (mindkét ág beolvasztása után, 3000-es port)

1. `/` → Novi Sad, holnapi nap, 2 fő → kártya → a házigazda oldala.
2. Kérés elküldése → „Check your email” → `/dev/mail` → megerősítő link → `REQUESTED`.
3. Másik böngészőablakban belépés `demo@insidr.app`-pal → a kérés ott van → „Suggest another time” új árral.
4. A turista oldalán megjelenik az ajánlat → Accept → `CONFIRMED`: találkozási pont + telefon.
5. A házigazdánál az Agreed tours alatt ott van → „End tour now (demo)”.
6. A turista értékel (5 csillag + szöveg) → az értékelés megjelenik a házigazda oldalán és a kártyán.
7. Ugyanez világos módban és 390 px szélesen, végigkattintva.

## E. A terv „Review Focus” pontjai a felületen

1. Két kérés ugyanarra az utolsó helyre, a házigazda mindkettőt elfogadná → a második Accept érthető hibát ad, nem lépi túl a létszámot.
2. Más foglalásán végzett művelet (másik házigazda, rossz token) → hibaüzenet, semmi nem változik.
3. Megerősítő link kétszer; ellenajánlat elfogadása, miután az időpont betelt → nincs hiba, illetve érthető üzenet és `DECLINED`.
4. Múltbeli időpont, lejárt előfizetésű házigazda → nem jelenik meg, nem foglalható.
5. Rossz fájl az igazolásnál → elutasítva, még a backend hívása előtt.

## F. Amit a backendes kollégáktól még kérünk (2026-12-05 14:45-i állapot)

Megjött és bekötés alatt van: belépés, admin, regisztráció, `createProgram`, `addSlot`, `simulatePayment`, igazolás.

| Kell | Miért | Hol várja a frontend |
|---|---|---|
| ~~profilmezők~~ megjött (`updateHostProfile`), bekötve (FR2-8); a bio és a nyelvek mentése még hiányzik | | |
| **fotók a seedben** (`Host.photoUrl`) | a dizájn a nagy arcképekre épül, most mindenhol kezdőbetű van | kereső, házigazda oldala |
| profilmezők a `Host`-on (nyitómondat, 3 válasz, több fotó) + mentés + megjelenés a `ProgramDetailView.host`-ban; bio és nyelvek a `registerHost`-ban | részletes bemutatkozás – „a házigazda a termék” | `saveHostProfile` (`src/lib/ui/pending.ts`), a házigazda oldala |
| keresés napra és létszámra, vagy számláló nélküli program-olvasás | most programonként külön `getProgram` megy, és mindegyik növeli a megtekintést | `src/lib/ui/guides.ts` |
| `HostProgramView`-ba `priceMode`, `groupType`, `maxGuests`; a kérésekhez válaszhatáridő (`expiresAt`) | a kérésnél a fizetendő összeg, a privát/nyitott jelzés és az „Answer within 5 h” | Requests |
| lezárt foglalások a házigazda nézetében | a házigazda is értékelhesse a vendéget | Agreed tours |
| helyszínlista-szolgáltatás | a regisztráció most közvetlenül olvassa a `Location` táblát | `src/lib/ui/hostData.ts` |

### Újabb kérések a backendhez (15:10, az FR1-5 és FR2-6 végigjárásából)

| Kell | Miért | Hol látszik |
|---|---|---|
| ~~`endSlotNow`~~ **kész** (PR #22, d530c93) – ~~ne a közös időpontot tegye a múltba~~ (`src/lib/services/touristBooking.ts`) | most az egész slot múltbeli lesz, ezért az ugyanarra az időpontra szóló többi nyitott kérés `EXPIRED` lesz – a demón a seedelt függő kérés (Lukas Becker, hétfő 08:30) így eltűnik, ha valaki ugyanazon az időponton lezár egy túrát | Requests, a turista foglalási oldala |
| `paidUntil` a `subscription`-ben | a `currentPeriodEndsAt` a futó időszak vége; fizetés után az „Active until” nem mozdul | Plan |
| a `monthlyPrice` jelentése próbaidő alatt | új alapítónál a próbaidő utáni ár jön, a seedelt alapítónál 0 | Plan |
| `verification.ts`: dinamikus fájlrendszer-elérés | a build 8× figyelmeztet („Dynamic filesystem access causes tracing of the whole project”) | `npm run build` |
| a „Find my family's village” bemutatóhoz (nem kötelező): egy seedelt családi kérés Evánál, Eva ellenajánlatával | a demón kattintás nélkül is látszik a helyi válasza; az üzenet formátuma: `composeRoots` (`src/lib/ui/roots.ts`) | `/b/<token>`, Requests |
| a házigazda összes értékelése egy lekérdezésben (vagy számlálás nélküli `getProgram`) | a házigazda oldala most a többi túrája `getProgram`-ját is hívja az értékelésekért, ez minden megnyitáskor azok megtekintését is növeli | `src/lib/ui/guides.ts` `getGuidePage` |
| `bio` és `languages` mentése (`updateHostProfile` vagy a `registerHost`) | most csak a seedelt házigazdáknak van bemutatkozása és nyelve; a My page-ről ezért lekerült a két mező | My page, a házigazda oldala, `/roots` |
| `HostRequestView`-ba `hostReply` és `priceMode` (vagy a szokásos végösszeg) | az FR2 most közvetlen, csak olvasó Prisma-lekérdezéssel pótolja (`requestExtras`, `src/lib/ui/hostData.ts`) | Requests |
