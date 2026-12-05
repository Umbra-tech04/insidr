# Tervdokumentum – helyi házigazdák platform (BizKod 9.1)

Dátum: 2026-12-05. Név: **Insidr**. Forrásanyag: `docs/research/01–05`.

## 1. Mi ez, és miért

A feladat: kössük össze a turistákat helyi idegenvezetőkkel vagy házigazdákkal úgy, hogy egymásra találjanak, **megállapodjanak** és **megbízzanak** egymásban. A zsűri egy működő terméket és egy értelmes üzletet vár, a kettőt egységként. Az élő demóban látszania kell a teljes útnak az első lépéstől a megállapodásig, **mindkét oldalról** (turista és házigazda).

A mi válaszunk egy PWA, ahol **a helyi ember a termék**. A turista érdeklődés alapján talál házigazdát és programot. Az útvonalat a házigazda tervezi, és **a turista nem látja**: ha kimásolható lenne, nem kellene hozzá vezető. Az oldal a házigazdát hirdeti (leírás, fotók, a túrái rövid ismertetővel). A pontos találkozási pont a megállapodás után jelenik meg. A megállapodás a programon, az időponton, a létszámon és az áron szól. Fizetés készpénzben, a helyszínen.

Amivel különbözünk a versenytársaktól (`docs/research/01`):
- A meglévő platformok túratermékeket árulnak, és 20–32% jutalékot vonnak le. Mi **nem vonunk le jutalékot**, a házigazda kis havidíjat fizet.
- Kifejezetten nem engedélyes „házigazdák” is lehetnek, ezért a **bizalom** a fő kérdés. Erre szolgál a jelvény („1+ éve itt él”), az elérhetőség, ami csak a megállapodás után látszik, és a kétirányú értékelés, ami csak valódi foglalás után adható.
- A Balkán széttöredezett piac, magyar–szerb fókuszú szereplő nincs rajta.

## 2. Célok, nem-célok, anti-célok

**Célok (a demóban működnie kell):**
1. A turista regisztráció nélkül böngészik (város vagy vidék, plusz érdeklődési címkék), és rangsorolt listát kap.
2. A házigazda oldalán látszik a profilja (leírás, fotók), a jelvény, a túrái rövid ismertetővel, az értékelések és a szabad időpontok. Útvonal és megállók **nem** látszanak.
3. A turista foglalást kér (időpont, létszám, üzenet, név, e-mail), és megerősíti az e-mailjét.
4. A házigazda elfogadja, módosítást javasol (másik szabad időpont és/vagy ár) vagy elutasítja. A turista megerősíti, és létrejön a **megállapodás**. Ekkor mindkét fél látja a másik elérhetőségét.
5. Az időpont után mindkét fél értékel.
6. A házigazda regisztrál, előfizet (szimulált fizetéssel), programot és időpontokat hoz létre, és igazolást tölt fel. Az admin jóváhagyja az igazolást, és megjelenik a jelvény.
7. Ütközésvédelem: egy házigazdának nem lehet két átfedő időpontja (30 perc szünettel). A létszámkorlát foglaláskor is ellenőrizve van.

**Ha marad idő (ebben a sorrendben):** AI-előszűrés az igazolásokhoz (Gemini), házigazdai statisztika-oldal, PWA offline cache, AI-útvonalvázlat.

**Nem-célok (a pitchben mondjuk el, nem építjük meg):** fizetés az appon belül és letét, chat, valódi e-mail-küldés (helyette fejlesztői postafiók van), több nyelv, natív app, a teljes alapítói árazás számlázással.

**Anti-célok (ha ezek történnek, kudarc, még ha az app működik is):**
- Az élő demó elakad. Ezért kell a seed-adat, a stabil út és a tartalékvideó.
- Valódi személyes dokumentum kerül az ingyenes Gemini-keretbe.
- A Pro „Kiemelt” hely nincs jelölve, vagy átírja az organikus sorrendet. Pont ezt kifogásolják a vezetők a Viatornál.
- Bármilyen szám forrás nélkül kerül a pitchbe.

## 3. Korlátok

- **Idő:** kb. 8 óra a terv elkészülte után. Csapat: 1 backend, 1 frontend, 1 prezentáció.
- **A gépen futnia kell** (localhost), és a zsűri a forráskódot is lefuttathatja. Kell hozzá egy `npm install`, egy `npm run setup` (adatbázis és seed) és egy `npm run dev`.
- **Jog** (`docs/research/03`): a fizetős idegenvezetéshez a régió legtöbb országában engedély kell. Ezért „házigazdai élményeket” listázunk, az engedélyes vezetők jelvényt kapnak, és a házigazda nyilatkozik a jogszerű működésről.
- **Fizetés:** a Stripe Connect nem fizet ki szerb fiókokra. Ezért a turista és a házigazda között készpénz van, a havidíjat a demóban szimuláljuk.
- **Adat:** GDPR és a szerb adatvédelmi törvény. Az igazolás fájlját az ellenőrzés után töröljük, csak az eredményt tároljuk. A turista adataiból csak a minimumot kérjük (név, e-mail, telefon csak megállapodás után). A Gemini ingyenes keretében a Google felhasználja az adatot, ezért oda csak kitalált dokumentum mehet.

## 4. Megközelítések (döntve)

| Kérdés | Lehetőségek | Döntés |
|---|---|---|
| Mit vesz meg a turista? | AI-útvonal / **helyi ember + közös terv** / mindkettő | A helyi ember. Az útvonalat a házigazda tervezi, az app nem generál, és a turistának nem mutatja meg. |
| Csoport | zárt / nyitott / **mindkettő** | Mindkettő. Programonként van privát vagy nyitott jelölés és maximális létszám. |
| Időpont | **a házigazda hirdet időpontokat** / a turista ad meg bármit | A házigazda hirdet. Így ütközés nem jöhet létre, és a turista előre látja, mi szabad. |
| Bevétel | jutalék / **havidíj** | Havidíj. Nincs pénzmozgás a turista és a platform között. |
| Ellenőrzés | kézi / csak AI / **AI-előszűrés + ember** | AI-előszűrés és ember. Az MVP-ben a kézi admin az alap, az AI erre épül. |
| Stack | Python / **Next.js + TS** | Next.js. Egy nyelv, egy projekt, egy indítóparancs. |

## 5. Termékszabályok

### Szereplők
- **Turista:** nincs fiókja. Foglaláskor megadja a nevét és az e-mailjét, és egy megerősítő linkre kattint. Ezután egy titkos link vezeti a foglalása oldalára.
- **Házigazda:** fiókja van (e-mail és jelszó), és aktív előfizetés kell ahhoz, hogy megjelenjen.
- **Admin:** jelszavas admin-oldal az igazolásokhoz.

### Csomagok (`docs/research/05`)
| | Standard | Pro |
|---|---|---|
| Ár | 5 €/hó | 9 €/hó |
| Alapító (az első kb. 50 fő) | 3 €/hó | 7 €/hó |
| Városok | 1 | legfeljebb 3 |
| Programok | legfeljebb 3 | korlátlan |
| Jelvény igénylése | ✅ | ✅, elsőbbséggel |
| Statisztika | ✅ | ✅ |
| „Kiemelt” hely | – | ✅ |

- Az alapítók 3 hónapig ingyen használják. Az alapítói ár csak **folyamatos** előfizetéssel marad meg, **30 nap türelmi idővel**. Aki ennél tovább kihagy, a normál áron kezd újra.
- A havidíjat egy tiszta függvény számolja ki az előfizetési előzményekből, és ehhez unit teszt tartozik.

### Lista és rangsor
- Csak az **aktív előfizetésű** házigazdák programjai jelennek meg.
- A szűrés két szempont szerint megy. Hely: város, vidék vagy mindkettő. Címkék: gasztró, éjszakai élet, történelem, természet, rejtett helyek, művészet és zene, bor, sport.
- A lista tetején legfeljebb 2 **„Kiemelt”** Pro program áll, ezek a szűrésnek is megfelelnek. Utána jön az **organikus lista**, amit a címke-egyezés, az igazolt jelvény és az átlagos értékelés alapján pontozunk. Egy program nem jelenik meg kétszer.

### Időpontok és ütközés
- Egy időpont (slot) egy program egy konkrét kezdete, a végét a program hossza adja.
- **Egy házigazdának egyik programjánál sem lehet átfedő időpontja.** Két időpont között legalább 30 perc szünetnek kell lennie, és a házigazda ezt átállíthatja.
- **Privát program:** egy időpontra egy megállapodás jöhet létre. Ha a házigazda elfogad egy kérést, az ugyanarra az időpontra szóló többi függő kérés automatikusan elutasul.
- **Nyitott program:** a megerősített létszám összege nem lépheti túl a maximális létszámot. Az ellenőrzés egy adatbázis-tranzakcióban fut, elfogadáskor és megerősítéskor is.
- Csak jövőbeli, szabad időpontra lehet kérést küldeni.

### A foglalás állapotai
`EMAIL_PENDING` → `REQUESTED` → (`COUNTER_OFFERED` → a turista elfogadja) → `CONFIRMED` → `COMPLETED` (az időpont után)
Mellékágak: `DECLINED`, `CANCELLED` (bármelyik fél lemondhatja a kezdés előtt), `EXPIRED` (ha nem jön válasz a kezdésig).

- Ellenajánlat: a házigazda ugyanannak a programnak egy másik szabad időpontját és/vagy egy új árat javasol.
- **Elérhetőség** (telefon, e-mail) csak `CONFIRMED` állapotban látszik, mindkét félnek.
- **Értékelés** csak `COMPLETED` foglalásnál adható, mindkét irányban, foglalásonként egyszer.
- Értesítések: minden állapotváltásnál „e-mail” megy a **fejlesztői postafiókba** (`/dev/mail`), és ezt a demóban meg is mutatjuk.

### Igazolás
- A házigazda városonként feltölt egy dokumentumot. Lehet hallgatói igazolás, munkáltatói igazolás, bérleti szerződés, rezsiszámla vagy idegenvezetői igazolvány.
- **MVP:** a kérelem az admin-sorba kerül. Az admin megadja a dokumentum típusát és azt, hogy mióta él ott a házigazda, majd jóváhagyja vagy elutasítja.
- **Ha marad idő:** a Gemini kiolvassa a dokumentumból a típust, a várost, a dátumot és azt, mennyire biztos benne. Ha a város egyezik, a dokumentum legalább 1 éves, és az AI biztos benne, a jelvény automatikusan jár. Egyébként az admin-sorba kerül. Ha az AI-hívás hibát dob, szintén admin-sor.
- **A fájlt minden esetben töröljük a döntés után.** Csak az eredmény marad meg: típus, ettől az évtől, ki és hogyan döntött.
- A jelvény szövege például: „Igazolt helyi – 2019 óta Újvidéken”, vagy „Engedélyes idegenvezető”.

## 6. Technika (döntve)

- **Next.js** (App Router) + **TypeScript**, **Tailwind**. A felület **angol** (a felhasználók külföldi turisták), a dokumentáció magyar.
- **SQLite + Prisma**. Seed-adat: Újvidék (város) és egy vidéki régió (Fruška Gora / falvak), 8–10 házigazda, 12–15 program, időpontok a következő 14 napra, néhány korábbi értékelés.
- **Leaflet + OpenStreetMap**, API-kulcs nélkül.
- **PWA:** manifest és ikon, így telepíthető. Az offline cache csak akkor készül, ha marad idő.
- **Gemini** (`@google/genai`), a kulcs a `.env`-ban. Ingyenes keret, csak kitalált dokumentumokkal.
- **Auth:** a házigazda e-maillel és jelszóval lép be (a jelszó hashelve), a munkamenet httpOnly cookie-ban van. Az admin jelszava egy környezeti változóban (`ADMIN_PASSWORD`). A turista egy titkos tokenes linkkel éri el a foglalását.
- **Teszt:** unit teszt az árazásra, az ütközésvizsgálatra és a létszám-ellenőrzésre (Vitest).

## 7. Amit a végrehajtóra bízunk

- A mappaszerkezet, a komponensek és az API-útvonalak pontos formája.
- A vizuális stílus. Legyen mobilra tervezve, mert PWA.
- A seed-helyszínek pontos listája. **Valós helyek legyenek**, ellenőrizve (például Petrovaradini erőd, Sremski Karlovci, Fruška Gora). A „pacsséri rózsaszín tavat” csak ellenőrzés után vegyük fel.
- A pontozás súlyai a rangsorban.
- Az app neve és logója.

## 8. Részletszabályok (Claude döntése a review alapján – szólj, ha másképp kéred)

- **Demó-sorrend és prioritás:** a turista oldala és a házigazda „kérés kezelése” része élőben megy, ez a kritikus út. A házigazda regisztrációját, előfizetését és programlétrehozását is élőben mutatjuk, de röviden: a seedben már van kész házigazda, így ha ez a rész csúszik, a demó attól még működik.
- **Ellenajánlat:** nem foglal le időpontot. Létszámba csak a `CONFIRMED` foglalás számít. Amikor a turista elfogadja az ellenajánlatot, a rendszer újra ellenőrzi, hogy az új időpont szabad-e és van-e rajta hely. Ha már nincs, hibaüzenetet kap, és a kérés `DECLINED` lesz.
- **Lejárt előfizetés:** a házigazda programjai és időpontjai eltűnnek a listából, és új kérés nem érkezhet. A már `CONFIRMED` foglalások érvényesek maradnak, a turistát nem hagyjuk cserben. Az ingyenes időszak is aktívnak számít.
- **Előfizetési adatmodell:** az előfizetés időszakokból áll (kezdet, vég, csomag, alapító-e, fizetett ár). Az árazó függvény ezekből számol: alapítói ár csak akkor jár, ha két időszak között legfeljebb 30 nap a szünet. A szimulált fizetés egy gomb, ami +30 nappal meghosszabbítja az előfizetést. A seedben lesz egy lejárt házigazda is.
- **Szünet az időpontok között:** városoktól függetlenül mindig kell. Ha egy programnak már vannak jövőbeli időpontjai, a hossza nem módosítható.
- **Idő:** az `EXPIRED` és `COMPLETED` állapotot nem háttérfolyamat állítja be, hanem minden olvasáskor kiszámoljuk. A seedben lesz egy múltbeli `CONFIRMED` foglalás, így az értékelést a demóban meg lehet mutatni. Ezenfelül egy fejlesztői „Időpont lezárása most” gomb is lesz, ami csak fejlesztői módban él.
- **E-mail és token:** a `/dev/mail` oldalon kattintható a megerősítő link. Minden foglaláshoz saját titkos token tartozik, és a turista a levélben kapott linken tér vissza a foglalásához.

## 9. Prezentáció (a feladat öt kérdése)

1. **Probléma és kinek:** túl sok, túl általános ajánlás. A helyiek pedig nem találnak vendéget, mert a platformok drágák (20–32%). Adatok: `docs/research/01`, `02`.
2. **Hogyan működik:** élő demó mindkét oldalról, plusz az AI-ellenőrzés videóról.
3. **Miért mi:** nincs jutalék, ember a termék, bizalmi elemek, balkáni fókusz.
4. **Üzlet:** a havidíjas csomagok, az alapítói program, az indulás Újvidéken (kínálat személyesen, kereslet a hostelekkel és a turisztikai irodával közösen), aztán Belgrád és Budapest. Első éves költség és fedezet: `docs/research/04`, `05` (Innovációs Alap mini grant).
5. **Sikermutató:** a fizető házigazdák havi **megújítási aránya**. Valódi pénzbe kerül, ezért nehéz kijátszani, és csak akkor magas, ha a turista-oldal is működik.
