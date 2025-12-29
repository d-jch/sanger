import { define } from "../../../../utils.ts";
import { withDbClient } from "../../../../server/db.ts";
import {
  listReactions,
  listReactionsByCodes,
} from "../../../../server/repo/reactions.ts";
import { requireTechnician } from "../../_auth.ts";
import * as XLSX from "xlsx";

export const handler = define.handlers({
  async GET(ctx) {
    try {
      requireTechnician(ctx);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "无权限";
      return new Response(msg, { status: msg === "未登录" ? 401 : 403 });
    }

    const url = new URL(ctx.req.url);
    const selected = url.searchParams.getAll("reactionCode")
      .map((s) => s.trim())
      .filter(Boolean);
    const format = (url.searchParams.get("format") ?? "xlsx").toLowerCase();
    const limit = Math.min(
      2000,
      Math.max(1, Number(url.searchParams.get("limit") ?? "500")),
    );

    const reactions = await withDbClient((client) => {
      if (selected.length > 0) return listReactionsByCodes(client, selected);
      return listReactions(client, { limit });
    });

    const rows = reactions.map((r) => ({
      reaction_code: r.reactionCode,
      submitted_at: r.submittedAt ?? "",
      received_at: r.receivedAt ?? "",
      completed_at: r.completedAt ?? "",
      sample_code: r.sampleCode,
      applicant_name: r.applicantName ?? "",
      sample_name: r.sampleName,
      sample_type: r.sampleType,
      sequencing_requirement: r.sequencingRequirement,
      primer_type: r.primerType,
      primer_name: r.primerName,
      result_count: r.resultCount,
    }));

    if (format === "csv") {
      const headers = Object.keys(
        rows[0] ?? {
          reaction_code: "",
          submitted_at: "",
          received_at: "",
          completed_at: "",
          sample_code: "",
          applicant_name: "",
          sample_name: "",
          sample_type: "",
          sequencing_requirement: "",
          primer_type: "",
          primer_name: "",
          result_count: "",
        },
      );

      const escapeCell = (v: unknown) => {
        const s = String(v ?? "");
        if (s.includes(",") || s.includes("\n") || s.includes('"')) {
          return `"${s.replaceAll('"', '""')}"`;
        }
        return s;
      };

      const lines = [
        headers.join(","),
        ...rows.map((r) => {
          const row = r as unknown as Record<string, unknown>;
          return headers.map((h) => escapeCell(row[h])).join(",");
        }),
      ];

      const filename = `reactions-${new Date().toISOString().slice(0, 10)}.csv`;
      return new Response(lines.join("\n"), {
        headers: {
          "content-type": "text/csv; charset=utf-8",
          "content-disposition": `attachment; filename="${filename}"`,
        },
      });
    }

    const wb = XLSX.utils.book_new();
    const ws = XLSX.utils.json_to_sheet(rows);
    XLSX.utils.book_append_sheet(wb, ws, "reactions");

    const out = XLSX.write(wb, {
      type: "array",
      bookType: "xlsx",
    }) as ArrayBuffer;

    const filename = `reactions-${new Date().toISOString().slice(0, 10)}.xlsx`;

    return new Response(out, {
      headers: {
        "content-type":
          "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "content-disposition": `attachment; filename="${filename}"`,
      },
    });
  },
});
