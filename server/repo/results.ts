import type { PoolClient } from "@db/postgres";

export async function insertResultAndMarkDone(
  client: PoolClient,
  reactionCode: string,
  file: {
    originalFilename: string;
    storedPath: string;
    mimeType?: string;
    sizeBytes: number;
  },
): Promise<{ ok: true } | { ok: false; reason: "reaction_not_found" }> {
  await client.queryArray("BEGIN");
  try {
    const reaction = await client.queryObject<{ id: string }>`
      SELECT id
      FROM reaction
      WHERE reaction_code = ${reactionCode}
      LIMIT 1
    `;

    const reactionId = reaction.rows[0]?.id;
    if (!reactionId) {
      await client.queryArray("ROLLBACK");
      return { ok: false, reason: "reaction_not_found" };
    }

    await client.queryObject`
      INSERT INTO result (
        reaction_id,
        original_filename,
        stored_path,
        mime_type,
        size_bytes
      ) VALUES (
        ${reactionId},
        ${file.originalFilename},
        ${file.storedPath},
        ${file.mimeType ?? null},
        ${file.sizeBytes}
      )
    `;

    await client.queryObject`
      UPDATE reaction
      SET
        completed_at = COALESCE(completed_at, now())
      WHERE id = ${reactionId}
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
