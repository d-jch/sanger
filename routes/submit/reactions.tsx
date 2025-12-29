import { define, requireRole } from "../../utils.ts";
import { withDbClient } from "../../server/db.ts";
import { listReactionsForUser } from "../../server/repo/reactions.ts";

export const handler = define.handlers({
  async GET(ctx) {
    let userId = "";
    try {
      userId = requireRole(ctx.state, "user").username;
    } catch (err) {
      const msg = err instanceof Error ? err.message : "无权限";
      return new Response(msg, { status: msg === "未登录" ? 401 : 403 });
    }

    const reactions = await withDbClient((client) =>
      listReactionsForUser(client, { userId, limit: 500 })
    );

    return { data: { reactions } };
  },
});

export default define.page<typeof handler>(function SubmitReactions(props) {
  const { reactions } = props.data;
  return (
    <div class="px-4 py-8 mx-auto min-h-screen">
      <div class="max-w-5xl mx-auto">
        <h1 class="text-2xl font-bold">我的反应</h1>

        <div class="mt-3 flex gap-4 text-sm">
          <a class="underline" href="/submit">返回提交</a>
          <a class="underline" href="/submit/samples">我的样品</a>
        </div>

        <div class="mt-6 overflow-x-auto">
          <table class="min-w-full border">
            <thead>
              <tr class="border-b">
                <th class="text-left p-2">样品</th>
                <th class="text-left p-2">引物</th>
                <th class="text-left p-2">结果文件</th>
              </tr>
            </thead>
            <tbody>
              {reactions.length === 0
                ? (
                  <tr class="border-b">
                    <td class="p-2 opacity-70" colSpan={3}>
                      （暂无）
                    </td>
                  </tr>
                )
                : reactions.map((r) => (
                  <tr class="border-b" key={r.reactionCode}>
                    <td class="p-2 whitespace-nowrap">
                      {r.sampleName}
                    </td>
                    <td class="p-2 whitespace-nowrap">
                      {r.primerType} / {r.primerName}
                    </td>
                    <td class="p-2">
                      {r.latestResultPath
                        ? (
                          <a class="underline" href={r.latestResultPath}>
                            {r.latestResultName ?? "下载"}
                          </a>
                        )
                        : <span class="opacity-60">（未上传）</span>}
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
});
