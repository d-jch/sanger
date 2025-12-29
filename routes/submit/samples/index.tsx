import { define, formatDateTime, requireRole } from "../../../utils.ts";
import { withDbClient } from "../../../server/db.ts";
import { listSamplesWithReactions } from "../../../server/repo/samples.ts";
import MultiSelectEnhancer from "../../../islands/MultiSelectEnhancer.tsx";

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

function isFullyDraft(
  sample: { reactions: Array<{ submittedAt?: string }> },
): boolean {
  return sample.reactions.every((r) => !r.submittedAt);
}

export const handler = define.handlers({
  async GET(ctx) {
    let userId = "";
    try {
      userId = requireRole(ctx.state, "user").username;
    } catch (err) {
      const msg = err instanceof Error ? err.message : "无权限";
      return new Response(msg, { status: msg === "未登录" ? 401 : 403 });
    }

    const url = new URL(ctx.req.url);
    const imported = url.searchParams.get("imported") === "1";
    const created = url.searchParams.get("created") === "1";
    const samplesCreated = url.searchParams.get("samplesCreated") ?? "";
    const reactionsCreated = url.searchParams.get("reactionsCreated") ?? "";
    const submitted = url.searchParams.get("submitted") ?? "";
    const deleted = url.searchParams.get("deleted") ?? "";
    const updated = url.searchParams.get("updated") ?? "";
    const errors = url.searchParams.getAll("error").map((s) => s.trim())
      .filter(Boolean);

    const samples = await withDbClient((client) =>
      listSamplesWithReactions(client, { limitSamples: 200, userId })
    );

    return {
      data: {
        imported,
        created,
        samplesCreated,
        reactionsCreated,
        submitted,
        deleted,
        updated,
        errors,
        samples,
      },
    };
  },
});

export default define.page<typeof handler>(function SubmitSamples(props) {
  const {
    imported,
    created,
    samplesCreated,
    reactionsCreated,
    submitted,
    deleted,
    updated,
    errors,
    samples,
  } = props.data;
  return (
    <div class="px-4 py-8 mx-auto min-h-screen">
      <div class="max-w-5xl mx-auto">
        <h1 class="text-2xl font-bold">我的样品</h1>

        <div class="mt-3 flex gap-4 text-sm">
          <a class="underline" href="/submit">返回提交</a>
          <a class="underline" href="/submit/reactions">我的反应</a>
        </div>

        {imported
          ? (
            <p class="mt-4 text-sm">
              已导入（草稿）：样品={samplesCreated} 反应={reactionsCreated}
            </p>
          )
          : null}
        {errors.length > 0
          ? (
            <div class="mt-4 border p-3">
              <div class="font-semibold">错误</div>
              <ul class="mt-2 text-sm list-disc pl-5">
                {errors.map((e, idx) => <li key={idx}>{e}</li>)}
              </ul>
            </div>
          )
          : null}
        {created ? <p class="mt-4 text-sm">已保存草稿</p> : null}
        {submitted ? <p class="mt-4 text-sm">已提交：{submitted}</p> : null}
        {deleted ? <p class="mt-4 text-sm">已删除：{deleted}</p> : null}
        {updated ? <p class="mt-4 text-sm">已更新：{updated}</p> : null}

        <form class="mt-6" method="post" action="/api/samples/submit">
          <div class="flex items-center gap-3">
            <button type="submit" class="border px-3 py-2">
              批量提交选中的草稿
            </button>
            <span class="text-sm opacity-70">
              仅“所有反应均为草稿”的样品可提交/编辑/删除。
            </span>
            <span class="text-sm opacity-70">
              多选：先点一个复选框，再按住 Shift 点另一个复选框。
            </span>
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
                  <th class="text-left p-2">时间</th>
                  <th class="text-left p-2">样品名</th>
                  <th class="text-left p-2">样品类型</th>
                  <th class="text-left p-2">浓度</th>
                  <th class="text-left p-2">体积</th>
                  <th class="text-left p-2">反应数</th>
                  <th class="text-left p-2">操作</th>
                </tr>
              </thead>
              <tbody>
                {samples.length === 0
                  ? (
                    <tr class="border-b">
                      <td class="p-2 opacity-70" colSpan={8}>
                        （暂无）
                      </td>
                    </tr>
                  )
                  : samples.map((s) => {
                    const draft = isFullyDraft(s);
                    return (
                      <tr class="border-b" key={s.sampleCode}>
                        <td class="p-2">
                          <input
                            type="checkbox"
                            name="sampleCode"
                            value={s.sampleCode}
                            disabled={!draft}
                          />
                        </td>
                        <td class="p-2 whitespace-nowrap">
                          {renderDateTime2(s.createdAt)}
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
                        <td class="p-2 whitespace-nowrap">
                          <a
                            class="underline"
                            href={`/submit/samples/${s.sampleCode}`}
                          >
                            编辑
                          </a>
                          <span class="mx-2 opacity-50">|</span>
                          <button
                            type="submit"
                            class={draft ? "underline" : "opacity-40"}
                            disabled={!draft}
                            formaction={`/api/samples/${s.sampleCode}/submit`}
                            formmethod="post"
                          >
                            提交
                          </button>
                          <span class="mx-2 opacity-50">|</span>
                          <button
                            type="submit"
                            class={draft ? "underline" : "opacity-40"}
                            disabled={!draft}
                            formaction={`/api/samples/${s.sampleCode}/delete`}
                            formmethod="post"
                          >
                            删除
                          </button>
                        </td>
                      </tr>
                    );
                  })}
              </tbody>
            </table>
          </div>

          <MultiSelectEnhancer checkboxName="sampleCode" skipDisabled />
        </form>
      </div>
    </div>
  );
});
