import { define, formatDateTime, requireRole } from "../../utils.ts";
import ScanInput from "../../islands/ScanInput.tsx";
import MultiSelectEnhancer from "../../islands/MultiSelectEnhancer.tsx";
import { withDbClient } from "../../server/db.ts";
import { listSubmittedSamplesForTechnician } from "../../server/repo/samples.ts";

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

function sampleSubmittedAt(reactions: Array<{ submittedAt?: string }>) {
  const times = reactions.map((r) => r.submittedAt).filter(Boolean) as string[];
  if (times.length === 0) return undefined;
  return times.sort()[0];
}

function sampleCompletedAt(reactions: Array<{ completedAt?: string }>) {
  const times = reactions.map((r) => r.completedAt).filter(Boolean) as string[];
  if (times.length === 0) return undefined;
  return times.sort().at(-1);
}

export const handler = define.handlers({
  async GET(ctx) {
    try {
      requireRole(ctx.state, "technician");
    } catch (err) {
      const msg = err instanceof Error ? err.message : "无权限";
      return new Response(msg, { status: msg === "未登录" ? 401 : 403 });
    }

    const samples = await withDbClient((client) =>
      listSubmittedSamplesForTechnician(client, { limitSamples: 100 })
    );

    return { data: { samples } };
  },
});

export default define.page<typeof handler>(function ManageSamples(props) {
  const { samples } = props.data;
  return (
    <div class="px-4 py-8 mx-auto min-h-screen">
      <div class="max-w-5xl mx-auto">
        <h1 class="text-2xl font-bold">实验员工作台</h1>

        <div class="mt-4 flex gap-2 text-sm">
          <a class="border px-3 py-2" href="/manage/samples">样品列表</a>
          <a class="underline px-3 py-2" href="/manage/reactions">反应列表</a>
        </div>

        <h2 class="mt-6 font-semibold">扫码 / 输入编号</h2>
        <ScanInput />

        <h2 class="mt-8 font-semibold">样品列表</h2>
        <form
          class="mt-2"
          method="get"
          action="/manage/labels"
          target="_blank"
        >
          <div class="flex items-center gap-3">
            <button class="border px-3 py-2" type="submit">
              打印选中样品条码
            </button>
            <span class="text-sm opacity-70">打开可打印页面。</span>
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
                  <th class="text-left p-2">样品类型</th>
                  <th class="text-left p-2">浓度</th>
                  <th class="text-left p-2">体积</th>
                  <th class="text-left p-2">反应数</th>
                  <th class="text-left p-2">完成时间</th>
                </tr>
              </thead>
              <tbody>
                {samples.length === 0
                  ? (
                    <tr class="border-b">
                      <td class="p-2 opacity-70" colSpan={9}>
                        （暂无）
                      </td>
                    </tr>
                  )
                  : samples.map((s) => {
                    const submittedAt = sampleSubmittedAt(s.reactions);
                    const completedAt = sampleCompletedAt(s.reactions);
                    return (
                      <tr class="border-b" key={s.sampleCode}>
                        <td class="p-2">
                          <input
                            type="checkbox"
                            name="sampleCode"
                            value={s.sampleCode}
                          />
                        </td>
                        <td class="p-2">{renderDateTime2(submittedAt)}</td>
                        <td class="p-2 whitespace-nowrap">
                          {s.userId ?? s.applicantName ?? ""}
                        </td>
                        <td class="p-2 whitespace-nowrap">{s.sampleName}</td>
                        <td class="p-2 whitespace-nowrap">{s.sampleType}</td>
                        <td class="p-2 whitespace-nowrap">
                          {s.concentrationNgUl === undefined
                            ? "-"
                            : String(s.concentrationNgUl)}
                        </td>
                        <td class="p-2 whitespace-nowrap">
                          {s.volumeUl === undefined ? "-" : String(s.volumeUl)}
                        </td>
                        <td class="p-2 whitespace-nowrap">
                          {s.reactions.length}
                        </td>
                        <td class="p-2">{renderDateTime2(completedAt)}</td>
                      </tr>
                    );
                  })}
              </tbody>
            </table>
          </div>

          <MultiSelectEnhancer checkboxName="sampleCode" />
        </form>
      </div>
    </div>
  );
});
