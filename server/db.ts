import { Pool, type PoolClient } from "@db/postgres";

const DATABASE_URL = Deno.env.get("DATABASE_URL");
if (!DATABASE_URL) {
  throw new Error("Missing env var DATABASE_URL");
}

export const dbPool = new Pool(DATABASE_URL, 10, true);

export async function withDbClient<T>(
  fn: (client: PoolClient) => Promise<T>,
): Promise<T> {
  const client = await dbPool.connect();
  try {
    return await fn(client);
  } finally {
    client.release();
  }
}
