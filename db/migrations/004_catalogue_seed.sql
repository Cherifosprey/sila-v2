-- Généré par scripts/generer-catalogue-sql.ts. Idempotent : n’écrase pas les modifications faites dans l’admin.
BEGIN;
SELECT set_config('app.role', 'admin', true);

INSERT INTO vehicule_categories (nom, ordre) VALUES
  ('Berline', 10),
  ('Citadine', 20),
  ('SUV', 30),
  ('4x4', 40),
  ('Pick-up', 50),
  ('Minibus', 60),
  ('Bus', 70),
  ('Camionnette', 80),
  ('Fourgon', 90),
  ('Camion léger', 100),
  ('Camion moyen', 110),
  ('Poids lourd', 120),
  ('Tracteur routier', 130),
  ('Remorque', 140),
  ('Porte-conteneurs', 150),
  ('Véhicule frigorifique', 160),
  ('Véhicule spécialisé', 170)
ON CONFLICT (nom) DO NOTHING;

INSERT INTO vehicule_marques (nom, prioritaire) VALUES
  ('Toyota', true),
  ('Nissan', true),
  ('Mercedes-Benz', false),
  ('BMW', false),
  ('Volkswagen', false),
  ('Hyundai', false),
  ('Kia', false),
  ('Peugeot', false),
  ('Renault', false),
  ('Ford', false),
  ('Honda', false),
  ('Mitsubishi', false),
  ('Suzuki', false),
  ('Mazda', false),
  ('Chevrolet', false),
  ('Lexus', false),
  ('Audi', false),
  ('Porsche', false),
  ('Land Rover', false),
  ('Range Rover', false),
  ('Jeep', false),
  ('Isuzu', false),
  ('Subaru', false),
  ('Volvo', false),
  ('Tesla', false),
  ('BYD', false),
  ('Chery', false),
  ('Geely', false),
  ('Great Wall Motors', false),
  ('Dacia', false),
  ('Fiat', false),
  ('Opel', false),
  ('Skoda', false),
  ('MG', false),
  ('JAC', false),
  ('FAW', false),
  ('Dongfeng', false),
  ('Foton', false),
  ('BAIC', false),
  ('Changan', false),
  ('Jetour', false),
  ('Haval', false),
  ('Maxus', false),
  ('GAC', false),
  ('Wuling', false),
  ('Tata', false),
  ('Ashok Leyland', false),
  ('Mack', false),
  ('KamAZ', false),
  ('Shacman', false),
  ('Sinotruk', false),
  ('Howo', false),
  ('JMC', false),
  ('MAN', false),
  ('Scania', false),
  ('Iveco', false),
  ('Hino', false),
  ('Fuso', false),
  ('DAF', false),
  ('Daihatsu', false),
  ('Proton', false),
  ('Infiniti', false),
  ('Cadillac', false),
  ('GMC', false),
  ('Dodge', false),
  ('Ram', false),
  ('Citroën', false),
  ('Seat', false),
  ('Alfa Romeo', false),
  ('Jaguar', false),
  ('Mini', false),
  ('SsangYong', false),
  ('Lada', false),
  ('Autre marque', false)
ON CONFLICT (nom) DO NOTHING;

INSERT INTO vehicule_modeles (marque_id, nom) SELECT id, v.nom FROM vehicule_marques, (VALUES ('Corolla'), ('Corolla Cross'), ('Camry'), ('Yaris'), ('Yaris Cross'), ('RAV4'), ('Land Cruiser'), ('Land Cruiser Prado'), ('Hilux'), ('Fortuner'), ('Highlander'), ('Avensis'), ('Auris'), ('Aygo'), ('Hiace'), ('Coaster'), ('Vitz'), ('Rush'), ('Raize'), ('C-HR'), ('Urban Cruiser'), ('Matrix'), ('Verso'), ('Sienna'), ('Tacoma'), ('Tundra'), ('4Runner'), ('Sequoia'), ('Alphard'), ('Vellfire'), ('Probox'), ('Succeed'), ('Crown'), ('Prius'), ('Dyna')) AS v(nom) WHERE vehicule_marques.nom = 'Toyota' ON CONFLICT (marque_id, nom) DO NOTHING;
INSERT INTO vehicule_modeles (marque_id, nom) SELECT id, v.nom FROM vehicule_marques, (VALUES ('Patrol Y61'), ('Patrol Y62'), ('Patrol'), ('Navara'), ('Qashqai'), ('X-Trail'), ('Juke'), ('Pathfinder'), ('Murano'), ('Sunny'), ('Sentra'), ('Altima'), ('Tiida'), ('Micra'), ('Note'), ('Kicks'), ('Rogue'), ('Frontier'), ('Armada'), ('Urvan'), ('Civilian'), ('NP300'), ('Almera'), ('Maxima'), ('Terrano'), ('Hardbody'), ('NV200'), ('Leaf')) AS v(nom) WHERE vehicule_marques.nom = 'Nissan' ON CONFLICT (marque_id, nom) DO NOTHING;
INSERT INTO vehicule_modeles (marque_id, nom) SELECT id, v.nom FROM vehicule_marques, (VALUES ('Classe A'), ('Classe B'), ('Classe C'), ('Classe E'), ('Classe S'), ('GLA'), ('GLB'), ('GLC'), ('GLE'), ('GLS'), ('Classe G'), ('Sprinter'), ('Vito'), ('Citan'), ('Actros'), ('Atego'), ('Axor'), ('Arocs'), ('Unimog')) AS v(nom) WHERE vehicule_marques.nom = 'Mercedes-Benz' ON CONFLICT (marque_id, nom) DO NOTHING;
INSERT INTO vehicule_modeles (marque_id, nom) SELECT id, v.nom FROM vehicule_marques, (VALUES ('Série 1'), ('Série 2'), ('Série 3'), ('Série 4'), ('Série 5'), ('Série 7'), ('Série 8'), ('X1'), ('X2'), ('X3'), ('X4'), ('X5'), ('X6'), ('X7'), ('XM'), ('i3'), ('i4'), ('iX')) AS v(nom) WHERE vehicule_marques.nom = 'BMW' ON CONFLICT (marque_id, nom) DO NOTHING;
INSERT INTO vehicule_modeles (marque_id, nom) SELECT id, v.nom FROM vehicule_marques, (VALUES ('Golf'), ('Polo'), ('Passat'), ('Jetta'), ('Tiguan'), ('Touareg'), ('T-Roc'), ('T-Cross'), ('Amarok'), ('Transporter'), ('Caddy'), ('Crafter')) AS v(nom) WHERE vehicule_marques.nom = 'Volkswagen' ON CONFLICT (marque_id, nom) DO NOTHING;
INSERT INTO vehicule_modeles (marque_id, nom) SELECT id, v.nom FROM vehicule_marques, (VALUES ('Tucson'), ('Santa Fe'), ('Creta'), ('Kona'), ('Elantra'), ('Accent'), ('Sonata'), ('i10'), ('i20'), ('i30'), ('Staria'), ('H1'), ('Porter')) AS v(nom) WHERE vehicule_marques.nom = 'Hyundai' ON CONFLICT (marque_id, nom) DO NOTHING;
INSERT INTO vehicule_modeles (marque_id, nom) SELECT id, v.nom FROM vehicule_marques, (VALUES ('Sportage'), ('Sorento'), ('Seltos'), ('Rio'), ('Picanto'), ('Cerato'), ('K5'), ('Carnival'), ('Sonet'), ('Telluride')) AS v(nom) WHERE vehicule_marques.nom = 'Kia' ON CONFLICT (marque_id, nom) DO NOTHING;
INSERT INTO vehicule_modeles (marque_id, nom) SELECT id, v.nom FROM vehicule_marques, (VALUES ('206'), ('207'), ('208'), ('301'), ('307'), ('308'), ('407'), ('408'), ('508'), ('2008'), ('3008'), ('5008'), ('Partner'), ('Expert'), ('Boxer'), ('Landtrek')) AS v(nom) WHERE vehicule_marques.nom = 'Peugeot' ON CONFLICT (marque_id, nom) DO NOTHING;
INSERT INTO vehicule_modeles (marque_id, nom) SELECT id, v.nom FROM vehicule_marques, (VALUES ('Clio'), ('Megane'), ('Logan'), ('Sandero'), ('Duster'), ('Captur'), ('Koleos'), ('Kangoo'), ('Trafic'), ('Master'), ('Kwid')) AS v(nom) WHERE vehicule_marques.nom = 'Renault' ON CONFLICT (marque_id, nom) DO NOTHING;
INSERT INTO vehicule_modeles (marque_id, nom) SELECT id, v.nom FROM vehicule_marques, (VALUES ('Fiesta'), ('Focus'), ('Fusion'), ('Mondeo'), ('EcoSport'), ('Kuga'), ('Escape'), ('Edge'), ('Explorer'), ('Everest'), ('Expedition'), ('Ranger'), ('F-150'), ('Transit'), ('Transit Custom')) AS v(nom) WHERE vehicule_marques.nom = 'Ford' ON CONFLICT (marque_id, nom) DO NOTHING;
INSERT INTO vehicule_modeles (marque_id, nom) SELECT id, v.nom FROM vehicule_marques, (VALUES ('Civic'), ('Accord'), ('City'), ('Fit'), ('Jazz'), ('HR-V'), ('CR-V'), ('Pilot'), ('Odyssey')) AS v(nom) WHERE vehicule_marques.nom = 'Honda' ON CONFLICT (marque_id, nom) DO NOTHING;
INSERT INTO vehicule_modeles (marque_id, nom) SELECT id, v.nom FROM vehicule_marques, (VALUES ('Mirage'), ('Lancer'), ('ASX'), ('Eclipse Cross'), ('Outlander'), ('Pajero'), ('Pajero Sport'), ('L200'), ('Montero'), ('Canter'), ('Fighter')) AS v(nom) WHERE vehicule_marques.nom = 'Mitsubishi' ON CONFLICT (marque_id, nom) DO NOTHING;
INSERT INTO vehicule_modeles (marque_id, nom) SELECT id, v.nom FROM vehicule_marques, (VALUES ('Alto'), ('Celerio'), ('Swift'), ('Dzire'), ('Baleno'), ('Ertiga'), ('Vitara'), ('Grand Vitara'), ('Jimny'), ('S-Presso'), ('Carry')) AS v(nom) WHERE vehicule_marques.nom = 'Suzuki' ON CONFLICT (marque_id, nom) DO NOTHING;
INSERT INTO vehicule_modeles (marque_id, nom) SELECT id, v.nom FROM vehicule_marques, (VALUES ('Mazda2'), ('Mazda3'), ('Mazda6'), ('CX-3'), ('CX-30'), ('CX-5'), ('CX-9'), ('BT-50')) AS v(nom) WHERE vehicule_marques.nom = 'Mazda' ON CONFLICT (marque_id, nom) DO NOTHING;
INSERT INTO vehicule_modeles (marque_id, nom) SELECT id, v.nom FROM vehicule_marques, (VALUES ('Spark'), ('Aveo'), ('Cruze'), ('Malibu'), ('Captiva'), ('Equinox'), ('Trailblazer'), ('Tahoe'), ('Suburban'), ('Silverado'), ('Colorado')) AS v(nom) WHERE vehicule_marques.nom = 'Chevrolet' ON CONFLICT (marque_id, nom) DO NOTHING;
INSERT INTO vehicule_modeles (marque_id, nom) SELECT id, v.nom FROM vehicule_marques, (VALUES ('IS'), ('ES'), ('LS'), ('UX'), ('NX'), ('RX'), ('GX'), ('LX')) AS v(nom) WHERE vehicule_marques.nom = 'Lexus' ON CONFLICT (marque_id, nom) DO NOTHING;
INSERT INTO vehicule_modeles (marque_id, nom) SELECT id, v.nom FROM vehicule_marques, (VALUES ('A1'), ('A3'), ('A4'), ('A5'), ('A6'), ('A7'), ('A8'), ('Q2'), ('Q3'), ('Q5'), ('Q7'), ('Q8'), ('e-tron'), ('TT')) AS v(nom) WHERE vehicule_marques.nom = 'Audi' ON CONFLICT (marque_id, nom) DO NOTHING;
INSERT INTO vehicule_modeles (marque_id, nom) SELECT id, v.nom FROM vehicule_marques, (VALUES ('911'), ('Cayenne'), ('Macan'), ('Panamera'), ('Taycan')) AS v(nom) WHERE vehicule_marques.nom = 'Porsche' ON CONFLICT (marque_id, nom) DO NOTHING;
INSERT INTO vehicule_modeles (marque_id, nom) SELECT id, v.nom FROM vehicule_marques, (VALUES ('Defender'), ('Discovery'), ('Discovery Sport'), ('Freelander')) AS v(nom) WHERE vehicule_marques.nom = 'Land Rover' ON CONFLICT (marque_id, nom) DO NOTHING;
INSERT INTO vehicule_modeles (marque_id, nom) SELECT id, v.nom FROM vehicule_marques, (VALUES ('Range Rover'), ('Range Rover Sport'), ('Range Rover Velar'), ('Range Rover Evoque')) AS v(nom) WHERE vehicule_marques.nom = 'Range Rover' ON CONFLICT (marque_id, nom) DO NOTHING;
INSERT INTO vehicule_modeles (marque_id, nom) SELECT id, v.nom FROM vehicule_marques, (VALUES ('Renegade'), ('Compass'), ('Cherokee'), ('Grand Cherokee'), ('Wrangler'), ('Gladiator')) AS v(nom) WHERE vehicule_marques.nom = 'Jeep' ON CONFLICT (marque_id, nom) DO NOTHING;
INSERT INTO vehicule_modeles (marque_id, nom) SELECT id, v.nom FROM vehicule_marques, (VALUES ('D-Max'), ('MU-X'), ('NPR'), ('NQR'), ('FRR'), ('FVR'), ('Giga')) AS v(nom) WHERE vehicule_marques.nom = 'Isuzu' ON CONFLICT (marque_id, nom) DO NOTHING;
INSERT INTO vehicule_modeles (marque_id, nom) SELECT id, v.nom FROM vehicule_marques, (VALUES ('Impreza'), ('Legacy'), ('Forester'), ('Outback'), ('XV')) AS v(nom) WHERE vehicule_marques.nom = 'Subaru' ON CONFLICT (marque_id, nom) DO NOTHING;
INSERT INTO vehicule_modeles (marque_id, nom) SELECT id, v.nom FROM vehicule_marques, (VALUES ('S60'), ('S90'), ('XC40'), ('XC60'), ('XC90'), ('FL'), ('FE'), ('FM'), ('FMX'), ('FH')) AS v(nom) WHERE vehicule_marques.nom = 'Volvo' ON CONFLICT (marque_id, nom) DO NOTHING;
INSERT INTO vehicule_modeles (marque_id, nom) SELECT id, v.nom FROM vehicule_marques, (VALUES ('Model 3'), ('Model S'), ('Model X'), ('Model Y')) AS v(nom) WHERE vehicule_marques.nom = 'Tesla' ON CONFLICT (marque_id, nom) DO NOTHING;
INSERT INTO vehicule_modeles (marque_id, nom) SELECT id, v.nom FROM vehicule_marques, (VALUES ('Atto 3'), ('Dolphin'), ('Seal'), ('Han'), ('Tang'), ('Song Plus'), ('F3'), ('Qin')) AS v(nom) WHERE vehicule_marques.nom = 'BYD' ON CONFLICT (marque_id, nom) DO NOTHING;
INSERT INTO vehicule_modeles (marque_id, nom) SELECT id, v.nom FROM vehicule_marques, (VALUES ('Tiggo 2'), ('Tiggo 4'), ('Tiggo 7'), ('Tiggo 8'), ('Arrizo 5'), ('QQ')) AS v(nom) WHERE vehicule_marques.nom = 'Chery' ON CONFLICT (marque_id, nom) DO NOTHING;
INSERT INTO vehicule_modeles (marque_id, nom) SELECT id, v.nom FROM vehicule_marques, (VALUES ('Coolray'), ('Azkarra'), ('Okavango'), ('Emgrand'), ('Monjaro')) AS v(nom) WHERE vehicule_marques.nom = 'Geely' ON CONFLICT (marque_id, nom) DO NOTHING;
INSERT INTO vehicule_modeles (marque_id, nom) SELECT id, v.nom FROM vehicule_marques, (VALUES ('Wingle 5'), ('Wingle 7'), ('Poer'), ('Steed')) AS v(nom) WHERE vehicule_marques.nom = 'Great Wall Motors' ON CONFLICT (marque_id, nom) DO NOTHING;
INSERT INTO vehicule_modeles (marque_id, nom) SELECT id, v.nom FROM vehicule_marques, (VALUES ('Logan'), ('Sandero'), ('Duster'), ('Lodgy'), ('Dokker'), ('Spring')) AS v(nom) WHERE vehicule_marques.nom = 'Dacia' ON CONFLICT (marque_id, nom) DO NOTHING;
INSERT INTO vehicule_modeles (marque_id, nom) SELECT id, v.nom FROM vehicule_marques, (VALUES ('Panda'), ('500'), ('Tipo'), ('Punto'), ('Doblo'), ('Ducato'), ('Fiorino'), ('Strada')) AS v(nom) WHERE vehicule_marques.nom = 'Fiat' ON CONFLICT (marque_id, nom) DO NOTHING;
INSERT INTO vehicule_modeles (marque_id, nom) SELECT id, v.nom FROM vehicule_marques, (VALUES ('Corsa'), ('Astra'), ('Insignia'), ('Mokka'), ('Crossland'), ('Grandland'), ('Zafira'), ('Vivaro'), ('Combo')) AS v(nom) WHERE vehicule_marques.nom = 'Opel' ON CONFLICT (marque_id, nom) DO NOTHING;
INSERT INTO vehicule_modeles (marque_id, nom) SELECT id, v.nom FROM vehicule_marques, (VALUES ('Fabia'), ('Octavia'), ('Superb'), ('Kamiq'), ('Karoq'), ('Kodiaq')) AS v(nom) WHERE vehicule_marques.nom = 'Skoda' ON CONFLICT (marque_id, nom) DO NOTHING;
INSERT INTO vehicule_modeles (marque_id, nom) SELECT id, v.nom FROM vehicule_marques, (VALUES ('MG3'), ('MG5'), ('MG6'), ('ZS'), ('HS'), ('RX5'), ('GT')) AS v(nom) WHERE vehicule_marques.nom = 'MG' ON CONFLICT (marque_id, nom) DO NOTHING;
INSERT INTO vehicule_modeles (marque_id, nom) SELECT id, v.nom FROM vehicule_marques, (VALUES ('S2'), ('S3'), ('S4'), ('J7'), ('T6'), ('T8'), ('Sunray'), ('N-Series')) AS v(nom) WHERE vehicule_marques.nom = 'JAC' ON CONFLICT (marque_id, nom) DO NOTHING;
INSERT INTO vehicule_modeles (marque_id, nom) SELECT id, v.nom FROM vehicule_marques, (VALUES ('Besturn B50'), ('Bestune T77'), ('J5'), ('J6'), ('Tiger V')) AS v(nom) WHERE vehicule_marques.nom = 'FAW' ON CONFLICT (marque_id, nom) DO NOTHING;
INSERT INTO vehicule_modeles (marque_id, nom) SELECT id, v.nom FROM vehicule_marques, (VALUES ('Rich 6'), ('AX7'), ('Captain'), ('KR'), ('KL'), ('KX')) AS v(nom) WHERE vehicule_marques.nom = 'Dongfeng' ON CONFLICT (marque_id, nom) DO NOTHING;
INSERT INTO vehicule_modeles (marque_id, nom) SELECT id, v.nom FROM vehicule_marques, (VALUES ('Tunland'), ('View'), ('Aumark'), ('Auman'), ('Ollin')) AS v(nom) WHERE vehicule_marques.nom = 'Foton' ON CONFLICT (marque_id, nom) DO NOTHING;
INSERT INTO vehicule_modeles (marque_id, nom) SELECT id, v.nom FROM vehicule_marques, (VALUES ('X35'), ('X55'), ('BJ40'), ('BJ60'), ('D20')) AS v(nom) WHERE vehicule_marques.nom = 'BAIC' ON CONFLICT (marque_id, nom) DO NOTHING;
INSERT INTO vehicule_modeles (marque_id, nom) SELECT id, v.nom FROM vehicule_marques, (VALUES ('Alsvin'), ('CS35'), ('CS55'), ('CS75'), ('CS85'), ('Hunter')) AS v(nom) WHERE vehicule_marques.nom = 'Changan' ON CONFLICT (marque_id, nom) DO NOTHING;
INSERT INTO vehicule_modeles (marque_id, nom) SELECT id, v.nom FROM vehicule_marques, (VALUES ('X70'), ('X90'), ('Dashing'), ('T2')) AS v(nom) WHERE vehicule_marques.nom = 'Jetour' ON CONFLICT (marque_id, nom) DO NOTHING;
INSERT INTO vehicule_modeles (marque_id, nom) SELECT id, v.nom FROM vehicule_marques, (VALUES ('Jolion'), ('H2'), ('H6'), ('H9'), ('Dargo')) AS v(nom) WHERE vehicule_marques.nom = 'Haval' ON CONFLICT (marque_id, nom) DO NOTHING;
INSERT INTO vehicule_modeles (marque_id, nom) SELECT id, v.nom FROM vehicule_marques, (VALUES ('T60'), ('T90'), ('D60'), ('G10'), ('V80'), ('Deliver 9')) AS v(nom) WHERE vehicule_marques.nom = 'Maxus' ON CONFLICT (marque_id, nom) DO NOTHING;
INSERT INTO vehicule_modeles (marque_id, nom) SELECT id, v.nom FROM vehicule_marques, (VALUES ('GS3'), ('GS4'), ('GS8'), ('GN8'), ('Empow')) AS v(nom) WHERE vehicule_marques.nom = 'GAC' ON CONFLICT (marque_id, nom) DO NOTHING;
INSERT INTO vehicule_modeles (marque_id, nom) SELECT id, v.nom FROM vehicule_marques, (VALUES ('Hongguang'), ('Almaz'), ('Cortez'), ('Air EV')) AS v(nom) WHERE vehicule_marques.nom = 'Wuling' ON CONFLICT (marque_id, nom) DO NOTHING;
INSERT INTO vehicule_modeles (marque_id, nom) SELECT id, v.nom FROM vehicule_marques, (VALUES ('Indica'), ('Nexon'), ('Xenon'), ('LPT 613'), ('LPT 1518'), ('Prima'), ('Ultra')) AS v(nom) WHERE vehicule_marques.nom = 'Tata' ON CONFLICT (marque_id, nom) DO NOTHING;
INSERT INTO vehicule_modeles (marque_id, nom) SELECT id, v.nom FROM vehicule_marques, (VALUES ('Dost'), ('Boss'), ('Ecomet'), ('Falcon'), ('Lynx')) AS v(nom) WHERE vehicule_marques.nom = 'Ashok Leyland' ON CONFLICT (marque_id, nom) DO NOTHING;
INSERT INTO vehicule_modeles (marque_id, nom) SELECT id, v.nom FROM vehicule_marques, (VALUES ('Granite'), ('Anthem'), ('Pinnacle'), ('Titan')) AS v(nom) WHERE vehicule_marques.nom = 'Mack' ON CONFLICT (marque_id, nom) DO NOTHING;
INSERT INTO vehicule_modeles (marque_id, nom) SELECT id, v.nom FROM vehicule_marques, (VALUES ('43118'), ('5490'), ('6520'), ('65115')) AS v(nom) WHERE vehicule_marques.nom = 'KamAZ' ON CONFLICT (marque_id, nom) DO NOTHING;
INSERT INTO vehicule_modeles (marque_id, nom) SELECT id, v.nom FROM vehicule_marques, (VALUES ('F2000'), ('F3000'), ('X3000'), ('H3000')) AS v(nom) WHERE vehicule_marques.nom = 'Shacman' ON CONFLICT (marque_id, nom) DO NOTHING;
INSERT INTO vehicule_modeles (marque_id, nom) SELECT id, v.nom FROM vehicule_marques, (VALUES ('Howo A7'), ('Howo T5G'), ('Sitrak C7H'), ('Hohan')) AS v(nom) WHERE vehicule_marques.nom = 'Sinotruk' ON CONFLICT (marque_id, nom) DO NOTHING;
INSERT INTO vehicule_modeles (marque_id, nom) SELECT id, v.nom FROM vehicule_marques, (VALUES ('A7'), ('T5G'), ('TX'), ('371')) AS v(nom) WHERE vehicule_marques.nom = 'Howo' ON CONFLICT (marque_id, nom) DO NOTHING;
INSERT INTO vehicule_modeles (marque_id, nom) SELECT id, v.nom FROM vehicule_marques, (VALUES ('Vigus'), ('Carrying'), ('Conquer'), ('N-Series')) AS v(nom) WHERE vehicule_marques.nom = 'JMC' ON CONFLICT (marque_id, nom) DO NOTHING;
INSERT INTO vehicule_modeles (marque_id, nom) SELECT id, v.nom FROM vehicule_marques, (VALUES ('TGL'), ('TGM'), ('TGS'), ('TGX')) AS v(nom) WHERE vehicule_marques.nom = 'MAN' ON CONFLICT (marque_id, nom) DO NOTHING;
INSERT INTO vehicule_modeles (marque_id, nom) SELECT id, v.nom FROM vehicule_marques, (VALUES ('Série P'), ('Série G'), ('Série R'), ('Série S')) AS v(nom) WHERE vehicule_marques.nom = 'Scania' ON CONFLICT (marque_id, nom) DO NOTHING;
INSERT INTO vehicule_modeles (marque_id, nom) SELECT id, v.nom FROM vehicule_marques, (VALUES ('Daily'), ('Eurocargo'), ('Stralis'), ('S-Way'), ('Trakker')) AS v(nom) WHERE vehicule_marques.nom = 'Iveco' ON CONFLICT (marque_id, nom) DO NOTHING;
INSERT INTO vehicule_modeles (marque_id, nom) SELECT id, v.nom FROM vehicule_marques, (VALUES ('300'), ('500'), ('700')) AS v(nom) WHERE vehicule_marques.nom = 'Hino' ON CONFLICT (marque_id, nom) DO NOTHING;
INSERT INTO vehicule_modeles (marque_id, nom) SELECT id, v.nom FROM vehicule_marques, (VALUES ('Canter'), ('Fighter'), ('Super Great'), ('Rosa')) AS v(nom) WHERE vehicule_marques.nom = 'Fuso' ON CONFLICT (marque_id, nom) DO NOTHING;
INSERT INTO vehicule_modeles (marque_id, nom) SELECT id, v.nom FROM vehicule_marques, (VALUES ('LF'), ('CF'), ('XF'), ('XG')) AS v(nom) WHERE vehicule_marques.nom = 'DAF' ON CONFLICT (marque_id, nom) DO NOTHING;
INSERT INTO vehicule_modeles (marque_id, nom) SELECT id, v.nom FROM vehicule_marques, (VALUES ('Terios'), ('Sirion'), ('Hijet'), ('Gran Max')) AS v(nom) WHERE vehicule_marques.nom = 'Daihatsu' ON CONFLICT (marque_id, nom) DO NOTHING;
INSERT INTO vehicule_modeles (marque_id, nom) SELECT id, v.nom FROM vehicule_marques, (VALUES ('Saga'), ('Persona'), ('X50'), ('X70')) AS v(nom) WHERE vehicule_marques.nom = 'Proton' ON CONFLICT (marque_id, nom) DO NOTHING;
INSERT INTO vehicule_modeles (marque_id, nom) SELECT id, v.nom FROM vehicule_marques, (VALUES ('Q50'), ('QX50'), ('QX60'), ('QX80')) AS v(nom) WHERE vehicule_marques.nom = 'Infiniti' ON CONFLICT (marque_id, nom) DO NOTHING;
INSERT INTO vehicule_modeles (marque_id, nom) SELECT id, v.nom FROM vehicule_marques, (VALUES ('Escalade'), ('XT4'), ('XT5'), ('XT6')) AS v(nom) WHERE vehicule_marques.nom = 'Cadillac' ON CONFLICT (marque_id, nom) DO NOTHING;
INSERT INTO vehicule_modeles (marque_id, nom) SELECT id, v.nom FROM vehicule_marques, (VALUES ('Sierra'), ('Yukon'), ('Acadia'), ('Terrain')) AS v(nom) WHERE vehicule_marques.nom = 'GMC' ON CONFLICT (marque_id, nom) DO NOTHING;
INSERT INTO vehicule_modeles (marque_id, nom) SELECT id, v.nom FROM vehicule_marques, (VALUES ('Charger'), ('Durango'), ('Journey')) AS v(nom) WHERE vehicule_marques.nom = 'Dodge' ON CONFLICT (marque_id, nom) DO NOTHING;
INSERT INTO vehicule_modeles (marque_id, nom) SELECT id, v.nom FROM vehicule_marques, (VALUES ('1500'), ('2500'), ('3500'), ('ProMaster')) AS v(nom) WHERE vehicule_marques.nom = 'Ram' ON CONFLICT (marque_id, nom) DO NOTHING;
INSERT INTO vehicule_modeles (marque_id, nom) SELECT id, v.nom FROM vehicule_marques, (VALUES ('C3'), ('C4'), ('C5 Aircross'), ('Berlingo'), ('Jumpy'), ('Jumper')) AS v(nom) WHERE vehicule_marques.nom = 'Citroën' ON CONFLICT (marque_id, nom) DO NOTHING;
INSERT INTO vehicule_modeles (marque_id, nom) SELECT id, v.nom FROM vehicule_marques, (VALUES ('Ibiza'), ('Leon'), ('Arona'), ('Ateca')) AS v(nom) WHERE vehicule_marques.nom = 'Seat' ON CONFLICT (marque_id, nom) DO NOTHING;
INSERT INTO vehicule_modeles (marque_id, nom) SELECT id, v.nom FROM vehicule_marques, (VALUES ('Giulietta'), ('Giulia'), ('Stelvio')) AS v(nom) WHERE vehicule_marques.nom = 'Alfa Romeo' ON CONFLICT (marque_id, nom) DO NOTHING;
INSERT INTO vehicule_modeles (marque_id, nom) SELECT id, v.nom FROM vehicule_marques, (VALUES ('XE'), ('XF'), ('F-Pace'), ('E-Pace')) AS v(nom) WHERE vehicule_marques.nom = 'Jaguar' ON CONFLICT (marque_id, nom) DO NOTHING;
INSERT INTO vehicule_modeles (marque_id, nom) SELECT id, v.nom FROM vehicule_marques, (VALUES ('Cooper'), ('Countryman'), ('Clubman')) AS v(nom) WHERE vehicule_marques.nom = 'Mini' ON CONFLICT (marque_id, nom) DO NOTHING;
INSERT INTO vehicule_modeles (marque_id, nom) SELECT id, v.nom FROM vehicule_marques, (VALUES ('Tivoli'), ('Korando'), ('Rexton'), ('Musso')) AS v(nom) WHERE vehicule_marques.nom = 'SsangYong' ON CONFLICT (marque_id, nom) DO NOTHING;
INSERT INTO vehicule_modeles (marque_id, nom) SELECT id, v.nom FROM vehicule_marques, (VALUES ('Niva'), ('Granta'), ('Vesta')) AS v(nom) WHERE vehicule_marques.nom = 'Lada' ON CONFLICT (marque_id, nom) DO NOTHING;
INSERT INTO vehicule_modeles (marque_id, nom) SELECT id, v.nom FROM vehicule_marques, (VALUES ('Autre modèle')) AS v(nom) WHERE vehicule_marques.nom = 'Autre marque' ON CONFLICT (marque_id, nom) DO NOTHING;

COMMIT;
