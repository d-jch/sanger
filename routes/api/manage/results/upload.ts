import { define } from "../../../../utils.ts";
import { withDbClient } from "../../../../server/db.ts";
import { insertResultAndMarkDone } from "../../../../server/repo/results.ts";
import { join } from "jsr:@std/path@^1.1.4/join";
import { requireTechnician } from "../../_auth.ts";

function preferHtml(req: Request): boolean {
  const accept = req.headers.get("accept") ?? "";
  return accept.includes("text/html");
}

function backToManageReactions(req: Request): string {
  const ref = req.headers.get("referer");
  if (!ref) return "/manage/reactions";
  try {
    const u = new URL(ref);
    const path = `${u.pathname}${u.search}`;
    return path.startsWith("/manage") ? path : "/manage/reactions";
  } catch {
    return "/manage/reactions";
  }
}

function safeBaseName(name: string): string {
  const base = name.split(/[\\/]/).pop() ?? "file";
  return base.replace(/[^a-zA-Z0-9._-]+/g, "_");
}

export const handler = define.handlers({
  async POST(ctx) {
    requireTechnician(ctx);

    const contentType = ctx.req.headers.get("content-type") ?? "";
    if (!contentType.toLowerCase().includes("multipart/form-data")) {
      if (preferHtml(ctx.req)) {
        return new Response(null, {
          status: 303,
          headers: { location: backToManageReactions(ctx.req) },
        });
      }
      return Response.json({
        error: "请求格式错误（需要 multipart/form-data）",
      }, {
        status: 400,
      });
    }

    const form = await ctx.req.formData();
    const reactionCode = String(form.get("reactionCode") ?? "").trim();
    if (!reactionCode) {
      if (preferHtml(ctx.req)) {
        return new Response(null, {
          status: 303,
          headers: { location: backToManageReactions(ctx.req) },
        });
      }
      return Response.json({ error: "缺少 reactionCode" }, { status: 400 });
    }

    const file = form.get("file");
    if (!(file instanceof File)) {
      if (preferHtml(ctx.req)) {
        return new Response(null, {
          status: 303,
          headers: { location: backToManageReactions(ctx.req) },
        });
      }
      return Response.json({ error: "缺少文件" }, { status: 400 });
    }

    const originalFilename = safeBaseName(file.name || "result.ab1");
    const ext = originalFilename.toLowerCase().endsWith(".ab1") ? ".ab1" : "";
    if (!ext) {
      if (preferHtml(ctx.req)) {
        return new Response(null, {
          status: 303,
          headers: { location: backToManageReactions(ctx.req) },
        });
      }
      return Response.json({ error: "只接受 .ab1 文件" }, { status: 400 });
    }

    const buf = new Uint8Array(await file.arrayBuffer());

    const dir = join(Deno.cwd(), "static", "ab1", reactionCode);
    await Deno.mkdir(dir, { recursive: true });

    const storedName = `${Date.now()}-${originalFilename}`;
    const storedPath = join("/ab1", reactionCode, storedName).replace(
      /\\/g,
      "/",
    );
    const fsPath = join(dir, storedName);

    await Deno.writeFile(fsPath, buf);

    const dbRes = await withDbClient((client) =>
      insertResultAndMarkDone(client, reactionCode, {
        originalFilename,
        storedPath,
        mimeType: file.type || undefined,
        sizeBytes: buf.byteLength,
      })
    );

    if (!dbRes.ok) {
      // cleanup orphan file
      try {
        await Deno.remove(fsPath);
      } catch {
        // ignore
      }
      if (preferHtml(ctx.req)) {
        return new Response(null, {
          status: 303,
          headers: { location: backToManageReactions(ctx.req) },
        });
      }
      return Response.json({ error: "未找到对应反应" }, { status: 404 });
    }

    if (preferHtml(ctx.req)) {
      return new Response(null, {
        status: 303,
        headers: { location: backToManageReactions(ctx.req) },
      });
    }

    return Response.json({ ok: true, storedPath });
  },
});
