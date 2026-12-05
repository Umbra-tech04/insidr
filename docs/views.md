# Nézeti szerződések

A frontend közös TypeScript-típusai a `src/lib/views.ts` fájlban vannak. A klienskomponensek is ISO 8601 szövegként kapják a dátumokat. A pénzösszegek euróban értendő számok. A hiányzó értékeket `null` jelöli, ahogy a korlátlan darabszámot is a dashboard `max` mezőiben. A `Tag` (`src/lib/domain/tags.ts`), a `Plan` (`plans.ts`), a `BookingStatus` (`bookingStatus.ts`) és a `GroupType` (`capacity.ts`) a domain modulok típusa, a `views.ts` csak továbbexportálja őket, így az `@/lib/views` importok nem változnak.

| Felület | Típus | Szolgáltatás |
| --- | --- | --- |
| `/` | `{ featured: ProgramCardView[]; organic: ProgramCardView[] }` | `@/lib/services/queries` → `searchPrograms` |
| `/programs/[id]` | `ProgramDetailView` | `@/lib/services/queries` → `getProgram` |
| `/b/[token]` | `BookingView` | `@/lib/services/bookings` → `getBookingForTourist` |
| `/host/...` | `HostDashboardView` | `@/lib/services/queries` → `getHostDashboard` |

A dashboard a bejelentkezett házigazda azonosítóját kapja. A komponensek típusimportjai az `@/lib/views` modulra mutatnak. Ismeretlen foglalási tokenre a `getBookingForTourist` `NOT_FOUND` kódú hibát jelez.

A `spotsLeft` a megerősített foglalások után fennmaradó kapacitás. Nyitott csoportnál a maximális létszámból a megerősített vendégek számát kell levonni. Privát időpontnál az első megerősítés lefoglalja a teljes időpontot, így a maradék nulla. A kártya `nextSlot` mezője a legkorábbi foglalható időpontot adja, a részletes nézet időpontjai kezdés szerint rendezettek, és mindegyiken van szabad hely.

A `status` mindig az `effectiveStatus` utáni érték: az időpont kezdésekor a még le nem zárt kérés (`EMAIL_PENDING`, `REQUESTED`, `COUNTER_OFFERED`; ellenajánlatnál a javasolt időpont számít) `EXPIRED` lesz, a befejezéskor a `CONFIRMED` `COMPLETED` lesz. A pontos határeseteket a `src/lib/domain/bookingStatus.ts` (Kriszti) határozza meg. Az ellenajánlat csak az effektív `COUNTER_OFFERED` állapotban jelenik meg. A turista csak effektív `CONFIRMED` állapotban kapja meg a házigazda elérhetőségét (`contact`). Ezen belül a `hostPhone` lehet `null`, ha a házigazdának nincs megadott telefonszáma (a `Host.phone` opcionális). A végleges ár effektív `CONFIRMED` és `COMPLETED` állapotban szerepel. A `hostReply` a házigazda legutóbbi üzenete, ha írt ilyet, például ellenajánlatnál vagy elutasításnál. A dashboard a turista elérhetőségét a közelgő, megerősített megállapodásnál adja át. A `canReview` lezárt foglalásnál igaz, ha a turista még nem értékelt. A `canCancel` a kezdés előtt igaz `REQUESTED`, `COUNTER_OFFERED` és `CONFIRMED` állapotban; `EMAIL_PENDING` állapotban a lemondás nem érhető el.

A kereső a `featured` és az `organic` listát külön jeleníti meg. A `searchPrograms` a `src/lib/domain/ranking.ts` `rankPrograms` függvényét hívja. Típus és helyszín szerint szűr, kiválasztott címkék esetén pedig legalább egy egyezést kér. Üres címkelistánál minden szűrt program megfelel, így a „Featured” blokk is megjelenhet (a feladatlista T06 kiegészítése szerint, amely itt felülírja a terv B2 „legalább 1 egyezés” feltételét). A pontszám a címkeegyezések számának háromszorosa, plusz két pont az igazolásért, valamint az átlagértékelés, ha van. A két legmagasabb pontszámú Pro program kerülhet a `featured` listába, a többi az `organic` listába kerül. Egyező pontszámnál a bemeneti sorrend marad (stabil rendezés), a címkeegyezéseket egyedi címkék szerint számolja, és egy program csak egyszer szerepel. A `badges.featured` csak az adott találati lista kiemelt kártyáin igaz.
