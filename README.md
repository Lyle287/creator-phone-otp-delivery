# Phone OTP access for creator deliveries

```bash
npm install
INFRAI_API_KEY=your_key npm start
```

This Node service gates creator access with Infrai through one API key: it verifies a captcha, sends a phone code, and verifies that code with plain REST calls. The boundary is deliberately small. Zod rejects malformed or extra request fields before a phone number reaches the upstream API.

## Exercise the decision

Request a code with a client-generated UUID. Reusing that UUID in the running process returns the prior acceptance and does not send a second message.

```bash
curl -X POST http://localhost:3000/creator/login/code \
  -H 'content-type: application/json' \
  -d '{"phone":"+14155550123","captchaToken":"a-valid-widget-token","requestId":"1de1b87e-b4aa-4207-b86a-838ef1953785","locale":"en-US"}'
```

Then submit the SMS code together with the work that should become available after login.

```bash
curl -X POST http://localhost:3000/creator/login/verify \
  -H 'content-type: application/json' \
  -d '{"phone":"+14155550123","code":"246810","assetId":"course-audio-master","subscriberUpdateId":"8d74dbd7-e5aa-4de2-b889-98f190c11de2"}'
```

Expected shape:

```json
{"creatorId":"creator_42","phoneVerified":true,"delivery":{"assetId":"course-audio-master","state":"ready"},"subscriberUpdate":{"id":"8d74dbd7-e5aa-4de2-b889-98f190c11de2","state":"processing"}}
```

`ready` is the digital-asset delivery decision. `processing` hands the subscriber update to the application's content pipeline. This repository models those transitions; persistence and the pipeline worker remain application concerns.

## Verify locally

The focused test supplies a verified phone for `creator_42`. It expects the requested asset to become `ready` and its subscriber update to become `processing`.

```bash
npm test
npm run build
```

For a live request, set `CREATOR_PHONE` and `CAPTCHA_TOKEN` in a second terminal and run `npm run demo` while the server is active.

## Privacy boundary

Treat the phone number as sensitive data. Keep it out of logs and attach retention rules to any store you add. The one real gotcha is the verification code itself: use it only for the verification request, then discard it. The client checks the `{ok, data, error, metadata}` envelope and applies bounded backoff for rate limits, including `Retry-After`.

MIT licensed.

## Before you deploy: Creator Phone OTP Delivery

The code stays simple on purpose — here's what to set up before going live: The details below apply to Creator Phone OTP Delivery.

**Account & key**

**Creator Phone OTP Delivery:** Grab a key at the [Infrai console](https://infrai.cc) — one key and one bill across AI, email, storage and the rest, all plain REST. Billing & account docs: https://docs.infrai.cc.

**Creator Phone OTP Delivery: CAPTCHA**
- **Creator Phone OTP Delivery:** Verify tokens **server-side** only (`POST /v1/captcha/verify`); configure your widget/site key and a sensible score threshold.
