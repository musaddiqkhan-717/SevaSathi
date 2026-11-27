# Step 3 — UI/UX (v1.2.0)

The previous foundation is preserved. The interface is now a responsive, voice-first workspace with a native-script language selector, an expandable planned-language catalog, localized interface copy, a large microphone, live voice states, a recognized-text preview, confirmed-answer summary, and a persistent larger-text toggle. The waveform is a status animation, not a measured audio signal.

## Coverage

English, Telugu and Hindi have conversation and UI packs. Other 20 scheduled languages are visible as planned, noninteractive catalog items. RTL metadata is applied to native labels and active document direction. No new voice engine or additional conversation languages were added in this stage. Language-specific synthesis/recognition support depends on the browser and provider; the availability panel reports API presence, not proof of language or microphone availability.

## Checks

- `npm test`: 16 Node tests (14 regression + 2 new UI contract tests).
- `npm start`: keyless server verified by HTTP request on alternate port 3023. Default remains 3000.
- `tools/ui_smoke.py`: optional Playwright test, rendering local source modules in an isolated document because direct browser navigation was blocked in the development environment. Speech input/output and local storage are simulated in this test, not real device speech.
- Optional smoke test prerequisites: Python, `pip install playwright`, `python -m playwright install chromium`; then `python tools/ui_smoke.py`. Set `CHROMIUM_PATH` if using a system Chromium. Screenshots are written to `ui-previews/` by default.
- Smoke checks: language cards/catalog, RTL labels, larger text, language switching, mocked recognition, rejected age, confirmed details, completion, download, canceled reset, no horizontal scrolling at 320/390/768/1280 widths, no uncaught JS errors.

## Manual checks still required

Run in Chrome or Edge, test microphone permission, actual voice input/output in all three enabled languages, mobile device fonts, screen reader and zoom, and a fresh Docker Compose launch. The UI is designed for accessibility, not formally accessibility-certified. No real government submission occurs. Review regional translations with native speakers before public use.

Step 4 will expand speech-provider coverage and language packs. Keep the main pension flow intact.
