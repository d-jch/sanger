import { define } from "../../../utils.ts";
import { withDbClient } from "../../../server/db.ts";
import { findReactionOrSampleByCode } from "../../../server/repo/reactions.ts";
import { requireTechnician } from "../_auth.ts";

export const handler = define.handlers({
  async POST(ctx) {
    requireTechnician(ctx);

    let body: unknown;
    try {
      body = await ctx.req.json();
    } catch {
      return Response.json({ error: "请求格式错误（需要 JSON）" }, {
        status: 400,
      });
    }

    const code = (body as { code?: unknown } | null)?.code;
    if (typeof code !== "string" || code.trim() === "") {
      return Response.json({ error: "请输入编号" }, { status: 400 });
    }

    const trimmed = code.trim();

    const res = await withDbClient(async (client) => {
      const now = new Date();
      const found = await findReactionOrSampleByCode(client, trimmed);
      if (!found) return { found: null, updated: 0 };

      if (found.kind === "reaction") {
        const u = await client.queryObject<{ count: number }>`
          UPDATE sample s
          SET received_at = COALESCE(s.received_at, ${now})
          FROM reaction r
          WHERE r.sample_id = s.id
            AND r.reaction_code = ${found.reactionCode}
          RETURNING 1
        `;
        return { found, updated: u.rows.length };
      }

      const u = await client.queryObject<{ count: number }>`
        UPDATE sample
        SET received_at = COALESCE(received_at, ${now})
        WHERE sample_code = ${found.sampleCode}
        RETURNING 1
      `;
      return { found, updated: u.rows.length };
    });

    if (!res.found) {
      return Response.json({
        ok: false,
        error: "未找到对应样品/反应，请检查编号。",
      }, {
        status: 404,
      });
    }

    return Response.json({ ok: true, ...res });
  },
});
