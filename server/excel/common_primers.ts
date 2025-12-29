import * as XLSX from "xlsx";
import type { PoolClient } from "@db/postgres";
import { upsertCommonPrimer } from "../repo/common_primers.ts";

function asString(value: unknown): string {
  if (value === null || value === undefined) return "";
  return String(value).trim();
}

export async function seedCommonPrimersFromTemplateOnce(
  client: PoolClient,
  templatePath: string,
): Promise<
  { insertedOrUpdated: number } | { skipped: true } | { error: string }
> {
  try {
    const bytes = await Deno.readFile(templatePath);
    const workbook = XLSX.read(bytes, { type: "array" });

    const sheet = workbook.Sheets["通用引物"];
    if (!sheet) {
      return { error: "模板中未找到“通用引物”工作表" };
    }

    const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, {
      defval: "",
    });

    let count = 0;
    for (const row of rows) {
      const name = asString(
        row["通用引物名称"] ?? row["引物名称"] ?? row["名称"] ??
          row["PrimerName"],
      );
      const sequence = asString(
        row["通用引物序列"] ?? row["引物序列"] ?? row["序列"] ??
          row["PrimerSequence"],
      );

      if (!name || !sequence) continue;
      await upsertCommonPrimer(client, { name, sequence });
      count += 1;
    }

    return { insertedOrUpdated: count };
  } catch (e) {
    return { error: e instanceof Error ? e.message : "无法读取模板文件" };
  }
}
