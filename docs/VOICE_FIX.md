# v1.6.1 regional audio fix

A language pack is not a speech voice. Web Speech API may expose only English and Hindi on some computers. This release uses a matching browser voice first (or explicitly enabled BHASHINI), then server-side eSpeak NG when the browser has no matching voice or reports a speech error. No API key is needed for local synthesis. It does not add offline speech recognition; microphone input still depends on the selected browser/provider.

## Recommended setup: Docker

Stop the old server (Ctrl+C) so port 3000 is free. Extract the new archive, open a terminal in the folder containing docker-compose.yml, and run `docker compose up --build`. The Dockerfile installs eSpeak NG during the build. Initial build requires internet for Docker and Debian packages. Open http://localhost:3000 in Chrome/Edge and select Telugu, then click Repeat if playback does not start automatically.

The local engine reports the languages actually installed at http://localhost:3000/api/voice/local-capabilities. Languages outside this list may still work via browser or configured BHASHINI. The `/health` response remains unchanged.

## Native Node.js setup (optional)

Install eSpeak NG separately. On Windows use the installer from https://github.com/espeak-ng/espeak-ng/releases, then reopen the terminal. Run `espeak-ng --voices` to verify. If the executable is not on PATH, set `LOCAL_TTS_BIN` to its actual full path in the shell before starting Node. On Debian/Ubuntu: `sudo apt install espeak-ng`. On macOS: `brew install espeak-ng` (if available). Then run `npm start`. No .env file is required. If no engine is installed, the server still starts and browser voices remain available.

## Scope and verification

Local audio is synthetic and pronunciation needs fluent-speaker testing. Local eSpeak (legacy version in the development environment) generated WAV files for Bengali, Gujarati, Hindi, Kannada, Malayalam, Nepali, Punjabi, Tamil, Telugu and English. Actual Docker eSpeak NG coverage depends on the installed version. The new tests validate nonempty WAV audio and correct headers, not pronunciation. Real playback, microphone, and Docker validation are still required. There are 19 conversation packs, not 19 verified speech languages.

Local synthesis sends prompt text to this app's own server but no third party. It does not store audio files. The local endpoint accepts bounded text and detected language IDs, rejects cross-origin requests, limits concurrency and times out child processes. Browser and optional BHASHINI services have separate privacy implications.
