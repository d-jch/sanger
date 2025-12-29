import { Pool } from "@db/postgres";

const DATABASE_URL = Deno.env.get("DATABASE_URL");
if (!DATABASE_URL) {
  console.error("Missing env var DATABASE_URL");
  Deno.exit(1);
}

async function main() {
  const pool = new Pool(DATABASE_URL, 1, true);
  const client = await pool.connect();
  try {
    // Reset everything in public schema (tables, types, etc.)
    await client.queryArray("BEGIN");
    await client.queryArray("DROP SCHEMA IF EXISTS public CASCADE");
    await client.queryArray("CREATE SCHEMA public");
    await client.queryArray("GRANT ALL ON SCHEMA public TO public");
    await client.queryArray("COMMIT");
    console.log("Reset database schema: public");
  } catch (err) {
    try {
      await client.queryArray("ROLLBACK");
    } catch {
      // ignore
    }
    throw err;
  } finally {
    client.release();
    await pool.end();
  }
}

if (import.meta.main) {
  await main();
}
