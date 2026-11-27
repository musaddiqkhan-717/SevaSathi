# Step 4: Voice engine and language coverage

## Keyless default
Chrome/Edge, localhost or HTTPS, microphone permission, internet when required by browser recognition. Choose a language, tap microphone and speak after Listening. Browser API availability does not mean the selected language is supported. If the matching OS voice is missing, use transcript and fallback controls; do not claim that language is fully voice verified.

## Optional BHASHINI
Official ASR/TTS quickstarts: https://bhashini-developer-portal.bhashini.co.in/docs/developer-guide/asr/quickstart and https://bhashini-developer-portal.bhashini.co.in/docs/developer-guide/tts/quickstart. Obtain approved inference credentials and exact language-specific model service IDs through the portal/config API. No service IDs are invented or bundled. Set environment variables on the server or copy `.env.example` to `.env` for Docker Compose (never commit real keys):

```
BHASHINI_INFERENCE_KEY=<raw inference key>
BHASHINI_SERVICES_JSON={"te":{"asr":"<actual ASR service ID>","tts":"<actual TTS service ID>"}}
```

For direct Node startup, export variables in your shell or use Node's `--env-file` option with an actual `.env` file. For Compose, restart after changing variables. Open app and opt in to cloud voice using the checkbox. Tap the microphone, speak, tap again to finish or wait 12 seconds. Recorder requests echo cancellation, noise suppression and gain control; it converts audio to mono 16 kHz PCM WAV. Server proxies to the fixed official inference endpoint; keys are never sent to browser. Cloud failure disables cloud mode, allowing retry using browser speech; TTS falls back automatically where available. Cloud provider support is configured per language, not inferred from language count. Audio and text are sent to external provider only in opted-in cloud mode (browser mode may independently use browser cloud services). Do not use real sensitive personal details in the demo.

Cloud credentials are optional, and the gateway was tested with mocks only. No live API, model ID, recognition quality, latency or provider price has been verified. The demo gateway has payload limits, a global 40 requests/minute guard and timeout, but no authentication or per-user quota; do not enable paid cloud mode on an anonymous public deployment without authentication, cost controls and appropriate privacy review. The ScriptProcessor API is deprecated but usable in compatible browsers; replace with AudioWorklet for production. Cloud ASR is batch, not streaming; no automatic audio language detection is implemented.

## Coverage
- Existing three packs: English, Telugu, Hindi. Full core/UI translations in code; real speech still unverified.
- Beta: Tamil, Kannada, Malayalam, Marathi, Bengali, Gujarati, Punjabi, Odia, Assamese, Urdu, Nepali. Localized core dialogue, confirmations, basic voice controls, safety disclaimer. Some labels and correction commands remain English. Local recognition fixtures cover pension, Telangana, Warangal, selected number words, digits and yes/no; this is not general natural-language understanding. Native-speaker review required.
- Planned: Bodo, Dogri, Kashmiri, Konkani, Maithili, Manipuri, Sanskrit, Santali, Sindhi. Catalog only.
- The `examples` map in `public/locales/input.mjs` contains exact transcript examples for the 11 beta languages. All work through the same state machine. Unrecognized variants require clarification; no accent or code-mixing accuracy claims.

## Manual verification
For every candidate demo language: select it, read/listen to prompt, request pension, speak five answers, reject one misheard answer, confirm all fields, review and download. Repeat in quiet and noisy conditions. Test microphone denial, unsupported browser, no network and incorrect cloud credentials. Note device/browser, ASR/TTS provider/model, failures and latency. Docker must be tested on a machine with Docker installed.
