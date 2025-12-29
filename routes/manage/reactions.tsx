import { define, formatDateTime, requireRole } from "../../utils.ts";
import ResultUpload from "../../islands/ResultUpload.tsx";
import MultiSelectEnhancer from "../../islands/MultiSelectEnhancer.tsx";
import { withDbClient } from "../../server/db.ts";
import { listReactions } from "../../server/repo/reactions.ts";

function renderDateTime2(v: string | undefined | null) {
  const s = formatDateTime(v);
  if (!s) return <span class="opacity-50">-</span>;
  const [date, time] = s.split(" ");
  return (
    <div class="whitespace-nowrap">
      <div>{date}</div>
      <div class="text-xs opacity-70">{time ?? ""}</div>
    </div>
  );
}

export const handler = define.handlers({
  async GET(ctx) {
    try {
      requireRole(ctx.state, "technician");
    } catch (err) {
      const msg = err instanceof Error ? err.message : "无权限";
      return new Response(msg, { status: msg === "未登录" ? 401 : 403 });
    }

    const reactions = await withDbClient((client) =>
      listReactions(client, { limit: 200 })
    );

    return { data: { reactions } };
  },
});

export default define.page<typeof handler>(function ManageReactions(props) {
  const { reactions } = props.data;
  return (
    <div class="px-4 py-8 mx-auto min-h-screen">
      <div class="max-w-5xl mx-auto">
        <h1 class="text-2xl font-bold">实验员工作台</h1>

        <div class="mt-4 flex gap-2 text-sm">
          <a class="underline px-3 py-2" href="/manage/samples">样品列表</a>
          <a class="border px-3 py-2" href="/manage/reactions">反应列表</a>
        </div>

        <h2 class="mt-8 font-semibold">反应列表</h2>
        <form class="mt-2" method="get" action="/api/manage/reactions/export">
          <div class="flex items-center gap-3">
            <button class="border px-3 py-2" type="submit">
              导出选中（Excel）
            </button>
            <button
              class="border px-3 py-2"
              type="submit"
              name="format"
              value="csv"
            >
              导出选中（CSV）
            </button>
            <a class="underline text-sm" href="/api/manage/reactions/export">
              下载全部
            </a>
          </div>

          <div class="mt-3 overflow-x-auto">
            <table class="min-w-full border">
              <thead>
                <tr class="border-b">
                  <th class="p-2">
                    <input
                      type="checkbox"
                      aria-label="全选"
                      data-select-all
                    />
                  </th>
                  <th class="text-left p-2">提交时间</th>
                  <th class="text-left p-2">申请人</th>
                  <th class="text-left p-2">样品名</th>
                  <th class="text-left p-2">引物</th>
                  <th class="text-left p-2">完成时间</th>
                  <th class="text-left p-2">结果</th>
                  <th class="text-left p-2">上传 .ab1</th>
                </tr>
              </thead>
              <tbody>
                {reactions.length === 0
                  ? (
                    <tr class="border-b">
                      <td class="p-2 opacity-70" colSpan={8}>
                        （暂无）
                      </td>
                    </tr>
                  )
                  : reactions.map((r) => (
                    <tr class="border-b" key={r.reactionCode}>
                      <td class="p-2">
                        <input
                          type="checkbox"
                          name="reactionCode"
                          value={r.reactionCode}
                        />
                      </td>
                      <td class="p-2">{renderDateTime2(r.submittedAt)}</td>
                      <td class="p-2 whitespace-nowrap">
                        {r.userId ?? r.applicantName ?? ""}
                      </td>
                      <td class="p-2 whitespace-nowrap">{r.sampleName}</td>
                      <td class="p-2 whitespace-nowrap">
                        {r.primerType} / {r.primerName}
                      </td>
                      <td class="p-2">{renderDateTime2(r.completedAt)}</td>
                      <td class="p-2">
                        {r.latestResultPath
                          ? (
                            <a class="underline" href={r.latestResultPath}>
                              {r.latestResultName ?? "下载"}
                            </a>
                          )
                          : <span class="opacity-60">（未上传）</span>}
                      </td>
                      <td class="p-2">
                        <ResultUpload reactionCode={r.reactionCode} />
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>

          <MultiSelectEnhancer checkboxName="reactionCode" />
        </form>
      </div>
    </div>
  );
});
