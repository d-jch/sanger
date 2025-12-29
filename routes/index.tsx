import { define } from "../utils.ts";

type Role = "user" | "technician";

function parseRole(v: string): Role | undefined {
  if (v === "user" || v === "technician") return v;
  return undefined;
}

function encodeDevUserCookie(
  u: { username: string; displayName: string; role: Role },
): string {
  const json = JSON.stringify(u);
  return btoa(unescape(encodeURIComponent(json)));
}

function cookieHeader(value: string, opts: { clear?: boolean } = {}): string {
  if (opts.clear) {
    return `sanger_dev_user=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0`;
  }
  // Persist for 30 days (dev only)
  return `sanger_dev_user=${value}; Path=/; HttpOnly; SameSite=Lax; Max-Age=2592000`;
}

export const handler = define.handlers({
  GET(ctx) {
    const devAuth = (Deno.env.get("SANGER_DEV_AUTH") ?? "") === "1";
    const u = ctx.state.user;

    // In production (upstream auth), keep the old behavior: auto redirect by role.
    // In dev testing, keep homepage accessible so you can switch identity/role.
    if (!devAuth && u?.role === "user") {
      return new Response(null, {
        status: 303,
        headers: { location: "/submit" },
      });
    }
    if (!devAuth && u?.role === "technician") {
      return new Response(null, {
        status: 303,
        headers: { location: "/manage/samples" },
      });
    }

    return { data: { shared: ctx.state.shared, devAuth, user: u ?? null } };
  },

  async POST(ctx) {
    const devAuth = (Deno.env.get("SANGER_DEV_AUTH") ?? "") === "1";
    if (!devAuth) {
      return new Response(
        "未开启测试登录（请设置环境变量 SANGER_DEV_AUTH=1）",
        {
          status: 400,
          headers: { "content-type": "text/plain; charset=utf-8" },
        },
      );
    }

    const form = await ctx.req.formData();
    const action = String(form.get("action") ?? "");

    if (action === "logout") {
      const res = new Response(null, {
        status: 303,
        headers: { location: "/" },
      });
      res.headers.append("set-cookie", cookieHeader("", { clear: true }));
      return res;
    }

    const rawName = String(form.get("devName") ?? "").trim();
    const rawDisplayName = String(form.get("devDisplayName") ?? "").trim();
    const rawRole = String(form.get("devRole") ?? "").trim();
    const role = parseRole(rawRole) ?? "user";
    const username = rawName || "test_user";
    const displayName = rawDisplayName || username;
    const value = encodeDevUserCookie({ username, displayName, role });

    const next = String(form.get("next") ?? "");
    const location = next === "manage" ? "/manage/samples" : "/submit";
    const res = new Response(null, {
      status: 303,
      headers: { location },
    });
    res.headers.append("set-cookie", cookieHeader(value));
    return res;
  },
});

export default define.page<typeof handler>(function Home(props) {
  const devAuth = props.data.devAuth;
  const user = props.data.user;

  return (
    <div class="px-4 py-8 mx-auto min-h-screen">
      <div class="max-w-3xl mx-auto">
        <h1 class="text-2xl font-bold">Sanger测序管理</h1>

        {user
          ? (
            <div class="mt-4 text-sm">
              <div>
                当前身份：{user.displayName ?? user.username}
                {user.username ? `（${user.username}）` : ""}
              </div>
              <div>
                当前角色：{user.role === "technician" ? "技术员" : "用户"}
              </div>
            </div>
          )
          : <p class="mt-2 text-sm opacity-70">未获取到统一认证用户信息。</p>}

        {devAuth
          ? (
            <div class="mt-6 border rounded p-4">
              <h2 class="font-semibold">测试登录（仅本地）</h2>
              <form method="post" class="mt-3 grid gap-3">
                <input type="hidden" name="action" value="set" />

                <label class="grid gap-1">
                  <span class="text-sm opacity-80">用户名（devName）</span>
                  <input
                    class="border rounded px-3 py-2"
                    name="devName"
                    defaultValue={user?.username ?? ""}
                    placeholder="例如：zhangsan"
                  />
                </label>

                <label class="grid gap-1">
                  <span class="text-sm opacity-80">
                    显示名（devDisplayName）
                  </span>
                  <input
                    class="border rounded px-3 py-2"
                    name="devDisplayName"
                    defaultValue={user?.displayName ?? ""}
                    placeholder="例如：张三"
                  />
                </label>

                <label class="grid gap-1">
                  <span class="text-sm opacity-80">角色（devRole）</span>
                  <select
                    class="border rounded px-3 py-2"
                    name="devRole"
                    defaultValue={user?.role ?? "user"}
                  >
                    <option value="user">用户（提交端）</option>
                    <option value="technician">技术员（管理端）</option>
                  </select>
                </label>

                <div class="flex flex-wrap gap-2">
                  <button
                    class="border rounded px-3 py-2"
                    type="submit"
                    name="next"
                    value="submit"
                  >
                    进入用户端
                  </button>
                  <button
                    class="border rounded px-3 py-2"
                    type="submit"
                    name="next"
                    value="manage"
                  >
                    进入技术端
                  </button>
                </div>
              </form>

              <form method="post" class="mt-3">
                <input type="hidden" name="action" value="logout" />
                <button class="border rounded px-3 py-2" type="submit">
                  退出测试登录
                </button>
              </form>
            </div>
          )
          : (
            <div class="mt-6 text-sm opacity-70">
              <div>本地测试可启用测试登录：</div>
              <div class="mt-1">设置环境变量：SANGER_DEV_AUTH=1</div>
            </div>
          )}

        <p class="mt-6 text-xs opacity-60">Shared: {props.data.shared}</p>
      </div>
    </div>
  );
});
