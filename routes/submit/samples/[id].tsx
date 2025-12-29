import { define, requireRole } from "../../../utils.ts";
import { withDbClient } from "../../../server/db.ts";
import PrimerListEditor from "../../../islands/PrimerListEditor.tsx";
import {
  countCommonPrimers,
  listCommonPrimers,
} from "../../../server/repo/common_primers.ts";
import { seedCommonPrimersFromTemplateOnce } from "../../../server/excel/common_primers.ts";
import {
  getSampleDetail,
  isSampleFullyDraft,
} from "../../../server/repo/samples.ts";

export const handler = define.handlers({
  async GET(ctx) {
    let userId = "";
    try {
      userId = requireRole(ctx.state, "user").username;
    } catch (err) {
      const msg = err instanceof Error ? err.message : "无权限";
      return new Response(msg, { status: msg === "未登录" ? 401 : 403 });
    }

    const sampleCode = ctx.params.id;

    const url = new URL(ctx.req.url);
    const errors = url.searchParams.getAll("error").map((s) => s.trim())
      .filter(Boolean);

    const detail = await withDbClient((client) =>
      getSampleDetail(client, { sampleCode, userId })
    );
    if (!detail) {
      return new Response("未找到样品", { status: 404 });
    }

    const draft = await withDbClient((client) =>
      isSampleFullyDraft(client, { sampleCode, userId })
    );

    const commonPrimers = await withDbClient(async (client) => {
      const count = await countCommonPrimers(client);
      if (count === 0) {
        await seedCommonPrimersFromTemplateOnce(
          client,
          "./static/sanger_example.xlsx",
        );
      }
      return await listCommonPrimers(client);
    });

    return {
      data: {
        errors,
        detail,
        draft,
        commonPrimers: commonPrimers.map((p) => ({
          name: p.name,
          sequence: p.sequence,
        })),
      },
    };
  },
});

export default define.page<typeof handler>(function SubmitSampleDetail(props) {
  const { errors, detail, draft, commonPrimers } = props.data;
  return (
    <div class="px-4 py-8 mx-auto min-h-screen">
      <div class="max-w-3xl mx-auto">
        <h1 class="text-2xl font-bold">编辑样品</h1>
        <p class="mt-1 text-sm opacity-70">样品：{detail.sampleName}</p>

        <div class="mt-4 text-sm">
          <a class="underline" href="/submit/samples">返回样品列表</a>
        </div>

        {errors.length > 0 && (
          <div class="mt-4 border p-3">
            <div class="font-semibold">错误</div>
            <ul class="mt-2 text-sm list-disc pl-5">
              {errors.map((e, idx) => <li key={idx}>{e}</li>)}
            </ul>
          </div>
        )}

        {!draft
          ? (
            <p class="mt-4 text-sm">
              该样品不是“全草稿”状态，已禁止编辑。
            </p>
          )
          : null}

        <form
          class="mt-6 flex flex-col gap-3"
          action={`/api/samples/${detail.sampleCode}/update`}
          method="post"
        >
          <label class="text-sm">样品名称 *</label>
          <input
            class="border px-3 py-2"
            name="sampleName"
            value={detail.sampleName}
            required
            disabled={!draft}
          />

          <label class="text-sm">样品类型 *</label>
          <input
            class="border px-3 py-2"
            name="sampleType"
            value={detail.sampleType}
            required
            disabled={!draft}
          />

          <label class="text-sm">抗性</label>
          <input
            class="border px-3 py-2"
            name="resistance"
            value={detail.resistance ?? ""}
            disabled={!draft}
          />

          <label class="text-sm">载体名称</label>
          <input
            class="border px-3 py-2"
            name="vectorName"
            value={detail.vectorName ?? ""}
            disabled={!draft}
          />

          <label class="text-sm">片段长度</label>
          <input
            class="border px-3 py-2"
            name="fragmentLengthBp"
            inputMode="numeric"
            value={detail.fragmentLengthBp === undefined
              ? ""
              : String(detail.fragmentLengthBp)}
            disabled={!draft}
          />

          <label class="text-sm">样品备注</label>
          <input
            class="border px-3 py-2"
            name="sampleNote"
            value={detail.sampleNote ?? ""}
            disabled={!draft}
          />

          <label class="text-sm">浓度（ng/μL）</label>
          <input
            class="border px-3 py-2"
            name="concentrationNgUl"
            inputMode="decimal"
            value={detail.concentrationNgUl === undefined
              ? ""
              : String(detail.concentrationNgUl)}
            disabled={!draft}
          />

          <label class="text-sm">体积（μL）</label>
          <input
            class="border px-3 py-2"
            name="volumeUl"
            inputMode="decimal"
            value={detail.volumeUl === undefined ? "" : String(detail.volumeUl)}
            disabled={!draft}
          />

          <PrimerListEditor
            includeReactionCode
            disabled={!draft}
            commonPrimers={commonPrimers}
            initialPrimers={detail.reactions.map((r) => ({
              reactionCode: r.reactionCode,
              primerType: r.primerType,
              primerName: r.primerName,
              primerSequence: r.primerSequence,
            }))}
          />

          <button class="border px-3 py-2" type="submit" disabled={!draft}>
            保存
          </button>
        </form>
      </div>
    </div>
  );
});
