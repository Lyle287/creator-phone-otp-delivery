import { createServer } from "node:http";
import { ZodError } from "zod";
import { CreatorAccessService, SendCodeBody, VerifyCodeBody } from "./creator_access.js";
import { infrai } from "./infrai.js";

const access = new CreatorAccessService(infrai);
const port = Number(process.env.PORT ?? 3000);

createServer(async (request, response) => {
  try {
    if (request.method !== "POST") return reply(response, 405, { error: "POST required" });
    const body = await readJson(request);
    if (request.url === "/creator/login/code") {
      return reply(response, 202, await access.requestCode(SendCodeBody.parse(body)));
    }
    if (request.url === "/creator/login/verify") {
      return reply(response, 200, await access.verifyAndPrepare(VerifyCodeBody.parse(body)));
    }
    return reply(response, 404, { error: "Route not found" });
  } catch (error) {
    const message = error instanceof ZodError ? error.flatten() : { formErrors: [(error as Error).message] };
    return reply(response, error instanceof ZodError ? 400 : 502, { error: message });
  }
}).listen(port, () => console.log(`Creator access service listening on http://localhost:${port}`));

async function readJson(request: NodeJS.ReadableStream): Promise<unknown> {
  const chunks: Buffer[] = [];
  for await (const chunk of request) chunks.push(Buffer.from(chunk));
  return JSON.parse(Buffer.concat(chunks).toString("utf8"));
}

function reply(response: import("node:http").ServerResponse, status: number, body: unknown): void {
  response.writeHead(status, { "Content-Type": "application/json" });
  response.end(JSON.stringify(body));
}
