import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createTestDb, createUser } from "@/test/db";
import {
  createSimulationSession,
  endSimulation,
  findSimulation,
  syncRealtimeTurns,
} from "./data";

describe("syncRealtimeTurns", () => {
  let db: Awaited<ReturnType<typeof createTestDb>>["db"];
  let close: Awaited<ReturnType<typeof createTestDb>>["close"];
  let userId: string;
  let otherUserId: string;

  beforeAll(async () => {
    const setup = await createTestDb();
    db = setup.db;
    close = setup.close;
    userId = await createUser(db, "realtime-candidate");
    otherUserId = await createUser(db, "other-user");
  }, 15_000);

  afterAll(async () => {
    await close();
  });

  it("appends live turns idempotently and enforces ownership and session status", async () => {
    const created = await createSimulationSession(db, userId, {
      applicationId: null,
      interviewType: "behavioral",
      level: "mid",
      tone: "friendly",
      language: "id",
      maxTurns: 6,
    });

    expect(created).not.toBeNull();
    const sessionId = created!.sessionId;

    const first = await syncRealtimeTurns(
      db,
      userId,
      sessionId,
      {
        provider: "google",
        modelId: "gemini-3.1-flash-live-preview",
        turns: [
          {
            position: 0,
            role: "interviewer",
            content: "Halo, boleh ceritakan pengalaman terakhirmu?",
          },
          {
            position: 1,
            role: "candidate",
            content: "Saya mengerjakan layanan pembayaran.",
            scratchpad: "idempotency key",
          },
        ],
      },
      Date.now(),
    );

    expect(first.status).toBe("saved");
    if (first.status === "saved") {
      expect(first.inserted).toHaveLength(2);
      expect(first.totalTurns).toBe(2);
    }

    // Re-sending the same positions is a safe no-op.
    const retry = await syncRealtimeTurns(
      db,
      userId,
      sessionId,
      {
        provider: "google",
        modelId: "gemini-3.1-flash-live-preview",
        turns: [
          {
            position: 0,
            role: "interviewer",
            content: "Halo, boleh ceritakan pengalaman terakhirmu?",
          },
          {
            position: 1,
            role: "candidate",
            content: "Saya mengerjakan layanan pembayaran.",
          },
        ],
      },
      Date.now(),
    );

    expect(retry.status).toBe("saved");
    if (retry.status === "saved") {
      expect(retry.inserted).toHaveLength(0);
      expect(retry.totalTurns).toBe(2);
    }

    // Other user cannot access or sync into this session.
    const foreign = await syncRealtimeTurns(
      db,
      otherUserId,
      sessionId,
      {
        turns: [{ position: 2, role: "interviewer", content: "Lanjut?" }],
      },
      Date.now(),
    );
    expect(foreign.status).toBe("not_found");

    // Closing the session rejects further syncs.
    await endSimulation(db, userId, sessionId);
    const afterClose = await syncRealtimeTurns(
      db,
      userId,
      sessionId,
      {
        turns: [{ position: 2, role: "interviewer", content: "Lanjut?" }],
      },
      Date.now(),
    );
    expect(afterClose.status).toBe("closed");

    const loaded = await findSimulation(db, userId, sessionId);
    expect(loaded?.turns).toHaveLength(2);
    expect(loaded?.turns[1].scratchpad).toBe("idempotency key");
  });
});
