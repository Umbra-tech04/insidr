# „Find my family's village” – családi falu kérés

2026-12-05 15:10. Új funkció a zsűri-bemutatóra. Olvasd el a `00-kozos.md` mellé.

## Mi ez

Elszármazott családok leszármazottai (diaszpóra) jönnek Vajdaságba, és egy délutánra helyi embert keresnek, aki megmutatja a falut, ahonnan a nagyszülők jöttek. Három lépés:

1. **Tell us what you know** – melyik település, milyen nyelven beszélnek, mikor, hányan, és amit a családról tudnak.
2. **See a local's reply** – a helyi válasza. **Ez a legfontosabb képernyő.** Példa: „I live nearby and speak Hungarian. I can show you the old village center and help you identify the street from your description. I can do Saturday at 11:00.”
3. **Agree on the visit** – a helyi árat (és ha kell, másik időpontot) ajánl, a turista elfogadja; a találkozási pont a megerősítés után látszik. Ez a meglévő megállapodási folyamat.

**Amit ígérünk, és amit nem:** helyismeret és személyes látogatás. Nem családfakutatás, és nem ígérjük, hogy megtalálunk egy konkrét házat. A mondat egy helyen van: `ROOTS_PROMISE` (`src/lib/ui/roots.ts`), mindenhol azt használd, ne írd át.

## Hogyan épül fel (döntés)

Backend-változtatás nélkül, a meglévő foglalási folyamaton:

- A kérés egy **sima foglalási kérés** a kiválasztott helyi egyik szabad időpontjára (`createRequest`). A település, a nyelvek és a történet az **üzenetben** utazik, ember által olvasható formában (`composeRoots`). Ahol az üzenetet nyersen mutatja valami (levél, régi nézet), ott is értelmes.
- A helyi válasza **ellenajánlat**: `hostRespond(hostId, id, { kind: "COUNTER", reply, priceEur, slotId? })`. A sima `ACCEPT`-nek nincs szövege, ezért családi kérésnél nem azt használjuk. A `COUNTER`-hez kell ár vagy másik időpont; az ár lehet ugyanannyi, mint az eredeti. A másik időpont csak **ugyanannak a túrának** egy másik időpontja lehet.
- A turista elfogad (`touristAcceptCounter`) → `CONFIRMED`: találkozási pont, telefon, végleges ár – ez már megvan.
- Ismert korlát: a backend leveleinek tárgyában a túra címe áll („… – Kuglof baking in a Karlovci kitchen”). Marad.

### Közös segéd – `src/lib/ui/roots.ts` (az ellenőrző session fájlja, ne írd át; ha kell valami, szólj)

```ts
ROOTS_LANGUAGES            // { hu: "Hungarian", en: "English", sr: "Serbian", de: "German", ru: "Russian" }
type RootsLang             // "hu" | "en" | "sr" | "de" | "ru"  (a Host.languages kódjai)
ROOTS_PROMISE              // az ígéret mondata
type RootsRequest = { place: string; languages: RootsLang[]; story: string }
composeRoots(r): string                 // → a foglalás message mezője
parseRoots(message): RootsRequest | null // null = sima foglalás
parseLanguages(csv?): RootsLang[]       // "hu,en,xx" → ["hu","en"]
findPlace(typed): { name; area } | null // "Karlóca" → { name: "Sremski Karlovci", area: "fruska-gora-villages" }; area = Location.slug
rankLocals(locals, wanted)              // közös nyelv szerint előre, mindegyik kap egy `shared` listát
```

### A bemutató egy meggyőző párosítása (a seedben már megvan)

- Turista: település „Karlóca” (→ Sremski Karlovci), nyelvek Hungarian + English, 2 fő, történet: „My grandmother grew up near Sremski Karlovci. We have one afternoon and speak Hungarian and English.”
- Helyi: **Eva Molnár** (`eva.molnar@example.com` / `demo1234`), `hu,en,sr`, Karlovci, „Kuglof baking in a Karlovci kitchen”, találkozási pont: „Four Lions fountain, Sremski Karlovci”, időpontok 11:00-kor (a seed napjai: +1, +4, +7, +11, +14 → szombat: dec. 12. és dec. 19.).
- Eva válasza: „I live nearby and speak Hungarian. I can show you the old village center and help you identify the street from your description. I can do Saturday at 11:00.” + ár.

## FR1-6 – turista oldal

**A. `/roots` oldal** (`src/app/roots/…`, a te mappád). Angol szöveg, sötét + világos, 390 px-en is.

1. Fejléc: h1 „Find my family's village”, alatta egy mondat arról, hogy egy itt élő ember egy délután alatt megmutatja a falut; alatta kis betűvel a `ROOTS_PROMISE`. A fejléc mögött a `/places/sremski-karlovci.jpg` (lásd B).
2. „Tell us what you know” űrlap, `GET /roots` (JavaScript nélkül is menjen, az állapot az URL-ben, mint a keresőnél):
   - „Town or village” – szöveg, `name="place"`, kötelező; placeholder: „Sremski Karlovci, Karlóca, Karlowitz…”
   - „Languages you speak” – jelölőnégyzetek a `ROOTS_LANGUAGES`-ből, `name="lang"` (ismétlődő paraméter; olvasás: `parseLanguages([sp.lang].flat().join(","))`)
   - „When” – a `DayPicker`, opcionális. Itt **ne** küldje el az űrlapot a nap kiválasztása: adj a `DayPicker`-nek egy kapcsolót (pl. `submit={false}`), az alapértelmezés maradjon a mostani. (Az FR2 is ezt fogja használni.)
   - „People” – a kereső léptetője.
   - Gomb: „Find locals nearby”.
3. Találatok, ha van `place`:
   - `findPlace(place)`: ha találat és más a mai neve → „Karlóca is today's Sremski Karlovci.”; ha nincs találat → „We do not know this place by name yet. These locals live in the region and can tell you if they know it.” és minden körzet helyijei jönnek.
   - Helyiek: `searchGuides({ where: találat?.area, date, people, tags: [] })`, majd házigazdánként `getProgram(firstProgramId)` a nyelvekért és a bemutatkozásért (ugyanaz az N+1 rövidítés, mint a keresőben – jelöld `shortcut:` megjegyzéssel), végül `rankLocals`.
   - Soronként: név, körzet, a bemutatkozás, a nyelvei; a közös nyelvek kiemelve („Speaks Hungarian and English with you”), a legközelebbi szabad időpont, és egy gomb: „Ask Eva” → `/programs/<id>?date=…&people=…&roots=<place a mai nevén>&lang=hu,en`.
   - Üres állapot: „No local is free then.” + link, ami törli a napot.
4. A házigazda oldalán (`/programs/[id]`), ha van `roots` paraméter, a foglalási panel **családi módban** jelenik meg:
   - cím: „Ask Eva about Sremski Karlovci”; az üzenet mezője: „What do you know?” – **kötelező**, placeholder a fenti példamondat; alatta a `ROOTS_PROMISE`;
   - az időpont-választó felirata: „A time Eva is free”; az ár helyén: „You agree on the price in Eva's reply. Her usual price is €35 per group.”;
   - gomb: „Send my request”. A Server Action a rejtett `rootsPlace` + `rootsLang` mezőkből és a történetből `composeRoots`-szal állítja össze a `message`-et; üres történet → hiba az űrlapnál. Minden más (név, e-mail, létszám, hibák, átirányítás a `/b/<token>`-re) marad.
5. A foglalás oldalán (`/b/[token]`), ha `parseRoots(booking.message)` nem null:
   - a túra címe helyett: „Family village visit with Eva”, alatta „Sremski Karlovci”;
   - „What you told Eva”: a történet és a nyelvek (ne a nyers üzenet);
   - a helyi válasza (`hostReply`) **kiemelt blokkban, legfelül**, „Eva's reply” címmel – `COUNTER_OFFERED` állapotban ez alatt az ajánlott idő és ár, majd Accept / No, thanks; `CONFIRMED` után is maradjon olvasható;
   - nem végleges állapotokban a `ROOTS_PROMISE` kis betűvel.
   - A szabály változatlan: találkozási pont és telefon csak `CONFIRMED` után, megállók soha.
6. Belépési pont a `/` oldalon, a helyszíngombok alatt egy sor: „Looking for the village your family came from?” + link: „Find my family's village”.

**B. Életet a keresőbe (a felhasználó visszajelzése: „nem látszik, hogy utazós oldal: kell háttérkép, hover, több élet”).**

- A `/` hero-ja mögé a kiválasztott hely fotója: `novi-sad` → `/places/novi-sad.jpg`, `fruska-gora-villages` → `/places/fruska-gora.jpg`, nincs hely → `/places/vojvodina.jpg`. Közös osztályok a `globals.css`-ben: a hero legyen `relative isolate`, első gyereke `<div class="scene">` benne a kép (`next/image` `fill` + `priority` + `sizes="100vw"`, üres `alt`), a címsor és a bevezető kapja meg az `on-scene` osztályt. A színátmenet a téma színéből jön, mindkét módban olvasható marad.
- Fotó-jelölés kötelező (CC BY-SA): a hero jobb alsó sarkában `scene-credit` osztállyal „Photo: <szerző>, <licenc>, Wikimedia Commons” – az adatok: `public/places/CREDITS.md`.
- A házigazda-kártya kapja meg a `lift` osztályt (megemelkedik, alul végigfut a kiemelő sáv). A fotón **ne** legyen külön hover-effekt.

Sorrend: előbb A (a funkció), utána B. Jelents A után is.

## FR2-7 – házigazda oldal

1. **Requests:** ha `parseRoots(request.message)` nem null, a kérés családi kérésként jelenik meg:
   - címke: „Family village request”; „Place: Sremski Karlovci”; „They speak: Hungarian, English”; a történet szövege; létszám és a kért időpont; a túra címe másodlagos sorban („Asked through: Kuglof baking…”).
   - Az elsődleges művelet: **„Reply with an offer”**, az űrlap alapból nyitva:
     - „Your reply” – kötelező; segédszöveg: „Say what you know about the place, which language you can speak with them, and where you would meet.”
     - „Price in total (€)” – kötelező, előtöltve a túra árával;
     - „Time” – alapértelmezés: „The time they asked for”; választható ugyanennek a túrának egy másik időpontja;
     - gomb: „Send my offer” → `hostRespond(hostId, id, { kind: "COUNTER", reply, priceEur, slotId? })`.
   - Sima „Accept” családi kérésnél nincs (nem tud szöveget küldeni); „Decline” marad.
   - Az ajánlat elküldése után a meglévő „You suggested …” állapot mutassa a válasz szövegét is.
   - Sima kéréseknél semmi nem változik.
2. **`/dev/mail` 390 px-en vízszintesen görget** (FR1 mérte: `scrollWidth` 598): a hosszú tokenes linkekre `[overflow-wrap:anywhere]`, a rács elemeire `min-w-0`.
3. Próbáld végig Evával (`eva.molnar@example.com` / `demo1234`): az FR1 oldaláról küldött családi kérés megjelenik, a válasz + ár átmegy, a turista oldalán `COUNTER_OFFERED`, elfogadás után `CONFIRMED`. Amíg az FR1 oldala nincs kész, a kérést egy sima foglalással is elő tudod állítani, ha az üzenetbe a `composeRoots` kimenetét írod.

## Tesztpontok (az ellenőrző session futtatja)

| # | Ellenőrzés | Elvárt |
|---|---|---|
| R1 | `/roots?place=Karlóca&lang=hu&lang=en&people=2` | „Karlóca is today's Sremski Karlovci.”; Eva Molnár az első, a közös nyelvek kiemelve |
| R2 | `/roots?place=Atlantis` | nem hiba: az „ismeretlen hely” mondat, minden körzet helyijei |
| R3 | `/roots` üresen, `lang=xx`, `people=-3`, múltbeli `date` | nem omlik össze, az érvénytelen értéket elejti |
| R4 | családi kérés üres történettel | hiba az űrlapnál, a beírt adat megmarad |
| R5 | elküldés → `/dev/mail` → megerősítés → `/b/<token>` | „Family village visit with Eva”, a történet tagolva, nem a nyers üzenet |
| R6 | Eva Requests oldala | „Family village request”, hely, nyelvek, történet; nincs sima Accept |
| R7 | Reply with an offer: válasz nélkül / ár nélkül | érthető hiba; válasszal és árral átmegy |
| R8 | a turista oldalán | „Eva's reply” kiemelve, alatta idő + ár, Accept → `CONFIRMED`, találkozási pont + elérhetőség |
| R9 | `REQUESTED` és `COUNTER_OFFERED` oldal HTML-je | a találkozási pont és a megállók neve **nincs benne** |
| R10 | a `ROOTS_PROMISE` | látszik a `/roots`-on, a családi panelen és a nem végleges foglalási állapotokban |
| R11 | sima (nem családi) foglalás végig | semmi nem változott |
| R12 | `/` hero | fotó a hely szerint, jelöléssel; mindkét módban olvasható; 390 px-en nincs vízszintes görgetés |
