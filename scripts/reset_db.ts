import postgres from "postgres";

const DATABASE_URL = Deno.env.get("DATABASE_URL");
if (!DATABASE_URL) {
  console.error("Missing env var DATABASE_URL");
  Deno.exit(1);
}

const DATABASE_URL_REQUIRED = DATABASE_URL;

async function main() {
  try {
    const sql = postgres(DATABASE_URL_REQUIRED, { max: 1 });
    // Reset everything in public schema (tables, types, etc.)
    await sql.begin(async (tx) => {
      await tx`DROP SCHEMA IF EXISTS public CASCADE`;
      await tx`CREATE SCHEMA public`;
      await tx`GRANT ALL ON SCHEMA public TO public`;
    });
    await sql.end();
    console.log("Reset database schema: public");
  } catch (err) {
    throw err;
  }
}

if (import.meta.main) {
  await main();
}
