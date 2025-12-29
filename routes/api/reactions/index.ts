import { define } from "../../../utils.ts";
import { withDbClient } from "../../../server/db.ts";
import { listReactions } from "../../../server/repo/reactions.ts";

export const handler = define.handlers({
  async GET(ctx) {
    const url = new URL(ctx.req.url);
    const limit = Math.min(
      500,
      Math.max(1, Number(url.searchParams.get("limit") ?? "100")),
    );

    const reactions = await withDbClient((client) =>
      listReactions(client, { limit })
    );
    return Response.json({ ok: true, reactions });
  },
});
