import { eq } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { questions } from "@/db/schema";
import { createTestDb, createUser, type TestDb } from "@/test/db";
import { importStarterPack, STARTER_PACKS } from "./starter-packs";

let db: TestDb;
let close: () => Promise<void>;

beforeAll(async () => ({ db, close } = await createTestDb()), 15_000);
afterAll(() => close());

describe("importStarterPack", () => {
  it("imports a pack once and skips duplicates on repeat without touching other users", async () => {
    const alice = await createUser(db, "pack-alice");
    const bob = await createUser(db, "pack-bob");
    const expectedCount =
      STARTER_PACKS.find((pack) => pack.id === "general_hr")?.items.length ?? 0;

    await expect(importStarterPack(db, alice, "general_hr")).resolves.toEqual({
      created: expectedCount,
      skipped: 0,
    });

    await expect(importStarterPack(db, alice, "general_hr")).resolves.toEqual({
      created: 0,
      skipped: expectedCount,
    });

    const bobRows = await db
      .select({ id: questions.id })
      .from(questions)
      .where(eq(questions.userId, bob));

    expect(bobRows).toHaveLength(0);
  });
});
