-- Plantbase — adatbázis séma
-- A növények adatait tároló tábla a text-to-SQL agenthez.
-- Futtatás: lásd a projekt README / a 3. lépés leírását.

-- Ha már létezik a tábla, töröljük, hogy a séma tisztán, újra létrehozható legyen.
-- (Fejlesztés közben kényelmes; éles rendszeren óvatosan bánnánk a DROP-pal.)
DROP TABLE IF EXISTS plants;

CREATE TABLE plants (
    id              SERIAL PRIMARY KEY,

    -- Nevek
    common_name     TEXT NOT NULL,          -- köznapi (magyar) név, kötelező
    scientific_name TEXT,                    -- latin név, lehet üres

    -- Kategória (korlátozott értékkészlet)
    category        TEXT CHECK (category IN (
                        'szobanövény', 'kerti virág', 'fűszernövény',
                        'zöldség', 'fa', 'cserje', 'pozsgás'
                    )),

    -- Gondozási igények (korlátozott értékkészletek)
    water_need      TEXT CHECK (water_need IN ('alacsony', 'közepes', 'magas')),
    light_need      TEXT CHECK (light_need IN ('árnyék', 'félárnyék', 'napos')),
    care_level      TEXT CHECK (care_level IN ('könnyű', 'közepes', 'nehéz')),

    -- Számszerű jellemzők (tartományos lekérdezésekhez)
    min_temp_c      INTEGER,                 -- hány °C-ig bírja
    max_height_cm   INTEGER,                 -- jellemző magasság cm-ben

    -- Virágzás
    bloom_season    TEXT CHECK (bloom_season IN (
                        'tavasz', 'nyár', 'ősz', 'tél', 'nem virágzik'
                    )),
    flower_color    TEXT,                    -- pl. 'fehér', 'sárga'; üres, ha nem virágzik

    -- Logikai jellemzők
    indoor          BOOLEAN,                 -- tartható-e bent
    pet_safe        BOOLEAN,                 -- biztonságos-e háziállatnak

    -- Szabad szöveges leírás (az agent szövegválaszához is hasznos)
    description     TEXT
);
