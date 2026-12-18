# Voice-assisted applications

Open **New application**, choose a speech language, and select **Speak your request**. After speaking, check the editable transcript, select **Extract details**, review the proposed fields, and select **Fill application with these details**. Complete missing fields and submit normally; extraction never submits an application.

For reliable extraction without an AI key, use labels:

> Register a weighing scale. Business: Test Foods; serial number: ABC123; manufacturer: Essae; model: DS-252; capacity: 30 kg; scale interval: 5 g; address: 12 Market Road, Mumbai; district: Mumbai.

The local extractor recognizes field labels in English, Hindi, Marathi, Tamil, and Telugu, supported instrument categories and districts, and numeric measurements. It is not a general language model. Unrecognized details stay unchanged and must be entered manually. Review identifiers and measurements carefully after dictation.

Direct browser speech recognition requires browser support, microphone permission, and a secure context. A phone visiting an HTTP LAN IP may not be able to use the website microphone. On that connection, tap the transcript box and use the phone keyboard's dictation microphone, or type the transcript. Direct website microphone access requires an HTTPS deployment trusted by the phone. Desktop localhost is treated as a secure context. The app does not bypass browser security settings.

An optional server-side `OPENAI_API_KEY` enables AI extraction for less structured requests. `OPENAI_VOICE_MODEL` can override the existing default model. Store credentials only in server-side Worker configuration; never in client variables or source files. Without a key, or after a provider timeout, error, refusal, or malformed response, the endpoint uses local extraction and identifies that mode accurately. A real provider call has not been verified without credentials.

Browser/keyboard speech providers may process audio. Metra receives the transcript; when AI is configured, it sends the transcript to that provider with Responses storage disabled. The transcript is not saved as a database record by the extraction endpoint.

Checks:

- `node --loader ./tests/loader.mjs tests/voice.mjs`
- `node tests/voice-browser.mjs` (requires Google Chrome; simulates speech callbacks without recording audio)
- `npx tsc --noEmit`
- `npm run build`
