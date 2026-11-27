# Step 7 — Stability and release checks (v1.6.0)

## Evidence from this environment

- `npm test`: 65 passing Node tests (57 inherited, 8 new regression tests). Includes 19 localized transcript journeys, unknown BPL, correction transactions, conflicting confirmation alternatives, protected input, validated storage, audio format checks and keyless HTTP tests.
- Chromium UI smoke: all application turns supplied via a simulated SpeechRecognition implementation, not audio. Verified low-confidence rejection, conflicting yes/no, private-number hiding, age correction, source links, summary download, cancel reset, RTL and no horizontal overflow at 320/390/768/1280 px. No uncaught JavaScript errors. The harness embeds source modules because direct browser HTTP navigation was restricted in earlier stages; it does not exercise live microphone, acoustic quality or actual HTTP CSP in the browser.
- HTTP endpoint tests exercise actual Node server and security headers. Docker is not installed in the authoring environment. Live BHASHINI calls were not made.

## Run

```
npm test
npm start
```

Optional development-only browser harness: install Python Playwright and Chromium, then run `CHROMIUM_PATH=/path/to/chromium python tools/ui_smoke.py`. This is not required to start the app. The screenshots are produced in `ui-previews/` by default.

## Changes and limits

- Confirmation and review reject conflicting plausible yes/no alternatives. Low-confidence recognition is treated as uncertain, not saved.
- Regional intent matching is bounded to known requests or phrases in the welcome prompt. Unsupported wording can require repetition. Not a general conversational LLM.
- Final transcripts resembling long identifiers or explicitly named numeric credentials are rejected, and interim transcripts are no longer displayed. This is a limited safeguard, not comprehensive personal-data detection. Speech providers may already have processed audio; never speak real Aadhaar, banking details or OTPs.
- Validated local drafts retain only structured fields and pending confirmation. Browser storage is not encrypted. The Erase saved draft button and Start over remove application records; separately downloaded files remain on the device. Shared-device users should erase their draft when finished.
- Speech recognition startup has a timeout; speech failures return to the ready state. Missing matching synthesis voice is reported rather than silently using a different language. Some browsers enumerate voices asynchronously; try Repeat after voices load.
- Cloud recording rejects near-silent samples, validates 16 kHz mono PCM WAV and releases capture resources. Quiet-signal detection is not acoustic speech/noise separation. Browser noise suppression is requested only where cloud capture is enabled.
- Server adds content-security policy, payload and concurrency checks, request timeouts and format validation. Cloud endpoint retains the 40 requests/minute global demo cap. It is not authenticated; do not expose configured paid cloud credentials on a public deployment until authentication, per-user limits and cost controls exist. Default keyless browser mode is unchanged.
- Language catalog: 23 target languages; 19 enabled conversation packs; 4 disabled (Bodo, Kashmiri, Manipuri and Santali). No native-speaker validation or real speech evidence for those four, so they remain disabled. All 16 beta packs still require native-speaker review; some labels use English. This is not 19 verified voice languages.
- Official pension snapshot is unchanged from Step 6; it is not a real-time eligibility database. Location coverage is limited. No actual application submission.

## Manual acceptance gates (not yet passed)

Record browser/device, selected language, provider, date, result and observed errors. Use synthetic details only. For each language that will be advertised as working, recruit a fluent speaker and complete the whole flow using speech alone.

| ID | Check | Pass criterion |
|---|---|---|
| M01 | Fresh extraction on another computer | `docker compose up --build` with no .env starts, port 3000 shows main screen and /health returns 200 |
| M02 | Real voice in English | User speaks pension request, confirms all five fields, hears each prompt, saves and downloads summary without typing |
| M03 | Real voice in Telugu | Repeat M02, verify Telangana accent and understandable pronunciation |
| M04 | Real voice in Hindi | Repeat M02, verify regional pronunciation |
| M05 | Each beta language separately | Native speaker understands prompts and completes voice journey; record failures instead of claiming support |
| M06 | Code-switching | Telugu-English and Hindi-English requests and age; incorrect interpretations do not save before confirmation |
| M07 | Noise | Moderate background conversation; uncertain input requests repetition; no wrong confirmed value |
| M08 | Microphone permission denied | App stays usable, clearly offers fallback; regrant permits retry |
| M09 | Silence and interruptions | App exits listening, stops speech and permits retry without losing confirmed answers |
| M10 | No network / voice-provider outage | Clear limitation, task remains usable through fallback; no assertion that offline speech works |
| M11 | Refresh and erase | Confirm a few fields, refresh, verify draft; erase and refresh, verify no draft |
| M12 | Physical Android and desktop | Large text, keyboard navigation, readable prompts, no clipping, usable microphone |
| M13 | Final output | Summary shows reference, correct confirmed fields, source links and not-submitted disclaimer |
| M14 | Optional cloud (private test only) | Real configured BHASHINI ASR/TTS; failure falls back; no secrets appear in browser |

Suggested pilot quality goals (unmeasured): 90% of core-language participants finish by voice; zero silently saved wrong critical values; median completion under 5 minutes. Do not label these achieved until measured.
