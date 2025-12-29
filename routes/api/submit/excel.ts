import { define } from "../../../utils.ts";
import { withDbClient } from "../../../server/db.ts";
import { parseUploadWorkbook } from "../../../server/excel/import.ts";
import { insertExcelSubmission } from "../../../server/repo/submit.ts";
import { requireUser } from "../_auth.ts";

export const handler = define.handlers({
  async POST(ctx) {
    let userId: string;
    let displayName: string;
    try {
      const u = requireUser(ctx);
      userId = u.username;
      displayName = u.displayName;
    } catch (_err) {
      const accept = ctx.req.headers.get("accept") ?? "";
      if (accept.includes("text/html")) {
        return new Response("未登录", { status: 401 });
      }
      return Response.json({ ok: false, error: "未登录" }, { status: 401 });
    }

    const contentType = ctx.req.headers.get("content-type") ?? "";
    if (!contentType.toLowerCase().includes("multipart/form-data")) {
      const accept = ctx.req.headers.get("accept") ?? "";
      if (accept.includes("text/html")) {
        const qs = new URLSearchParams();
        qs.append("error", "请求格式错误（需要 multipart/form-data）");
        return new Response(null, {
          status: 303,
          headers: { location: `/submit?${qs.toString()}` },
        });
      }
      return Response.json({
        error: "请求格式错误（需要 multipart/form-data）",
      }, {
        status: 400,
      });
    }

    const form = await ctx.req.formData();
    const file = form.get("file");
    if (!(file instanceof File)) {
      const accept = ctx.req.headers.get("accept") ?? "";
      if (accept.includes("text/html")) {
        const qs = new URLSearchParams();
        qs.append("error", "请选择要上传的 Excel 文件");
        return new Response(null, {
          status: 303,
          headers: { location: `/submit?${qs.toString()}` },
        });
      }
      return Response.json({ error: "缺少文件字段 file" }, { status: 400 });
    }

    const ab = await file.arrayBuffer();
    const { rows, errors } = parseUploadWorkbook(ab);

    if (errors.length > 0) {
      const accept = ctx.req.headers.get("accept") ?? "";
      if (accept.includes("text/html")) {
        const qs = new URLSearchParams();
        for (const e of errors) {
          const msg = e.field ? `${e.field}：${e.message}` : e.message;
          qs.append("error", msg);
        }
        return new Response(null, {
          status: 303,
          headers: { location: `/submit?${qs.toString()}` },
        });
      }
      return Response.json({ ok: false, errors }, { status: 400 });
    }

    if (rows.length === 0) {
      const accept = ctx.req.headers.get("accept") ?? "";
      if (accept.includes("text/html")) {
        const qs = new URLSearchParams();
        qs.append("error", "上传列表没有可导入的行");
        return new Response(null, {
          status: 303,
          headers: { location: `/submit?${qs.toString()}` },
        });
      }
      return Response.json(
        { ok: false, errors: [{ row: 0, message: "上传列表没有可导入的行" }] },
        { status: 400 },
      );
    }

    const result = await withDbClient(async (client) => {
      return await insertExcelSubmission(client, rows, {
        userId,
        applicantName: displayName,
      });
    });

    const accept = ctx.req.headers.get("accept") ?? "";
    if (accept.includes("text/html")) {
      const qs = new URLSearchParams({
        imported: "1",
        samplesCreated: String(result.samplesCreated),
        reactionsCreated: String(result.reactionsCreated),
      });
      return new Response(null, {
        status: 303,
        headers: { location: `/submit/samples?${qs.toString()}` },
      });
    }

    return Response.json({ ok: true, ...result });
  },
});
