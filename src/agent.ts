// Az "agent agya": a Claude-hívások.
//   generateSql()    — magyar kérdésből SELECT lekérdezést készít (4b)
//   explainResults() — a lekérdezés eredményéből magyar választ ír (később, 4c)
import 'dotenv/config';
import Anthropic from '@anthropic-ai/sdk';

// Egy helyen definiáljuk a modellt, hogy könnyű legyen cserélni
// (pl. 'claude-haiku-4-5' olcsóbb/gyorsabb változatra).
const MODEL = 'claude-opus-4-8';

// A kliens a .env-ből olvassa az ANTHROPIC_API_KEY-t.
const client = new Anthropic();

// A tábla sémájának leírása a Claude számára. Ez tanítja meg neki,
// milyen oszlopok vannak és milyen értékek megengedettek — így helyes,
// futtatható SQL-t tud generálni.
const SCHEMA_DESCRIPTION = `
Tábla: plants (növények adatai)

Oszlopok:
- id              (egész szám)  – egyedi azonosító
- common_name     (szöveg)      – köznapi (magyar) név, pl. 'Bazsalikom'
- scientific_name (szöveg)      – latin név, pl. 'Ocimum basilicum'
- category        (szöveg)      – csak: 'szobanövény', 'kerti virág', 'fűszernövény', 'zöldség', 'fa', 'cserje', 'pozsgás'
- water_need      (szöveg)      – csak: 'alacsony', 'közepes', 'magas'
- light_need      (szöveg)      – csak: 'árnyék', 'félárnyék', 'napos'
- care_level      (szöveg)      – csak: 'könnyű', 'közepes', 'nehéz'
- min_temp_c      (egész szám)  – hány Celsius-fokig bírja
- max_height_cm   (egész szám)  – jellemző magasság cm-ben
- bloom_season    (szöveg)      – csak: 'tavasz', 'nyár', 'ősz', 'tél', 'nem virágzik'
- flower_color    (szöveg)      – virág színe, pl. 'sárga'; üres (NULL), ha nem virágzik
- indoor          (logikai)     – true, ha bent tartható
- pet_safe        (logikai)     – true, ha háziállatnak biztonságos
- description     (szöveg)      – rövid leírás
`.trim();

const SQL_SYSTEM_PROMPT = `
Egy PostgreSQL adatbázishoz készítesz lekérdezéseket növényekről.
A felhasználó magyarul tesz fel egy kérdést; a te feladatod EGYETLEN
PostgreSQL SELECT lekérdezést visszaadni, amely megválaszolja.

${SCHEMA_DESCRIPTION}

Szabályok:
- KIZÁRÓLAG SELECT lekérdezést adhatsz vissza. Soha nem módosíthatsz adatot
  (nincs INSERT, UPDATE, DELETE, DROP, ALTER stb.).
- A válaszod CSAK a nyers SQL legyen, semmi más: se magyarázat, se
  markdown kódblokk (\`\`\`), se pontosvessző a végén.
- A szöveges szűrésnél pontosan a fent megadott megengedett értékeket használd
  (pl. water_need = 'alacsony').
- Ha a kérdés nem egyértelmű, adj vissza egy értelmes, releváns SELECT-et
  a plants táblából.
`.trim();

/** A Claude válaszából kinyeri az összefűzött szöveget. */
function extractText(message: Anthropic.Message): string {
  return message.content
    .filter((block): block is Anthropic.TextBlock => block.type === 'text')
    .map((block) => block.text)
    .join('')
    .trim();
}

/** Egy esetleges markdown kódblokk-keretet és záró pontosvesszőt eltávolít. */
function cleanSql(raw: string): string {
  let sql = raw.trim();
  // ```sql ... ``` vagy ``` ... ``` keret eltávolítása, ha mégis lenne
  const fenced = sql.match(/^```(?:sql)?\s*([\s\S]*?)\s*```$/i);
  if (fenced) sql = fenced[1].trim();
  return sql.replace(/;\s*$/, '').trim();
}

/**
 * Magyar kérdésből PostgreSQL SELECT lekérdezést generál a Claude segítségével.
 */
export async function generateSql(question: string): Promise<string> {
  const message = await client.messages.create({
    model: MODEL,
    max_tokens: 1024,
    system: SQL_SYSTEM_PROMPT,
    messages: [{ role: 'user', content: question }],
  });
  return cleanSql(extractText(message));
}

const ANSWER_SYSTEM_PROMPT = `
Egy növényekről szóló adatbázis segédje vagy. A felhasználó feltett egy
kérdést, mi lefuttattunk egy lekérdezést, és megkaptuk az eredményét.
A te feladatod, hogy az eredményből rövid, természetes magyar választ írj.

Szabályok:
- Csak a megadott eredményre támaszkodj, ne találj ki adatot.
- Ha az eredmény üres, mondd meg kedvesen, hogy nincs ilyen növény.
- Legyél tömör és közvetlen; ne ismételd meg a nyers SQL-t.
`.trim();

/**
 * A lekérdezés sorai alapján magyar nyelvű választ fogalmaz a felhasználónak.
 */
export async function explainResults(
  question: string,
  rows: Record<string, unknown>[]
): Promise<string> {
  const userContent = [
    `Kérdés: ${question}`,
    `A lekérdezés eredménye (${rows.length} sor), JSON formában:`,
    JSON.stringify(rows, null, 2),
  ].join('\n');

  const message = await client.messages.create({
    model: MODEL,
    max_tokens: 1024,
    system: ANSWER_SYSTEM_PROMPT,
    messages: [{ role: 'user', content: userContent }],
  });
  return extractText(message);
}
