import { applicationsToCsv } from "@/features/applications/csv";
import { getApplicationsForExport } from "@/features/applications/queries";
import { todayInTimeZone } from "@/features/dashboard/range";
import { getUserTimeZone } from "@/features/settings/queries";

// Read-only download of the signed-in user's applications. The query resolves
// the user from the session, so a signed-out request is redirected to /login.
export async function GET() {
  const [rows, timeZone] = await Promise.all([
    getApplicationsForExport(),
    getUserTimeZone(),
  ]);
  const filename = `tarekah-lamaran-${todayInTimeZone(Date.now(), timeZone)}.csv`;

  return new Response(applicationsToCsv(rows, timeZone), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${filename}"`,
      "Cache-Control": "private, no-store",
    },
  });
}
