# Nézeti szerződések

A frontend közös TypeScript-típusai a `src/lib/views.ts` fájlban vannak. A klienskomponensek is ISO 8601 szövegként kapják a dátumokat. A pénzösszegek euróban értendő számok. A hiányzó értékeket `null` jelöli, ahogy a korlátlan darabszámot is a dashboard `max` mezőiben.

| Felület | Típus | Mock az `@/lib/mock` modulból | Tervezett szolgáltatás |
| --- | --- | --- | --- |
| `/` | `ProgramCardView` | `searchMockPrograms` | `@/lib/services/queries` → `searchPrograms` |
| `/programs/[id]` | `ProgramDetailView` | `getMockProgram` | `@/lib/services/queries` → `getProgram` |
| `/b/[token]` | `BookingView` | `getMockBooking` | `@/lib/services/bookings` → `getBookingForTourist` |
| `/host/...` | `HostDashboardView` | `mockHostDashboard` | `@/lib/services/queries` → `getHostDashboard` |

Átálláskor a szerveroldali betöltésben cseréld le a mock importokat a táblázat szerinti szolgáltatásokra, és várd meg az aszinkron eredményt. A dashboardhoz add át a bejelentkezett házigazda azonosítóját. A komponensek típusimportjai továbbra is az `@/lib/views` modulra mutatnak. Ismeretlen foglalási tokenre a `getMockBooking` értéke `null`, a tervezett szolgáltatás pedig `NOT_FOUND` kódú hibát jelez.

A `spotsLeft` a megerősített foglalások után fennmaradó kapacitás. Nyitott csoportnál a maximális létszámból a megerősített vendégek számát kell levonni. Privát időpontnál az első megerősítés lefoglalja a teljes időpontot, így a maradék nulla. A kártya `nextSlot` mezője a legkorábbi foglalható időpontot adja, a részletes nézet időpontjai kezdés szerint rendezettek, és mindegyiken van szabad hely.

Az `effectiveStatus` az időpont kezdése után a `REQUESTED` és a `COUNTER_OFFERED` állapotot `EXPIRED` értékre, a befejezés után a `CONFIRMED` állapotot `COMPLETED` értékre váltja. Az ellenajánlat csak az effektív `COUNTER_OFFERED` állapotban jelenik meg. A turista csak effektív `CONFIRMED` állapotban kapja meg a házigazda elérhetőségét (`contact`). Ezen belül a `hostPhone` lehet `null`, ha a házigazdának nincs megadott telefonszáma (a `Host.phone` opcionális). A végleges ár effektív `CONFIRMED` és `COMPLETED` állapotban szerepel. A `hostReply` a házigazda legutóbbi üzenete, ha írt ilyet, például ellenajánlatnál vagy elutasításnál. A dashboard a turista elérhetőségét a közelgő, megerősített megállapodásnál adja át. A `canReview` lezárt foglalásnál igaz, ha a turista még nem értékelt. A mockokban a `canCancel` a kezdés előtt igaz `REQUESTED`, `COUNTER_OFFERED` és `CONFIRMED` állapotban. Az `EMAIL_PENDING` mintafoglalásnál a lemondás nem érhető el. Ez a mockok feltételezése, mert a terv nem ad állapotlistát a lemondáshoz. A mintaadatok referencia-dátuma 2026. december 6.

A `mockHostDashboard` Milena aktív Pro fiókját mutatja. A `mockStandardHostDashboard` Nikola igazolás nélküli Standard fiókját mutatja aktív előfizetéssel.

A foglalási minták a `/b/<token>` útvonalon nyithatók meg. A tokenek: `demo-email-pending`, `demo-requested`, `demo-counter-offered`, `demo-confirmed`, `demo-confirmed-no-phone`, `demo-completed`, `demo-completed-reviewed`, `demo-declined`, `demo-cancelled` és `demo-expired`. Például a megerősített foglalás útvonala `/b/demo-confirmed`.

A kereső a `featured` és az `organic` listát külön jeleníti meg. A mock a bemutatóhoz a B2 rangsorolását utánozza. Az éles rangsorolást a T06 feladathoz tartozó `src/lib/domain/ranking.ts` adja. A mock típus és helyszín szerint szűr, kiválasztott címkék esetén pedig legalább egy egyezést kér. Üres címkelistánál minden szűrt program megfelel, így a „Featured” blokk is megjelenhet (a feladatlista T06 kiegészítése szerint, amely itt felülírja a terv B2 „legalább 1 egyezés” feltételét). A pontszám a címkeegyezések számának háromszorosa, plusz két pont az igazolásért, valamint az átlagértékelés, ha van. A két legmagasabb pontszámú Pro program kerülhet a `featured` listába, a többi az `organic` listába kerül. Egyező pontszámnál a bemeneti sorrend marad (stabil rendezés), a címkeegyezéseket egyedi címkék szerint számolja, és egy program csak egyszer szerepel. Ez pontosan a PR #4 `rankPrograms` viselkedését tükrözi; annak beolvasztása után a mock azt hívja majd. A `badges.featured` csak az adott találati lista kiemelt kártyáin igaz.
