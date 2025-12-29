import type { PoolClient } from "@db/postgres";

export type CommonPrimer = {
  id: string;
  name: string;
  sequence: string;
};

export async function listCommonPrimers(
  client: PoolClient,
): Promise<CommonPrimer[]> {
  const res = await client.queryObject<CommonPrimer>`
    SELECT id::text as id, name, sequence
    FROM common_primer
    ORDER BY name ASC
  `;
  return res.rows;
}

export async function getCommonPrimersByNames(
  client: PoolClient,
  names: string[],
): Promise<CommonPrimer[]> {
  const cleaned = Array.from(
    new Set(names.map((n) => n.trim()).filter(Boolean)),
  );
  if (cleaned.length === 0) return [];

  const res = await client.queryObject<CommonPrimer>`
    SELECT id::text as id, name, sequence
    FROM common_primer
    WHERE name = ANY(${cleaned}::text[])
  `;
  return res.rows;
}

export async function upsertCommonPrimer(
  client: PoolClient,
  input: {
    name: string;
    sequence: string;
  },
): Promise<void> {
  const name = input.name.trim();
  const sequence = input.sequence.trim();
  if (!name || !sequence) return;

  await client.queryObject`
    INSERT INTO common_primer (name, sequence)
    VALUES (${name}, ${sequence})
    ON CONFLICT (name) DO UPDATE
      SET sequence = EXCLUDED.sequence
  `;
}

export async function countCommonPrimers(client: PoolClient): Promise<number> {
  const res = await client.queryObject<{ count: string }>`
    SELECT COUNT(*)::text as count FROM common_primer
  `;
  return Number(res.rows[0]?.count ?? 0);
}
