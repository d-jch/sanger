import type { DbClient } from "../db.ts";
import { generateReactionCode } from "../codes.ts";

export interface SampleWithReactions {
  sampleCode: string;
  applicantName?: string;
  userId?: string;
  sampleName: string;
  sampleType: string;
  concentrationNgUl?: number;
  volumeUl?: number;
  createdAt: string;
  receivedAt?: string;
  reactions: Array<{
    reactionCode: string;
    primerName: string;
    primerType: string;
    submittedAt?: string;
    completedAt?: string;
  }>;
}

export interface SampleDetail {
  sampleCode: string;
  applicantName?: string;
  userId?: string;
  sampleName: string;
  sampleType: string;
  concentrationNgUl?: number;
  volumeUl?: number;
  resistance?: string;
  vectorName?: string;
  fragmentLengthBp?: number;
  sampleNote?: string;
  createdAt: string;
  receivedAt?: string;
  reactions: Array<{
    reactionCode: string;
    sequencingRequirement: string;
    primerType: string;
    primerName: string;
    primerSequence?: string;
    submittedAt?: string;
    completedAt?: string;
  }>;
}

export async function listSamplesWithReactions(
  client: DbClient,
  opts: { limitSamples: number; userId: string },
): Promise<SampleWithReactions[]> {
  const samples = await client.queryObject<{
    id: string;
    sample_code: string;
    user_id: string | null;
    applicant_name: string | null;
    sample_name: string;
    sample_type: string;
    concentration_ng_ul: number | null;
    volume_ul: number | null;
    created_at: string;
    received_at: string | null;
  }>`
    SELECT id, sample_code, user_id, applicant_name, sample_name, sample_type, concentration_ng_ul, volume_ul, created_at, received_at
    FROM sample
    WHERE user_id = ${opts.userId}
    ORDER BY created_at DESC
    LIMIT ${opts.limitSamples}
  `;

  if (samples.rows.length === 0) return [];

  const sampleIds = samples.rows.map((s) => s.id);

  const reactions = await client.queryObject<{
    sample_id: string;
    reaction_code: string;
    primer_name: string;
    primer_type: string;
    submitted_at: string | null;
    completed_at: string | null;
  }>`
    SELECT sample_id, reaction_code, primer_name, primer_type, submitted_at, completed_at
    FROM reaction
    WHERE sample_id = ANY(${client.array(sampleIds, 2950)})
    ORDER BY created_at ASC
  `;

  const bySample = new Map<string, SampleWithReactions>();
  for (const s of samples.rows) {
    bySample.set(s.id, {
      sampleCode: s.sample_code,
      applicantName: s.applicant_name ?? undefined,
      userId: s.user_id ?? undefined,
      sampleName: s.sample_name,
      sampleType: s.sample_type,
      concentrationNgUl: s.concentration_ng_ul ?? undefined,
      volumeUl: s.volume_ul ?? undefined,
      createdAt: s.created_at,
      receivedAt: s.received_at ?? undefined,
      reactions: [],
    });
  }

  for (const r of reactions.rows) {
    const entry = bySample.get(r.sample_id);
    if (!entry) continue;
    entry.reactions.push({
      reactionCode: r.reaction_code,
      primerName: r.primer_name,
      primerType: r.primer_type,
      submittedAt: r.submitted_at ?? undefined,
      completedAt: r.completed_at ?? undefined,
    });
  }

  return Array.from(bySample.values());
}

export async function getSampleDetail(
  client: DbClient,
  input: { sampleCode: string; userId: string },
): Promise<SampleDetail | null> {
  const s = await client.queryObject<{
    id: string;
    sample_code: string;
    user_id: string | null;
    applicant_name: string | null;
    sample_name: string;
    sample_type: string;
    concentration_ng_ul: number | null;
    volume_ul: number | null;
    resistance: string | null;
    vector_name: string | null;
    fragment_length_bp: number | null;
    sample_note: string | null;
    created_at: string;
    received_at: string | null;
  }>`
    SELECT
      id,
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
      sample_note,
      created_at,
      received_at
    FROM sample
    WHERE sample_code = ${input.sampleCode}
      AND user_id = ${input.userId}
    LIMIT 1
  `;

  const row = s.rows[0];
  if (!row) return null;

  const r = await client.queryObject<{
    reaction_code: string;
    sequencing_requirement: string;
    primer_type: string;
    primer_name: string;
    primer_sequence: string | null;
    submitted_at: string | null;
    completed_at: string | null;
  }>`
    SELECT
      reaction_code,
      sequencing_requirement,
      primer_type,
      primer_name,
      primer_sequence,
      submitted_at,
      completed_at
    FROM reaction
    WHERE sample_id = ${row.id}
    ORDER BY created_at ASC
  `;

  return {
    sampleCode: row.sample_code,
    applicantName: row.applicant_name ?? undefined,
    userId: row.user_id ?? undefined,
    sampleName: row.sample_name,
    sampleType: row.sample_type,
    concentrationNgUl: row.concentration_ng_ul ?? undefined,
    volumeUl: row.volume_ul ?? undefined,
    resistance: row.resistance ?? undefined,
    vectorName: row.vector_name ?? undefined,
    fragmentLengthBp: row.fragment_length_bp ?? undefined,
    sampleNote: row.sample_note ?? undefined,
    createdAt: row.created_at,
    receivedAt: row.received_at ?? undefined,
    reactions: r.rows.map((x) => ({
      reactionCode: x.reaction_code,
      sequencingRequirement: x.sequencing_requirement,
      primerType: x.primer_type,
      primerName: x.primer_name,
      primerSequence: x.primer_sequence ?? undefined,
      submittedAt: x.submitted_at ?? undefined,
      completedAt: x.completed_at ?? undefined,
    })),
  };
}

export async function isSampleFullyDraft(
  client: DbClient,
  input: { sampleCode: string; userId: string },
): Promise<boolean> {
  const res = await client.queryObject<{ non_draft: number }>`
    SELECT count(*)::int AS non_draft
    FROM reaction r
    JOIN sample s ON s.id = r.sample_id
    WHERE s.sample_code = ${input.sampleCode}
      AND s.user_id = ${input.userId}
      AND r.submitted_at IS NOT NULL
  `;
  return (res.rows[0]?.non_draft ?? 0) === 0;
}

export async function updateSampleDraft(
  client: DbClient,
  input: { sampleCode: string; userId: string },
  patch: {
    sampleName: string;
    sampleType: string;
    concentrationNgUl?: number;
    volumeUl?: number;
    resistance?: string;
    vectorName?: string;
    fragmentLengthBp?: number;
    sampleNote?: string;
    reactions?: Array<{
      reactionCode?: string;
      primerType: string;
      primerName: string;
      primerSequence?: string;
    }>;
  },
): Promise<
  | { ok: true }
  | {
    ok: false;
    reason: "not_found" | "not_draft" | "invalid";
    message?: string;
  }
> {
  await client.queryArray("BEGIN");
  try {
    const exists = await client.queryObject<{ id: string }>`
      SELECT id FROM sample WHERE sample_code = ${input.sampleCode} AND user_id = ${input.userId} LIMIT 1
    `;
    const sampleId = exists.rows[0]?.id;
    if (!sampleId) {
      await client.queryArray("ROLLBACK");
      return { ok: false, reason: "not_found" };
    }

    const draftOk = await isSampleFullyDraft(client, input);
    if (!draftOk) {
      await client.queryArray("ROLLBACK");
      return { ok: false, reason: "not_draft" };
    }

    await client.queryObject`
      UPDATE sample
      SET
        sample_name = ${patch.sampleName},
        sample_type = ${patch.sampleType},
        concentration_ng_ul = ${patch.concentrationNgUl ?? null},
        volume_ul = ${patch.volumeUl ?? null},
        resistance = ${patch.resistance ?? null},
        vector_name = ${patch.vectorName ?? null},
        fragment_length_bp = ${patch.fragmentLengthBp ?? null},
        sample_note = ${patch.sampleNote ?? null}
      WHERE sample_code = ${input.sampleCode}
        AND user_id = ${input.userId}
    `;

    if (patch.reactions && patch.reactions.length > 0) {
      const current = await client.queryObject<{
        reaction_code: string;
        primer_type: string;
        primer_name: string;
        sequencing_requirement: string;
      }>`
        SELECT reaction_code, primer_type, primer_name, sequencing_requirement
        FROM reaction
        WHERE sample_id = ${sampleId}
      `;

      const primerTypeByReaction = new Map(
        current.rows.map((r) => [r.reaction_code, r.primer_type] as const),
      );

      const existingKeyByReaction = new Map(
        current.rows.map((r) =>
          [
            r.reaction_code,
            `${r.primer_type}|${r.primer_name}`,
          ] as const
        ),
      );

      const defaultSequencingRequirement = current.rows[0]
        ?.sequencing_requirement;
      if (!defaultSequencingRequirement) {
        await client.queryArray("ROLLBACK");
        return {
          ok: false,
          reason: "invalid",
          message: "无法新增引物：该样品缺少测序要求",
        };
      }

      const seen = new Set<string>();
      for (const r of patch.reactions) {
        const name = r.primerName.trim();
        if (!name) {
          await client.queryArray("ROLLBACK");
          return { ok: false, reason: "invalid", message: "引物名称 必填" };
        }

        const t = r.primerType.trim();
        if (!t) {
          await client.queryArray("ROLLBACK");
          return { ok: false, reason: "invalid", message: "引物类型 必填" };
        }

        if (t === "合成" && !(r.primerSequence ?? "").trim()) {
          await client.queryArray("ROLLBACK");
          return {
            ok: false,
            reason: "invalid",
            message: "引物序列：合成引物必填",
          };
        }

        if (r.reactionCode) {
          const primerType = primerTypeByReaction.get(r.reactionCode);
          if (!primerType) {
            await client.queryArray("ROLLBACK");
            return {
              ok: false,
              reason: "invalid",
              message: "反应不存在或不属于该样品",
            };
          }
          if (primerType !== t) {
            await client.queryArray("ROLLBACK");
            return {
              ok: false,
              reason: "invalid",
              message: "不允许修改引物类型",
            };
          }
        }

        const key = `${t}|${name}` as `${string}|${string}`;
        if (seen.has(key)) {
          await client.queryArray("ROLLBACK");
          return {
            ok: false,
            reason: "invalid",
            message: "引物重复：同一样品 + 引物类型 + 引物名称 不能重复",
          };
        }
        seen.add(key);
      }

      // Check duplicates against existing reactions after applying updates
      const finalKeys = new Map(existingKeyByReaction);
      for (const r of patch.reactions) {
        const name = r.primerName.trim();
        const t = r.primerType.trim();
        const key = `${t}|${name}` as `${string}|${string}`;
        if (r.reactionCode) {
          finalKeys.set(r.reactionCode, key);
        }
      }
      const keys = Array.from(finalKeys.values());
      const uniq = new Set(keys);
      if (uniq.size !== keys.length) {
        await client.queryArray("ROLLBACK");
        return {
          ok: false,
          reason: "invalid",
          message: "引物重复：同一样品 + 引物类型 + 引物名称 不能重复",
        };
      }

      for (const r of patch.reactions) {
        const name = r.primerName.trim();
        const t = r.primerType.trim();
        const seq = (r.primerSequence ?? "").trim() || undefined;

        if (r.reactionCode) {
          await client.queryObject`
            UPDATE reaction
            SET
              primer_name = ${name},
              primer_sequence = ${seq ?? null}
            WHERE reaction_code = ${r.reactionCode}
              AND sample_id = ${sampleId}
          `;
        } else {
          const reactionCode = generateReactionCode(new Date());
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
              ${defaultSequencingRequirement},
              ${t},
              ${name},
              ${seq ?? null}
            )
          `;
        }
      }
    }

    await client.queryArray("COMMIT");
    return { ok: true };
  } catch (err) {
    try {
      await client.queryArray("ROLLBACK");
    } catch {
      // ignore
    }
    throw err;
  }
}

export async function deleteSampleDraft(
  client: DbClient,
  input: { sampleCode: string; userId: string },
): Promise<{ ok: true } | { ok: false; reason: "not_found" | "not_draft" }> {
  await client.queryArray("BEGIN");
  try {
    const exists = await client.queryObject<{ id: string }>`
      SELECT id FROM sample WHERE sample_code = ${input.sampleCode} AND user_id = ${input.userId} LIMIT 1
    `;
    if (!exists.rows[0]?.id) {
      await client.queryArray("ROLLBACK");
      return { ok: false, reason: "not_found" };
    }

    const draftOk = await isSampleFullyDraft(client, input);
    if (!draftOk) {
      await client.queryArray("ROLLBACK");
      return { ok: false, reason: "not_draft" };
    }

    await client.queryObject`
      DELETE FROM sample
      WHERE sample_code = ${input.sampleCode}
        AND user_id = ${input.userId}
    `;

    await client.queryArray("COMMIT");
    return { ok: true };
  } catch (err) {
    try {
      await client.queryArray("ROLLBACK");
    } catch {
      // ignore
    }
    throw err;
  }
}

export async function submitSamples(
  client: DbClient,
  input: { sampleCodes: string[]; userId: string },
): Promise<{ updatedReactions: number }> {
  if (input.sampleCodes.length === 0) return { updatedReactions: 0 };
  const res = await client.queryObject<{ count: number }>`
    WITH updated AS (
      UPDATE reaction r
      SET
        submitted_at = COALESCE(r.submitted_at, now())
      FROM sample s
      WHERE r.sample_id = s.id
        AND s.sample_code = ANY(${client.array(input.sampleCodes, 25)})
        AND s.user_id = ${input.userId}
        AND r.submitted_at IS NULL
      RETURNING 1
    )
    SELECT count(*)::int AS count FROM updated
  `;

  return { updatedReactions: res.rows[0]?.count ?? 0 };
}

export async function listSubmittedSamplesForTechnician(
  client: DbClient,
  opts: { limitSamples: number },
): Promise<SampleWithReactions[]> {
  const samples = await client.queryObject<{
    id: string;
    sample_code: string;
    user_id: string | null;
    applicant_name: string | null;
    sample_name: string;
    sample_type: string;
    concentration_ng_ul: number | null;
    volume_ul: number | null;
    created_at: string;
    received_at: string | null;
  }>`
    SELECT DISTINCT s.id, s.sample_code, s.user_id, s.applicant_name, s.sample_name, s.sample_type, s.concentration_ng_ul, s.volume_ul, s.created_at, s.received_at
    FROM sample s
    JOIN reaction r ON r.sample_id = s.id
    WHERE r.submitted_at IS NOT NULL
    ORDER BY s.created_at DESC
    LIMIT ${opts.limitSamples}
  `;

  if (samples.rows.length === 0) return [];

  const sampleIds = samples.rows.map((s) => s.id);

  const reactions = await client.queryObject<{
    sample_id: string;
    reaction_code: string;
    primer_name: string;
    primer_type: string;
    submitted_at: string | null;
    completed_at: string | null;
  }>`
    SELECT sample_id, reaction_code, primer_name, primer_type, submitted_at, completed_at
    FROM reaction
    WHERE sample_id = ANY(${client.array(sampleIds, 2950)})
    ORDER BY created_at ASC
  `;

  const bySample = new Map<string, SampleWithReactions>();
  for (const s of samples.rows) {
    bySample.set(s.id, {
      sampleCode: s.sample_code,
      applicantName: s.applicant_name ?? s.user_id ?? undefined,
      userId: s.user_id ?? undefined,
      sampleName: s.sample_name,
      sampleType: s.sample_type,
      concentrationNgUl: s.concentration_ng_ul ?? undefined,
      volumeUl: s.volume_ul ?? undefined,
      createdAt: s.created_at,
      receivedAt: s.received_at ?? undefined,
      reactions: [],
    });
  }

  for (const r of reactions.rows) {
    const entry = bySample.get(r.sample_id);
    if (!entry) continue;
    entry.reactions.push({
      reactionCode: r.reaction_code,
      primerName: r.primer_name,
      primerType: r.primer_type,
      submittedAt: r.submitted_at ?? undefined,
      completedAt: r.completed_at ?? undefined,
    });
  }

  return Array.from(bySample.values());
}
