import type { PoolClient } from "@db/postgres";

export interface ReactionListItem {
  reactionCode: string;
  createdAt: string;

  submittedAt?: string;
  receivedAt?: string;
  completedAt?: string;

  applicantName?: string;
  userId?: string;

  sampleCode: string;
  sampleName: string;
  sampleType: string;

  sequencingRequirement: string;

  primerType: string;
  primerName: string;

  resultCount: number;
  latestResultPath?: string;
  latestResultName?: string;
}

export async function listReactionsForUser(
  client: PoolClient,
  opts: { userId: string; limit: number },
): Promise<ReactionListItem[]> {
  const res = await client.queryObject<{
    reaction_code: string;
    created_at: string;

    submitted_at: string | null;
    completed_at: string | null;

    sample_code: string;
    user_id: string | null;
    applicant_name: string | null;
    received_at: string | null;
    sample_name: string;
    sample_type: string;

    sequencing_requirement: string;

    primer_type: string;
    primer_name: string;

    result_count: number;
    latest_result_path: string | null;
    latest_result_name: string | null;
  }>`
    SELECT
      r.reaction_code,
      r.created_at,

      r.submitted_at,
      r.completed_at,

      s.sample_code,
      s.user_id,
      s.applicant_name,
      s.received_at,
      s.sample_name,
      s.sample_type,

      r.sequencing_requirement,
      r.primer_type,
      r.primer_name,

      (SELECT count(*)::int FROM result rr WHERE rr.reaction_id = r.id) AS result_count,
      (
        SELECT rr.stored_path
        FROM result rr
        WHERE rr.reaction_id = r.id
        ORDER BY rr.uploaded_at DESC
        LIMIT 1
      ) AS latest_result_path,
      (
        SELECT rr.original_filename
        FROM result rr
        WHERE rr.reaction_id = r.id
        ORDER BY rr.uploaded_at DESC
        LIMIT 1
      ) AS latest_result_name
    FROM reaction r
    JOIN sample s ON s.id = r.sample_id
    WHERE s.user_id = ${opts.userId}
    ORDER BY r.created_at DESC
    LIMIT ${opts.limit}
  `;

  return res.rows.map((r) => ({
    reactionCode: r.reaction_code,
    createdAt: r.created_at,
    submittedAt: r.submitted_at ?? undefined,
    receivedAt: r.received_at ?? undefined,
    completedAt: r.completed_at ?? undefined,
    sampleCode: r.sample_code,
    userId: r.user_id ?? undefined,
    applicantName: r.applicant_name ?? undefined,
    sampleName: r.sample_name,
    sampleType: r.sample_type,
    sequencingRequirement: r.sequencing_requirement,
    primerType: r.primer_type,
    primerName: r.primer_name,
    resultCount: r.result_count,
    latestResultPath: r.latest_result_path ?? undefined,
    latestResultName: r.latest_result_name ?? undefined,
  }));
}

export async function listReactions(
  client: PoolClient,
  opts: { limit: number },
): Promise<ReactionListItem[]> {
  const res = await client.queryObject<{
    reaction_code: string;
    created_at: string;

    submitted_at: string | null;
    completed_at: string | null;

    sample_code: string;
    user_id: string | null;
    applicant_name: string | null;
    received_at: string | null;
    sample_name: string;
    sample_type: string;

    sequencing_requirement: string;

    primer_type: string;
    primer_name: string;

    result_count: number;
    latest_result_path: string | null;
    latest_result_name: string | null;
  }>`
    SELECT
      r.reaction_code,
      r.created_at,

      r.submitted_at,
      r.completed_at,

      s.sample_code,
      s.user_id,
      s.applicant_name,
      s.received_at,
      s.sample_name,
      s.sample_type,

      r.sequencing_requirement,
      r.primer_type,
      r.primer_name,

      (SELECT count(*)::int FROM result rr WHERE rr.reaction_id = r.id) AS result_count,
      (
        SELECT rr.stored_path
        FROM result rr
        WHERE rr.reaction_id = r.id
        ORDER BY rr.uploaded_at DESC
        LIMIT 1
      ) AS latest_result_path,
      (
        SELECT rr.original_filename
        FROM result rr
        WHERE rr.reaction_id = r.id
        ORDER BY rr.uploaded_at DESC
        LIMIT 1
      ) AS latest_result_name
    FROM reaction r
    JOIN sample s ON s.id = r.sample_id
    WHERE r.submitted_at IS NOT NULL
    ORDER BY r.created_at DESC
    LIMIT ${opts.limit}
  `;

  return res.rows.map((r) => ({
    reactionCode: r.reaction_code,
    createdAt: r.created_at,
    submittedAt: r.submitted_at ?? undefined,
    receivedAt: r.received_at ?? undefined,
    completedAt: r.completed_at ?? undefined,
    sampleCode: r.sample_code,
    userId: r.user_id ?? undefined,
    applicantName: r.applicant_name ?? undefined,
    sampleName: r.sample_name,
    sampleType: r.sample_type,
    sequencingRequirement: r.sequencing_requirement,
    primerType: r.primer_type,
    primerName: r.primer_name,
    resultCount: r.result_count,
    latestResultPath: r.latest_result_path ?? undefined,
    latestResultName: r.latest_result_name ?? undefined,
  }));
}

export async function listReactionsByCodes(
  client: PoolClient,
  reactionCodes: string[],
): Promise<ReactionListItem[]> {
  if (reactionCodes.length === 0) return [];
  const res = await client.queryObject<{
    reaction_code: string;
    created_at: string;
    submitted_at: string | null;
    completed_at: string | null;

    sample_code: string;
    user_id: string | null;
    applicant_name: string | null;
    received_at: string | null;
    sample_name: string;
    sample_type: string;

    sequencing_requirement: string;

    primer_type: string;
    primer_name: string;

    result_count: number;
    latest_result_path: string | null;
    latest_result_name: string | null;
  }>`
    SELECT
      r.reaction_code,
      r.created_at,
      r.submitted_at,
      r.completed_at,

      s.sample_code,
      s.user_id,
      s.applicant_name,
      s.received_at,
      s.sample_name,
      s.sample_type,

      r.sequencing_requirement,
      r.primer_type,
      r.primer_name,

      (SELECT count(*)::int FROM result rr WHERE rr.reaction_id = r.id) AS result_count,
      (
        SELECT rr.stored_path
        FROM result rr
        WHERE rr.reaction_id = r.id
        ORDER BY rr.uploaded_at DESC
        LIMIT 1
      ) AS latest_result_path,
      (
        SELECT rr.original_filename
        FROM result rr
        WHERE rr.reaction_id = r.id
        ORDER BY rr.uploaded_at DESC
        LIMIT 1
      ) AS latest_result_name
    FROM reaction r
    JOIN sample s ON s.id = r.sample_id
    WHERE r.reaction_code = ANY(${reactionCodes}::text[])
    ORDER BY r.created_at DESC
  `;

  return res.rows.map((r) => ({
    reactionCode: r.reaction_code,
    createdAt: r.created_at,
    submittedAt: r.submitted_at ?? undefined,
    completedAt: r.completed_at ?? undefined,
    receivedAt: r.received_at ?? undefined,
    applicantName: r.applicant_name ?? undefined,
    userId: r.user_id ?? undefined,
    sampleCode: r.sample_code,
    sampleName: r.sample_name,
    sampleType: r.sample_type,
    sequencingRequirement: r.sequencing_requirement,
    primerType: r.primer_type,
    primerName: r.primer_name,
    resultCount: r.result_count,
    latestResultPath: r.latest_result_path ?? undefined,
    latestResultName: r.latest_result_name ?? undefined,
  }));
}

export async function findReactionOrSampleByCode(
  client: PoolClient,
  code: string,
): Promise<
  { kind: "reaction"; reactionCode: string } | {
    kind: "sample";
    sampleCode: string;
  } | null
> {
  const r = await client.queryObject<{ reaction_code: string }>`
    SELECT reaction_code
    FROM reaction
    WHERE reaction_code = ${code}
    LIMIT 1
  `;
  if (r.rows[0]?.reaction_code) {
    return { kind: "reaction", reactionCode: r.rows[0].reaction_code };
  }

  const s = await client.queryObject<{ sample_code: string }>`
    SELECT sample_code
    FROM sample
    WHERE sample_code = ${code}
    LIMIT 1
  `;
  if (s.rows[0]?.sample_code) {
    return { kind: "sample", sampleCode: s.rows[0].sample_code };
  }

  return null;
}
