import "server-only";
import { Pool, type PoolClient } from "pg";

/**
 * Postgres client with the same call shapes the code used with Neon's HTTP driver:
 *   sql`SELECT … ${value}`              -> rows
 *   sql.query("SELECT … $1", [value])   -> rows
 *   sql.transaction([sql.query(…), …])  -> runs the queries in one transaction
 * Queries are lazy: they run when awaited, so they can be built first and handed to transaction().
 * Dates are selected as ::text and numerics as ::float8 so rows hold plain strings/numbers.
 *
 * Works with any Postgres (the Google Cloud server in production, Neon locally). `sslmode=require` means
 * "encrypt" as in libpq: the server's certificate is not verified (the production server is only reachable
 * on the private network and uses a self-signed certificate).
 * Without DATABASE_URL (builds) the pool is created but never connects; a query would fail loudly.
 */
type Row = Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any

function makePool() {
  const raw = process.env.DATABASE_URL || "postgresql://unset:unset@unset.invalid/unset";
  const url = new URL(raw);
  const mode = url.searchParams.get("sslmode");
  for (const p of ["sslmode", "channel_binding", "sslrootcert"]) url.searchParams.delete(p);
  return new Pool({
    connectionString: url.toString(),
    ssl: mode && mode !== "disable" ? { rejectUnauthorized: mode === "verify-full" || mode === "verify-ca" } : undefined,
    max: Number(process.env.DB_POOL_MAX || 5),
    idleTimeoutMillis: 30_000,
    connectionTimeoutMillis: 10_000,
  });
}

const g = globalThis as unknown as { __ivPool?: Pool };
const pool = (g.__ivPool ??= makePool());

class Query implements PromiseLike<Row[]> {
  constructor(
    readonly text: string,
    readonly params: unknown[] = [],
  ) {}
  run(client: Pool | PoolClient = pool): Promise<Row[]> {
    return client.query(this.text, this.params).then((r) => r.rows);
  }
  then<A = Row[], B = never>(ok?: ((rows: Row[]) => A | PromiseLike<A>) | null, fail?: ((err: unknown) => B | PromiseLike<B>) | null): Promise<A | B> {
    return this.run().then(ok, fail);
  }
}

function tagged(strings: TemplateStringsArray, ...values: unknown[]): Query {
  const text = strings.reduce((acc, part, i) => acc + part + (i < values.length ? `$${i + 1}` : ""), "");
  return new Query(text, values);
}

export const sql = Object.assign(tagged, {
  query: (text: string, params: unknown[] = []) => new Query(text, params),
  async transaction(queries: Query[]): Promise<Row[][]> {
    const client = await pool.connect();
    try {
      await client.query("BEGIN");
      const out: Row[][] = [];
      for (const q of queries) out.push(await q.run(client));
      await client.query("COMMIT");
      return out;
    } catch (err) {
      await client.query("ROLLBACK").catch(() => {});
      throw err;
    } finally {
      client.release();
    }
  },
});
