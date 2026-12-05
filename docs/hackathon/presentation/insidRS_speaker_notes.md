# insidRS – speaker notes

About 45–60 seconds per slide, 10 minutes in total. **Bold** = say it with emphasis.

---

## 1. Title

Hi, we're insidRS. When you travel today, finding information is easy. Finding the right person is hard.
We built a platform where travellers **knock on a local's door**: a real person who tailors the day to them.
We'll go through the five questions: problem, product, why us, business, and how we measure success.

## 2. Travellers want a person. Locals can't find guests.

There are two sides to the problem.
**Travellers:** 58% of solo travellers want to meet new people, up from 43% a year earlier (Hostelworld). 37% already use AI to find local experiences (Booking.com). They don't lack information. They lack someone who fits them and whom they can trust.
**Locals:** people who know their city have no easy way to find guests. Platforms take **20 to 32 percent** of every booking: Withlocals 32, GetYourGuide up to 30, Airbnb Experiences 20. On Viator, a better ranking can even be bought.
We take **zero**.

## 3. A growing market, still mostly offline

The experiences market was **253 billion dollars** in 2024 and is heading to 342 billion by 2029.
But only about **a third** of experience bookings happen online, against 64% for travel overall. Most of the supply is still offline and fragmented. That's the gap.
We start in Novi Sad because we live here and can build supply in person. Serbia's foreign overnight stays grew 9.2% in 2024.
To be honest, Novi Sad is small: about 239 thousand arrivals a year. It's our **starting point, not the goal**.

## 4. From search to agreement

This is the full journey, on both sides.
The traveller searches **without signing up**: where, when, how many people, what they're into. They see one card per host: a person, not a tour.
They send a request with a name, an email and a message, and confirm it by email.
The host **accepts, offers another time or price, or declines**.
When the traveller accepts, that's the **agreement**. Only now do they see the meeting point and the phone number. Until then the route and the contact details stay hidden, so nobody can go around the host.
They meet, the traveller pays cash on the spot, and afterwards leaves a review. Reviews are possible **only after a real booking**.
On the host side, step zero: subscribe, create a tour with a private map route, publish time slots with clash protection, and upload a document to get the verified badge.

## 5. A working product

It works, and we'll show it live: search with interest bubbles, the host page that shows the person, and the host dashboard with incoming requests.
Under the hood: Next.js, Prisma and SQLite. Every database write runs in a transaction, and group size is re-checked at booking time. **525 automated tests, all passing.**
On data: the route and contact details never reach the browser before the agreement. Verification documents are deleted right after review. Our free AI tier only ever saw fictional documents.
We deliberately left out in-app payment, chat and real email. Those come next.

## 6. One card, one person, not a product

Big platforms sell tour products. Travellers complain about last-minute cancellations; guides complain about 20 to 32 percent commission and paid ranking.
On insidRS, **one card is one person** who tailors the day: another time, another price, a personal reply. Locals pay a flat fee and keep everything the guest pays.
Pro hosts can get a featured spot, but it's labelled, there are at most two, and only if it matches the search.
Trust is built between two people: a **verified local badge**, contact only after agreement, reviews only after a real booking, and a public meeting point.

## 7. Find my family's village

Our second difference. Many people abroad have grandparents from Vojvodina: Hungarians, Danube Swabians, Serbs.
They type the village name, even the old one: **Karlóca becomes Sremski Karlovci**. Nearby locals who speak their language reply personally, and they agree on an afternoon through the same booking flow.
A city-by-city catalogue can't answer "**who knows my grandmother's village and speaks Hungarian?**" The closest alternative, Roots Serbia, is a multi-day agency trip. We offer one afternoon with a local.
We promise local knowledge and a personal afternoon. **Not** genealogy research, and not finding a specific house.

## 8. Flat monthly fee, zero commission

We don't take a commission. Hosts pay a monthly subscription.
**Standard is 5 euros:** one city, up to three tours, the verified badge. **Pro is 9:** three cities, unlimited tours, a featured spot. The first 50 **founding** hosts get three months free, then 3 euros a month for as long as they stay subscribed.
Why 5 euros? A 20% commission on a single 40-euro tour is already 8 euros, so **from one booking a month we're cheaper** than any commission platform. It's also about half a percent of the Serbian average net wage.
And 9 euros is what people in Serbia already pay to boost an ad for 30 days on Polovni Automobili.
These are starting assumptions. We'll test them with the first 50 hosts.

## 9. One city first, matched by hand

The standard marketplace advice: start with **one city and match by hand**.
We recruit **hosts in person**: students, wineries and bakeries in Karlovci and the Fruška Gora villages, the licensed guides' association, local Facebook groups.
We reach **travellers where they already are**: QR cards at hostel and hotel desks, which also gives them happier guests and better reviews; the tourist office; the EXIT festival; diaspora groups.
Is 50 hosts enough? With 239 thousand arrivals, if half a percent book, that's about **100 bookings a month**. At 4 to 8 per host, **15 to 25 active hosts** cover it.
The real risk is timing. We launch in **March–April**, before the season, so the free months aren't wasted in winter.

## 10. Year one: about 17,000 euros

Year one costs about **17,000 euros**. Most of it is a part-time developer in Serbia, 12,000. Then marketing 3,000, company setup and accounting 1,500, hosting 500, ID checks 250.
Revenue: founders start paying in month four, and we add 10 hosts a month. That grows from zero to about 650 euros a month, **roughly 3,800 in year one**.
The rest is covered by the Serbian Innovation Fund's **mini grant**, up to 70% of costs, about 12,000, plus our own work.
To be clear: subscriptions in Novi Sad alone won't carry the company. **Break-even is about 250 paying hosts.** That's why growth matters.

## 11. From Novi Sad to Budapest

So we grow city by city.
**Novi Sad** and Fruška Gora first, in spring. Then **Belgrade**, about 1.5 million arrivals, timed for Expo 2027. Then **Subotica and Palić**, where the Hungarian heritage story is strongest. Then **Budapest**, around 6 million visitors. Guiding there requires a licence, so we'll list hosted experiences like shared meals and wine tastings, not guided tours.
On the product side: escrow payments, chat, a Hungarian and German interface, AI matching from a free-text wish, and statistics for hosts.

## 12. One metric: bookings per host

Our one metric: **completed bookings per paying host, per quarter**.
Why this one? Hosts pay a flat fee, so they stay only if guests come. Two bookings a month on a 40-euro tour is about 80 euros for a 5-euro fee: they stay. No bookings: they leave.
It measures **both sides at once**: a booking only exists when a traveller found someone and trusted them. It counts real matches, not sign-ups. And it's quarterly, because tourism is seasonal.
Our target is **six per quarter**. We'll also track the monthly renewal rate, but only as a control metric: in the first quarter it says nothing, because founders are free.

**Thank you.** We're happy to take questions, or to show the product live.
