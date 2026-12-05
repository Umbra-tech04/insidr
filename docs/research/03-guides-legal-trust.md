# Guide side: licensing, payouts, trust

Research agent report, 2026-12-05. Licensing for Serbia, Bosnia, Albania and Hungary is thin: check with a local lawyer before launch.

## Licensing

| Country | Licence needed for paid guiding? | Source |
|---|---|---|
| Hungary | Yes; guiding without one is "strictly prohibited" (2024 paper); register kept by mkeh.gov.hu | https://papers.sze.hu/research-portal/publications/10.24294/jipd.v8i12.6522 ; https://tge.sze.hu/tge/article/view/422 |
| Serbia | Guide ID card exists; new rules ahead of Expo 2027; conditions unverified | https://www.novosti.rs/c/ekonomija/vesti/1609951/menjaju-pravila-turisticke-vodice-stizu-nove-legitimacije-pred-ekspo-2027 |
| Croatia | Regulated profession, authorisation + B2 language; new rules in consultation (Mar 2026) | https://psc.gov.hr/tourist-guides/1418 ; https://transition-pathways.europa.eu/tourism/news/croatia-revamps-tourism-regulations-new-guidelines-guides-and-agencies |
| Slovenia | Yes, national exam; Ljubljana adds its own | https://spot.gov.si/en/activities-and-professions/professions-and-professional-staff/tourist-guide/ |
| Montenegro | Yes, permit + qualification | https://www.gov.me/en/article/219950--conditions-for-the-issuing-of-the-permit-for-the-provision-of-the-activities-of-tourist-guides-and-the-tourist-guide-identificat |
| Bosnia and Herzegovina | Licence + exam (weak source) | https://wikiprocedure.com/index.php/Bosnia_and_Herzegovina_-_Tour_Guide_Certificate_or_License |
| Albania | unverified | – |

- No official page found that exempts "local host" / food / social experiences: unverified.
- Airbnb puts licence responsibility on hosts and warns tour-guide definitions are "expansive": https://www.airbnb.com/help/article/2255
- Design consequence (recommendation, unsourced): list **hosted experiences** (food, drinks, nightlife, company, local advice), not "guided tours" of monuments; host self-declaration of legal compliance; licensed guides get a badge.

## Earning legally
| Country | Option | Source |
|---|---|---|
| Serbia | Paušal entrepreneur, RSD 6M turnover limit, fixed monthly tax | https://taxravens.com/en/serbia/tax-changes ; https://purs.gov.rs/en/Bureau-for-Information/News/4608477/ |
| Hungary | Átalányadó (45% cost ratio from 2026, HUF 1,936,800 tax-free); new KATA from 2027 | https://nav.gov.hu/szja/ujdonsagok-tudnivalok/Kedvezo_valtozasok_az_atalanyadozasban ; https://adozona.hu/afa/Igy_katazunk_2027tol__kata_vagy_atalanyado__MLL0ZA |

## Payments
| Country | Stripe Connect payout from an HU/EU platform | Source |
|---|---|---|
| HU, HR, SI | Yes (EEA) | https://docs.stripe.com/connect/cross-border-payouts |
| RS, BA, MK, AL | Not via Connect; only Stripe Global Payouts recipients (wire) | https://docs.stripe.com/global-payouts/recipient-requirements |
| ME | Not listed | same |

Realistic setup (inference): Hungarian company, Stripe Connect with separate charges and transfers; hold the money until after the experience; Serbian guides paid by bank/Wise/Global Payouts.

## Trust, safety, GDPR
- ID check: Stripe Identity ≈ $1.50 (US) / €1.25 (IE) per check, first 50 free: https://stripe.com/gb/identity ; https://stripe.com/ie/identity. Veriff from ≈ $0.80 (third-party): https://veriff.com/plans
- MVP trust features (recommendation): verified hosts, two-way reviews only after a completed booking, payment held until the experience ends, clear cancellation policy, in-app chat, public meeting points, report/SOS button.
- GDPR (unsourced basics): lawful basis, data minimisation, ID documents stay with the verification provider, location only with consent, privacy policy, deletion route, DPAs with processors. Serbia has its own data protection law (not checked).
