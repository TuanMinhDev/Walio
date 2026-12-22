import { todayIn } from "@/lib/dates";
import { userApi } from "@/server/http/handler";
import { exportBackup, exportCsv, exportQuerySchema } from "@/server/modules/export/service";

export const GET = userApi({ query: exportQuerySchema }, async ({ user, query }) => {
  const isCsv = query.format === "csv";
  const content = isCsv ? await exportCsv(user.id) : await exportBackup(user.id);
  return new Response(content, {
    headers: {
      "Content-Type": isCsv ? "text/csv; charset=utf-8" : "application/json; charset=utf-8",
      "Content-Disposition": `attachment; filename="quan-ly-chi-tieu-${todayIn(user.timezone)}.${query.format}"`,
      "Cache-Control": "no-store",
    },
  });
});
