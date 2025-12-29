import { define } from "../../../utils.ts";
import { withDbClient } from "../../../server/db.ts";
import {
  insertSingleSubmission,
  type SingleSubmissionInput,
} from "../../../server/repo/submit.ts";
import { requireUser } from "../_auth.ts";
import { getCommonPrimersByNames } from "../../../server/repo/common_primers.ts";

function toOptString(v: FormDataEntryValue | null): string | undefined {
  if (typeof v !== "string") return undefined;
  const s = v.trim();
  return s ? s : undefined;
}

function toOptInt(v: FormDataEntryValue | null): number | undefined {
  if (v === null) return undefined;
  const s = String(v).trim();
  if (!s) return undefined;
  const n = Number(s);
  if (!Number.isFinite(n)) return undefined;
  return Math.trunc(n);
}

function toOptFloat(v: FormDataEntryValue | null): number | undefined {
  if (v === null) return undefined;
  const s = String(v).trim();
  if (!s) return undefined;
  const n = Number(s);
  if (!Number.isFinite(n)) return undefined;
  return n;
}

export const handler = define.handlers({
  async POST(ctx) {
    let userId: string;
    let displayName: string;
    try {
      const u = requireUser(ctx);
      userId = u.username;
      displayName = u.displayName;
    } catch (_err) {
      const accept = ctx.req.headers.get("accept") ?? "";
      if (accept.includes("text/html")) {
        return new Response("未登录", { status: 401 });
      }
      return Response.json({ ok: false, error: "未登录" }, { status: 401 });
    }

    const form = await ctx.req.formData();

    const sequencingRequirement = String(
      form.get("sequencingRequirement") ?? "",
    )
      .trim();

    const primerTypes = form.getAll("primerType")
      .map((x) => typeof x === "string" ? x.trim() : "")
      .filter(Boolean);
    const primerNames = form.getAll("primerName")
      .map((x) => typeof x === "string" ? x.trim() : "");
    const primerSequences = form.getAll("primerSequence")
      .map((x) => typeof x === "string" ? x.trim() : "");

    const input: SingleSubmissionInput = {
      userId,
      applicantName: displayName,
      sampleName: String(form.get("sampleName") ?? "").trim(),
      sampleType: String(form.get("sampleType") ?? "").trim(),
      concentrationNgUl: toOptFloat(form.get("concentrationNgUl")),
      volumeUl: toOptFloat(form.get("volumeUl")),
      resistance: toOptString(form.get("resistance")),
      vectorName: toOptString(form.get("vectorName")),
      fragmentLengthBp: toOptInt(form.get("fragmentLengthBp")),
      sampleNote: toOptString(form.get("sampleNote")),
      reactions: [],
    };

    const errors: string[] = [];
    if (!input.sampleName) errors.push("样品名称 必填");
    if (!input.sampleType) errors.push("样品类型 必填");
    if (!sequencingRequirement) errors.push("测序要求 必填");
    if (primerTypes.length === 0) errors.push("引物：请至少添加 1 个");

    if (input.sampleType.includes("菌") && !input.resistance) {
      errors.push("抗性：菌样必填");
    }
    if (
      input.sampleType.includes("PCR") && input.fragmentLengthBp === undefined
    ) {
      errors.push("片段长度：PCR样品必填");
    }

    for (let i = 0; i < primerTypes.length; i++) {
      const t = primerTypes[i];
      const n = primerNames[i] ?? "";
      const s = primerSequences[i] ?? "";
      if (!t) errors.push("引物类型 必填");
      if (!n) errors.push("引物名称 必填");
      if (t === "合成" && !s) errors.push("引物序列：合成引物必填");
    }

    if (errors.length > 0) {
      const accept = ctx.req.headers.get("accept") ?? "";
      if (accept.includes("text/html")) {
        const qs = new URLSearchParams();
        for (const e of errors) qs.append("error", e);
        return new Response(null, {
          status: 303,
          headers: { location: `/submit?${qs.toString()}` },
        });
      }
      return Response.json({ ok: false, errors }, { status: 400 });
    }

    let created: {
      sampleCode: string;
      created: { reactionCode: string; sampleCode: string }[];
    };
    try {
      created = await withDbClient(async (client) => {
        const universalNames: string[] = [];
        for (let i = 0; i < primerTypes.length; i++) {
          if (primerTypes[i] === "通用") {
            universalNames.push(primerNames[i] ?? "");
          }
        }

        const universalByName = new Map<string, string>();
        if (universalNames.length > 0) {
          const primers = await getCommonPrimersByNames(client, universalNames);
          for (const p of primers) universalByName.set(p.name, p.sequence);
        }

        input.reactions = primerTypes.map((t, i) => {
          const name = (primerNames[i] ?? "").trim();
          const seqInForm = (primerSequences[i] ?? "").trim();
          const seq = t === "通用"
            ? (seqInForm || universalByName.get(name))
            : (seqInForm || undefined);

          if (t === "通用" && !seq) {
            throw new Error(`通用引物不存在或缺少序列：${name}`);
          }
          if (t === "合成" && !seq) {
            throw new Error("引物序列：合成引物必填");
          }

          return {
            sequencingRequirement,
            primerType: t,
            primerName: name,
            primerSequence: seq,
          };
        });

        return await insertSingleSubmission(client, input);
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : "保存失败";
      const accept = ctx.req.headers.get("accept") ?? "";
      if (accept.includes("text/html")) {
        const qs = new URLSearchParams();
        qs.append("error", msg);
        return new Response(null, {
          status: 303,
          headers: { location: `/submit?${qs.toString()}` },
        });
      }
      return Response.json({ ok: false, error: msg }, { status: 400 });
    }

    const accept = ctx.req.headers.get("accept") ?? "";
    if (accept.includes("text/html")) {
      return new Response(null, {
        status: 303,
        headers: {
          location: `/submit/samples?created=1`,
        },
      });
    }

    return Response.json({ ok: true, ...created });
  },
});
