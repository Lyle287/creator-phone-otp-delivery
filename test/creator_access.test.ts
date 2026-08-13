import assert from "node:assert/strict";
import test from "node:test";
import { CreatorAccessService } from "../src/creator_access.js";
import type { InfraiClient } from "../src/infrai.js";

test("verified creator receives concrete delivery and processing states", async () => {
  const fakeClient = {
    verifyPhone: async () => ({ verified: true, user_id: "creator_42", session_id: "session_42" }),
  } as unknown as InfraiClient;
  const service = new CreatorAccessService(fakeClient);

  const result = await service.verifyAndPrepare({
    phone: "+14155550123",
    code: "246810",
    assetId: "course-audio-master",
    subscriberUpdateId: "8d74dbd7-e5aa-4de2-b889-98f190c11de2",
  });

  assert.deepEqual(result, {
    creatorId: "creator_42",
    phoneVerified: true,
    delivery: { assetId: "course-audio-master", state: "ready" },
    subscriberUpdate: { id: "8d74dbd7-e5aa-4de2-b889-98f190c11de2", state: "processing" },
  });
});
