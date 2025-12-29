import postgres, { type ReservedSql, type Sql } from "postgres";

const DATABASE_URL = Deno.env.get("DATABASE_URL");
if (!DATABASE_URL) {
  throw new Error("Missing env var DATABASE_URL");
}

export const db = postgres(DATABASE_URL, {
  max: 10,
});

export type DbClient = {
  queryObject: <T>(
    strings: TemplateStringsArray,
    ...values: unknown[]
  ) => Promise<{ rows: T[] }>;
  queryArray: (sqlText: string) => Promise<void>;
  array: Sql["array"];
  unsafe: Sql["unsafe"];
};

function wrapSql(sql: Sql): DbClient {
  return {
    queryObject: async <T>(
      strings: TemplateStringsArray,
      ...values: unknown[]
    ) => {
      const tag = sql as unknown as (
        strings: TemplateStringsArray,
        ...values: unknown[]
      ) => unknown;
      const rows = await (tag(strings, ...values) as Promise<T[]>);
      return { rows };
    },
    queryArray: async (sqlText: string) => {
      await sql.unsafe(sqlText);
    },
    array: sql.array.bind(sql),
    unsafe: sql.unsafe.bind(sql),
  };
}

export async function withDbClient<T>(
  fn: (client: DbClient) => Promise<T>,
): Promise<T> {
  const reserved: ReservedSql = await db.reserve();
  const client = wrapSql(reserved);
  try {
    return await fn(client);
  } finally {
    await reserved.release();
  }
}
