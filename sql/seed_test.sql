-- Seed di test — Club Magazzino Vestiario v1.3
-- Dati minimi e controllati per i test automatici (piano_test sezione 1.3)

-- =============================================
-- MARCHE
-- =============================================
INSERT INTO marche (id, nome, attiva) VALUES
(1, 'TestMarca A', 1),
(2, 'TestMarca B', 1);

-- =============================================
-- CATEGORIE
-- =============================================
INSERT INTO categorie (id, nome, attiva) VALUES
(1, 'TestCategoria Maglia', 1),
(2, 'TestCategoria Guanti', 1);

-- =============================================
-- GRUPPI TAGLIE — 1 gruppo alpha: XS / S / M / L / XL
-- =============================================
INSERT INTO gruppi_taglie (id, nome, tipo, descrizione) VALUES
(1, 'Alpha S-XL', 'alpha', 'Taglie alpha da XS a XL per test'),
(2, 'Extended S-XXL', 'alpha', 'Taglie alpha da XS a XXL per test C05');

-- =============================================
-- TAGLIE
-- =============================================
INSERT INTO taglie (id, gruppo_id, etichetta, ordinamento) VALUES
(1, 1, 'XS', 1),
(2, 1, 'S',  2),
(3, 1, 'M',  3),
(4, 1, 'L',  4),
(5, 1, 'XL', 5),
-- Extended group (same sizes + XXL)
(6, 2, 'XS', 1),
(7, 2, 'S',  2),
(8, 2, 'M',  3),
(9, 2, 'L',  4),
(10, 2, 'XL', 5),
(11, 2, 'XXL', 6);

-- =============================================
-- MAPPING: TestMarca A + TestCategoria Maglia -> gruppo alpha
-- =============================================
INSERT INTO mapping_marca_categoria (marca_id, categoria_id, gruppo_taglie_id) VALUES
(1, 1, 1);

-- =============================================
-- CATEGORIE SOCI
-- =============================================
INSERT INTO categorie_soci (id, nome, ordinamento, attiva) VALUES
(1, 'U7',  1, 1),
(2, 'U9',  2, 1),
(3, 'U11', 3, 1),
(4, 'U13', 4, 1),
(5, 'U15', 5, 1),
(6, 'U17', 6, 1),
(7, 'U19', 7, 1),
(8, 'Adulti', 8, 1),
(9, 'Soci_sostenitori', 9, 1),
(10, 'Altro', 10, 1);

-- =============================================
-- ARTICOLI
-- Maglia Test: prezzo_acquisto=65.00, prezzo_vendita=70.00, ordine=1
-- Guanti Test: prezzo_acquisto=30.00, prezzo_vendita=35.00, ordine=2
-- Articolo Senza Prezzo: NULL/NULL, ordine=3
-- =============================================
INSERT INTO articoli (id, codice, nome, marca_id, categoria_id, gruppo_taglie_id, prezzo_acquisto, prezzo_vendita, ordine_visualizzazione, attivo) VALUES
(1, 'TEST-MAG-001', 'Maglia Test',          1, 1, 1, 65.00, 70.00, 1, 1),
(2, 'TEST-GUA-001', 'Guanti Test',          2, 2, 1, 30.00, 35.00, 2, 1),
(3, 'TEST-NOP-001', 'Articolo Senza Prezzo', 1, 1, 1, NULL,  NULL,  3, 1);

-- =============================================
-- STORICO PREZZI — record iniziali per articoli con prezzi
-- =============================================
INSERT INTO storico_prezzi (articolo_id, tipo, prezzo, valido_dal, valido_al) VALUES
(1, 'acquisto', 65.00, NOW(), NULL),
(1, 'vendita',  70.00, NOW(), NULL),
(2, 'acquisto', 30.00, NOW(), NULL),
(2, 'vendita',  35.00, NOW(), NULL);

-- =============================================
-- VARIANTI
-- Maglia Test: tutte le taglie (XS/S/M/L/XL)
-- Guanti Test: S/M/L
-- Articolo Senza Prezzo: S/M (per test problemi)
-- =============================================
INSERT INTO varianti (id, articolo_id, taglia_id, attiva) VALUES
-- Maglia Test
(1, 1, 1, 1),  -- XS
(2, 1, 2, 1),  -- S
(3, 1, 3, 1),  -- M
(4, 1, 4, 1),  -- L
(5, 1, 5, 1),  -- XL
-- Guanti Test
(6, 2, 2, 1),  -- S
(7, 2, 3, 1),  -- M
(8, 2, 4, 1),  -- L
-- Articolo Senza Prezzo
(9,  3, 2, 1), -- S
(10, 3, 3, 1); -- M

-- =============================================
-- GIACENZA
-- Maglia Test: S=5, M=3, L=1 (XS=0, XL=0)
-- Guanti Test: S=2, M=0, L=0
-- Articolo Senza Prezzo: S=0, M=0
-- =============================================
INSERT INTO giacenza (variante_id, quantita) VALUES
(1,  0),  -- Maglia XS
(2,  5),  -- Maglia S
(3,  3),  -- Maglia M
(4,  1),  -- Maglia L
(5,  0),  -- Maglia XL
(6,  2),  -- Guanti S
(7,  0),  -- Guanti M
(8,  0),  -- Guanti L
(9,  0),  -- Senza Prezzo S
(10, 0);  -- Senza Prezzo M
