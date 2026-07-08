// 🌱 Plantbase — text-to-SQL agent a növényekről.
// A felhasználó magyarul kérdez → Claude SQL-t ír → biztonságosan lefut → magyar válasz.
import 'dotenv/config';
import readline from 'node:readline/promises';
import { stdin as input, stdout as output } from 'node:process';
import { generateSql, explainResults } from './agent.js';
import { runReadOnlyQuery, pool } from './db.js';

const KILEPES_SZAVAK = ['kilépés', 'kilepes', 'exit', 'quit', 'q'];

async function main(): Promise<void> {
  console.log('🌱 Plantbase — kérdezz a növényekről magyarul!');
  console.log('   (kilépéshez: "kilépés", "exit", vagy üres sor + Enter)\n');

  const rl = readline.createInterface({ input, output });

  while (true) {
    let kerdes: string;
    try {
      kerdes = (await rl.question('❓ Kérdésed: ')).trim();
    } catch {
      // A bemenet lezárult (EOF / Ctrl+D) — tisztán kilépünk.
      break;
    }

    // Kilépés üres sorra vagy kilépő szóra
    if (kerdes === '' || KILEPES_SZAVAK.includes(kerdes.toLowerCase())) {
      break;
    }

    try {
      // 1. Claude SQL-t generál a kérdésből
      const sql = await generateSql(kerdes);
      console.log('\n🔎 Generált SQL:\n  ', sql);

      // 2+3. Biztonságos, csak olvasó futtatás (őr + READ ONLY tranzakció)
      const rows = await runReadOnlyQuery(sql);

      // 4. Claude emberi nyelvű választ ír az eredményből
      const valasz = await explainResults(kerdes, rows);
      console.log('\n🌿 Válasz:\n  ', valasz, '\n');
    } catch (err) {
      console.error(
        '\n⚠️  Hiba történt:',
        err instanceof Error ? err.message : err,
        '\n'
      );
    }
  }

  rl.close();
  await pool.end();
  console.log('\n👋 Viszlát!');
}

main();
