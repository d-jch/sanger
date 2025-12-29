import postgres from "postgres";
import { join } from "jsr:@std/path@^1.1.4/join";

const DATABASE_URL = Deno.env.get("DATABASE_URL");
if (!DATABASE_URL) {
  console.error("Missing env var DATABASE_URL");
  Deno.exit(1);
}

const DATABASE_URL_REQUIRED = DATABASE_URL;

const MIGRATIONS_DIR = join(Deno.cwd(), "db", "migrations");

async function ensureSchemaMigrationsTable(sql: postgres.Sql) {
  await sql`
    CREATE TABLE IF NOT EXISTS schema_migrations (
      name TEXT PRIMARY KEY,
      applied_at TIMESTAMPTZ NOT NULL DEFAULT now()
    )
  `;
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

async function getApplied(sql: postgres.Sql): Promise<Set<string>> {
  const rows = await sql<{ name: string }[]>`
    SELECT name FROM schema_migrations
  `;
  return new Set(rows.map((r) => r.name));
}

async function applyMigration(sql: postgres.Sql, name: string) {
  const sqlPath = join(MIGRATIONS_DIR, name);
  const migrationSql = await Deno.readTextFile(sqlPath);

  await sql.begin(async (tx) => {
    await tx.unsafe(migrationSql);
    await tx`
      INSERT INTO schema_migrations(name) VALUES (${name})
    `;
  });

  console.log(`Applied ${name}`);
}

async function main() {
  const sql = postgres(DATABASE_URL_REQUIRED, { max: 5 });

  await ensureSchemaMigrationsTable(sql);
  const applied = await getApplied(sql);
  const migrations = await listMigrations();

  const pending = migrations.filter((m) => !applied.has(m));
  if (pending.length === 0) {
    console.log("No pending migrations");
    await sql.end();
    return;
  }

  for (const m of pending) {
    await applyMigration(sql, m);
  }

  await sql.end();
}

if (import.meta.main) {
  await main();
}
