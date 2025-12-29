import { define } from "../../../../utils.ts";
import { withDbClient } from "../../../../server/db.ts";
import { submitSamples } from "../../../../server/repo/samples.ts";
import { requireUser } from "../../_auth.ts";

export const handler = define.handlers({
  async POST(ctx) {
    let userId: string;
    try {
      userId = requireUser(ctx).username;
    } catch (_err) {
      const accept = ctx.req.headers.get("accept") ?? "";
      if (accept.includes("text/html")) {
        return new Response("未登录", { status: 401 });
      }
      return Response.json({ ok: false, error: "未登录" }, { status: 401 });
    }

    const code = ctx.params.sampleCode;

    const { updatedReactions } = await withDbClient((client) =>
      submitSamples(client, { sampleCodes: [code], userId })
    );

    const accept = ctx.req.headers.get("accept") ?? "";
    if (accept.includes("text/html")) {
      const qs = new URLSearchParams({
        submitted: `${code} (reactions updated=${updatedReactions})`,
      });
      return new Response(null, {
        status: 303,
        headers: { location: `/submit/samples?${qs.toString()}` },
      });
    }

    return Response.json({ ok: true, sampleCode: code, updatedReactions });
  },
});
