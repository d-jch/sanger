import { asset } from "fresh/runtime";
import { define } from "../utils.ts";

export default define.page(function App({ Component, state }) {
  const devAuth = (Deno.env.get("SANGER_DEV_AUTH") ?? "") === "1";
  const user = state.user;
  const roleLabel = user?.role === "technician" ? "技术员" : "用户";

  return (
    <html lang="zh-CN">
      <head>
        <meta charset="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1.0" />
        <title>Sanger测序管理</title>
        <link rel="stylesheet" href={asset("/assets/styles.css")} />
      </head>
      <body>
        {devAuth && user?.username
          ? (
            <div class="border-b px-3 py-2 text-xs opacity-70 flex flex-wrap items-center gap-x-4 gap-y-1">
              <div>
                测试身份：{user?.displayName ?? "未登录"}
                {user?.username ? `（${user.username}）` : ""}
              </div>
              <div>角色：{user?.role ? roleLabel : "未登录"}</div>
              <form method="post" action="/api/logout?next=/" class="ml-auto">
                <button type="submit" class="underline">
                  退出测试登录
                </button>
              </form>
            </div>
          )
          : null}

        <Component />
      </body>
    </html>
  );
});
