// Adatbázis-modul: kapcsolat + BIZTONSÁGOS, csak olvasó lekérdezés-futtató.
//
// Két védelmi réteget valósít meg (a prompt-szintű az agent.ts-ben van):
//   2. réteg — assertReadOnly(): alkalmazás-szintű ellenőrzés a futtatás ELŐTT
//   3. réteg — READ ONLY tranzakció: maga a PostgreSQL utasít vissza minden írást
import 'dotenv/config';
import pkg from 'pg';
const { Pool } = pkg;

// Egy megosztott kapcsolat-pool az egész alkalmazásnak.
export const pool = new Pool({ connectionString: process.env.DATABASE_URL });

// Írási / séma-módosító kulcsszavak, amelyek soha nem fordulhatnak elő
// egy olvasó lekérdezésben.
const FORBIDDEN =
  /\b(insert|update|delete|drop|alter|truncate|create|grant|revoke|copy|call|do|merge|vacuum|reindex|refresh|lock|set)\b/i;

/**
 * 2. VÉDELMI RÉTEG — alkalmazás-szintű ellenőrzés.
 * Hibát dob, ha a kapott SQL nem egyetlen, tiszta SELECT (vagy WITH...SELECT).
 */
export function assertReadOnly(sql: string): void {
  // Egy opcionális záró pontosvesszőt megengedünk, a többit nem.
  const trimmed = sql.trim().replace(/;\s*$/, '');

  if (trimmed.length === 0) {
    throw new Error('Üres lekérdezés.');
  }
  // Nincs több utasítás pontosvesszővel láncolva (pl. "SELECT ...; DROP ...").
  if (trimmed.includes(';')) {
    throw new Error('Csak egyetlen utasítás futtatható (nem lehet több pontosvesszővel).');
  }
  // Csak lekérdezéssel kezdődhet.
  if (!/^\s*(select|with)\b/i.test(trimmed)) {
    throw new Error('Csak SELECT (vagy WITH ... SELECT) lekérdezés engedélyezett.');
  }
  // Nem tartalmazhat írási / DDL kulcsszót.
  if (FORBIDDEN.test(trimmed)) {
    throw new Error('Tiltott kulcsszó a lekérdezésben — csak olvasó lekérdezés futtatható.');
  }
}

/**
 * Biztonságosan lefuttat egy olvasó lekérdezést, és visszaadja a sorokat.
 * Előbb ellenőriz (2. réteg), majd READ ONLY tranzakcióban futtat (3. réteg).
 */
export async function runReadOnlyQuery(sql: string): Promise<Record<string, unknown>[]> {
  assertReadOnly(sql);

  const client = await pool.connect();
  try {
    await client.query('BEGIN TRANSACTION READ ONLY');
    const result = await client.query(sql);
    await client.query('COMMIT');
    return result.rows;
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}
