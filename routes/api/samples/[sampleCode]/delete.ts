import { define } from "../../../../utils.ts";
import { withDbClient } from "../../../../server/db.ts";
import { deleteSampleDraft } from "../../../../server/repo/samples.ts";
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

    const res = await withDbClient((client) =>
      deleteSampleDraft(client, { sampleCode: code, userId })
    );

    if (!res.ok) {
      const accept = ctx.req.headers.get("accept") ?? "";
      if (accept.includes("text/html")) {
        const qs = new URLSearchParams();
        qs.append(
          "error",
          res.reason === "not_found"
            ? "未找到样品"
            : "该样品不是草稿，无法删除",
        );
        return new Response(null, {
          status: 303,
          headers: { location: `/submit/samples?${qs.toString()}` },
        });
      }
      return Response.json({ ok: false, reason: res.reason }, {
        status: res.reason === "not_found" ? 404 : 400,
      });
    }

    const accept = ctx.req.headers.get("accept") ?? "";
    if (accept.includes("text/html")) {
      const qs = new URLSearchParams({ deleted: code });
      return new Response(null, {
        status: 303,
        headers: { location: `/submit/samples?${qs.toString()}` },
      });
    }

    return Response.json({ ok: true });
  },
});
