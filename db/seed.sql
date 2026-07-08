-- Plantbase — mintaadatok (seed)
-- ~15 valós növény, változatos értékekkel a text-to-SQL agent teszteléséhez.
-- Futtatás előtt a schema.sql-nek le kell futnia (létező plants tábla kell).

-- Tiszta, ismételhető feltöltés: előbb ürítjük a táblát, és nullázzuk az id-számlálót.
TRUNCATE TABLE plants RESTART IDENTITY;

INSERT INTO plants
    (common_name, scientific_name, category, water_need, light_need, care_level,
     min_temp_c, max_height_cm, bloom_season, flower_color, indoor, pet_safe, description)
VALUES
    ('Szobapáfrány', 'Nephrolepis exaltata', 'szobanövény', 'közepes', 'félárnyék', 'közepes',
     10, 60, 'nem virágzik', NULL, true, true,
     'Dús, csüngő levelű páfrány, kedveli a párás levegőt és a szórt fényt.'),

    ('Aloe vera', 'Aloe vera', 'pozsgás', 'alacsony', 'napos', 'könnyű',
     5, 60, 'nyár', 'sárga', true, false,
     'Húsos levelű pozsgás növény, ritkán öntözendő; gyógyító gél nyerhető belőle.'),

    ('Bazsalikom', 'Ocimum basilicum', 'fűszernövény', 'magas', 'napos', 'könnyű',
     10, 45, 'nyár', 'fehér', true, true,
     'Népszerű konyhai fűszernövény, sok vizet és napfényt kíván.'),

    ('Levendula', 'Lavandula angustifolia', 'cserje', 'alacsony', 'napos', 'könnyű',
     -15, 60, 'nyár', 'lila', false, false,
     'Illatos, szárazságtűrő cserje; vonzza a méheket, télálló.'),

    ('Muskátli', 'Pelargonium', 'kerti virág', 'közepes', 'napos', 'könnyű',
     5, 40, 'nyár', 'piros', false, false,
     'Klasszikus balkonnövény, egész nyáron gazdagon virágzik.'),

    ('Aranylabda kaktusz', 'Echinocactus grusonii', 'pozsgás', 'alacsony', 'napos', 'könnyű',
     8, 90, 'nem virágzik', NULL, true, true,
     'Gömb alakú, tüskés kaktusz; nagyon kevés vizet igényel.'),

    ('Fikusz', 'Ficus benjamina', 'szobanövény', 'közepes', 'félárnyék', 'közepes',
     12, 200, 'nem virágzik', NULL, true, false,
     'Népszerű szobafa, nem szereti a gyakori áthelyezést.'),

    ('Rozmaring', 'Rosmarinus officinalis', 'fűszernövény', 'alacsony', 'napos', 'könnyű',
     -10, 120, 'tavasz', 'kék', false, true,
     'Örökzöld, aromás fűszercserje; szárazságtűrő, napos helyet kedvel.'),

    ('Tulipán', 'Tulipa', 'kerti virág', 'közepes', 'napos', 'könnyű',
     -20, 40, 'tavasz', 'piros', false, false,
     'Hagymás tavaszi virág; a hagymája mérgező háziállatokra.'),

    ('Lepkeorchidea', 'Phalaenopsis', 'szobanövény', 'alacsony', 'félárnyék', 'nehéz',
     15, 50, 'tél', 'fehér', true, true,
     'Elegáns, hosszan nyíló szobaorchidea; heti egyszeri öntözést kíván.'),

    ('Paradicsom', 'Solanum lycopersicum', 'zöldség', 'magas', 'napos', 'közepes',
     8, 180, 'nyár', 'sárga', false, false,
     'Kedvelt kerti zöldség; sok napot és rendszeres öntözést igényel.'),

    ('Citromfa', 'Citrus limon', 'fa', 'közepes', 'napos', 'közepes',
     5, 300, 'tavasz', 'fehér', false, false,
     'Örökzöld gyümölcsfa; télen fagymentes helyre kell vinni.'),

    ('Zamiokulkász', 'Zamioculcas zamiifolia', 'szobanövény', 'alacsony', 'árnyék', 'könnyű',
     15, 90, 'nem virágzik', NULL, true, false,
     'Rendkívül igénytelen szobanövény; jól tűri az árnyékot és a ritka öntözést.'),

    ('Menta', 'Mentha', 'fűszernövény', 'magas', 'félárnyék', 'könnyű',
     -15, 60, 'nyár', 'fehér', false, true,
     'Gyorsan terjedő, üdítő illatú fűszernövény; szereti a nedves talajt.'),

    ('Anyósnyelv', 'Sansevieria trifasciata', 'szobanövény', 'alacsony', 'félárnyék', 'könnyű',
     10, 100, 'nem virágzik', NULL, true, false,
     'Kemény, függőleges levelű szobanövény; szinte elpusztíthatatlan, keveset kell öntözni.');
