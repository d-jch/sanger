import { define, requireRole } from "../../utils.ts";
import ExcelUpload from "../../islands/ExcelUpload.tsx";
import PrimerListEditor from "../../islands/PrimerListEditor.tsx";
import { withDbClient } from "../../server/db.ts";
import {
  countCommonPrimers,
  listCommonPrimers,
} from "../../server/repo/common_primers.ts";
import { seedCommonPrimersFromTemplateOnce } from "../../server/excel/common_primers.ts";

export const handler = define.handlers({
  async GET(ctx) {
    try {
      requireRole(ctx.state, "user");
    } catch (err) {
      const msg = err instanceof Error ? err.message : "无权限";
      return new Response(msg, { status: msg === "未登录" ? 401 : 403 });
    }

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

    const url = new URL(ctx.req.url);
    const errors = url.searchParams.getAll("error").map((s) => s.trim())
      .filter(Boolean);

    return {
      data: {
        errors,
        commonPrimers: commonPrimers.map((p) => ({
          name: p.name,
          sequence: p.sequence,
        })),
      },
    };
  },
});

export default define.page<typeof handler>(function SubmitIndex(props) {
  const { errors, commonPrimers } = props.data;
  return (
    <div class="px-4 py-8 mx-auto min-h-screen">
      <div class="max-w-3xl mx-auto">
        <h1 class="text-2xl font-bold">提交测序</h1>

        <div class="mt-3 flex gap-4 text-sm">
          <a class="underline" href="/submit/samples">我的样品</a>
          <a class="underline" href="/submit/reactions">我的反应</a>
        </div>

        {errors.length > 0 && (
          <div class="mt-4 border p-3">
            <div class="font-semibold">错误</div>
            <ul class="mt-2 text-sm list-disc pl-5">
              {errors.map((e, idx) => <li key={idx}>{e}</li>)}
            </ul>
          </div>
        )}

        <h2 class="mt-6 font-semibold">Excel 批量提交</h2>
        <div class="mt-2 flex gap-3 items-center">
          <a class="underline" href="/api/submit/template">下载模板</a>
        </div>
        <ExcelUpload />
        <p class="text-sm opacity-70 mt-2">
          Excel 需要包含工作表：上传列表、通用引物。
        </p>

        <h2 class="mt-10 font-semibold">单条提交</h2>
        <form
          class="mt-3 flex flex-col gap-3"
          action="/api/submit/single"
          method="post"
        >
          <div class="grid grid-cols-1 gap-2">
            <label class="text-sm">样品名称 *</label>
            <input class="border px-3 py-2" name="sampleName" required />

            <label class="text-sm">样品类型 *</label>
            <select class="border px-3 py-2" name="sampleType" required>
              <option value="">请选择</option>
              <option value="质粒">质粒</option>
              <option value="菌样">菌样</option>
              <option value="PCR未纯化">PCR未纯化</option>
              <option value="PCR已纯化">PCR已纯化</option>
            </select>

            <label class="text-sm">抗性（菌样必填）</label>
            <input class="border px-3 py-2" name="resistance" />

            <label class="text-sm">载体名称</label>
            <input class="border px-3 py-2" name="vectorName" />

            <label class="text-sm">片段长度（PCR 样品必填）</label>
            <input
              class="border px-3 py-2"
              name="fragmentLengthBp"
              inputMode="numeric"
            />

            <label class="text-sm">样品备注</label>
            <input class="border px-3 py-2" name="sampleNote" />

            <label class="text-sm">浓度（ng/μL）</label>
            <input
              class="border px-3 py-2"
              name="concentrationNgUl"
              inputMode="decimal"
            />

            <label class="text-sm">体积（μL）</label>
            <input
              class="border px-3 py-2"
              name="volumeUl"
              inputMode="decimal"
            />

            <label class="text-sm">测序要求 *</label>
            <input
              class="border px-3 py-2"
              name="sequencingRequirement"
              required
            />
          </div>

          <PrimerListEditor
            commonPrimers={commonPrimers}
          />

          <button type="submit" class="border px-3 py-2">保存</button>
        </form>
      </div>
    </div>
  );
});
