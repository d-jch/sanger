import type { PoolClient } from "@db/postgres";
import { generateReactionCode, generateSampleCode } from "../codes.ts";
import type { UploadListRow } from "../excel/import.ts";

export interface CreatedReaction {
  reactionCode: string;
  sampleCode: string;
}

export interface SingleSubmissionReactionInput {
  sequencingRequirement: string;
  primerType: string;
  primerName: string;
  primerSequence?: string;
}

export interface SingleSubmissionInput {
  userId: string;
  applicantName?: string;
  sampleName: string;
  sampleType: string;
  concentrationNgUl?: number;
  volumeUl?: number;
  resistance?: string;
  vectorName?: string;
  fragmentLengthBp?: number;
  sampleNote?: string;
  reactions: SingleSubmissionReactionInput[];
}

function sampleKey(r: UploadListRow): string {
  return [
    r.sampleName,
    r.sampleType,
    r.resistance ?? "",
    r.vectorName ?? "",
    String(r.fragmentLengthBp ?? ""),
    r.sampleNote ?? "",
  ].join("|");
}

export async function insertExcelSubmission(
  client: PoolClient,
  rows: UploadListRow[],
  opts: { userId: string; applicantName?: string },
): Promise<
  {
    samplesCreated: number;
    reactionsCreated: number;
    created: CreatedReaction[];
  }
> {
  const now = new Date();

  await client.queryArray("BEGIN");
  try {
    const sampleIdByKey = new Map<string, { id: string; code: string }>();

    for (const r of rows) {
      const key = sampleKey(r);
      if (sampleIdByKey.has(key)) continue;

      const sampleCode = generateSampleCode(now);
      const res = await client.queryObject<{ id: string }>`
				INSERT INTO sample (
					sample_code,
					user_id,
					applicant_name,
					sample_name,
					sample_type,
					resistance,
					vector_name,
					fragment_length_bp,
					sample_note
				) VALUES (
					${sampleCode},
					${opts.userId},
					${opts.applicantName ?? opts.userId},
					${r.sampleName},
					${r.sampleType},
					${r.resistance ?? null},
					${r.vectorName ?? null},
					${r.fragmentLengthBp ?? null},
					${r.sampleNote ?? null}
				)
				RETURNING id
			`;

      const id = res.rows[0]?.id;
      if (!id) throw new Error("Failed to insert sample");
      sampleIdByKey.set(key, { id, code: sampleCode });
    }

    const created: CreatedReaction[] = [];

    for (const r of rows) {
      const key = sampleKey(r);
      const sample = sampleIdByKey.get(key);
      if (!sample) throw new Error("Sample not found for row");

      const reactionCode = generateReactionCode(now);

      await client.queryObject`
				INSERT INTO reaction (
					reaction_code,
					sample_id,
					sequencing_requirement,
					primer_type,
					primer_name,
					primer_sequence
				) VALUES (
					${reactionCode},
					${sample.id},
					${r.sequencingRequirement},
					${r.primerType},
					${r.primerName},
					${r.primerSequence ?? null}
				)
			`;

      created.push({ reactionCode, sampleCode: sample.code });
    }

    await client.queryArray("COMMIT");

    return {
      samplesCreated: sampleIdByKey.size,
      reactionsCreated: rows.length,
      created,
    };
  } catch (err) {
    try {
      await client.queryArray("ROLLBACK");
    } catch {
      // ignore
    }
    throw err;
  }
}

export async function insertSingleSubmission(
  client: PoolClient,
  input: SingleSubmissionInput,
): Promise<{ sampleCode: string; created: CreatedReaction[] }> {
  const now = new Date();

  await client.queryArray("BEGIN");
  try {
    const sampleCode = generateSampleCode(now);
    const sample = await client.queryObject<{ id: string }>`
			INSERT INTO sample (
				sample_code,
				user_id,
				applicant_name,
				sample_name,
				sample_type,
				concentration_ng_ul,
				volume_ul,
				resistance,
				vector_name,
				fragment_length_bp,
				sample_note
			) VALUES (
				${sampleCode},
				${input.userId},
				${input.applicantName ?? input.userId},
				${input.sampleName},
				${input.sampleType},
				${input.concentrationNgUl ?? null},
				${input.volumeUl ?? null},
				${input.resistance ?? null},
				${input.vectorName ?? null},
				${input.fragmentLengthBp ?? null},
				${input.sampleNote ?? null}
			)
			RETURNING id
		`;

    const sampleId = sample.rows[0]?.id;
    if (!sampleId) throw new Error("Failed to insert sample");

    const created: CreatedReaction[] = [];
    for (const r of input.reactions) {
      const reactionCode = generateReactionCode(now);
      await client.queryObject`
				INSERT INTO reaction (
					reaction_code,
					sample_id,
					sequencing_requirement,
					primer_type,
					primer_name,
					primer_sequence
				) VALUES (
					${reactionCode},
					${sampleId},
					${r.sequencingRequirement},
					${r.primerType},
					${r.primerName},
					${r.primerSequence ?? null}
				)
			`;
      created.push({ reactionCode, sampleCode });
    }

    await client.queryArray("COMMIT");
    return { sampleCode, created };
  } catch (err) {
    try {
      await client.queryArray("ROLLBACK");
    } catch {
      // ignore
    }
    throw err;
  }
}
