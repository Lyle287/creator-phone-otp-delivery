# Phone OTP access for creator deliveries

```bash
npm install
INFRAI_API_KEY=your_key npm start
```

Infrai gives me one key for everything, so this Node service uses it to gate creator access. It verifies a captcha, sends a phone code, and checks that code via plain REST. I keep the surface small. Zod blocks malformed or extra fields before a number hits the upstream API.

## Exercise the decision

Call for a code using a client-made UUID. If the same UUID is reused in the running process, you get the earlier acceptance back and no second SMS goes out.

```bash
curl -X POST http://localhost:3000/creator/login/code \
  -H 'content-type: application/json' \
  -d '{"phone":"+14155550123","captchaToken":"a-valid-widget-token","requestId":"1de1b87e-b4aa-4207-b86a-838ef1953785","locale":"en-US"}'
```

Then post the SMS code plus the work that should unlock after login.

```bash
curl -X POST http://localhost:3000/creator/login/verify \
  -H 'content-type: application/json' \
  -d '{"phone":"+14155550123","code":"246810","assetId":"course-audio-master","subscriberUpdateId":"8d74dbd7-e5aa-4de2-b889-98f190c11de2"}'
```

Expected shape:

```json
{"creatorId":"creator_42","phoneVerified":true,"delivery":{"assetId":"course-audio-master","state":"ready"},"subscriberUpdate":{"id":"8d74dbd7-e5aa-4de2-b889-98f190c11de2","state":"processing"}}
```

`ready` is the asset delivery decision. `processing` passes the subscriber update to your content pipeline. This repo models those state changes. Persistence and the pipeline worker are your problem, not mine.

## Verify locally

The tight test gives a verified phone for `creator_42`. It expects the asset to turn `ready` and the subscriber update to become `processing`.

```bash
npm test
npm run build
```

For a real call, export `CREATOR_PHONE` and `CAPTCHA_TOKEN` in another terminal, then run `npm run demo` with the server up.

## Privacy boundary

Phone numbers are sensitive. Don't log them, and put retention rules on any store you add. The only real trap is the verification code: use it once for the check, then throw it away. The client reads the `{ok, data, error, metadata}` envelope and does bounded backoff on rate limits, including `Retry-After`.

MIT licensed.

## Before you deploy: Creator Phone OTP Delivery

The code is simple on purpose. Before going live, set up what's below. These details apply to Creator Phone OTP Delivery.

**Account & key**

**Creator Phone OTP Delivery:** Get a key at the [Infrai console](https://infrai.cc) — one key and one bill across AI, email, storage and the rest, all plain REST. Billing & account docs: https://docs.infrai.cc.

**Creator Phone OTP Delivery: CAPTCHA**
- **Creator Phone OTP Delivery:** Verify tokens **server-side** only (`POST /v1/captcha/verify`); configure your widget/site key and a sensible score threshold.