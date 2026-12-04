import { eq } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { companies, users } from "@/db/schema";
import { createTestDb, createUser, type TestDb } from "@/test/db";
import { deleteUserAccount } from "./data";

let db: TestDb;
let close: () => Promise<void>;

beforeAll(async () => ({ db, close } = await createTestDb()), 15_000);
afterAll(() => close());

describe("deleteUserAccount", () => {
  it("deletes the user and cascades domain rows without touching other users", async () => {
    const alice = await createUser(db, "alice-delete");
    const bob = await createUser(db, "bob-keep");

    await db.insert(companies).values([
      { userId: alice, name: "PT Alice" },
      { userId: bob, name: "PT Bob" },
    ]);

    await expect(deleteUserAccount(db, alice)).resolves.toBe(true);

    const remainingUsers = await db
      .select({ id: users.id })
      .from(users)
      .where(eq(users.id, alice));
    const aliceCompanies = await db
      .select({ id: companies.id })
      .from(companies)
      .where(eq(companies.userId, alice));
    const bobCompanies = await db
      .select({ id: companies.id })
      .from(companies)
      .where(eq(companies.userId, bob));

    expect(remainingUsers).toHaveLength(0);
    expect(aliceCompanies).toHaveLength(0);
    expect(bobCompanies).toHaveLength(1);
  });
});
