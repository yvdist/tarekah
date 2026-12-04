import type { Database } from "@/features/questions/data";
import { eq } from "drizzle-orm";
import { users } from "@/db/schema";

// Deletes the user row; all domain tables and sessions cascade on delete.
export async function deleteUserAccount(
  db: Database,
  userId: string,
): Promise<boolean> {
  const deleted = await db
    .delete(users)
    .where(eq(users.id, userId))
    .returning({ id: users.id });

  return deleted.length > 0;
}
