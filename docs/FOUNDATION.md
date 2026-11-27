# Step 2 — Project foundation

## Scope
Refactor the existing demo without redesigning the UI or building new language packs. Preserve the single pension application flow. This is not the final submission.

## Boundaries
- Locales: the registry owns the target language catalog, display names and requested locale tags. Only completed packs are offered by the UI. `packReady` indicates translated strings, not speech or parser accuracy.
- Voice: the browser adapter owns recognition/utterance construction and capability checks. The controller currently manages speech events and retries. A provider-neutral asynchronous interface and BHASHINI server-side integration are future steps, not implemented here.
- Core: conversation transitions and numeric parsing are independent of the DOM. New locale-specific vocabularies and validation should be added in subsequent work.
- Services: fictional pension criteria live outside the conversation state machine. No official eligibility claims or government submissions.
- Sessions: browser-local, validated when restored; synthetic data only. Reset clears the recorded values.
- Server: static application, health endpoint, no secret keys or dependencies. Do not put future provider credentials in public files.

## Language expansion
23 catalog entries (22 scheduled Indian languages and English). Existing packs: English, Telugu, Hindi. The remaining 20 entries are disabled. Tags are requests to a provider and do not establish actual ASR/TTS availability. Numeric scripts are supported independently of vocabulary. Future additions should include prompt translations, numbers, yes/no, intent, correction commands, locale-specific rendering, and end-to-end device testing. The registry can accept more languages later without a UI rewrite. BHASHINI availability must be checked per ASR and TTS model. For RTL languages, full UI direction and layout support remain to be implemented.

## Acceptance checks
Run `npm test` and `npm start` from this directory. Open `http://localhost:3000` and `http://localhost:3000/health`. For Docker, run `docker compose up --build`; check `docker compose ps` and open the same URL. Actual microphone, synthesis, browser UI, and Docker container tests require a compatible local device.

## Next stage
Step 3: accessible interface redesign, scalable language picker, RTL-ready layout, clear provider status, privacy notices, and mobile layout. Do not claim additional languages are usable until translated, parsed and voice-tested.
