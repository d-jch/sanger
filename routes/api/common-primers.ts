import { define } from "../../utils.ts";
import { withDbClient } from "../../server/db.ts";
import { requireUser } from "./_auth.ts";
import {
  countCommonPrimers,
  listCommonPrimers,
} from "../../server/repo/common_primers.ts";
import { seedCommonPrimersFromTemplateOnce } from "../../server/excel/common_primers.ts";

export const handler = define.handlers({
  async GET(ctx) {
    requireUser(ctx);

    const url = new URL(ctx.req.url);
    const shouldSeed = url.searchParams.get("seed") === "1";

    try {
      const primers = await withDbClient(async (client) => {
        const count = await countCommonPrimers(client);
        if (count === 0 && shouldSeed) {
          // Fresh static files live under ./static in the project.
          // In runtime, relative paths resolve from CWD (project root in dev).
          const result = await seedCommonPrimersFromTemplateOnce(
            client,
            "./static/sanger_example.xlsx",
          );
          if ("error" in result) {
            throw new Error(result.error);
          }
        }

        return await listCommonPrimers(client);
      });

      return Response.json({ ok: true, primers });
    } catch (err) {
      const msg = err instanceof Error ? err.message : "查询失败";
      return Response.json({ ok: false, error: msg }, { status: 500 });
    }
  },
});
