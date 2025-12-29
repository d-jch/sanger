import * as XLSX from "xlsx";

export interface UploadListRow {
  sampleName: string;
  sampleType: string;
  resistance?: string;
  vectorName?: string;
  fragmentLengthBp?: number;
  sampleNote?: string;

  sequencingRequirement: string;

  primerType: string;
  primerName: string;
  primerSequence?: string;

  excelRowNumber: number;
}

export interface CommonPrimer {
  name: string;
  sequence: string;
}

export interface ImportError {
  row: number;
  field?: string;
  message: string;
}

function normalizeHeaderCell(v: unknown): string {
  return String(v ?? "")
    .replace(/\r?\n/g, " ")
    .replace(/\*/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

function cellToString(v: unknown): string {
  return String(v ?? "").trim();
}

function cellToInt(v: unknown): number | undefined {
  if (v === null || v === undefined || v === "") return undefined;
  const n = typeof v === "number" ? v : Number(String(v).trim());
  if (!Number.isFinite(n)) return undefined;
  return Math.trunc(n);
}

function findHeaderRowIndex(rows: unknown[][]): number {
  for (let i = 0; i < rows.length; i++) {
    const line = rows[i]?.map(normalizeHeaderCell).join("|") ?? "";
    if (
      line.includes("样品名称") && line.includes("样品类型") &&
      line.includes("测序要求")
    ) {
      return i;
    }
  }
  return -1;
}

function buildHeaderMap(headerRow: unknown[]): Map<string, number> {
  const map = new Map<string, number>();
  headerRow.forEach((cell, idx) => {
    const h = normalizeHeaderCell(cell);
    if (!h) return;
    map.set(h, idx);
  });
  return map;
}

function colIndex(
  map: Map<string, number>,
  contains: string,
): number | undefined {
  for (const [k, v] of map.entries()) {
    if (k.includes(contains)) return v;
  }
  return undefined;
}

function isEmptyDataRow(row: unknown[]): boolean {
  return row.every((c) => cellToString(c) === "");
}

function parseCommonPrimers(wb: XLSX.WorkBook): Map<string, string> {
  const sheet = wb.Sheets["通用引物"];
  if (!sheet) return new Map();

  const rows = XLSX.utils.sheet_to_json(sheet, {
    header: 1,
    defval: "",
  }) as unknown[][];
  if (rows.length === 0) return new Map();

  // header likely: 通用引物名称 | 通用引物序列
  const header = rows[0].map(normalizeHeaderCell);
  const nameIdx = header.findIndex((h) =>
    h.includes("通用引物") && h.includes("名称")
  );
  const seqIdx = header.findIndex((h) =>
    h.includes("通用引物") && h.includes("序列")
  );
  if (nameIdx < 0 || seqIdx < 0) return new Map();

  const map = new Map<string, string>();
  for (let i = 1; i < rows.length; i++) {
    const r = rows[i];
    if (!r || isEmptyDataRow(r)) continue;
    const name = cellToString(r[nameIdx]);
    const seq = cellToString(r[seqIdx]);
    if (!name || !seq) continue;
    map.set(name, seq);
  }
  return map;
}

function normalizePrimerType(v: string): string {
  const s = v.trim();
  if (!s) return s;
  // keep original Chinese values, but normalize common variants
  if (s === "通用引物") return "通用";
  return s;
}

export function parseUploadWorkbook(arrayBuffer: ArrayBuffer): {
  rows: UploadListRow[];
  errors: ImportError[];
} {
  const wb = XLSX.read(arrayBuffer, { type: "array" });
  const sheet = wb.Sheets["上传列表"];
  if (!sheet) {
    return { rows: [], errors: [{ row: 0, message: "缺少工作表：上传列表" }] };
  }

  const commonPrimerMap = parseCommonPrimers(wb);

  const rawRows = XLSX.utils.sheet_to_json(sheet, {
    header: 1,
    defval: "",
    blankrows: false,
  }) as unknown[][];

  const headerIdx = findHeaderRowIndex(rawRows);
  if (headerIdx < 0) {
    return {
      rows: [],
      errors: [{
        row: 0,
        message: "未找到表头行（需要包含：样品名称/样品类型/测序要求）",
      }],
    };
  }

  const headerMap = buildHeaderMap(rawRows[headerIdx] ?? []);

  const idxSampleName = colIndex(headerMap, "样品名称");
  const idxSampleType = colIndex(headerMap, "样品类型");
  const idxResistance = colIndex(headerMap, "抗性");
  const idxVector = colIndex(headerMap, "载体名称");
  const idxFragLen = colIndex(headerMap, "片段长度");
  const idxNote = colIndex(headerMap, "样品备注");

  const idxSeqReq = colIndex(headerMap, "测序要求");

  const idxPrimerType = colIndex(headerMap, "引物类型");
  const idxPrimerName = colIndex(headerMap, "引物名称");
  const idxPrimerSeq = colIndex(headerMap, "引物序列");

  const errors: ImportError[] = [];
  const rows: UploadListRow[] = [];

  function requireIdx(idx: number | undefined, label: string) {
    if (idx === undefined) {
      errors.push({ row: 0, message: `缺少列：${label}` });
    }
  }

  requireIdx(idxSampleName, "样品名称");
  requireIdx(idxSampleType, "样品类型");
  requireIdx(idxSeqReq, "测序要求");
  requireIdx(idxPrimerType, "引物类型");
  requireIdx(idxPrimerName, "引物名称");

  if (errors.length > 0) return { rows: [], errors };

  const seenRowKeys = new Set<string>();

  for (let i = headerIdx + 1; i < rawRows.length; i++) {
    const r = rawRows[i] ?? [];
    if (isEmptyDataRow(r)) continue;

    const excelRowNumber = i + 1;

    const sampleName = cellToString(r[idxSampleName!]);
    const sampleType = cellToString(r[idxSampleType!]);
    const sequencingRequirement = cellToString(r[idxSeqReq!]);

    const primerType = normalizePrimerType(cellToString(r[idxPrimerType!]));
    const primerName = cellToString(r[idxPrimerName!]);

    const resistance = idxResistance === undefined
      ? undefined
      : cellToString(r[idxResistance]);
    const vectorName = idxVector === undefined
      ? undefined
      : cellToString(r[idxVector]);
    const fragmentLengthBp = idxFragLen === undefined
      ? undefined
      : cellToInt(r[idxFragLen]);
    const sampleNote = idxNote === undefined
      ? undefined
      : cellToString(r[idxNote]);

    let primerSequence = idxPrimerSeq === undefined
      ? undefined
      : cellToString(r[idxPrimerSeq]);

    // required fields
    if (!sampleName) {
      errors.push({ row: excelRowNumber, field: "样品名称", message: "必填" });
    }
    if (!sampleType) {
      errors.push({ row: excelRowNumber, field: "样品类型", message: "必填" });
    }
    if (!sequencingRequirement) {
      errors.push({ row: excelRowNumber, field: "测序要求", message: "必填" });
    }
    if (!primerType) {
      errors.push({ row: excelRowNumber, field: "引物类型", message: "必填" });
    }
    if (!primerName) {
      errors.push({ row: excelRowNumber, field: "引物名称", message: "必填" });
    }

    // conditional required fields
    if (sampleType.includes("菌") && !resistance) {
      errors.push({ row: excelRowNumber, field: "抗性", message: "菌样必填" });
    }
    if (sampleType.includes("PCR") && fragmentLengthBp === undefined) {
      errors.push({
        row: excelRowNumber,
        field: "片段长度",
        message: "PCR样品必填",
      });
    }

    if (primerType === "合成" && !primerSequence) {
      errors.push({
        row: excelRowNumber,
        field: "引物序列",
        message: "合成引物必填",
      });
    }

    if (primerType === "通用" && !primerSequence) {
      const lookedUp = commonPrimerMap.get(primerName);
      if (lookedUp) primerSequence = lookedUp;
    }

    const rowKey = `${sampleName}||${primerType}||${primerName}`;
    if (sampleName && primerType && primerName) {
      if (seenRowKeys.has(rowKey)) {
        errors.push({
          row: excelRowNumber,
          message: "同一文件内出现重复的 Sample×Primer 反应",
        });
      } else {
        seenRowKeys.add(rowKey);
      }
    }

    rows.push({
      sampleName,
      sampleType,
      resistance: resistance || undefined,
      vectorName: vectorName || undefined,
      fragmentLengthBp,
      sampleNote: sampleNote || undefined,
      sequencingRequirement,
      primerType,
      primerName,
      primerSequence: primerSequence || undefined,
      excelRowNumber,
    });
  }

  return { rows, errors };
}
