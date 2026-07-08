# 🌱 Plantbase — text-to-SQL agent növényekről

## Mi ez a projekt?

A **Plantbase** egy *text-to-SQL* agent: természetes nyelvű, **magyar** kérdéseket
válaszol meg egy növényeket tartalmazó adatbázisból. A folyamat négy lépésből áll:

```
Magyar kérdés  →  Claude SQL-t generál  →  a SELECT lefut a DB-n  →  Claude magyar választ ír
```

Például a *„Milyen kevés vizet igénylő szobanövény biztonságos a háziállatoknak?"*
kérdésből az agent `SELECT`-et készít, lefuttatja a `plants` táblán, majd az
eredményt érthető magyar mondatban adja vissza.

---

## Előfeltételek

A projekt futtatásához szükséged lesz:

- **Node.js** (18-as vagy újabb verzió) és az `npm`
- **Docker Desktop** (a PostgreSQL adatbázist Docker konténerben futtatjuk)
  - WSL használata esetén kapcsold be a **WSL-integrációt** a Docker Desktopban
- **Anthropic (Claude) API-kulcs** — a [console.anthropic.com](https://console.anthropic.com) oldalon szerezhető be

---

## Telepítés lépésről lépésre

### 1. Csomagok telepítése

A projekt mappájában:

```bash
npm install
```

### 2. Környezeti változók beállítása (`.env`)

A projekt egy `.env` fájlból olvassa az API-kulcsot és az adatbázis elérését.
Készíts egy `.env` fájlt a mintafájl (`.env.example`) alapján:

```bash
cp .env.example .env
```

Ezután nyisd meg a `.env` fájlt, és írd be a **saját Anthropic API-kulcsodat**
az `ANTHROPIC_API_KEY` sorba. A `DATABASE_URL` alapból a lenti Docker konténerhez
van beállítva, azt nem kell módosítanod.

> ⚠️ **Fontos:** a `.env` fájl a valódi kulcsodat tartalmazza, ezért a `.gitignore`
> kizárja a verziókövetésből — soha ne töltsd fel nyilvános helyre. A `.env.example`
> csak minta (placeholder értékekkel), az feltölthető.

### 3. PostgreSQL adatbázis indítása (Docker)

Indíts egy PostgreSQL konténert:

```bash
docker run --name plantbase-db \
  -e POSTGRES_PASSWORD=postgres \
  -e POSTGRES_DB=plantbase \
  -p 5432:5432 \
  -d postgres:16
```

Ellenőrizd, hogy fut-e és fogad-e kapcsolatot:

```bash
docker ps
docker exec plantbase-db pg_isready -U postgres -d plantbase
```

> 💡 Ha később újraindítod a gépet, a konténert **nem** újra kell létrehozni,
> csak elindítani: `docker start plantbase-db`

### 4. Séma és mintaadatok betöltése

Hozd létre a `plants` táblát, majd töltsd fel a 15 mintanövénnyel:

```bash
docker exec -i plantbase-db psql -U postgres -d plantbase < db/schema.sql
docker exec -i plantbase-db psql -U postgres -d plantbase < db/seed.sql
```

Ellenőrzés (a sorok számának ki kell írnia, hogy `15`):

```bash
docker exec -i plantbase-db psql -U postgres -d plantbase -c "SELECT count(*) FROM plants;"
```

---

## Indítás és használat

Indítsd el az agentet:

```bash
npm start
```

Ezután írd be a kérdésedet magyarul, majd nyomj Entert. Kilépéshez írd be, hogy
`kilépés` (vagy `exit`), esetleg üres sort + Enter.

**Példakérdések:**

- Milyen növény bírja a kevés vizet?
- Melyik szobanövény biztonságos a macskának?
- Mi virágzik nyáron, és milyen színű a virága?
- Sorold fel a pozsgás növényeket!
- Mutasd az 1 méternél magasabbra növő növényeket magasság szerint csökkenő sorrendben.

Az agent minden kérdésnél kiírja a **generált SQL-t** is (átláthatóság és tanulás
céljából), majd alatta a magyar választ.

---

## A projekt felépítése

```
hf1-plantbase/
├─ src/
│  ├─ index.ts     # Parancssori kérdés-válasz ciklus (a belépési pont)
│  ├─ agent.ts     # A Claude-hívások: kérdés→SQL és eredmény→magyar válasz
│  └─ db.ts        # Adatbázis-kapcsolat + BIZTONSÁGOS, csak olvasó lekérdezés-futtató
├─ db/
│  ├─ schema.sql   # A plants tábla létrehozása (CHECK megkötésekkel)
│  └─ seed.sql     # 15 mintanövény betöltése
├─ .env.example    # Minta a környezeti változókhoz (ebből készül a .env)
├─ .gitignore      # Kizárja a .env-et és a node_modules-t a verziókövetésből
├─ package.json    # Csomagok és az "npm start" parancs
└─ tsconfig.json   # TypeScript beállítások
```

Röviden a három fő modul szerepe:

- **`src/db.ts`** — létrehozza az adatbázis-kapcsolatot, és biztonságosan lefuttatja
  a lekérdezéseket (lásd lentebb a biztonsági részt).
- **`src/agent.ts`** — a Claude API két hívása: a `generateSql()` a magyar kérdésből
  `SELECT`-et készít, az `explainResults()` pedig az eredmény sorokból magyar választ ír.
- **`src/index.ts`** — összeköti a kettőt: beolvassa a kérdést, meghívja az SQL-generálást,
  lefuttatja a lekérdezést, végül kiírja a választ.

---

## Biztonság — csak olvasó (SELECT) lekérdezések

Az agent **kizárólag olvasó** lekérdezéseket futtathat: nem tud adatot törölni vagy
módosítani. Ezt nem egyetlen ellenőrzés biztosítja, hanem **három egymást erősítő
védelmi réteg** (mélységi védelem):

1. **Utasítás szinten** — a Claude promptjában kikötjük, hogy kizárólag `SELECT`
   lekérdezést adhat vissza.
2. **Alkalmazás szinten** — futtatás előtt egy őrfüggvény ellenőrzi a kapott SQL-t:
   `SELECT`-tel (vagy `WITH`-tel) kell kezdődnie, csak **egyetlen** utasítás lehet
   (nincs pontosvesszős láncolás), és tiltott az `INSERT` / `UPDATE` / `DELETE` /
   `DROP` / `ALTER` / `TRUNCATE` stb. kulcsszó.
3. **Adatbázis szinten (a legerősebb)** — a lekérdezés egy **`READ ONLY` tranzakcióban**
   fut, így ha valahogy mégis átjutna egy írási kísérlet, maga a PostgreSQL utasítja vissza.

Ez a réteg promptolással sem megkerülhető: a `READ ONLY` tranzakcióban minden írási
próbálkozás a `cannot execute ... in a read-only transaction` hibával elbukik.
