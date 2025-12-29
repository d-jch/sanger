import { Pool } from "@db/postgres";
import { join } from "jsr:@std/path@^1.1.4/join";

const DATABASE_URL = Deno.env.get("DATABASE_URL");
if (!DATABASE_URL) {
  console.error("Missing env var DATABASE_URL");
  Deno.exit(1);
}

const MIGRATIONS_DIR = join(Deno.cwd(), "db", "migrations");

async function ensureSchemaMigrationsTable(pool: Pool) {
  const client = await pool.connect();
  try {
    await client.queryObject`
      CREATE TABLE IF NOT EXISTS schema_migrations (
        name TEXT PRIMARY KEY,
        applied_at TIMESTAMPTZ NOT NULL DEFAULT now()
      )
    `;
  } finally {
    client.release();
  }
}

function isSqlFile(name: string): boolean {
  return name.toLowerCase().endsWith(".sql");
}

async function listMigrations(): Promise<string[]> {
  const names: string[] = [];
  for await (const entry of Deno.readDir(MIGRATIONS_DIR)) {
    if (entry.isFile && isSqlFile(entry.name)) names.push(entry.name);
  }
  names.sort();
  return names;
}

async function getApplied(pool: Pool): Promise<Set<string>> {
  const client = await pool.connect();
  try {
    const res = await client.queryObject<{ name: string }>`
      SELECT name FROM schema_migrations
    `;
    return new Set(res.rows.map((r) => r.name));
  } finally {
    client.release();
  }
}

async function applyMigration(pool: Pool, name: string) {
  const sqlPath = join(MIGRATIONS_DIR, name);
  const sql = await Deno.readTextFile(sqlPath);

  const client = await pool.connect();
  try {
    await client.queryArray("BEGIN");
    await client.queryArray(sql);
    await client.queryObject`
      INSERT INTO schema_migrations(name) VALUES (${name})
    `;
    await client.queryArray("COMMIT");
    console.log(`Applied ${name}`);
  } catch (err) {
    try {
      await client.queryArray("ROLLBACK");
    } catch {
      // ignore
    }
    throw err;
  } finally {
    client.release();
  }
}

async function main() {
  const pool = new Pool(DATABASE_URL, 5, true);

  await ensureSchemaMigrationsTable(pool);
  const applied = await getApplied(pool);
  const migrations = await listMigrations();

  const pending = migrations.filter((m) => !applied.has(m));
  if (pending.length === 0) {
    console.log("No pending migrations");
    await pool.end();
    return;
  }

  for (const m of pending) {
    await applyMigration(pool, m);
  }

  await pool.end();
}

if (import.meta.main) {
  await main();
}
