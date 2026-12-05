# Frontend – közös tudás (FR1, FR2 és az ellenőrző session)

Ez a fájl mindkét kódoló sessionnek kötelező olvasmány a saját feladatlistája előtt:
`fr1-turista.md` (turista oldal) és `fr2-hazigazda.md` (házigazda, admin, fejlesztői oldalak).
Az ellenőrzés pontjai: `tesztpontok.md`.

## 1. Mit építünk

**insidrs** (így, kisbetűvel, s-sel a végén – ez a látható név; a repó és a mappa neve marad `insidr`).
Turistákat köt össze helyi emberekkel (házigazda / guide) Vajdaságban. 12 órás hackathon, a demó ma van.

Eldöntött dolgok – ezeken ne változtass, ha valami ütközik velük, írj az ellenőrző sessionnek:

1. **A termék a házigazda, nem a túra.** A kereső embereket mutat, a kártyán az ember arca és neve a fő elem, a túra címe másodlagos.
2. **A turista soha nem látja az útvonalat és a megállókat** (`stops`), különben lemásolná és nem kellene neki vezető. A pontos találkozási pont (`meetingPoint`) és a házigazda telefonja/e-mailje csak `CONFIRMED` (megállapodás) után jelenik meg.
3. A térkép, a `Stop` tábla és a Leaflet **benne marad az MVP-ben, de csak a házigazda oldalán** (útvonal-szerkesztő a túra létrehozásánál).
4. **Vendégként foglalás a fő út:** nincs turista-fiók, a turista a foglalás titkos tokenjével azonosít (`/b/[token]`). Regisztrált turistát NE építs.
5. Házigazda részletes bemutatkozása + vendégek értékelései és kommentjei a házigazda oldalán.
6. Kereső: **Where** (lenyíló, stílusos sorokkal és darabszámmal) · **When** (megszokott havi naptár, de **az oldal saját stílusában**, nem a böngésző natív felugrója) · **People** (léptető). Minden városnál látszik, hány házigazda szabad. A választott nap és létszám átmegy a foglalási panelre.
7. Fizetés: készpénz a helyszínen, az appban nincs fizetés. Levelek helyett fejlesztői postafiók (`/dev/mail`).
8. A felület **angol**. Kód és commit üzenet angol. Dokumentáció magyar.

## 2. Dizájn

Referencia: `C:\hackathon\projects\insidr\design\prototype.html` (böngészőben megnyitható, kattintható).
Nézetek: `#/` kereső, `#/in/<id>` házigazda oldala, `#/host` házigazda-felület. Kapcsolók a `#` előtt:
`?theme=light|dark`, `?pal=ember|wine|red|forest|plum` (színpaletta – a felhasználó még választ), `?cal=1` (nyitott naptár), `?where=1` (nyitott lenyíló), `?date=2026-12-12&n=2`, `?k=mail|wait|offer|in` (foglalás állapotai), `?tab=knocks|guests|times|page` (házigazda fülek).

**A dizájn még nem végleges** – a felhasználó az MVP után finomítja. Ezért: szerkezet és működés az első, ne csiszolj sokat. Mindent a közös tokenekkel és osztályokkal építs, hogy később egy helyen lehessen átszínezni.

Kötelező szabályok (a felhasználó eddigi visszajelzései):

- **Éles sarkok.** Nincs lekerekítés, kivéve az érdeklődés-buborékokat (`rounded-full`). A `rounded-sm…4xl` osztályok szándékosan 0-ra vannak állítva.
- **Sötét az alap, és minden képernyőnek van világos módja** (`html.light`, világoszöld + sárga). Soha ne írj be fix színt (`#fff`, `text-white`, `bg-black`), csak tokent – kivéve a fotóra tett szöveget, ami mindig világos (`#F6F3EE`).
- A vezérlők **tömörek, nem átlátszók** (gomb, mező, városgomb): nem olvadhatnak a háttérbe.
- A keresősáv **követi a témát** (`card` háttér, `strong` keret) – ne legyen fordított színű (világos módban sötét, sötétben világos).
- Az érdeklődés-buborékok **mindegyike saját színű** (`.bubble` + `data-tag`), hogy ne olvadjanak a háttérbe.
- Sárga (`amber`) kitöltésen a szöveg `text-onamber`, nem fix `#111` – a paletta még változhat.
- Fotón **nincs erős hover** (nincs nagyítás, döntés, fényfolt). Legfeljebb 2 px-es keret.
- Az **ár a kártya jobb alsó sarkában** van, jól láthatóan (`.price`).
- A házigazda-, admin- és dev-oldalak **egyszerű munkafelületek**: nincs ragyogás, nincs hero. A legkülső elemük kapja a `plain` osztályt (ez kapcsolja ki a háttér-ragyogást). Oldalsáv + panelek, mint a prototípus `#/host` nézetében.
- Reszponzív: 390 px szélesen is használható (a demó laptopon megy, de telefonon is megmutatjuk).
- Látható billentyűzet-fókusz, valódi `<button>`/`<a>`/`<label>` elemek.
- Szöveg: egyszerű angol, mondatkezdő nagybetű, nincs csupa nagybetűs címke. A gomb azt írja, ami történik („Request to book”, „Accept”, „Suggest another time”).

Közös alap (már kész, a `feature/frontend` ágon – **ezeket ne szerkeszd**, ha változtatni kell rajtuk, írj az ellenőrző sessionnek):

| Fájl | Mit ad |
|---|---|
| `src/app/globals.css` | tokenek és osztályok (lent) |
| `src/app/layout.tsx` | betűk (Anybody = display, Manrope = szöveg), fejléc, téma-script |
| `src/app/loading.tsx` | gyökér `Suspense` határ |
| `src/components/TopBar.tsx`, `ThemeToggle.tsx`, `InlineScript.tsx` | fejléc: logó, világos/sötét kapcsoló, „I'm visiting” / „I'm hosting” |
| `src/lib/ui/format.ts` | `dayLabel(iso)` „Sat 12 Dec” · `timeLabel(iso)` „18:00” · `dayKey(iso)` „2026-12-12” (belgrádi nap, a date input értékével összevethető) · `durationLabel(min)` · `tagLabel(tag)` · `priceModeLabel(mode)` · `totalPrice(priceEur, mode, guests)` · `statusLabel(status)` · `errorText(code)` |

Tailwind színek (token → osztály): `bg` `fg` `on` `mute` `soft` `panel` `card` `line` `strong` `edge` `amber` `ember` `acc` `ok` `bad`
→ pl. `bg-panel text-fg border-line text-mute bg-amber text-acc`. Betű: `font-display`, `font-body`.

- `bg` oldalháttér · `panel` panel háttere · `card` vezérlő/kártya háttere · `fg` szöveg · `on` szöveg `fg` hátterű elemen · `mute` halvány szöveg · `soft` másodlagos szöveg · `line` keret · `amber` kiemelő kitöltés (rajta mindig `#111` szöveg) · `acc` kiemelő szövegszín · `ok` / `bad` állapot.

Kész osztályok: `.display` (széles, vastag címbetű) · `.btn` (fő gomb) · `.btn-accent` (a foglalás gombja) · `.btn-line` (másodlagos) · `.link` · `.label` + `.inp` (űrlapmező) · `.panel` · `.tag` · `.price` · `.note-bad` / `.note-ok` (üzenet).

## 3. Technikai szabályok

**Next.js 16.5 – nem az, amit ismersz.** Kódírás előtt olvasd el a `node_modules/next/dist/docs/` megfelelő részét (az `AGENTS.md` előírja). Amibe biztosan belefutsz:

- A `next.config.ts`-ben `cacheComponents: true` van. **Minden kérésidejű olvasás** (adatbázis, `cookies()`, `params`, `searchParams`) csak `<Suspense>` alatt futhat, különben „blocking route / uncached data” hiba jön. A gyökér `loading.tsx` ezt az egész oldalra megadja; ha egy oldalnak van statikus része, tegyél saját `<Suspense>`-t az adatos rész köré. Doksi: `app/getting-started/caching.md`, `messages/blocking-prerender-dynamic.md`, `messages/blocking-prerender-runtime.md`.
- **A gyökér `loading.tsx` nem elég kliensoldali navigációnál:** ha egy oldalra `<Link>`-kel érkeznek, az async rész köré az oldalban saját `<Suspense>` kell, különben „uncached data outside of <Suspense>” konzolhiba jön. A `new Date()` (és minden szolgáltatás, ami alapértelmezett `now`-t használ) előtt `await io()` kell (`import { io } from "next/cache"`), a `searchParams` await-je önmagában nem elég.
- A `params` és a `searchParams` **Promise** (`await`). Típus: `PageProps<"/programs/[id]">`, `LayoutProps<"/host">` (globális segédtípusok, nem kell importálni).
- Módosítás = **Server Action** (`"use server"`), utána `revalidatePath(...)` vagy `refresh()`, és ha kell, `redirect(...)`. Doksi: `app/getting-started/mutating-data.md`. Ne építs API route-ot, ha egy action elég.
- `next/dynamic` `ssr: false`-szal csak **Client Componentben** használható (Leaflet). Doksi: `app/guides/lazy-loading.md`.
- A `route.ts` GET kezelő ugyanúgy előrenderelődik, mint az oldal; a `params` olvasása teszi dinamikussá.

**Backend-határ:**

- A backend **csak szolgáltatás-szintű** (nincs API route). A szolgáltatásokat Server Componentből / Server Actionből / Route Handlerből hívd, **soha kliensből**. Az opcionális `now` paramétert ne add át.
- Szerződés: `docs/services.md` (foglalási szolgáltatások, hibakódok, demó-adatok), `docs/views.md` + `src/lib/views.ts` (a nézet-típusok). Ezeket olvasd el.
- **A backend fájljait ne módosítsd:** `src/lib/services/**`, `src/lib/domain/**`, `src/lib/views.ts`, `src/lib/db.ts`, `src/lib/mock/**`, `prisma/**`. Ha hiányzik valami, írd meg az ellenőrző sessionnek, az továbbítja a backendes kollégáknak.
- **Adatbázisba a frontend kódja nem ír** – csak szolgáltatáson keresztül (egyetlen kivétel az FR2 ideiglenes belépése, ott le van írva). Ha mégis írás kell: `prisma.$transaction`-ben (AGENTS.md „Database rule”).
- A `hostId` **mindig a munkamenetből** jön a szerveren. Soha ne legyen űrlapmezőben, URL-ben vagy kliens-propban.
- Hiba: a szolgáltatások `BookingError`-t dobnak `code` mezővel. Az actionben kapd el, és az `errorText(code)` mondatát mutasd az űrlap mellett; más hibát dobj tovább.
- **Ami a szerverről Client Componentnek megy propként, az kikerül a böngészőbe.** `stops`, `meetingPoint`, `contact` ne menjen kliens-komponensnek, csak ha a szabály szerint látható.
- Titok csak a `.env`-ben (nincs commitolva). Ne írd ki, ne másold máshová.
- **Tilos:** `npm run db:reset`, `prisma migrate reset`, bármilyen adattörlés. A `npm run setup` nem töröl, az futtatható.
- Új függőséget ne telepíts kérdés nélkül. Ami kell, megvan: `leaflet`, `react-leaflet`, `bcryptjs`.

**Meglévő szolgáltatások** (a `docs/services.md`-n felül):

```ts
// @/lib/services/queries
searchPrograms(f: { kind: "CITY" | "REGION" | "BOTH"; locationSlug?: string; tags: Tag[] })
  : Promise<{ featured: ProgramCardView[]; organic: ProgramCardView[] }>
  // featured: legfeljebb 2 Pro program, badges.featured = true. Ha van tags, csak az kerül be, amire legalább egy illik.
  // Csak aktív előfizetésű házigazda és foglalható időpont jelenik meg.
getProgram(id: string): Promise<ProgramDetailView | null>
getHostDashboard(hostId: string): Promise<HostDashboardView>
```

Címkék (`Tag`): `food`, `nightlife`, `history`, `nature`, `hidden-gems`, `art-music`, `wine`, `sport` – megjelenítés: `tagLabel`.
Helyszínek a seedben: `novi-sad` (Novi Sad, CITY), `fruska-gora-villages` (Fruška Gora villages, REGION).
Foglalás állapotai: `EMAIL_PENDING → REQUESTED → (COUNTER_OFFERED) → CONFIRMED → COMPLETED`, valamint `DECLINED`, `CANCELLED`, `EXPIRED`. A nézetekben már az effektív állapot jön.
Csoporttípus: `PRIVATE` (egy időpontra egy megállapodás) / `OPEN` (`spotsLeft` hely maradt). Ár: `PER_PERSON` / `PER_GROUP`.
Csomagok: Standard 5 € (1 helyszín, 3 túra), Pro 9 € (3 helyszín, korlátlan túra, „Featured” hely); alapító: −2 €, az első 90 nap ingyen.

**Backend-állapot (2026-12-05 14:45, az `origin/main` beolvasztva):** megjött a belépés és az admin (`services/auth`), a regisztráció (`services/hosts`), a túra és az időpont (`services/programs`), a fizetés-szimuláció (`services/subscription`) és az igazolás (`services/verification`). A README „Backend szolgáltatások oldalanként” táblája a pontos lista.

**Ami még mindig nincs meg:** a házigazda bővebb profilmezői (nyitómondat, kérdés-válaszok, több fotó) és azok mentése, bio/nyelvek megadása regisztrációkor, fotók a seedben, keresés napra és létszámra, számláló nélküli program-olvasás (a `getProgram` minden hívásnál növeli a megtekintést), válaszhatáridő (`expiresAt`) és a `priceMode`/`groupType` a házigazda nézeteiben, helyszínlista-szolgáltatás.

## 4. Demó-adatok

- Házigazda-belépések: `demo@insidr.app` / `demo1234` (Mila Kovačević, Novi Sad, Standard, alapító – nála van függő kérés) és `host2@insidr.app` / `demo1234` (Stevan Radić). A többi seedelt házigazda jelszava is `demo1234`.
- A `npm run setup` a végén kiír két turista-linket (`/b/<token>`): „Past booking to review” (lezárt, értékelhető) és „Pending request” (függő kérés). A tokenek munkafánként eltérnek – a sajátodat a `npm run setup` újrafuttatásával kapod meg (nem töröl, a tokenek nem változnak).
- Zoran Horvat előfizetése lejárt: a programja nem jelenhet meg, kérés sem küldhető rá.
- Dátumot a tesztekhez ne égess be: a seed a mai naphoz képest generál időpontokat.

## 5. Munkarend

- Mindkét session **saját munkafában és ágon** dolgozik, csak a saját mappáiban (lásd a feladatlistád „Fájljaid” részét). A másik session mappáihoz és a közös alaphoz ne nyúlj.
- Induláskor a munkafában már megvan a `.env`, a `node_modules` és a seedelt `dev.db`. Fejlesztői szerver: `npm run dev -- -p <a saját portod>`.
- A `PageProps` / `LayoutProps` típusokat a Next generálja: új útvonal felvétele után futtasd a `npx next typegen`-t (vagy fusson a dev szerver), különben a `tsc` „Cannot find name 'LayoutProps'” hibát ad.
- **Minden feladat végén:** `npx tsc --noEmit`, `npm run lint`, `npm test` – mind zöld –, aztán commit (angol üzenet, kis commitok). A böngészőben is nézd meg, hogy működik (legalább `curl`-lel a saját portodon), ne csak a típusok forduljanak.
- **Ne pusholj, ne merge-elj, ne nyiss PR-t.** Az ellenőrző session olvasztja be az ágadat a `feature/frontend`-be. A `main`-hez senki nem nyúl.
- Minden ellenőrzőpontnál (a feladatlistádban „Jelents” jelöli) küldj üzenetet az ellenőrző sessionnek (`SendMessage`, címzett: `hackathon-64`): commit hash, mi készült el, mit hagytál ki és miért, hogyan nézhető meg (URL). **Utána ne várj, menj tovább a következő feladatra**; a visszajelzést akkor javítsd, amikor megjön.
- Ha elakadsz olyasmin, ami döntés (nem hiba), írd meg röviden, és közben haladj azzal, ami nem függ tőle.
- Ami ideiglenes megoldás, azt a kódban egy sor jelölje: `// shortcut: <mi a korlát>, <mikor kell lecserélni>`.
