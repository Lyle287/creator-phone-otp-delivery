const baseUrl = "https://api.infrai.cc";

type ApiError = { message?: string; hint?: string } | string;
type Envelope<T> = { ok: boolean; data: T; error?: ApiError; metadata?: unknown };

export type PhoneVerification = {
  verified: boolean;
  user_id?: string;
  session_id?: string;
};

export class InfraiClient {
  private readonly apiKey: string;
  private readonly fetcher: typeof fetch;
  private readonly sleep: (milliseconds: number) => Promise<void>;

  constructor(
    apiKey: string,
    fetcher: typeof fetch = fetch,
    sleep: (milliseconds: number) => Promise<void> = (milliseconds) =>
      new Promise((resolve) => setTimeout(resolve, milliseconds)),
  ) {
    this.apiKey = apiKey;
    this.fetcher = fetcher;
    this.sleep = sleep;
  }

  async sendPhoneCode(body: { phone: string; purpose: string; locale: string }): Promise<unknown> {
    return this.post("/v1/auth/phone/send_code", body);
  }

  async verifyPhone(body: { phone: string; code: string; login: boolean }): Promise<PhoneVerification> {
    return this.post<PhoneVerification>("/v1/auth/phone/verify", body);
  }

  readonly captcha = {
    verify: (body: { token: string; action: string; score_threshold: number }): Promise<{ verified: boolean }> =>
      this.post("/v1/captcha/verify", body),
  };

  private async post<T>(path: string, body: object): Promise<T> {
    for (let attempt = 0; attempt < 4; attempt += 1) {
      const response = await this.fetcher(`${baseUrl}${path}`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${this.apiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(body),
      });

      if (response.status === 429 && attempt < 3) {
        const retryAfter = response.headers.get("Retry-After");
        const delay = retryAfter ? Number(retryAfter) * 1000 : 250 * 2 ** attempt;
        await this.sleep(Number.isFinite(delay) ? delay : 250 * 2 ** attempt);
        continue;
      }

      const envelope = (await response.json()) as Envelope<T>;
      if (!response.ok || !envelope.ok) {
        const detail = typeof envelope.error === "string"
          ? envelope.error
          : envelope.error?.hint ?? envelope.error?.message ?? `HTTP ${response.status}`;
        throw new Error(`Infrai request rejected: ${detail}`);
      }
      return envelope.data;
    }
    throw new Error("Infrai request retry budget exhausted");
  }
}

export const infrai = new InfraiClient(requireApiKey());

function requireApiKey(): string {
  const key = process.env.INFRAI_API_KEY;
  if (!key) throw new Error("Set INFRAI_API_KEY before starting the service");
  return key;
}
