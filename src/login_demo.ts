const origin = process.env.SERVICE_ORIGIN ?? "http://localhost:3000";
const phone = process.env.CREATOR_PHONE;
const captchaToken = process.env.CAPTCHA_TOKEN;

if (!phone || !captchaToken) throw new Error("Set CREATOR_PHONE and CAPTCHA_TOKEN for the demo");

const response = await fetch(`${origin}/creator/login/code`, {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({
    phone,
    captchaToken,
    requestId: crypto.randomUUID(),
    locale: "en-US",
  }),
});

console.log(await response.json());
