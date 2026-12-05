# Host subscription pricing + Gemini free tier

Research agent report, 2026-12-05. Unverified items are marked.

## Comparable fees
| Platform | Fee | Source |
|---|---|---|
| Viator | ≈20%; one Budapest operator 27% | https://dmcquote.com/guides/ota-supplier-commission-rates (vendor blog) |
| GetYourGuide | 20–30%; some raised 20%→30% (June 2025) | https://arival.travel/article/getyourguide-commission-increasing-for-some-operators |
| Airbnb Experiences | 20% from host payout | https://www.airbnb.com/help/article/3164/airbnb-service-fees-for-experiences |
| ToursByLocals | reportedly $30–50/month guide subscription (UNVERIFIED) | https://www.sharetribe.com/create/how-to-build-marketplace-for-tour-guides/ |
| Withlocals | free to apply, commission per booking | https://helpcenter.withlocals.com/en/articles/627960-what-is-withlocals-for-hosts |
| GuruWalk | free Hobby plan; PRO pays per attending adult | https://www.guruwalk.com/news/how-guruwalk-works-with-local-guides-and-what-it-offers-travellers |
| Bokun | $49/month + 1–1.5% booking fee | https://www.bokun.io/tour-and-activity-booking-system-pricing |
| Rezdy / Bookeo / FareHarbor | $49 / ≈$40 / 6–8% to customer (UNVERIFIED, vendor comparison) | same Bokun page |
| Polovni Automobili (Serbia) | 1,090–1,450 RSD (≈€9–12) for 30-day top-of-search promotion | https://www.polovniautomobili.com/usluge-promocije-oglasa |

## Serbia context
- Average net salary 2025 ≈ 109.5–109.9k RSD/month (≈€935); Dec 2025 average 124,089 RSD, median 90,819 RSD: https://biznis.rs/vesti/srbija/prosecna-zarada-u-beogradu-gotovo-48-odsto-veca-nego-u-sumadiji-i-zapadnoj-srbiji/ (which RZS figure: unverified)
- Novi Sad private tours on Expedia (markup channel): 1.5h ≈€238 https://www.expedia.com/things-to-do/novi-sad-private-walking-tour.a48362175.activity-details ; 2h ≈$250 https://www.expedia.com/things-to-do/novi-sad-private-walking-tour-with-a-professional-guide.a3548898.activity-details ; 4h €340 https://www.expedia.ie/things-to-do/private-half-day-serbia-tour-novi-sad-and-petrovaradin-fortress.a46131839.activity-details

## Gemini API free tier
- Free models: Gemini 3.8 Flash, 3.6 Flash, 3.5 Flash-Lite, 3.1 Flash-Lite, 3 Flash Preview, 2.5 Flash-Lite: https://aistudio.google.com/docs/pricing
- Rate limits: per project in AI Studio (https://aistudio.google.com/rate-limit); a forum post reports 20 requests/day for 3.8 Flash: https://discuss.ai.google.dev/t/gemini-3-8-flash-free-tier-20-rpd-is-too-limited-for-practical-evaluation/180609
- Image input on free tier: UNCONFIRMED, test one call.
- Data use: free-tier prompts/outputs are used to improve Google products and may be read by human reviewers; do not submit personal data: https://aistudio.google.com/docs/terms. In the EEA/CH/UK paid-service terms apply even to free use; Serbia is outside, so free-tier terms apply there.
- Serbia and Hungary are available regions: https://aistudio.google.com/docs/available-regions

## Recommendation (agent)
€5/month standard (≈0.5% of average Serbian net salary; ≈10% of Bokun/Rezdy $49). Break-even vs commission on an assumed €40 tour: 20% = €8/tour, so €5/month wins at 1 tour/month. Tiers: Founding €3/month locked + 3 months free (first ~50), Standard €5, Pro €9 (featured, cf. Polovni Automobili €9–12 promotion). Annual €50 option to cut card-fee overhead.
