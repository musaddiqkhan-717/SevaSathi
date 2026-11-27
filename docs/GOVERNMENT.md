# Step 6 — source-backed old-age pension preparation

Source snapshot reviewed: 27 November 2026. SevaSathi is not a government service and does not decide entitlement, accept applications, validate documents, send personal information to a government office, or guarantee benefits. Only synthetic data should be used in the demo.

## Sources and evidence boundaries

- Government of India, Press Information Bureau, [IGNOAPS information](https://www.pib.gov.in/PressReleasePage.aspx?PRID=2226202&lang=1&reg=3). Ministry of Rural Development information identifies age 60+ and BPL eligibility as basic national criteria. We do not estimate a household's BPL category from reported income, promise payment, or simulate official verification.
- Telangana, Rajanna Sircilla district, [Aasara information](https://rajannasircilla.telangana.gov.in/scheme/aasara-pension/), and [Khammam district DRDA](https://khammam.telangana.gov.in/drda-serp/). These official pages report different age criteria. The prototype deliberately does not apply either as a definitive current state eligibility rule. It directs the user to official verification.
- Telangana government, [MeeSeva FAQ](https://www.mgov.telangana.gov.in/faqnew.html), Aasara Application section: describes an application route via MeeSeva. Actual application availability and current documentation requirements must be confirmed directly with the government.

The checklist is preparatory, not a jurisdiction-specific mandatory document list. Ask the relevant office for current proof of age, identity, residence, BPL status, and current pension documentation if applicable. The app does not ask for document numbers, scans, banking details or OTPs. Official source URLs are visible at review and included in the download.

## Decision table (complete intake, self-reported answers)

| Age | BPL | Existing pension | Output |
|---|---|---|---|
| 60+ | Yes | No | Matches two basic national criteria, not approval |
| Under 60 | Any | Any | At least one national criterion not met; other schemes may apply |
| Any | No | Any | At least one national criterion not met; other schemes may apply |
| 60+ | Not sure | Any | Official review needed |
| 60+ | Yes | Yes | Official review needed; not an automatic rejection |

The state does not change the national criteria. Telangana records receive additional Aasara and MeeSeva links; others get national guidance and local-office referral. The pilot still recognizes only selected Telangana districts and uses Other for unrecognized locations after clarification. Do not describe this as a state-by-state scheme database.

## Changes and validation

The BPL question replaces the fictional income screening field, reducing collection of unnecessary financial information. Five questions remain. BPL answers are confirmed before storage, with corrections transactional. Unknown is a distinct valid value, not a negative answer. Session storage schema changed to v2; legacy v1 data is discarded rather than guessing BPL eligibility. The 19 conversation packs now have draft localized BPL prompts and result messages. Source labels and some interface labels are English; four target languages remain catalog-only. All beta translations need native-speaker review.

57 automated Node tests and a Chromium smoke test with simulated speech passed. The smoke test verified the source panel, complete flow, downloaded file, and responsive screen widths. Live voice, noisy conditions, accent coverage, cloud requests, and actual Docker startup remain unverified here. A deployment should use current reviewed rules, professional translation review, privacy safeguards, and official integration agreements before serving real applications.

Historical documents describing fictional thresholds or income collection refer to older builds and are superseded by this file.
