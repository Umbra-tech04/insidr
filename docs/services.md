# Foglalási szolgáltatások (frontendnek)

Minden függvény a `@/lib/services/bookings` modulból importálható. Csak szerveroldalon hívd őket (Server Component, Server Action, Route Handler), mert Prismát használnak. Az utolsó, opcionális `now` paramétert a tesztek használják: a felületről ne add át.

**Azonosítás.** A turista a foglalás titkos tokenjével azonosít, amit a `/b/[token]` URL-ből kapsz. A házigazda a `hostId`-jével azonosít, és ezt **mindig a munkamenetből** vedd, soha ne a kliens küldje.

**Hibák.** Hiba esetén `BookingError` jön, aminek a `code` mezője az alábbi kódok egyike. Az angol `message` csak naplózásra való, a felület a kódot fordítja le.

```ts
import { BookingError } from "@/lib/services/bookings";
try { await cancel({ token }, bookingId); }
catch (e) { if (e instanceof BookingError) showError(e.code); else throw e; }
```

| Kód | Jelentés |
|---|---|
| `NOT_FOUND` | ismeretlen token, foglalás vagy időpont |
| `FORBIDDEN` | másik házigazda foglalása, másik foglaláshoz tartozó token, vagy kikapcsolt fejlesztői eszköz |
| `FULL` | nincs elég hely az időponton |
| `NOT_BOOKABLE` | múltbeli időpont, vagy a házigazda előfizetése lejárt |
| `BAD_STATE` | a foglalás állapota (vagy az idő) nem engedi a műveletet |
| `INVALID_INPUT` | hibás bemenet (név, e-mail, létszám, ár, értékelés stb.) |

## Turista (tokenes)

| Függvény | Visszatérés | Hibakódok | Megjegyzés |
|---|---|---|---|
| `createRequest(input: RequestInput)` | `{ token }` | NOT_FOUND, INVALID_INPUT, NOT_BOOKABLE, FULL | Nem kell hozzá token. A foglalás `EMAIL_PENDING` állapotba kerül, és a turista megerősítő levelet kap a `/b/{token}/confirm` linkkel. Ha a `touristEmail` (szóközök nélkül, kisbetűsítve) a program házigazdájának e-mailje, INVALID_INPUT jön `"You cannot book your own tour."` üzenettel, és nem jön létre foglalás és levél sem. |
| `confirmEmail(token)` | `void` | NOT_FOUND, BAD_STATE | A foglalás `EMAIL_PENDING` → `REQUESTED` lesz, és a házigazda levelet kap. Ha a foglalás már ennél előrébb jár, a hívás nem csinál semmit (dupla kattintásnál sincs hiba). |
| `getBookingForTourist(token)` | `BookingView` | NOT_FOUND | A `/b/[token]` oldal adata. A `status` mező már az effektív állapot (lásd a docs/views.md-t). |
| `touristAcceptCounter(token)` | `void` | NOT_FOUND, BAD_STATE, FULL | Az ellenajánlat elfogadása. Privát időpontnál a többi függő kérést automatikusan elutasítja. FULL esetén a foglalás `DECLINED` lesz, és a turista levelet kap. |
| `cancel({ token }, bookingId)` | `void` | NOT_FOUND, FORBIDDEN, BAD_STATE | `REQUESTED`, `COUNTER_OFFERED` és `CONFIRMED` állapotból mondható le, a kezdés előtt. Az ellenajánlat elutasítása is így megy. A házigazda levelet kap. |
| `addReview({ token }, bookingId, rating, text)` | `void` | INVALID_INPUT, NOT_FOUND, FORBIDDEN, BAD_STATE | Csak `COMPLETED` foglalásra. A `rating` egész szám 1 és 5 között, a `text` lehet üres. Egy foglalásra egyszer adható, ismételt értékelésre BAD_STATE jön. Levél nem megy. |

A `RequestInput` mezői: `slotId`, `touristName`, `touristEmail`, `guests`, `message`, és az opcionális `touristPhone`.

## Házigazda (`hostId` a munkamenetből)

| Függvény | Visszatérés | Hibakódok | Megjegyzés |
|---|---|---|---|
| `hostRespond(hostId, bookingId, action)` | `void` | NOT_FOUND, FORBIDDEN, BAD_STATE, valamint az alábbi, műveletenkénti kódok | Mindegyik művelet levelet küld a turistának. |
| ↳ `{ kind: "ACCEPT" }` | | + FULL | Csak `REQUESTED` állapotból. Privát időpontnál a többi függő kérést automatikusan elutasítja. |
| ↳ `{ kind: "DECLINE", reply? }` | | – | `REQUESTED` vagy `COUNTER_OFFERED` állapotból. |
| ↳ `{ kind: "COUNTER", slotId?, priceEur?, reply? }` | | + INVALID_INPUT, NOT_BOOKABLE, FULL | Csak `REQUESTED` állapotból. Legalább az egyik kell: új időpont (ugyanannak a programnak egy másik időpontja) vagy új **teljes** ár. |
| `cancel({ hostId }, bookingId)` | `void` | NOT_FOUND, FORBIDDEN, BAD_STATE | Csak `CONFIRMED` foglalásra, a kezdés előtt. A turista levelet kap. |
| `addReview({ hostId }, bookingId, rating, text)` | `void` | mint a turistánál | A házigazda értékeli a vendéget. |
| `endSlotNow(hostId, bookingId)` | `void` | FORBIDDEN, NOT_FOUND, BAD_STATE | Fejlesztői „Időpont lezárása most” gomb. Csak `DEV_TOOLS="true"` esetén működik, különben FORBIDDEN. Csak `CONFIRMED` foglalásra. A foglalás egy új, épp most véget ért időpontra kerül ugyanannál a programnál, így `COMPLETED` lesz, és értékelhető. Az eredeti időpont és a rajta lévő többi kérés nem változik. |

## Házigazda-fiók és profil

| Függvény | Modul | Visszatérés | Hibakódok | Megjegyzés |
|---|---|---|---|---|
| `registerHost(input: RegisterHostInput)` | `@/lib/services/hosts` | az új `hostId` | INVALID_INPUT, NOT_FOUND | A `languages: string[]` **kötelező**, legalább egy kód kell. |
| `updateHostProfile(hostId, input: UpdateHostProfileInput)` | `@/lib/services/profile` | `void` | NOT_FOUND, INVALID_INPUT | A `languages?: string[]` opcionális: ha kihagyod, a mentett nyelvek nem változnak. Ha megadod, legalább egy kód kell. |

**Nyelvek.** Az engedett kódok a `HOST_LANGUAGES` (`@/lib/domain/profile`): a `HOST_LANGUAGE_NAMES` 24 ISO 639-1 kódja (`hu`, `en`, `sr`, `de`, `ru`, `hr`, `ja` stb.). Ugyanezt a listát kínálja a nyelvválasztó (`LANGUAGES` a `@/lib/ui/languages`-ben ebből jön), így amit a regisztráció vagy a profil fül felajánl, azt a backend el is fogadja. A „Find my family’s village” funkció saját, szűkebb listája (`ROOTS_LANGUAGES`: `hu`, `en`, `sr`, `de`, `ru`) ennek részhalmaza. Ismeretlen kódra INVALID_INPUT jön, a `message` megnevezi a kódot (például `Unknown language "xx". Pick a language from the list.`), az engedett kódokat nem sorolja fel. Az ismétlődő kódok kiesnek, a sorrend megmarad. A `Host.languages` mezőbe vesszővel elválasztva kerülnek (`"hu,en,sr"`), és a programoldal „Speaks:” sora ebből olvas.

## Demó

- **Belépések:** `demo@insidr.app` / `demo1234` (Mila Kovačević, Újvidék; nála van a függő kérés) és `host2@insidr.app` / `demo1234` (Stevan Radić, Sremski Karlovci). A többi seedelt házigazda jelszava is `demo1234`.
- **Demó-linkek:** az `npm run setup` kiírja a két demófoglalás linkjét. A „Past booking to review” egy tegnapi, lezárt foglalás, ezen mutatható meg az értékelés. A „Pending request” a demó-host függő kérése. A tokenek gépenként eltérnek, de újrafuttatáskor nem változnak. Ugyanezek a linkek a `/dev/mail` postafiókban is kattinthatók.
- **Lejárt előfizetés:** Zoran Horvat előfizetése lejárt, ezért a programja nem jelenhet meg a listában, és kérés sem küldhető rá (NOT_BOOKABLE).
