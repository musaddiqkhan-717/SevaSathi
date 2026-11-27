# Step 5 — Conversation intelligence (v1.4.0)

The fictional old-age pension rules are unchanged. This stage improves deterministic transcript interpretation, adds draft language packs, and preserves the optional BHASHINI/browser speech adapters. No external LLM or paid dependency is required.

## Changes
- 19 selectable conversation packs: English, Telugu, Hindi, Tamil, Kannada, Malayalam, Marathi, Bengali, Gujarati, Punjabi, Odia, Assamese, Urdu, Nepali, Dogri, Konkani, Maithili, Sanskrit and Sindhi. The last 16 are beta conversation packs with partial English interface text. Bodo, Kashmiri, Manipuri and Santali remain catalog-only. Native-speaker review is essential; this is not verified speech coverage.
- `core/intelligence.mjs`: localized correction dispatch, recognition-alternative comparison, and localized state/district readback for the two main demo locations.
- `core/flow.mjs`: bounded spoken-number grammar and Indian scales, explicit confirmation, transactional corrections that preserve previous confirmed values until replacements are accepted, and resuming at the next missing field.
- `locales/input.mjs`: selected regional number words, digit/scale phrases, language-specific confirmation and commands. Vocabulary is finite.
- `app.mjs`: checks conflicting ASR alternatives, preserves pending and confirmed values across manually selected languages, and reads localized place names where available.

## Try these scenarios
Use synthetic data. Start a pension flow; say `I am seventy-two years old`; confirm. For annual income try `Naa income sixty thousand per year` or `one lakh twenty thousand`. Say `change my age to 66` at review; reject and observe the old value retained, then repeat and confirm. Try `వయస్సు మార్చు 66` or `उम्र बदलें 66`. Switch to Tamil mid-flow and confirm with `ஆம்`. Try `65 or 55`, `65,55`, or `5000 per month`: the system asks again rather than guessing. If plausible browser recognition alternatives disagree it asks for repetition.

## Verification and limitations
- `npm test`: 50 automated tests, including 16 beta-language transcript journeys, keyless HTTP startup, corrections, number parsing, ambiguity, sessions, provider mocks and UI contracts.
- `CHROMIUM_PATH=/usr/bin/chromium python tools/ui_smoke.py`: Chromium rendering with mocked speech and data-URL module loading; 19 active/4 planned, RTL labels, large text, completion, download, reset cancellation, responsive widths 320/390/768/1280 px. Not a live microphone test.
- Docker runtime, live BHASHINI, acoustic recognition, native-speaker validation and physical-device testing remain pending. Browser recognition and speech voices depend on device, provider, language and connectivity. No automatic audio language detection, unlimited code-switching, or nationwide government rules are claimed.

## Next stage
Step 6 focuses on the service workflow: verified information sources, eligibility limitations, document guidance and safe demonstration application preparation. Do not add real government submission without official integration.
