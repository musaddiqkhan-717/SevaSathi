# SevaSathi — Round 2 | v1.6.2
Voice-first, source-backed national old-age pension screening and preparation summaries, with Telangana as the pilot for state-specific guidance. Public infrastructure and civic services.

## Release status

- 19 selectable conversation packs (3 core and 16 beta); target: 23 languages including English.
- User reported Docker startup on v1.6.1 and audible output in 16 languages on the test device: 11 natural, 5 robotic, 3 unavailable. These are subjective playback checks, not speech recognition accuracy measurements. The precise browser/build used for all playback checks was not independently recorded.
- Prefer Microsoft Edge for the demo. Browser voices vary by device. Optional Azure/BHASHINI integrations remain disabled without credentials; local eSpeak is a robotic fallback.
- Complete live voice-only journey, native-speaker review, and clean Docker build of this release remain outstanding. CI is configured but has not yet run on GitHub.
- This is a preparation assistant, not an official government portal or submission service.

## Evaluator quick start

Clone the public repository, run `docker compose up --build`, and open `http://localhost:3000`. No `.env` or API keys are necessary. GitHub Actions runs Node tests and a keyless Docker smoke check. See [release checklist](docs/RELEASE.md).

## Start (Docker)
Install Docker Desktop, open a terminal inside this directory, and run:

```sh
docker compose up --build
```
Open **http://localhost:3000** in Google Chrome or Microsoft Edge. No API key, `.env`, npm installation, or external database is required. Stop with `docker compose down`. The Docker image needs internet on first build to obtain the Node base image.

## Start without Docker
Install Node.js 20 or newer. Run `npm start`, then open http://localhost:3000. Run `npm test` for the automated conversation tests.

## Voice flow
Choose English, Telugu or Hindi, or one of 16 beta conversation packs (the language button also reads the initial prompt if audio is supported). Tap the microphone for each reply. Speak after the Listening state appears. Repeat or Speak slowly reads the current prompt. Stop cancels speech or listening. Try the following synthetic example:
1. "Naaku old-age pension kavali" (or "I want an old-age pension").
2. "65" then "yes" (confirm each value).
3. "Telangana" then "yes".
4. "Warangal" then "yes".
5. "yes" then "yes" (self-reported official BPL listing, then confirm). Say "not sure" if you do not know.
6. "no" then "yes" (no existing pension; confirm that value).
7. Say "change my age to 66" to correct it, then confirm the proposed value (or reject it to retain the old one), or say "yes" to save the demo application.
8. Say "download" or press Download summary. The file is a plain-text preparation summary with source links, not a government application or receipt.

## Voice dependencies and limitations
- Browser Web Speech API (SpeechRecognition / webkitSpeechRecognition and speechSynthesis). No API keys required for startup or browser mode; optional BHASHINI cloud mode requires credentials. No LLM. Intent and data extraction use bounded, deterministic multilingual rules.
- Recognition may need internet, supported browser, OS voices, microphone permissions, and a secure context (localhost or HTTPS). Speech is processed by browser/platform services and is not guaranteed to work offline. Telugu/Hindi voice availability and mixed-language recognition depend on the browser and OS. Language support is a prototype, not a claim of tested recognition accuracy.
- The parser handles selected regional number words, English numbers, script digits, several Telangana district names and mixed-language transcripts. Other variants may require repetition. It does not implement custom acoustic noise cancellation; the browser handles audio capture and the app uses confidence, timeout and confirmation checks. Optional cloud recording requests browser noise suppression, echo cancellation and automatic gain control. After repeated failure, it provides selectable or typed answers.
- The app is keyless, but a live speech outage means voice is unavailable; the text fallback preserves the task. Do not present fallback typing as a voice demo.
- Current screening uses two source-backed IGNOAPS criteria: age 60 or above and self-reported official BPL listing. An existing pension or unknown BPL status requires review. No definitive eligibility decision is made, and no Aasara cutoff is applied. No real application is sent. Only synthetic values should be used; no Aadhaar, OTPs or account details. Progress is stored locally in the browser; Start over or Erase saved draft clears it. Downloaded files remain on the device. A reference is not a government application number.

## Step 7 verification
65 automated tests passed and the Chromium smoke harness completed all turns using mocked speech. See [testing evidence and manual acceptance gates](docs/TESTING.md). This is not live speech verification. Docker, real voice, native-speaker review and live cloud integration are pending. Four languages remain disabled until reliable packs can be reviewed.

## Tests and review before submission
Automated tests cover the core state machine, confirmations, corrections, multilingual transcript parsing, ambiguous input and coverage limits. The Node server was smoke-tested (HTTP 200). Docker and live microphone/browser integration need testing on your own device; the authoring environment lacked Docker and blocked browser navigation. Perform these steps on a fresh machine:
- Clone the public repo and run `docker compose up --build` without `.env`; open the app at port 3000.
- Grant microphone permission, test English and Telugu/Hindi, verify spoken prompts; try a code-switched sentence and a background-noise retry.
- Say a wrong age, reject it, give the right age, confirm. Complete the flow and download the file.
- Reload to verify saved progress. Reset before the demo and before sharing the device.
- Deny microphone permission and verify the fallback. Record only actual successful behavior.

## File structure
- `server.mjs`: zero-dependency HTTP server with `/health`.
- `public/core/flow.mjs`: state machine and transcript parsing.
- `public/core/numbers.mjs`: decimal digit normalization for Indian scripts.
- `public/core/session.mjs`: validated local session persistence.
- `public/locales/registry.mjs`: 23-language catalog; only completed packs enabled.
- `public/locales/packs.mjs`: existing English, Telugu and Hindi strings.
- `public/services/pension.mjs`: source-backed screening and official source links.
- `public/voice/browser.mjs`: browser speech adapter and capability detection.
- `public/app.mjs`: UI controller and conversation orchestration.
- `public/index.html`, `public/style.css`: existing responsive UI.
- `test/`: automated core and foundation tests.
- `docs/FOUNDATION.md`: architecture and next steps.

## Authorship
This is AI-assisted prototype source supplied as a development starting point. Review, understand, test and make your own substantive contributions during the hackathon. Verify the organizers' AI-assistance and original-code rules and disclose AI assistance where required. Do not claim you wrote code you did not write.

## Step 3: UI/UX (v1.2.0)

The updated interface includes native-script language cards, 20 clearly marked planned languages, persistent large text, accessible controls, localized labels, status animation, and a confirmed-details panel. At Step 3, English, Hindi and Telugu were the only enabled conversation packs. Step 4 supersedes that count. See [UI stage documentation](docs/UI.md) for test details, limitations, and manual checks. Step 3 ran 16 tests. Step 4 runs 32. The optional browser smoke test is `tools/ui_smoke.py` and uses simulated speech, not live microphone input.

## Step 4: Multilingual voice (v1.3.0)

14 selectable conversation packs: English, Telugu, Hindi, Tamil, Kannada, Malayalam, Marathi, Bengali, Gujarati, Punjabi, Odia, Assamese, Urdu and Nepali. The 11 new packs are beta drafts; core questions, confirmation, eligibility, completion, privacy and main voice controls are translated, while secondary interface labels and correction commands may be in English. Recognition supports a limited set of local transcript fixtures (including 65 and 60000), normalized digits and selected place names. The remaining nine languages are catalog-only. No live speech or native-speaker validation was performed.

Optional BHASHINI mode: see [voice setup and coverage](docs/VOICE.md). Default browser mode requires no credentials. `npm test` runs 32 automated tests; `tools/ui_smoke.py` uses simulated speech.

## Step 5: Conversation intelligence (v1.4.0)

19 selectable packs (3 core + 16 beta). Dogri, Konkani, Maithili, Sanskrit and Sindhi are new draft packs. Bodo, Kashmiri, Manipuri and Santali remain catalog-only. Improved number parsing, transactional corrections, bounded regional vocabulary and checks for conflicting recognition alternatives are implemented. All 50 Node tests pass, and the simulated-speech Chromium UI smoke test passes. See [conversation intelligence documentation](docs/INTELLIGENCE.md) for details and limitations. Live speech and Docker still need testing; beta translations require native-speaker review. Earlier stage counts above are historical.

## Step 6: Government service workflow (v1.5.0)

All 57 Node tests pass and the simulated Chromium UI test passes. The old income field is replaced with BPL status (yes/no/not sure). All 19 packs have draft localized BPL questions and screening outcomes. National criteria are separated from Telangana-specific information. Previous sessions are discarded rather than converting income to BPL status. See [government workflow and sources](docs/GOVERNMENT.md). Source links and some secondary interface labels are English. State/district recognition remains limited, with an Other fallback. Earlier stages are historical; their fictional thresholds and income-field examples no longer apply.

## Regional audio hotfix (v1.6.1)
If Hindi and English are the only audible languages, use the updated Docker build: it installs eSpeak NG and falls back to local audio when the browser has no matching voice. See [VOICE_FIX.md](docs/VOICE_FIX.md). For native Node.js startup, install eSpeak NG separately. Check `/api/voice/local-capabilities` for the installed languages. Local synthesis does not replace browser speech recognition.

## v1.6.2 voice quality upgrade

Natural/neural browser voices are preferred when the device exposes them. Try Microsoft Edge at localhost before purchasing any service. eSpeak remains the offline fallback and can sound robotic. The optional official Azure Speech REST adapter is disabled without credentials. It does not add a mandatory dependency. For private testing, create an Azure Speech resource and copy `.env.example` to `.env`, set `AZURE_SPEECH_KEY` and `AZURE_SPEECH_REGION` to the resource values, then `docker compose up --build`. Check `/api/voice/neural-capabilities`, then enable the Azure neural voice checkbox under Voice availability. Response text is sent to Microsoft only when this option is enabled. Keep keys private and do not use real personal data. Provider costs/quotas and network availability vary; keep cloud disabled on public deployments without authentication and billing controls. The existing BHASHINI adapter remains available separately. Neural calls have mocked tests only; no live keys or Docker runtime were available during this update. Natural speech is not guaranteed by keyless startup alone. Local capability URLs now tolerate query parameters.

Official references: https://learn.microsoft.com/en-us/azure/ai-services/speech-service/rest-text-to-speech and https://learn.microsoft.com/en-us/azure/ai-services/speech-service/language-support?tabs=text-to-speech
