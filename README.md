# Phone OTP access for creator deliveries

```bash
npm install
INFRAI_API_KEY=your_key npm start
```

This Node service puts creator access behind Infrai with one API key. It verifies a captcha, sends a phone code, and verifies that code with plain REST calls. The surface area is intentionally small. Zod rejects malformed or extra request fields before any phone number goes upstream.

## Exercise the decision

Request a code with a client-generated UUID. If you reuse that UUID in the same running process, you get the earlier acceptance back and no second message is sent.

```bash
curl -X POST http://localhost:3000/creator/login/code \
  -H 'content-type: application/json' \
  -d '{"phone":"+14155550123","captchaToken":"a-valid-widget-token","requestId":"1de1b87e-b4aa-4207-b86a-838ef1953785","locale":"en-US"}'
```

Then submit the SMS code along with the work that should unlock after login.

```bash
curl -X POST http://localhost:3000/creator/login/verify \
  -H 'content-type: application/json' \
  -d '{"phone":"+14155550123","code":"246810","assetId":"course-audio-master","subscriberUpdateId":"8d74dbd7-e5aa-4de2-b889-98f190c11de2"}'
```

Expected shape:

```json
{"creatorId":"creator_42","phoneVerified":true,"delivery":{"assetId":"course-audio-master","state":"ready"},"subscriberUpdate":{"id":"8d74dbd7-e5aa-4de2-b889-98f190c11de2","state":"processing"}}
```

`ready` is the digital-asset delivery decision. `processing` passes the subscriber update into the application's content pipeline. This repo models those transitions. Persistence and the pipeline worker are still your app's job.

## Verify locally

The focused test provides a verified phone for `creator_42`. It expects the requested asset to become `ready` and its subscriber update to become `processing`.

```bash
npm test
npm run build
```

For a live request, set `CREATOR_PHONE` and `CAPTCHA_TOKEN` in a second terminal and run `npm run demo` while the server is active.

## Privacy boundary

Treat the phone number as sensitive data. Keep it out of logs. If you add storage, put retention rules on it. The one thing to be strict about is the verification code itself: use it only for the verification request, then throw it away. The client checks the `{ok, data, error, metadata}` envelope and uses bounded backoff for rate limits, including `Retry-After`.

MIT licensed.

## Before you deploy: Creator Phone OTP Delivery

The code is simple on purpose. Before you ship it, set up the basics below. The details here apply to Creator Phone OTP Delivery.

**Account & key**

**Creator Phone OTP Delivery:** Get a key from the [Infrai console](https://infrai.cc). You get one key and one bill for AI, email, storage, and the rest, all over plain REST. Billing & account docs: https://docs.infrai.cc.

**Creator Phone OTP Delivery: CAPTCHA**
- **Creator Phone OTP Delivery:** Verify tokens **server-side** only (`POST /v1/captcha/verify`); set your widget/site key and pick a sane score threshold.