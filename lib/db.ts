import { Pool } from "pg";

const g = globalThis as unknown as { __wishPool?: Pool };

export const pool =
  g.__wishPool ??
  (g.__wishPool = new Pool({
    connectionString: process.env.DATABASE_URL,
    ssl: { rejectUnauthorized: false },
    max: 4,
  }));

export async function q<T = Record<string, unknown>>(text: string, params: unknown[] = []): Promise<T[]> {
  const r = await pool.query(text, params);
  return r.rows as T[];
}
