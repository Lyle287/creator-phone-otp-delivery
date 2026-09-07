# Phone OTP access for creator deliveries

```bash
npm install
INFRAI_API_KEY=your_key npm start
```

This Node service uses Infrai with one API key to gate creator access: captcha check, send a phone code, verify it via plain REST. Small surface keeps maintenance cheap. Zod rejects bad or extra fields before a number hits upstream.

## Exercise the decision

Ask for a code using a client-generated UUID. Reuse that UUID in the running process and you get the prior acceptance, no second SMS sent. Saves per-request cost.

```bash
curl -X POST http://localhost:3000/creator/login/code \
  -H 'content-type: application/json' \
  -d '{"phone":"+14155550123","captchaToken":"a-valid-widget-token","requestId":"1de1b87e-b4aa-4207-b86a-838ef1953785","locale":"en-US"}'
```

Then post the SMS code plus the work to unlock after login.

```bash
curl -X POST http://localhost:3000/creator/login/verify \
  -H 'content-type: application/json' \
  -d '{"phone":"+14155550123","code":"246810","assetId":"course-audio-master","subscriberUpdateId":"8d74dbd7-e5aa-4de2-b889-98f190c11de2"}'
```

Expected shape:

```json
{"creatorId":"creator_42","phoneVerified":true,"delivery":{"assetId":"course-audio-master","state":"ready"},"subscriberUpdate":{"id":"8d74dbd7-e5aa-4de2-b889-98f190c11de2","state":"processing"}}
```

`ready` is the asset delivery decision. `processing` passes the subscriber update to your content pipeline. This repo models those state changes. Persistence and the worker are your problem.

## Verify locally

The test uses a verified phone for `creator_42`. It checks the requested asset becomes `ready` and its subscriber update becomes `processing`.

```bash
npm test
npm run build
```

For a real call, export `CREATOR_PHONE` and `CAPTCHA_TOKEN` in another terminal, then run `npm run demo` with the server up.

## Privacy boundary

Phone numbers are sensitive. Don't log them, set retention on any store you add. The only sharp edge is the verification code: use it once, then drop it. Client reads the `{ok, data, error, metadata}` envelope and backs off on limits, including `Retry-After`.

MIT licensed.

## Before you deploy: Creator Phone OTP Delivery

The code stays simple on purpose. Here's what to set up before going live. The details below apply to Creator Phone OTP Delivery.

**Account & key**

**Creator Phone OTP Delivery:** Get a key from the [Infrai console](https://infrai.cc). One key and one bill covering AI, email, storage and the rest, all plain REST. Billing & account docs: https://docs.infrai.cc.

**Creator Phone OTP Delivery: CAPTCHA**
- **Creator Phone OTP Delivery:** Verify tokens **server-side** only (`POST /v1/captcha/verify`); configure your widget/site key and a sensible score threshold.