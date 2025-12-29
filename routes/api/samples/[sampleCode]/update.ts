import { define } from "../../../../utils.ts";
import { withDbClient } from "../../../../server/db.ts";
import { updateSampleDraft } from "../../../../server/repo/samples.ts";
import { requireUser } from "../../_auth.ts";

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
    const code = ctx.params.sampleCode;
    const form = await ctx.req.formData();
    let userId: string;
    try {
      userId = requireUser(ctx).username;
    } catch (_err) {
      const accept = ctx.req.headers.get("accept") ?? "";
      if (accept.includes("text/html")) {
        return new Response("未登录", { status: 401 });
      }
      return Response.json({ ok: false, error: "未登录" }, { status: 401 });
    }

    const patch = {
      sampleName: String(form.get("sampleName") ?? "").trim(),
      sampleType: String(form.get("sampleType") ?? "").trim(),
      concentrationNgUl: toOptFloat(form.get("concentrationNgUl")),
      volumeUl: toOptFloat(form.get("volumeUl")),
      resistance: toOptString(form.get("resistance")),
      vectorName: toOptString(form.get("vectorName")),
      fragmentLengthBp: toOptInt(form.get("fragmentLengthBp")),
      sampleNote: toOptString(form.get("sampleNote")),
      reactions: [] as Array<{
        reactionCode?: string;
        primerType: string;
        primerName: string;
        primerSequence?: string;
      }>,
    };

    const reactionCodes = form.getAll("reactionCode")
      .map((x) => typeof x === "string" ? x.trim() : "");
    const primerTypes = form.getAll("primerType")
      .map((x) => typeof x === "string" ? x.trim() : "")
      .filter(Boolean);
    const primerNames = form.getAll("primerName")
      .map((x) => typeof x === "string" ? x.trim() : "");
    const primerSequences = form.getAll("primerSequence")
      .map((x) => typeof x === "string" ? x.trim() : "");

    for (let i = 0; i < primerTypes.length; i++) {
      patch.reactions.push({
        reactionCode: reactionCodes[i] ? reactionCodes[i] : undefined,
        primerType: primerTypes[i],
        primerName: primerNames[i] ?? "",
        primerSequence: primerSequences[i] ? primerSequences[i] : undefined,
      });
    }

    const errors: string[] = [];
    if (!patch.sampleName) errors.push("样品名称 必填");
    if (!patch.sampleType) errors.push("样品类型 必填");
    if (patch.sampleType.includes("菌") && !patch.resistance) {
      errors.push("抗性：菌样必填");
    }
    if (
      patch.sampleType.includes("PCR") && patch.fragmentLengthBp === undefined
    ) {
      errors.push("片段长度：PCR样品必填");
    }

    if (errors.length > 0) {
      const accept = ctx.req.headers.get("accept") ?? "";
      if (accept.includes("text/html")) {
        const qs = new URLSearchParams();
        for (const e of errors) qs.append("error", e);
        return new Response(null, {
          status: 303,
          headers: { location: `/submit/samples/${code}?${qs.toString()}` },
        });
      }
      return Response.json({ ok: false, errors }, { status: 400 });
    }

    const res = await withDbClient((client) =>
      updateSampleDraft(client, { sampleCode: code, userId }, patch)
    );
    if (!res.ok) {
      const accept = ctx.req.headers.get("accept") ?? "";
      if (accept.includes("text/html")) {
        const qs = new URLSearchParams();
        qs.append(
          "error",
          res.reason === "not_found"
            ? "未找到样品"
            : res.reason === "invalid"
            ? (res.message ?? "引物信息有误")
            : "该样品不是草稿，无法编辑",
        );
        return new Response(null, {
          status: 303,
          headers: { location: `/submit/samples/${code}?${qs.toString()}` },
        });
      }
      return Response.json({ ok: false, reason: res.reason }, {
        status: res.reason === "not_found" ? 404 : 400,
      });
    }

    const accept = ctx.req.headers.get("accept") ?? "";
    if (accept.includes("text/html")) {
      const qs = new URLSearchParams({ updated: code });
      return new Response(null, {
        status: 303,
        headers: { location: `/submit/samples?${qs.toString()}` },
      });
    }

    return Response.json({ ok: true });
  },
});
