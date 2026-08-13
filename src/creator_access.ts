import { z } from "zod";
import type { InfraiClient } from "./infrai.js";

export const SendCodeBody = z.object({
  phone: z.string().regex(/^\+[1-9]\d{7,14}$/),
  captchaToken: z.string().min(16),
  requestId: z.string().uuid(),
  locale: z.string().regex(/^[a-z]{2}-[A-Z]{2}$/).default("en-US"),
}).strict();

export const VerifyCodeBody = z.object({
  phone: z.string().regex(/^\+[1-9]\d{7,14}$/),
  code: z.string().regex(/^\d{4,8}$/),
  assetId: z.string().min(3).max(80),
  subscriberUpdateId: z.string().uuid(),
}).strict();

export type CreatorAccess = {
  creatorId: string;
  phoneVerified: true;
  delivery: { assetId: string; state: "ready" };
  subscriberUpdate: { id: string; state: "processing" };
};

export class CreatorAccessService {
  private readonly acceptedRequests = new Map<string, { accepted: true }>();
  private readonly client: InfraiClient;

  constructor(client: InfraiClient) {
    this.client = client;
  }

  async requestCode(input: z.infer<typeof SendCodeBody>): Promise<{ accepted: true }> {
    const prior = this.acceptedRequests.get(input.requestId);
    if (prior) return prior;

    // Canonical thin-client call: infrai.captcha.verify
    const captcha = await this.client.captcha.verify({
      token: input.captchaToken,
      action: "creator_phone_login",
      score_threshold: 0.7,
    });
    if (!captcha.verified) throw new Error("Captcha verification was not accepted");

    await this.client.sendPhoneCode({
      phone: input.phone,
      purpose: "login",
      locale: input.locale,
    });
    const result = { accepted: true as const };
    this.acceptedRequests.set(input.requestId, result);
    return result;
  }

  async verifyAndPrepare(input: z.infer<typeof VerifyCodeBody>): Promise<CreatorAccess> {
    const verification = await this.client.verifyPhone({
      phone: input.phone,
      code: input.code,
      login: true,
    });
    if (!verification.verified || !verification.user_id) {
      throw new Error("Phone verification was not accepted");
    }
    return {
      creatorId: verification.user_id,
      phoneVerified: true,
      delivery: { assetId: input.assetId, state: "ready" },
      subscriberUpdate: { id: input.subscriberUpdateId, state: "processing" },
    };
  }
}
