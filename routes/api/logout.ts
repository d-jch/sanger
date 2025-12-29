import { define } from "../../utils.ts";

export const handler = define.handlers({
  POST(req) {
    const devAuth = (Deno.env.get("SANGER_DEV_AUTH") ?? "") === "1";
    if (!devAuth) {
      return new Response("本系统不提供登出接口，请使用统一认证。", {
        status: 404,
        headers: { "content-type": "text/plain; charset=utf-8" },
      });
    }

    const url = new URL(req.url);
    const next = url.searchParams.get("next") || "/";

    const res = new Response(null, {
      status: 303,
      headers: {
        location: next,
      },
    });
    res.headers.append(
      "set-cookie",
      "sanger_dev_user=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0",
    );
    return res;
  },
});
