-- Seed dati reali — Club Magazzino Vestiario
-- Generato da extract_excel_to_sql.py il 2026-03-04 18:41
-- Fonte: specs/vestiario 2026_4_3.xlsx

-- MARCHE
INSERT INTO marche (id, nome, attiva) VALUES
(1, 'Assos', 1), 
(2, 'Decathlon', 1), 
(3, 'Domyos', 1), 
(4, 'Altro', 1);

-- CATEGORIE
INSERT INTO categorie (id, nome, attiva) VALUES
(1, 'Guanti', 1), 
(2, 'Accessori', 1), 
(3, 'Strada/MTB', 1), 
(4, 'Trial/MTB', 1), 
(5, 'Altro', 1);

-- GRUPPI TAGLIE
INSERT INTO gruppi_taglie (id, nome, tipo, descrizione) VALUES
(1, 'Guanti', 'alpha', 'Taglie guanti: 7A-3XL'), 
(2, 'Accessori', 'alpha', 'Taglie accessori: 12A-2XL'), 
(3, 'Strada/Trial', 'alpha', 'Taglie strada/trial: 6A-3XL'), 
(4, 'Calze', 'shoe_eu', 'Taglie calze scarpa EU');

-- TAGLIE
INSERT INTO taglie (id, gruppo_id, etichetta, ordinamento) VALUES
(1, 1, '7A', 1), 
(2, 1, '8A', 2), 
(3, 1, '10A', 3), 
(4, 1, '12A', 4), 
(5, 1, 'XXS', 5), 
(6, 1, 'XS', 6), 
(7, 1, 'S', 7), 
(8, 1, 'M', 8), 
(9, 1, 'L', 9), 
(10, 1, 'XL', 10), 
(11, 1, '2XL', 11), 
(12, 1, '3XL', 12), 
(13, 2, '12A', 1), 
(14, 2, 'XXS', 2), 
(15, 2, 'XS', 3), 
(16, 2, 'S', 4), 
(17, 2, 'M', 5), 
(18, 2, 'L', 6), 
(19, 2, 'XL', 7), 
(20, 2, '2XL', 8), 
(21, 3, '6A', 1), 
(22, 3, '8A', 2), 
(23, 3, '10A', 3), 
(24, 3, '12A', 4), 
(25, 3, 'XXS', 5), 
(26, 3, 'XS', 6), 
(27, 3, 'S', 7), 
(28, 3, 'M', 8), 
(29, 3, 'L', 9), 
(30, 3, 'XL', 10), 
(31, 3, '2XL', 11), 
(32, 3, '3XL', 12), 
(33, 4, '35-38', 1), 
(34, 4, '39-42', 2), 
(35, 4, '43-46', 3);

-- MAPPING MARCA-CATEGORIA
INSERT INTO mapping_marca_categoria (id, marca_id, categoria_id, gruppo_taglie_id) VALUES
(1, 1, 1, 1), 
(2, 2, 1, 1), 
(3, 1, 2, 2), 
(4, 1, 3, 3), 
(5, 1, 4, 3), 
(6, 3, 4, 3), 
(7, 4, 4, 3), 
(8, 2, 4, 3), 
(9, 4, 5, 3), 
(10, 4, 3, 3);

-- CATEGORIE SOCI
INSERT INTO categorie_soci (id, nome, ordinamento, attiva) VALUES
(1, 'U7', 1, 1), 
(2, 'U9', 2, 1), 
(3, 'U11', 3, 1), 
(4, 'U13', 4, 1), 
(5, 'U15', 5, 1), 
(6, 'U17', 6, 1), 
(7, 'U19', 7, 1), 
(8, 'Attivi Adulti', 8, 1), 
(9, 'Monitori', 9, 1);

-- ARTICOLI
INSERT INTO articoli (id, codice, nome, marca_id, categoria_id, gruppo_taglie_id, prezzo_acquisto, prezzo_vendita, ordine_visualizzazione, attivo) VALUES
(1, 'REAL-001', 'Guanti estivi Assos', 1, 1, 1, NULL, 24.00, 1, 1), 
(2, 'REAL-002', 'Guanti Decathlon', 2, 1, 1, NULL, 15.00, 2, 1), 
(3, 'REAL-003', 'Guanti Invernali Assos', 1, 1, 1, NULL, 40.00, 3, 1), 
(4, 'REAL-004', 'Manicotti Assos', 1, 2, 2, NULL, 24.00, 4, 1), 
(5, 'REAL-005', 'Calze Assos', 1, 2, 4, NULL, 8.00, 5, 1), 
(6, 'REAL-006', 'Giacca Primavera', 1, 3, 3, NULL, 80.00, 6, 1), 
(7, 'REAL-007', 'Giacca Inverno', 1, 3, 3, NULL, 115.00, 7, 1), 
(8, 'REAL-008', 'Maglia Estiva Uomo', 1, 3, 3, NULL, 65.00, 8, 1), 
(9, 'REAL-009', 'Maglia Estiva Donna', 1, 3, 3, NULL, 65.00, 9, 1), 
(10, 'REAL-010', 'Vest antivento', 1, 3, 3, NULL, 50.00, 10, 1), 
(11, 'REAL-011', 'Calzamaglia Uomo', 1, 3, 3, NULL, 100.00, 11, 1), 
(12, 'REAL-012', 'Calzamaglia Donna', 1, 3, 3, NULL, 100.00, 12, 1), 
(13, 'REAL-013', 'Pantaloncini Summer Uomo', 1, 3, 3, NULL, 65.00, 13, 1), 
(14, 'REAL-014', 'Pantaloncini Summer Donna', 1, 3, 3, NULL, 65.00, 14, 1), 
(15, 'REAL-015', 'Maglia Tactica', 1, 4, 3, NULL, 46.00, 15, 1), 
(16, 'REAL-016', 'Pantaloncini Zeppelin', 1, 4, 3, NULL, 70.00, 16, 1), 
(17, 'REAL-017', 'Pantaloncini Trial Domyos Uomo', 3, 4, 3, NULL, 24.00, 17, 1), 
(18, 'REAL-018', 't-shirt', 4, 4, 3, NULL, 34.00, 18, 1), 
(19, 'REAL-019', 'Pantaloncini Trial Decathlon', 2, 4, 3, NULL, 20.00, 19, 1), 
(20, 'REAL-020', 'Sottopantalone', 4, 5, 3, NULL, 27.00, 20, 1), 
(21, 'REAL-021', 'T-Shirt VC3VB', 4, 5, 3, NULL, 20.00, 21, 1), 
(22, 'REAL-022', 'Argo Plus MTB', 4, 5, 3, NULL, 35.00, 22, 1), 
(23, 'REAL-023', 'ARX Plus BDC', 4, 5, 3, NULL, 65.00, 23, 1), 
(24, 'REAL-024', 'Maglia Bambino Zaffiro', 4, 3, 3, NULL, 30.00, 24, 1), 
(25, 'REAL-025', 'Salopette Bambino', 4, 3, 3, NULL, 40.00, 25, 1), 
(26, 'REAL-026', 'Maglia Adulto Smeraldo', 4, 3, 3, NULL, 42.00, 26, 1), 
(27, 'REAL-027', 'Salopette new classic', 4, 3, 3, NULL, 56.00, 27, 1), 
(28, 'REAL-028', 'Glet', 4, 3, 3, NULL, 49.00, 28, 1), 
(29, 'REAL-029', 'Maglia invernale', 4, 3, 3, NULL, 60.00, 29, 1), 
(30, 'REAL-030', 'Calzamaglia A191', 4, 3, 3, NULL, 65.00, 30, 1), 
(31, 'REAL-031', 'pantaloncini', 4, 4, 3, NULL, NULL, 31, 1);

-- STORICO PREZZI
INSERT INTO storico_prezzi (articolo_id, tipo, prezzo, valido_dal, valido_al) VALUES
(1, 'vendita', 24.00, '2026-01-01 00:00:00', NULL), 
(2, 'vendita', 15.00, '2026-01-01 00:00:00', NULL), 
(3, 'vendita', 40.00, '2026-01-01 00:00:00', NULL), 
(4, 'vendita', 24.00, '2026-01-01 00:00:00', NULL), 
(5, 'vendita', 8.00, '2026-01-01 00:00:00', NULL), 
(6, 'vendita', 80.00, '2026-01-01 00:00:00', NULL), 
(7, 'vendita', 115.00, '2026-01-01 00:00:00', NULL), 
(8, 'vendita', 65.00, '2026-01-01 00:00:00', NULL), 
(9, 'vendita', 65.00, '2026-01-01 00:00:00', NULL), 
(10, 'vendita', 50.00, '2026-01-01 00:00:00', NULL), 
(11, 'vendita', 100.00, '2026-01-01 00:00:00', NULL), 
(12, 'vendita', 100.00, '2026-01-01 00:00:00', NULL), 
(13, 'vendita', 65.00, '2026-01-01 00:00:00', NULL), 
(14, 'vendita', 65.00, '2026-01-01 00:00:00', NULL), 
(15, 'vendita', 46.00, '2026-01-01 00:00:00', NULL), 
(16, 'vendita', 70.00, '2026-01-01 00:00:00', NULL), 
(17, 'vendita', 24.00, '2026-01-01 00:00:00', NULL), 
(18, 'vendita', 34.00, '2026-01-01 00:00:00', NULL), 
(19, 'vendita', 20.00, '2026-01-01 00:00:00', NULL), 
(20, 'vendita', 27.00, '2026-01-01 00:00:00', NULL), 
(21, 'vendita', 20.00, '2026-01-01 00:00:00', NULL), 
(22, 'vendita', 35.00, '2026-01-01 00:00:00', NULL), 
(23, 'vendita', 65.00, '2026-01-01 00:00:00', NULL), 
(24, 'vendita', 30.00, '2026-01-01 00:00:00', NULL), 
(25, 'vendita', 40.00, '2026-01-01 00:00:00', NULL), 
(26, 'vendita', 42.00, '2026-01-01 00:00:00', NULL), 
(27, 'vendita', 56.00, '2026-01-01 00:00:00', NULL), 
(28, 'vendita', 49.00, '2026-01-01 00:00:00', NULL), 
(29, 'vendita', 60.00, '2026-01-01 00:00:00', NULL), 
(30, 'vendita', 65.00, '2026-01-01 00:00:00', NULL);

-- VARIANTI
INSERT INTO varianti (id, articolo_id, taglia_id, attiva) VALUES
(1, 1, 3, 1), 
(2, 1, 4, 1), 
(3, 1, 11, 1), 
(4, 1, 12, 1), 
(5, 1, 1, 1), 
(6, 1, 2, 1), 
(7, 1, 9, 1), 
(8, 1, 8, 1), 
(9, 1, 7, 1), 
(10, 1, 10, 1), 
(11, 1, 6, 1), 
(12, 1, 5, 1), 
(13, 2, 3, 1), 
(14, 2, 4, 1), 
(15, 2, 11, 1), 
(16, 2, 12, 1), 
(17, 2, 1, 1), 
(18, 2, 2, 1), 
(19, 2, 9, 1), 
(20, 2, 8, 1), 
(21, 2, 7, 1), 
(22, 2, 10, 1), 
(23, 2, 6, 1), 
(24, 2, 5, 1), 
(25, 3, 3, 1), 
(26, 3, 4, 1), 
(27, 3, 11, 1), 
(28, 3, 12, 1), 
(29, 3, 1, 1), 
(30, 3, 2, 1), 
(31, 3, 9, 1), 
(32, 3, 8, 1), 
(33, 3, 7, 1), 
(34, 3, 10, 1), 
(35, 3, 6, 1), 
(36, 3, 5, 1), 
(37, 4, 13, 1), 
(38, 4, 20, 1), 
(39, 4, 18, 1), 
(40, 4, 17, 1), 
(41, 4, 16, 1), 
(42, 4, 19, 1), 
(43, 4, 15, 1), 
(44, 4, 14, 1), 
(45, 5, 33, 1), 
(46, 5, 34, 1), 
(47, 5, 35, 1), 
(48, 6, 23, 1), 
(49, 6, 24, 1), 
(50, 6, 31, 1), 
(51, 6, 32, 1), 
(52, 6, 21, 1), 
(53, 6, 22, 1), 
(54, 6, 29, 1), 
(55, 6, 28, 1), 
(56, 6, 27, 1), 
(57, 6, 30, 1), 
(58, 6, 26, 1), 
(59, 6, 25, 1), 
(60, 7, 23, 1), 
(61, 7, 24, 1), 
(62, 7, 31, 1), 
(63, 7, 32, 1), 
(64, 7, 21, 1), 
(65, 7, 22, 1), 
(66, 7, 29, 1), 
(67, 7, 28, 1), 
(68, 7, 27, 1), 
(69, 7, 30, 1), 
(70, 7, 26, 1), 
(71, 7, 25, 1), 
(72, 8, 23, 1), 
(73, 8, 24, 1), 
(74, 8, 31, 1), 
(75, 8, 32, 1), 
(76, 8, 21, 1), 
(77, 8, 22, 1), 
(78, 8, 29, 1), 
(79, 8, 28, 1), 
(80, 8, 27, 1), 
(81, 8, 30, 1), 
(82, 8, 26, 1), 
(83, 8, 25, 1), 
(84, 9, 23, 1), 
(85, 9, 24, 1), 
(86, 9, 31, 1), 
(87, 9, 32, 1), 
(88, 9, 21, 1), 
(89, 9, 22, 1), 
(90, 9, 29, 1), 
(91, 9, 28, 1), 
(92, 9, 27, 1), 
(93, 9, 30, 1), 
(94, 9, 26, 1), 
(95, 9, 25, 1), 
(96, 10, 23, 1), 
(97, 10, 24, 1), 
(98, 10, 31, 1), 
(99, 10, 32, 1), 
(100, 10, 21, 1), 
(101, 10, 22, 1), 
(102, 10, 29, 1), 
(103, 10, 28, 1), 
(104, 10, 27, 1), 
(105, 10, 30, 1), 
(106, 10, 26, 1), 
(107, 10, 25, 1), 
(108, 11, 23, 1), 
(109, 11, 24, 1), 
(110, 11, 31, 1), 
(111, 11, 32, 1), 
(112, 11, 21, 1), 
(113, 11, 22, 1), 
(114, 11, 29, 1), 
(115, 11, 28, 1), 
(116, 11, 27, 1), 
(117, 11, 30, 1), 
(118, 11, 26, 1), 
(119, 11, 25, 1), 
(120, 12, 23, 1), 
(121, 12, 24, 1), 
(122, 12, 31, 1), 
(123, 12, 32, 1), 
(124, 12, 21, 1), 
(125, 12, 22, 1), 
(126, 12, 29, 1), 
(127, 12, 28, 1), 
(128, 12, 27, 1), 
(129, 12, 30, 1), 
(130, 12, 26, 1), 
(131, 12, 25, 1), 
(132, 13, 23, 1), 
(133, 13, 24, 1), 
(134, 13, 31, 1), 
(135, 13, 32, 1), 
(136, 13, 21, 1), 
(137, 13, 22, 1), 
(138, 13, 29, 1), 
(139, 13, 28, 1), 
(140, 13, 27, 1), 
(141, 13, 30, 1), 
(142, 13, 26, 1), 
(143, 13, 25, 1), 
(144, 14, 23, 1), 
(145, 14, 24, 1), 
(146, 14, 31, 1), 
(147, 14, 32, 1), 
(148, 14, 21, 1), 
(149, 14, 22, 1), 
(150, 14, 29, 1), 
(151, 14, 28, 1), 
(152, 14, 27, 1), 
(153, 14, 30, 1), 
(154, 14, 26, 1), 
(155, 14, 25, 1), 
(156, 15, 23, 1), 
(157, 15, 24, 1), 
(158, 15, 31, 1), 
(159, 15, 32, 1), 
(160, 15, 21, 1), 
(161, 15, 22, 1), 
(162, 15, 29, 1), 
(163, 15, 28, 1), 
(164, 15, 27, 1), 
(165, 15, 30, 1), 
(166, 15, 26, 1), 
(167, 15, 25, 1), 
(168, 16, 23, 1), 
(169, 16, 24, 1), 
(170, 16, 31, 1), 
(171, 16, 32, 1), 
(172, 16, 21, 1), 
(173, 16, 22, 1), 
(174, 16, 29, 1), 
(175, 16, 28, 1), 
(176, 16, 27, 1), 
(177, 16, 30, 1), 
(178, 16, 26, 1), 
(179, 16, 25, 1), 
(180, 17, 23, 1), 
(181, 17, 24, 1), 
(182, 17, 31, 1), 
(183, 17, 32, 1), 
(184, 17, 21, 1), 
(185, 17, 22, 1), 
(186, 17, 29, 1), 
(187, 17, 28, 1), 
(188, 17, 27, 1), 
(189, 17, 30, 1), 
(190, 17, 26, 1), 
(191, 17, 25, 1), 
(192, 18, 23, 1), 
(193, 18, 24, 1), 
(194, 18, 31, 1), 
(195, 18, 32, 1), 
(196, 18, 21, 1), 
(197, 18, 22, 1), 
(198, 18, 29, 1), 
(199, 18, 28, 1), 
(200, 18, 27, 1), 
(201, 18, 30, 1), 
(202, 18, 26, 1), 
(203, 18, 25, 1), 
(204, 19, 23, 1), 
(205, 19, 24, 1), 
(206, 19, 31, 1), 
(207, 19, 32, 1), 
(208, 19, 21, 1), 
(209, 19, 22, 1), 
(210, 19, 29, 1), 
(211, 19, 28, 1), 
(212, 19, 27, 1), 
(213, 19, 30, 1), 
(214, 19, 26, 1), 
(215, 19, 25, 1), 
(216, 20, 23, 1), 
(217, 20, 24, 1), 
(218, 20, 31, 1), 
(219, 20, 32, 1), 
(220, 20, 21, 1), 
(221, 20, 22, 1), 
(222, 20, 29, 1), 
(223, 20, 28, 1), 
(224, 20, 27, 1), 
(225, 20, 30, 1), 
(226, 20, 26, 1), 
(227, 20, 25, 1), 
(228, 21, 23, 1), 
(229, 21, 24, 1), 
(230, 21, 31, 1), 
(231, 21, 32, 1), 
(232, 21, 21, 1), 
(233, 21, 22, 1), 
(234, 21, 29, 1), 
(235, 21, 28, 1), 
(236, 21, 27, 1), 
(237, 21, 30, 1), 
(238, 21, 26, 1), 
(239, 21, 25, 1), 
(240, 22, 23, 1), 
(241, 22, 24, 1), 
(242, 22, 31, 1), 
(243, 22, 32, 1), 
(244, 22, 21, 1), 
(245, 22, 22, 1), 
(246, 22, 29, 1), 
(247, 22, 28, 1), 
(248, 22, 27, 1), 
(249, 22, 30, 1), 
(250, 22, 26, 1), 
(251, 22, 25, 1), 
(252, 23, 23, 1), 
(253, 23, 24, 1), 
(254, 23, 31, 1), 
(255, 23, 32, 1), 
(256, 23, 21, 1), 
(257, 23, 22, 1), 
(258, 23, 29, 1), 
(259, 23, 28, 1), 
(260, 23, 27, 1), 
(261, 23, 30, 1), 
(262, 23, 26, 1), 
(263, 23, 25, 1);

-- GIACENZA
INSERT INTO giacenza (variante_id, quantita) VALUES
(1, 0), 
(2, 0), 
(3, 0), 
(4, 0), 
(5, 0), 
(6, 0), 
(7, 0), 
(8, 0), 
(9, 0), 
(10, 0), 
(11, 0), 
(12, 0), 
(13, -1), 
(14, 0), 
(15, 0), 
(16, 0), 
(17, 0), 
(18, 0), 
(19, 0), 
(20, 0), 
(21, 0), 
(22, 0), 
(23, 0), 
(24, 0), 
(25, 0), 
(26, 0), 
(27, 0), 
(28, 0), 
(29, 0), 
(30, 0), 
(31, 0), 
(32, 0), 
(33, 0), 
(34, 0), 
(35, 0), 
(36, 0), 
(37, 0), 
(38, 0), 
(39, 0), 
(40, 0), 
(41, 0), 
(42, 0), 
(43, 0), 
(44, 0), 
(45, 0), 
(46, 0), 
(47, 0), 
(48, 0), 
(49, 0), 
(50, 1), 
(51, 0), 
(52, 0), 
(53, 0), 
(54, 4), 
(55, 3), 
(56, 2), 
(57, 1), 
(58, 2), 
(59, 5), 
(60, 0), 
(61, 0), 
(62, 2), 
(63, 0), 
(64, 0), 
(65, 0), 
(66, 3), 
(67, 6), 
(68, 0), 
(69, 1), 
(70, 2), 
(71, 0), 
(72, 0), 
(73, 0), 
(74, 0), 
(75, 0), 
(76, 0), 
(77, 0), 
(78, 2), 
(79, 10), 
(80, 5), 
(81, 4), 
(82, 6), 
(83, 4), 
(84, 0), 
(85, 0), 
(86, 0), 
(87, 0), 
(88, 0), 
(89, 0), 
(90, 3), 
(91, 5), 
(92, 4), 
(93, 2), 
(94, 5), 
(95, 8), 
(96, 0), 
(97, 0), 
(98, 0), 
(99, 0), 
(100, 0), 
(101, 0), 
(102, 0), 
(103, 0), 
(104, 0), 
(105, 0), 
(106, 0), 
(107, 0), 
(108, 0), 
(109, 0), 
(110, 0), 
(111, 0), 
(112, 0), 
(113, 0), 
(114, 5), 
(115, 5), 
(116, 1), 
(117, 1), 
(118, 3), 
(119, 3), 
(120, 0), 
(121, 0), 
(122, 0), 
(123, 0), 
(124, 0), 
(125, 0), 
(126, 0), 
(127, 0), 
(128, 0), 
(129, 0), 
(130, 0), 
(131, 0), 
(132, 0), 
(133, 0), 
(134, 0), 
(135, 0), 
(136, 0), 
(137, 0), 
(138, 10), 
(139, 13), 
(140, 9), 
(141, 3), 
(142, 10), 
(143, 5), 
(144, 0), 
(145, 0), 
(146, 0), 
(147, 0), 
(148, 0), 
(149, 0), 
(150, 0), 
(151, 6), 
(152, 0), 
(153, 0), 
(154, 14), 
(155, 0), 
(156, 0), 
(157, 0), 
(158, 0), 
(159, 0), 
(160, 0), 
(161, 0), 
(162, 4), 
(163, 3), 
(164, 5), 
(165, 6), 
(166, 6), 
(167, 5), 
(168, 0), 
(169, 0), 
(170, 0), 
(171, 0), 
(172, 0), 
(173, 0), 
(174, 2), 
(175, 3), 
(176, 0), 
(177, 0), 
(178, 4), 
(179, 0), 
(180, 0), 
(181, 0), 
(182, 0), 
(183, 0), 
(184, 0), 
(185, 0), 
(186, 0), 
(187, 0), 
(188, 0), 
(189, 0), 
(190, 0), 
(191, 0), 
(192, 0), 
(193, 0), 
(194, 0), 
(195, 0), 
(196, 0), 
(197, 0), 
(198, 0), 
(199, 0), 
(200, 0), 
(201, 0), 
(202, 0), 
(203, 0), 
(204, 0), 
(205, 0), 
(206, 0), 
(207, 0), 
(208, 0), 
(209, 0), 
(210, 0), 
(211, 0), 
(212, 0), 
(213, 0), 
(214, 0), 
(215, 0), 
(216, 0), 
(217, 0), 
(218, 0), 
(219, 0), 
(220, 0), 
(221, 0), 
(222, 0), 
(223, 0), 
(224, 0), 
(225, 0), 
(226, 0), 
(227, 0), 
(228, 33), 
(229, 0), 
(230, 0), 
(231, 0), 
(232, 0), 
(233, 20), 
(234, 9), 
(235, 18), 
(236, 26), 
(237, 0), 
(238, 0), 
(239, 27), 
(240, 0), 
(241, 0), 
(242, 0), 
(243, 0), 
(244, 0), 
(245, 0), 
(246, 0), 
(247, 4), 
(248, 0), 
(249, 0), 
(250, 24), 
(251, 0), 
(252, 0), 
(253, 0), 
(254, 0), 
(255, 0), 
(256, 0), 
(257, 0), 
(258, -4), 
(259, 0), 
(260, 0), 
(261, 0), 
(262, 0), 
(263, 0);

-- MOVIMENTI TESTATA: Entrate iniziali (magazzino)
INSERT INTO movimenti_testata (id, tipo, socio, categoria_socio_id, note, data_movimento) VALUES
(1, 'entrata', NULL, NULL, 'Carico iniziale magazzino', '2026-01-01');

-- MOVIMENTI RIGHE: Entrate iniziali
INSERT INTO movimenti_righe (id, testata_id, variante_id, quantita, prezzo_acquisto, prezzo_vendita, tassa_sociale) VALUES
(1, 1, 233, 20, NULL, 20.00, 0), 
(2, 1, 228, 33, NULL, 20.00, 0), 
(3, 1, 95, 9, NULL, 65.00, 0), 
(4, 1, 119, 11, NULL, 100.00, 0), 
(5, 1, 131, 14, NULL, 100.00, 0), 
(6, 1, 155, 3, NULL, 65.00, 0), 
(7, 1, 179, 10, NULL, 70.00, 0), 
(8, 1, 263, 6, NULL, 65.00, 0), 
(9, 1, 239, 27, NULL, 20.00, 0), 
(10, 1, 94, 13, NULL, 65.00, 0), 
(11, 1, 106, 3, NULL, 50.00, 0), 
(12, 1, 118, 11, NULL, 100.00, 0), 
(13, 1, 130, 8, NULL, 100.00, 0), 
(14, 1, 154, 5, NULL, 65.00, 0), 
(15, 1, 178, 13, NULL, 70.00, 0), 
(16, 1, 190, 17, NULL, 24.00, 0), 
(17, 1, 262, 6, NULL, 65.00, 0), 
(18, 1, 250, 24, NULL, 35.00, 0), 
(19, 1, 92, 6, NULL, 65.00, 0), 
(20, 1, 104, 3, NULL, 50.00, 0), 
(21, 1, 116, 12, NULL, 100.00, 0), 
(22, 1, 128, 12, NULL, 100.00, 0), 
(23, 1, 152, 3, NULL, 65.00, 0), 
(24, 1, 176, 10, NULL, 70.00, 0), 
(25, 1, 260, 5, NULL, 65.00, 0), 
(26, 1, 236, 26, NULL, 20.00, 0), 
(27, 1, 91, 5, NULL, 65.00, 0), 
(28, 1, 103, 8, NULL, 50.00, 0), 
(29, 1, 115, 16, NULL, 100.00, 0), 
(30, 1, 127, 8, NULL, 100.00, 0), 
(31, 1, 151, 7, NULL, 65.00, 0), 
(32, 1, 175, 13, NULL, 70.00, 0), 
(33, 1, 187, 8, NULL, 24.00, 0), 
(34, 1, 259, 4, NULL, 65.00, 0), 
(35, 1, 235, 18, NULL, 20.00, 0), 
(36, 1, 247, 4, NULL, 35.00, 0), 
(37, 1, 90, 16, NULL, 65.00, 0), 
(38, 1, 102, 6, NULL, 50.00, 0), 
(39, 1, 114, 16, NULL, 100.00, 0), 
(40, 1, 126, 4, NULL, 100.00, 0), 
(41, 1, 150, 10, NULL, 65.00, 0), 
(42, 1, 174, 13, NULL, 70.00, 0), 
(43, 1, 258, 4, NULL, 65.00, 0), 
(44, 1, 234, 9, NULL, 20.00, 0), 
(45, 1, 93, 3, NULL, 65.00, 0), 
(46, 1, 105, 3, NULL, 50.00, 0), 
(47, 1, 117, 5, NULL, 100.00, 0), 
(48, 1, 129, 3, NULL, 100.00, 0), 
(49, 1, 153, 1, NULL, 65.00, 0), 
(50, 1, 177, 4, NULL, 70.00, 0), 
(51, 1, 261, 6, NULL, 65.00, 0), 
(52, 1, 86, 1, NULL, 65.00, 0), 
(53, 1, 98, 2, NULL, 50.00, 0), 
(54, 1, 110, 1, NULL, 100.00, 0);

-- MOVIMENTI TESTATA + RIGHE: Uscite
INSERT INTO movimenti_testata (id, tipo, socio, categoria_socio_id, note, data_movimento) VALUES
(2, 'uscita', 'Defanti', NULL, NULL, '2026-01-10');
INSERT INTO movimenti_righe (id, testata_id, variante_id, quantita, prezzo_acquisto, prezzo_vendita, tassa_sociale) VALUES
(55, 2, 258, 1, NULL, 65.00, 0);

INSERT INTO movimenti_testata (id, tipo, socio, categoria_socio_id, note, data_movimento) VALUES
(3, 'uscita', 'Defanti', NULL, NULL, '2016-01-10');
INSERT INTO movimenti_righe (id, testata_id, variante_id, quantita, prezzo_acquisto, prezzo_vendita, tassa_sociale) VALUES
(56, 3, 258, 1, NULL, 65.00, 0);

INSERT INTO movimenti_testata (id, tipo, socio, categoria_socio_id, note, data_movimento) VALUES
(4, 'uscita', 'Defanti', NULL, NULL, '2026-01-10');
INSERT INTO movimenti_righe (id, testata_id, variante_id, quantita, prezzo_acquisto, prezzo_vendita, tassa_sociale) VALUES
(57, 4, 258, 1, NULL, 65.00, 0);

INSERT INTO movimenti_testata (id, tipo, socio, categoria_socio_id, note, data_movimento) VALUES
(5, 'uscita', 'Bionda Martino', NULL, NULL, '2026-01-10');
INSERT INTO movimenti_righe (id, testata_id, variante_id, quantita, prezzo_acquisto, prezzo_vendita, tassa_sociale) VALUES
(58, 5, 258, 1, NULL, 65.00, 1);

INSERT INTO movimenti_testata (id, tipo, socio, categoria_socio_id, note, data_movimento) VALUES
(6, 'uscita', 'Veri Ailim', 7, NULL, '2026-01-16');
INSERT INTO movimenti_righe (id, testata_id, variante_id, quantita, prezzo_acquisto, prezzo_vendita, tassa_sociale) VALUES
(59, 6, 80, 1, NULL, 65.00, 1);

INSERT INTO movimenti_testata (id, tipo, socio, categoria_socio_id, note, data_movimento) VALUES
(7, 'uscita', 'Veri Roran', 6, NULL, '2026-01-16');
INSERT INTO movimenti_righe (id, testata_id, variante_id, quantita, prezzo_acquisto, prezzo_vendita, tassa_sociale) VALUES
(60, 7, 82, 1, NULL, 65.00, 1);

INSERT INTO movimenti_testata (id, tipo, socio, categoria_socio_id, note, data_movimento) VALUES
(8, 'uscita', 'Surer Tim', 6, NULL, '2026-01-16');
INSERT INTO movimenti_righe (id, testata_id, variante_id, quantita, prezzo_acquisto, prezzo_vendita, tassa_sociale) VALUES
(61, 8, 80, 1, NULL, 65.00, 1);

INSERT INTO movimenti_testata (id, tipo, socio, categoria_socio_id, note, data_movimento) VALUES
(9, 'uscita', 'Surer Nino', 5, NULL, '2026-01-16');
INSERT INTO movimenti_righe (id, testata_id, variante_id, quantita, prezzo_acquisto, prezzo_vendita, tassa_sociale) VALUES
(62, 9, 83, 1, NULL, 65.00, 1);

INSERT INTO movimenti_testata (id, tipo, socio, categoria_socio_id, note, data_movimento) VALUES
(10, 'uscita', 'Surer Lewis', 4, NULL, '2026-01-16');
INSERT INTO movimenti_righe (id, testata_id, variante_id, quantita, prezzo_acquisto, prezzo_vendita, tassa_sociale) VALUES
(63, 10, 83, 1, NULL, 65.00, 1);

INSERT INTO movimenti_testata (id, tipo, socio, categoria_socio_id, note, data_movimento) VALUES
(11, 'uscita', 'Surer Alessio', 2, NULL, '2026-01-16');
INSERT INTO movimenti_righe (id, testata_id, variante_id, quantita, prezzo_acquisto, prezzo_vendita, tassa_sociale) VALUES
(64, 11, 95, 1, NULL, 65.00, 1);

INSERT INTO movimenti_testata (id, tipo, socio, categoria_socio_id, note, data_movimento) VALUES
(12, 'uscita', 'Benzonelli Linda', 6, NULL, '2026-01-16');
INSERT INTO movimenti_righe (id, testata_id, variante_id, quantita, prezzo_acquisto, prezzo_vendita, tassa_sociale) VALUES
(65, 12, 92, 1, NULL, 65.00, 1);

INSERT INTO movimenti_testata (id, tipo, socio, categoria_socio_id, note, data_movimento) VALUES
(13, 'uscita', 'Defanti Ian', 5, NULL, '2026-01-16');
INSERT INTO movimenti_righe (id, testata_id, variante_id, quantita, prezzo_acquisto, prezzo_vendita, tassa_sociale) VALUES
(66, 13, 92, 1, NULL, 65.00, 1);

INSERT INTO movimenti_testata (id, tipo, socio, categoria_socio_id, note, data_movimento) VALUES
(14, 'uscita', 'Pasci Simone', 6, NULL, '2026-01-16');
INSERT INTO movimenti_righe (id, testata_id, variante_id, quantita, prezzo_acquisto, prezzo_vendita, tassa_sociale) VALUES
(67, 14, 80, 1, NULL, 65.00, 1);

INSERT INTO movimenti_testata (id, tipo, socio, categoria_socio_id, note, data_movimento) VALUES
(15, 'uscita', 'Barudoni Reto', 6, NULL, '2026-01-16');
INSERT INTO movimenti_righe (id, testata_id, variante_id, quantita, prezzo_acquisto, prezzo_vendita, tassa_sociale) VALUES
(68, 15, 79, 1, NULL, 65.00, 1);

INSERT INTO movimenti_testata (id, tipo, socio, categoria_socio_id, note, data_movimento) VALUES
(16, 'uscita', 'Grieco Edoardo', 5, NULL, '2026-01-16');
INSERT INTO movimenti_righe (id, testata_id, variante_id, quantita, prezzo_acquisto, prezzo_vendita, tassa_sociale) VALUES
(69, 16, 82, 1, NULL, 65.00, 1);

INSERT INTO movimenti_testata (id, tipo, socio, categoria_socio_id, note, data_movimento) VALUES
(17, 'uscita', 'Grieco Leonard', 4, NULL, '2026-01-16');
INSERT INTO movimenti_righe (id, testata_id, variante_id, quantita, prezzo_acquisto, prezzo_vendita, tassa_sociale) VALUES
(70, 17, 83, 1, NULL, 65.00, 1);

INSERT INTO movimenti_testata (id, tipo, socio, categoria_socio_id, note, data_movimento) VALUES
(18, 'uscita', 'Pedroni Cristian', 4, NULL, '2026-01-16');
INSERT INTO movimenti_righe (id, testata_id, variante_id, quantita, prezzo_acquisto, prezzo_vendita, tassa_sociale) VALUES
(71, 18, 83, 1, NULL, 65.00, 1);

INSERT INTO movimenti_testata (id, tipo, socio, categoria_socio_id, note, data_movimento) VALUES
(19, 'uscita', 'Rozzi Ean', 4, NULL, '2026-01-16');
INSERT INTO movimenti_righe (id, testata_id, variante_id, quantita, prezzo_acquisto, prezzo_vendita, tassa_sociale) VALUES
(72, 19, 95, 1, NULL, 65.00, 1);

INSERT INTO movimenti_testata (id, tipo, socio, categoria_socio_id, note, data_movimento) VALUES
(20, 'uscita', 'Rozzi Noah', 3, NULL, '2026-01-16');
INSERT INTO movimenti_righe (id, testata_id, variante_id, quantita, prezzo_acquisto, prezzo_vendita, tassa_sociale) VALUES
(73, 20, 95, 1, NULL, 65.00, 1);

INSERT INTO movimenti_testata (id, tipo, socio, categoria_socio_id, note, data_movimento) VALUES
(21, 'uscita', 'Rima Jasmin', 9, NULL, '2026-01-16');
INSERT INTO movimenti_righe (id, testata_id, variante_id, quantita, prezzo_acquisto, prezzo_vendita, tassa_sociale) VALUES
(74, 21, 78, 1, NULL, 65.00, 1);

INSERT INTO movimenti_testata (id, tipo, socio, categoria_socio_id, note, data_movimento) VALUES
(22, 'uscita', 'Rima Noah', 5, NULL, '2026-01-16');
INSERT INTO movimenti_righe (id, testata_id, variante_id, quantita, prezzo_acquisto, prezzo_vendita, tassa_sociale) VALUES
(75, 22, 79, 1, NULL, 65.00, 1);

INSERT INTO movimenti_testata (id, tipo, socio, categoria_socio_id, note, data_movimento) VALUES
(23, 'uscita', 'Rima Joel', 4, NULL, '2026-01-16');
INSERT INTO movimenti_righe (id, testata_id, variante_id, quantita, prezzo_acquisto, prezzo_vendita, tassa_sociale) VALUES
(76, 23, 82, 1, NULL, 65.00, 1);

INSERT INTO movimenti_testata (id, tipo, socio, categoria_socio_id, note, data_movimento) VALUES
(24, 'uscita', 'Rima Alfredo', 8, NULL, '2026-01-16');
INSERT INTO movimenti_righe (id, testata_id, variante_id, quantita, prezzo_acquisto, prezzo_vendita, tassa_sociale) VALUES
(77, 24, 80, 1, NULL, 65.00, 1);

INSERT INTO movimenti_testata (id, tipo, socio, categoria_socio_id, note, data_movimento) VALUES
(25, 'uscita', 'Notari Ruben', 9, NULL, '2026-01-16');
INSERT INTO movimenti_righe (id, testata_id, variante_id, quantita, prezzo_acquisto, prezzo_vendita, tassa_sociale) VALUES
(78, 25, 79, 1, NULL, 65.00, 1);

INSERT INTO movimenti_testata (id, tipo, socio, categoria_socio_id, note, data_movimento) VALUES
(26, 'uscita', 'Alfio Pedrucci', 8, NULL, '2026-02-11');
INSERT INTO movimenti_righe (id, testata_id, variante_id, quantita, prezzo_acquisto, prezzo_vendita, tassa_sociale) VALUES
(79, 26, 79, 1, NULL, 65.00, 1);

INSERT INTO movimenti_testata (id, tipo, socio, categoria_socio_id, note, data_movimento) VALUES
(27, 'uscita', 'Omar Pedroni', 8, NULL, '2026-02-11');
INSERT INTO movimenti_righe (id, testata_id, variante_id, quantita, prezzo_acquisto, prezzo_vendita, tassa_sociale) VALUES
(80, 27, 78, 1, NULL, 65.00, 1);

INSERT INTO movimenti_testata (id, tipo, socio, categoria_socio_id, note, data_movimento) VALUES
(28, 'uscita', 'Defanti Moreno', 8, NULL, '2026-02-11');
INSERT INTO movimenti_righe (id, testata_id, variante_id, quantita, prezzo_acquisto, prezzo_vendita, tassa_sociale) VALUES
(81, 28, 78, 1, NULL, 65.00, 1);

INSERT INTO movimenti_testata (id, tipo, socio, categoria_socio_id, note, data_movimento) VALUES
(29, 'uscita', 'Pasci Massimo', 8, NULL, '2026-02-11');
INSERT INTO movimenti_righe (id, testata_id, variante_id, quantita, prezzo_acquisto, prezzo_vendita, tassa_sociale) VALUES
(82, 29, 78, 1, NULL, 65.00, 1);

INSERT INTO movimenti_testata (id, tipo, socio, categoria_socio_id, note, data_movimento) VALUES
(30, 'uscita', 'Defanti Ian', 5, 'richiesta maglia aggiuntiva', '2026-02-11');
INSERT INTO movimenti_righe (id, testata_id, variante_id, quantita, prezzo_acquisto, prezzo_vendita, tassa_sociale) VALUES
(83, 30, 92, 1, NULL, 65.00, 0);

INSERT INTO movimenti_testata (id, tipo, socio, categoria_socio_id, note, data_movimento) VALUES
(31, 'uscita', 'Defanti Amèlie', 5, 'Mi hanno avvisato che la XS è piccola, quindi da cambiare con S', '2026-02-11');
INSERT INTO movimenti_righe (id, testata_id, variante_id, quantita, prezzo_acquisto, prezzo_vendita, tassa_sociale) VALUES
(84, 31, 92, 1, NULL, 65.00, 1);

INSERT INTO movimenti_testata (id, tipo, socio, categoria_socio_id, note, data_movimento) VALUES
(32, 'uscita', 'Benzonelli Danilo', 8, NULL, '2026-02-11');
INSERT INTO movimenti_righe (id, testata_id, variante_id, quantita, prezzo_acquisto, prezzo_vendita, tassa_sociale) VALUES
(85, 32, 78, 1, NULL, 65.00, 1);

INSERT INTO movimenti_testata (id, tipo, socio, categoria_socio_id, note, data_movimento) VALUES
(33, 'uscita', 'Pasci Simone', 6, 'richiesta maglia aggiuntiva', '2026-02-11');
INSERT INTO movimenti_righe (id, testata_id, variante_id, quantita, prezzo_acquisto, prezzo_vendita, tassa_sociale) VALUES
(86, 33, 80, 1, NULL, 65.00, 0);

INSERT INTO movimenti_testata (id, tipo, socio, categoria_socio_id, note, data_movimento) VALUES
(34, 'uscita', 'Benzonelli Linda', 6, 'richiesta maglia aggiuntiva', '2026-02-18');
INSERT INTO movimenti_righe (id, testata_id, variante_id, quantita, prezzo_acquisto, prezzo_vendita, tassa_sociale) VALUES
(87, 34, 92, 1, NULL, 65.00, 0);

INSERT INTO movimenti_testata (id, tipo, socio, categoria_socio_id, note, data_movimento) VALUES
(35, 'uscita', 'Polti Andrea', 8, NULL, '2026-02-21');
INSERT INTO movimenti_righe (id, testata_id, variante_id, quantita, prezzo_acquisto, prezzo_vendita, tassa_sociale) VALUES
(88, 35, 47, 1, NULL, 8.00, 1), 
(89, 35, 81, 1, NULL, 65.00, 1);

INSERT INTO movimenti_testata (id, tipo, socio, categoria_socio_id, note, data_movimento) VALUES
(36, 'uscita', 'Notari Ruben', 9, NULL, '2026-02-21');
INSERT INTO movimenti_righe (id, testata_id, variante_id, quantita, prezzo_acquisto, prezzo_vendita, tassa_sociale) VALUES
(90, 36, 46, 1, NULL, 8.00, 1), 
(91, 36, 54, 1, NULL, 80.00, 1);

INSERT INTO movimenti_testata (id, tipo, socio, categoria_socio_id, note, data_movimento) VALUES
(37, 'uscita', 'Prospero Fabrizio', 9, NULL, '2026-02-21');
INSERT INTO movimenti_righe (id, testata_id, variante_id, quantita, prezzo_acquisto, prezzo_vendita, tassa_sociale) VALUES
(92, 37, 46, 1, NULL, 8.00, 1), 
(93, 37, 54, 1, NULL, 80.00, 1), 
(94, 37, 78, 1, NULL, 65.00, 1), 
(95, 37, 114, 1, NULL, 100.00, 1);

INSERT INTO movimenti_testata (id, tipo, socio, categoria_socio_id, note, data_movimento) VALUES
(38, 'uscita', 'Veronese Ruben', 9, NULL, '2026-02-21');
INSERT INTO movimenti_righe (id, testata_id, variante_id, quantita, prezzo_acquisto, prezzo_vendita, tassa_sociale) VALUES
(96, 38, 46, 1, NULL, 8.00, 1), 
(97, 38, 54, 1, NULL, 80.00, 1), 
(98, 38, 79, 1, NULL, 65.00, 1), 
(99, 38, 115, 1, NULL, 100.00, 1);

INSERT INTO movimenti_testata (id, tipo, socio, categoria_socio_id, note, data_movimento) VALUES
(39, 'uscita', 'Rima Jasmin', 9, NULL, '2026-02-21');
INSERT INTO movimenti_righe (id, testata_id, variante_id, quantita, prezzo_acquisto, prezzo_vendita, tassa_sociale) VALUES
(100, 39, 45, 1, NULL, 8.00, 1), 
(101, 39, 54, 1, NULL, 80.00, 1);

INSERT INTO movimenti_testata (id, tipo, socio, categoria_socio_id, note, data_movimento) VALUES
(40, 'uscita', 'Grieco Denis', 9, NULL, '2026-02-21');
INSERT INTO movimenti_righe (id, testata_id, variante_id, quantita, prezzo_acquisto, prezzo_vendita, tassa_sociale) VALUES
(102, 40, 47, 1, NULL, 8.00, 1), 
(103, 40, 62, 1, NULL, 115.00, 1), 
(104, 40, 74, 1, NULL, 65.00, 1);

INSERT INTO movimenti_testata (id, tipo, socio, categoria_socio_id, note, data_movimento) VALUES
(41, 'uscita', 'Rima Alfredo', 8, NULL, '2026-02-21');
INSERT INTO movimenti_righe (id, testata_id, variante_id, quantita, prezzo_acquisto, prezzo_vendita, tassa_sociale) VALUES
(105, 41, 45, 1, NULL, 8.00, 0);

INSERT INTO movimenti_testata (id, tipo, socio, categoria_socio_id, note, data_movimento) VALUES
(42, 'uscita', 'Rima Joel', 4, NULL, '2026-02-21');
INSERT INTO movimenti_righe (id, testata_id, variante_id, quantita, prezzo_acquisto, prezzo_vendita, tassa_sociale) VALUES
(106, 42, 45, 1, NULL, 8.00, 0), 
(107, 42, 58, 1, NULL, 80.00, 0);

INSERT INTO movimenti_testata (id, tipo, socio, categoria_socio_id, note, data_movimento) VALUES
(43, 'uscita', 'Rima Noah', 5, NULL, '2026-02-21');
INSERT INTO movimenti_righe (id, testata_id, variante_id, quantita, prezzo_acquisto, prezzo_vendita, tassa_sociale) VALUES
(108, 43, 46, 1, NULL, 8.00, 0), 
(109, 43, 67, 1, NULL, 115.00, 0);

INSERT INTO movimenti_testata (id, tipo, socio, categoria_socio_id, note, data_movimento) VALUES
(44, 'uscita', 'Carbone Demis', 4, NULL, '2026-02-21');
INSERT INTO movimenti_righe (id, testata_id, variante_id, quantita, prezzo_acquisto, prezzo_vendita, tassa_sociale) VALUES
(110, 44, 45, 1, NULL, 8.00, 1), 
(111, 44, 92, 1, NULL, 65.00, 1);

INSERT INTO movimenti_testata (id, tipo, socio, categoria_socio_id, note, data_movimento) VALUES
(45, 'uscita', 'Rozzi Ean', 4, NULL, '2026-02-21');
INSERT INTO movimenti_righe (id, testata_id, variante_id, quantita, prezzo_acquisto, prezzo_vendita, tassa_sociale) VALUES
(112, 45, 45, 1, NULL, 8.00, 0), 
(113, 45, 58, 1, NULL, 80.00, 0);

INSERT INTO movimenti_testata (id, tipo, socio, categoria_socio_id, note, data_movimento) VALUES
(46, 'uscita', 'Rozzi Noah', 3, NULL, '2026-02-21');
INSERT INTO movimenti_righe (id, testata_id, variante_id, quantita, prezzo_acquisto, prezzo_vendita, tassa_sociale) VALUES
(114, 46, 45, 1, NULL, 8.00, 0), 
(115, 46, 58, 1, NULL, 80.00, 0);

INSERT INTO movimenti_testata (id, tipo, socio, categoria_socio_id, note, data_movimento) VALUES
(47, 'uscita', 'Rozzi Michel', 8, NULL, '2026-02-21');
INSERT INTO movimenti_righe (id, testata_id, variante_id, quantita, prezzo_acquisto, prezzo_vendita, tassa_sociale) VALUES
(116, 47, 47, 1, NULL, 8.00, 1), 
(117, 47, 66, 1, NULL, 115.00, 1), 
(118, 47, 78, 1, NULL, 65.00, 1);

INSERT INTO movimenti_testata (id, tipo, socio, categoria_socio_id, note, data_movimento) VALUES
(48, 'uscita', 'Rozzi Chiara', 8, NULL, '2026-02-21');
INSERT INTO movimenti_righe (id, testata_id, variante_id, quantita, prezzo_acquisto, prezzo_vendita, tassa_sociale) VALUES
(119, 48, 45, 1, NULL, 8.00, 1), 
(120, 48, 68, 1, NULL, 115.00, 1), 
(121, 48, 92, 1, NULL, 65.00, 1);

INSERT INTO movimenti_testata (id, tipo, socio, categoria_socio_id, note, data_movimento) VALUES
(49, 'uscita', 'Grieco Edoardo', 5, NULL, '2026-02-21');
INSERT INTO movimenti_righe (id, testata_id, variante_id, quantita, prezzo_acquisto, prezzo_vendita, tassa_sociale) VALUES
(122, 49, 46, 1, NULL, 8.00, 0), 
(123, 49, 58, 1, NULL, 80.00, 0);

INSERT INTO movimenti_testata (id, tipo, socio, categoria_socio_id, note, data_movimento) VALUES
(50, 'uscita', 'Grieco Leonard', 4, NULL, '2026-02-21');
INSERT INTO movimenti_righe (id, testata_id, variante_id, quantita, prezzo_acquisto, prezzo_vendita, tassa_sociale) VALUES
(124, 50, 45, 1, NULL, 8.00, 0), 
(125, 50, 70, 1, NULL, 115.00, 0);

INSERT INTO movimenti_testata (id, tipo, socio, categoria_socio_id, note, data_movimento) VALUES
(51, 'uscita', 'Zani Robert', 8, NULL, '2026-02-22');
INSERT INTO movimenti_righe (id, testata_id, variante_id, quantita, prezzo_acquisto, prezzo_vendita, tassa_sociale) VALUES
(126, 51, 46, 1, NULL, 8.00, 0), 
(127, 51, 54, 1, NULL, 80.00, 0), 
(128, 51, 78, 1, NULL, 65.00, 0);

INSERT INTO movimenti_testata (id, tipo, socio, categoria_socio_id, note, data_movimento) VALUES
(52, 'uscita', 'Zani Martin', 3, NULL, '2026-02-22');
INSERT INTO movimenti_righe (id, testata_id, variante_id, quantita, prezzo_acquisto, prezzo_vendita, tassa_sociale) VALUES
(129, 52, 45, 1, NULL, 8.00, 0), 
(130, 52, 59, 1, NULL, 80.00, 0), 
(131, 52, 83, 1, NULL, 65.00, 0);

INSERT INTO movimenti_testata (id, tipo, socio, categoria_socio_id, note, data_movimento) VALUES
(53, 'uscita', 'Cappelletti Nicola', 8, NULL, '2026-02-26');
INSERT INTO movimenti_righe (id, testata_id, variante_id, quantita, prezzo_acquisto, prezzo_vendita, tassa_sociale) VALUES
(132, 53, 47, 1, NULL, 8.00, 0), 
(133, 53, 54, 1, NULL, 80.00, 0), 
(134, 53, 78, 1, NULL, 65.00, 0);

INSERT INTO movimenti_testata (id, tipo, socio, categoria_socio_id, note, data_movimento) VALUES
(54, 'uscita', 'Cappelletti Dimitri', 8, NULL, '2026-02-26');
INSERT INTO movimenti_righe (id, testata_id, variante_id, quantita, prezzo_acquisto, prezzo_vendita, tassa_sociale) VALUES
(135, 54, 47, 1, NULL, 8.00, 0), 
(136, 54, 54, 1, NULL, 80.00, 0), 
(137, 54, 78, 1, NULL, 65.00, 0);

INSERT INTO movimenti_testata (id, tipo, socio, categoria_socio_id, note, data_movimento) VALUES
(55, 'uscita', 'Veri Ailim', 7, NULL, '2026-02-26');
INSERT INTO movimenti_righe (id, testata_id, variante_id, quantita, prezzo_acquisto, prezzo_vendita, tassa_sociale) VALUES
(138, 55, 47, 1, NULL, 8.00, 0), 
(139, 55, 55, 1, NULL, 80.00, 0);

INSERT INTO movimenti_testata (id, tipo, socio, categoria_socio_id, note, data_movimento) VALUES
(56, 'uscita', 'Veri Roran', 5, NULL, '2026-02-26');
INSERT INTO movimenti_righe (id, testata_id, variante_id, quantita, prezzo_acquisto, prezzo_vendita, tassa_sociale) VALUES
(140, 56, 58, 1, NULL, 80.00, 0);

INSERT INTO movimenti_testata (id, tipo, socio, categoria_socio_id, note, data_movimento) VALUES
(57, 'uscita', 'Surer Nino', 5, NULL, '2026-02-26');
INSERT INTO movimenti_righe (id, testata_id, variante_id, quantita, prezzo_acquisto, prezzo_vendita, tassa_sociale) VALUES
(141, 57, 45, 1, NULL, 8.00, 0);

INSERT INTO movimenti_testata (id, tipo, socio, categoria_socio_id, note, data_movimento) VALUES
(58, 'uscita', 'Surer Lewis', 4, NULL, '2026-02-26');
INSERT INTO movimenti_righe (id, testata_id, variante_id, quantita, prezzo_acquisto, prezzo_vendita, tassa_sociale) VALUES
(142, 58, 45, 1, NULL, 8.00, 0);

INSERT INTO movimenti_testata (id, tipo, socio, categoria_socio_id, note, data_movimento) VALUES
(59, 'uscita', 'Righetti Evan', 3, NULL, '2026-02-28');
INSERT INTO movimenti_righe (id, testata_id, variante_id, quantita, prezzo_acquisto, prezzo_vendita, tassa_sociale) VALUES
(143, 59, 45, 1, NULL, 8.00, 1), 
(144, 59, 58, 1, NULL, 80.00, 1), 
(145, 59, 167, 1, NULL, 46.00, 1);

INSERT INTO movimenti_testata (id, tipo, socio, categoria_socio_id, note, data_movimento) VALUES
(60, 'uscita', 'Benzonelli Linda', 6, NULL, '2026-02-28');
INSERT INTO movimenti_righe (id, testata_id, variante_id, quantita, prezzo_acquisto, prezzo_vendita, tassa_sociale) VALUES
(146, 60, 45, 1, NULL, 8.00, 0), 
(147, 60, 58, 1, NULL, 80.00, 0);

INSERT INTO movimenti_testata (id, tipo, socio, categoria_socio_id, note, data_movimento) VALUES
(61, 'uscita', 'Benzonelli Danilo', 8, NULL, '2026-02-28');
INSERT INTO movimenti_righe (id, testata_id, variante_id, quantita, prezzo_acquisto, prezzo_vendita, tassa_sociale) VALUES
(148, 61, 47, 1, NULL, 8.00, 0), 
(149, 61, 57, 1, NULL, 80.00, 0), 
(150, 61, 69, 1, NULL, 115.00, 0), 
(151, 61, 114, 1, NULL, 100.00, 0);

INSERT INTO movimenti_testata (id, tipo, socio, categoria_socio_id, note, data_movimento) VALUES
(62, 'uscita', 'Cappelletti Barbara', NULL, NULL, '2026-02-28');
INSERT INTO movimenti_righe (id, testata_id, variante_id, quantita, prezzo_acquisto, prezzo_vendita, tassa_sociale) VALUES
(152, 62, 56, 1, NULL, 80.00, 1), 
(153, 62, 92, 1, NULL, 65.00, 1);

INSERT INTO movimenti_testata (id, tipo, socio, categoria_socio_id, note, data_movimento) VALUES
(63, 'uscita', 'Besenzoni Lyan', 2, NULL, '2026-02-28');
INSERT INTO movimenti_righe (id, testata_id, variante_id, quantita, prezzo_acquisto, prezzo_vendita, tassa_sociale) VALUES
(154, 63, 45, 1, NULL, 8.00, 1), 
(155, 63, 59, 1, NULL, 80.00, 1), 
(156, 63, 83, 1, NULL, 65.00, 1);

INSERT INTO movimenti_testata (id, tipo, socio, categoria_socio_id, note, data_movimento) VALUES
(64, 'uscita', 'Casarotti Sofia', 2, NULL, '2026-02-28');
INSERT INTO movimenti_righe (id, testata_id, variante_id, quantita, prezzo_acquisto, prezzo_vendita, tassa_sociale) VALUES
(157, 64, 13, 1, NULL, 15.00, 1), 
(158, 64, 45, 1, NULL, 8.00, 1), 
(159, 64, 59, 1, NULL, 80.00, 1), 
(160, 64, 94, 1, NULL, 65.00, 1);

INSERT INTO movimenti_testata (id, tipo, socio, categoria_socio_id, note, data_movimento) VALUES
(65, 'uscita', 'Patritti Tommaso', 5, NULL, '2026-02-28');
INSERT INTO movimenti_righe (id, testata_id, variante_id, quantita, prezzo_acquisto, prezzo_vendita, tassa_sociale) VALUES
(161, 65, 47, 1, NULL, 8.00, 1), 
(162, 65, 54, 1, NULL, 80.00, 1), 
(163, 65, 66, 1, NULL, 115.00, 1), 
(164, 65, 78, 1, NULL, 65.00, 1), 
(165, 65, 114, 1, NULL, 100.00, 1);

INSERT INTO movimenti_testata (id, tipo, socio, categoria_socio_id, note, data_movimento) VALUES
(66, 'uscita', 'Ogna Martino', 2, NULL, '2026-02-28');
INSERT INTO movimenti_righe (id, testata_id, variante_id, quantita, prezzo_acquisto, prezzo_vendita, tassa_sociale) VALUES
(166, 66, 45, 1, NULL, 8.00, 0), 
(167, 66, 95, 1, NULL, 65.00, 0), 
(168, 66, 143, 1, NULL, 65.00, 0);

INSERT INTO movimenti_testata (id, tipo, socio, categoria_socio_id, note, data_movimento) VALUES
(67, 'uscita', 'Defanti Amèlie', 5, NULL, '2026-02-28');
INSERT INTO movimenti_righe (id, testata_id, variante_id, quantita, prezzo_acquisto, prezzo_vendita, tassa_sociale) VALUES
(169, 67, 45, 1, NULL, 8.00, 0);

INSERT INTO movimenti_testata (id, tipo, socio, categoria_socio_id, note, data_movimento) VALUES
(68, 'uscita', 'Defanti Ian', 5, 'Richiesta maglia aggiuntiva (in totale finora 3)', '2026-02-28');
INSERT INTO movimenti_righe (id, testata_id, variante_id, quantita, prezzo_acquisto, prezzo_vendita, tassa_sociale) VALUES
(170, 68, 46, 1, NULL, 8.00, 0), 
(171, 68, 58, 1, NULL, 80.00, 0), 
(172, 68, 82, 1, NULL, 65.00, 0), 
(173, 68, 118, 1, NULL, 100.00, 0);

INSERT INTO movimenti_testata (id, tipo, socio, categoria_socio_id, note, data_movimento) VALUES
(69, 'uscita', 'Defanti Moreno', 8, NULL, '2026-02-28');
INSERT INTO movimenti_righe (id, testata_id, variante_id, quantita, prezzo_acquisto, prezzo_vendita, tassa_sociale) VALUES
(174, 69, 47, 1, NULL, 8.00, 0);

INSERT INTO movimenti_testata (id, tipo, socio, categoria_socio_id, note, data_movimento) VALUES
(70, 'uscita', 'Erard Giorgio', 5, NULL, '2026-02-28');
INSERT INTO movimenti_righe (id, testata_id, variante_id, quantita, prezzo_acquisto, prezzo_vendita, tassa_sociale) VALUES
(175, 70, 47, 1, NULL, 8.00, 0), 
(176, 70, 80, 1, NULL, 65.00, 0);

INSERT INTO movimenti_testata (id, tipo, socio, categoria_socio_id, note, data_movimento) VALUES
(71, 'uscita', 'Erard Francesco', 5, NULL, '2026-02-28');
INSERT INTO movimenti_righe (id, testata_id, variante_id, quantita, prezzo_acquisto, prezzo_vendita, tassa_sociale) VALUES
(177, 71, 47, 1, NULL, 8.00, 0), 
(178, 71, 82, 1, NULL, 65.00, 0);

INSERT INTO movimenti_testata (id, tipo, socio, categoria_socio_id, note, data_movimento) VALUES
(72, 'uscita', 'Cassolato Diego', 4, NULL, '2026-02-28');
INSERT INTO movimenti_righe (id, testata_id, variante_id, quantita, prezzo_acquisto, prezzo_vendita, tassa_sociale) VALUES
(179, 72, 45, 1, NULL, 8.00, 0), 
(180, 72, 58, 1, NULL, 80.00, 0), 
(181, 72, 83, 1, NULL, 65.00, 0);

INSERT INTO movimenti_testata (id, tipo, socio, categoria_socio_id, note, data_movimento) VALUES
(73, 'uscita', 'Benaglia Pascal', 8, NULL, '2026-02-28');
INSERT INTO movimenti_righe (id, testata_id, variante_id, quantita, prezzo_acquisto, prezzo_vendita, tassa_sociale) VALUES
(182, 73, 47, 1, NULL, 8.00, 0), 
(183, 73, 79, 1, NULL, 65.00, 0);

INSERT INTO movimenti_testata (id, tipo, socio, categoria_socio_id, note, data_movimento) VALUES
(74, 'uscita', 'Benaglia James', 1, NULL, '2026-02-28');
INSERT INTO movimenti_righe (id, testata_id, variante_id, quantita, prezzo_acquisto, prezzo_vendita, tassa_sociale) VALUES
(184, 74, 45, 1, NULL, 8.00, 0), 
(185, 74, 95, 1, NULL, 65.00, 0);

INSERT INTO movimenti_testata (id, tipo, socio, categoria_socio_id, note, data_movimento) VALUES
(75, 'uscita', 'Leparulo Jacopo', 4, NULL, '2026-02-28');
INSERT INTO movimenti_righe (id, testata_id, variante_id, quantita, prezzo_acquisto, prezzo_vendita, tassa_sociale) VALUES
(186, 75, 45, 1, NULL, 8.00, 0), 
(187, 75, 56, 1, NULL, 80.00, 0), 
(188, 75, 80, 1, NULL, 65.00, 0);

INSERT INTO movimenti_testata (id, tipo, socio, categoria_socio_id, note, data_movimento) VALUES
(76, 'uscita', 'Barudoni Bea', 8, NULL, '2026-02-28');
INSERT INTO movimenti_righe (id, testata_id, variante_id, quantita, prezzo_acquisto, prezzo_vendita, tassa_sociale) VALUES
(189, 76, 68, 1, NULL, 115.00, 0);

INSERT INTO movimenti_testata (id, tipo, socio, categoria_socio_id, note, data_movimento) VALUES
(77, 'uscita', 'Barudoni Nicola', 8, NULL, '2026-02-28');
INSERT INTO movimenti_righe (id, testata_id, variante_id, quantita, prezzo_acquisto, prezzo_vendita, tassa_sociale) VALUES
(190, 77, 47, 1, NULL, 8.00, 0), 
(191, 77, 57, 1, NULL, 80.00, 0), 
(192, 77, 69, 1, NULL, 115.00, 0), 
(193, 77, 78, 1, NULL, 65.00, 0);

INSERT INTO movimenti_testata (id, tipo, socio, categoria_socio_id, note, data_movimento) VALUES
(78, 'uscita', 'Barudoni Reto', 6, NULL, '2026-02-28');
INSERT INTO movimenti_righe (id, testata_id, variante_id, quantita, prezzo_acquisto, prezzo_vendita, tassa_sociale) VALUES
(194, 78, 47, 1, NULL, 8.00, 0);

INSERT INTO movimenti_testata (id, tipo, socio, categoria_socio_id, note, data_movimento) VALUES
(79, 'uscita', 'Posavec Shelby', 4, NULL, '2026-02-28');
INSERT INTO movimenti_righe (id, testata_id, variante_id, quantita, prezzo_acquisto, prezzo_vendita, tassa_sociale) VALUES
(195, 79, 45, 1, NULL, 8.00, 0), 
(196, 79, 58, 1, NULL, 80.00, 0), 
(197, 79, 68, 1, NULL, 115.00, 0), 
(198, 79, 91, 1, NULL, 65.00, 0);

INSERT INTO movimenti_testata (id, tipo, socio, categoria_socio_id, note, data_movimento) VALUES
(80, 'uscita', 'Surer Janine', 8, NULL, '2026-02-28');
INSERT INTO movimenti_righe (id, testata_id, variante_id, quantita, prezzo_acquisto, prezzo_vendita, tassa_sociale) VALUES
(199, 80, 46, 1, NULL, 8.00, 0), 
(200, 80, 54, 1, NULL, 80.00, 0), 
(201, 80, 93, 1, NULL, 65.00, 0);

INSERT INTO movimenti_testata (id, tipo, socio, categoria_socio_id, note, data_movimento) VALUES
(81, 'uscita', 'Surer Ricky', 8, NULL, '2026-02-28');
INSERT INTO movimenti_righe (id, testata_id, variante_id, quantita, prezzo_acquisto, prezzo_vendita, tassa_sociale) VALUES
(202, 81, 47, 1, NULL, 8.00, 0), 
(203, 81, 54, 1, NULL, 80.00, 0), 
(204, 81, 78, 1, NULL, 65.00, 0), 
(205, 81, 114, 1, NULL, 100.00, 0);

INSERT INTO movimenti_testata (id, tipo, socio, categoria_socio_id, note, data_movimento) VALUES
(82, 'uscita', 'Surer Tim', 6, NULL, '2026-02-28');
INSERT INTO movimenti_righe (id, testata_id, variante_id, quantita, prezzo_acquisto, prezzo_vendita, tassa_sociale) VALUES
(206, 82, 47, 1, NULL, 8.00, 0), 
(207, 82, 55, 1, NULL, 80.00, 0), 
(208, 82, 116, 1, NULL, 100.00, 0);

INSERT INTO movimenti_testata (id, tipo, socio, categoria_socio_id, note, data_movimento) VALUES
(83, 'uscita', 'Surer Alessio', 2, NULL, '2026-02-28');
INSERT INTO movimenti_righe (id, testata_id, variante_id, quantita, prezzo_acquisto, prezzo_vendita, tassa_sociale) VALUES
(209, 83, 45, 1, NULL, 8.00, 0), 
(210, 83, 59, 1, NULL, 80.00, 0);

INSERT INTO movimenti_testata (id, tipo, socio, categoria_socio_id, note, data_movimento) VALUES
(84, 'uscita', 'Surer Lewis', 4, NULL, '2026-02-28');
INSERT INTO movimenti_righe (id, testata_id, variante_id, quantita, prezzo_acquisto, prezzo_vendita, tassa_sociale) VALUES
(211, 84, 58, 1, NULL, 80.00, 0);

INSERT INTO movimenti_testata (id, tipo, socio, categoria_socio_id, note, data_movimento) VALUES
(85, 'uscita', 'Surer Ricky', 8, NULL, '2026-03-02');
INSERT INTO movimenti_righe (id, testata_id, variante_id, quantita, prezzo_acquisto, prezzo_vendita, tassa_sociale) VALUES
(212, 85, 138, 1, NULL, 65.00, 0);

INSERT INTO movimenti_testata (id, tipo, socio, categoria_socio_id, note, data_movimento) VALUES
(86, 'uscita', 'Surer Alessio', 2, NULL, '2026-03-02');
INSERT INTO movimenti_righe (id, testata_id, variante_id, quantita, prezzo_acquisto, prezzo_vendita, tassa_sociale) VALUES
(213, 86, 143, 1, NULL, 65.00, 0);

INSERT INTO movimenti_testata (id, tipo, socio, categoria_socio_id, note, data_movimento) VALUES
(87, 'uscita', 'Marchesi Tommaso', 2, NULL, '2026-03-02');
INSERT INTO movimenti_righe (id, testata_id, variante_id, quantita, prezzo_acquisto, prezzo_vendita, tassa_sociale) VALUES
(214, 87, 45, 1, NULL, 8.00, 0), 
(215, 87, 95, 1, NULL, 65.00, 0), 
(216, 87, 143, 1, NULL, 65.00, 0);

INSERT INTO movimenti_testata (id, tipo, socio, categoria_socio_id, note, data_movimento) VALUES
(88, 'uscita', 'Casarotti Sofia', 2, NULL, '2026-03-02');
INSERT INTO movimenti_righe (id, testata_id, variante_id, quantita, prezzo_acquisto, prezzo_vendita, tassa_sociale) VALUES
(217, 88, 143, 1, NULL, 65.00, 0);

INSERT INTO movimenti_testata (id, tipo, socio, categoria_socio_id, note, data_movimento) VALUES
(89, 'uscita', 'Polti Andrea', 8, NULL, '2026-03-02');
INSERT INTO movimenti_righe (id, testata_id, variante_id, quantita, prezzo_acquisto, prezzo_vendita, tassa_sociale) VALUES
(218, 89, 141, 1, NULL, 65.00, 0);

INSERT INTO movimenti_testata (id, tipo, socio, categoria_socio_id, note, data_movimento) VALUES
(90, 'uscita', 'Grieco Leonard', 4, NULL, '2026-03-02');
INSERT INTO movimenti_righe (id, testata_id, variante_id, quantita, prezzo_acquisto, prezzo_vendita, tassa_sociale) VALUES
(219, 90, 142, 1, NULL, 65.00, 0);

INSERT INTO movimenti_testata (id, tipo, socio, categoria_socio_id, note, data_movimento) VALUES
(91, 'uscita', 'Gianini Giacomo', 8, NULL, '2026-03-03');
INSERT INTO movimenti_righe (id, testata_id, variante_id, quantita, prezzo_acquisto, prezzo_vendita, tassa_sociale) VALUES
(220, 91, 47, 1, NULL, 8.00, 0), 
(221, 91, 54, 1, NULL, 80.00, 0), 
(222, 91, 78, 1, NULL, 65.00, 0), 
(223, 91, 114, 1, NULL, 100.00, 0), 
(224, 91, 138, 1, NULL, 65.00, 0);

INSERT INTO movimenti_testata (id, tipo, socio, categoria_socio_id, note, data_movimento) VALUES
(92, 'uscita', 'Gianini Giona', 4, NULL, '2026-03-03');
INSERT INTO movimenti_righe (id, testata_id, variante_id, quantita, prezzo_acquisto, prezzo_vendita, tassa_sociale) VALUES
(225, 92, 45, 1, NULL, 8.00, 0), 
(226, 92, 94, 1, NULL, 65.00, 0), 
(227, 92, 142, 1, NULL, 65.00, 0);

INSERT INTO movimenti_testata (id, tipo, socio, categoria_socio_id, note, data_movimento) VALUES
(93, 'uscita', 'Mattei Silvia', 6, NULL, '2026-03-03');
INSERT INTO movimenti_righe (id, testata_id, variante_id, quantita, prezzo_acquisto, prezzo_vendita, tassa_sociale) VALUES
(228, 93, 46, 1, NULL, 8.00, 0), 
(229, 93, 67, 1, NULL, 115.00, 0), 
(230, 93, 91, 1, NULL, 65.00, 0), 
(231, 93, 115, 1, NULL, 100.00, 0), 
(232, 93, 151, 1, NULL, 65.00, 0);

INSERT INTO movimenti_testata (id, tipo, socio, categoria_socio_id, note, data_movimento) VALUES
(94, 'uscita', 'Baggi Shalako', 8, NULL, '2026-03-03');
INSERT INTO movimenti_righe (id, testata_id, variante_id, quantita, prezzo_acquisto, prezzo_vendita, tassa_sociale) VALUES
(233, 94, 46, 1, NULL, 8.00, 0), 
(234, 94, 54, 1, NULL, 80.00, 0), 
(235, 94, 66, 1, NULL, 115.00, 0), 
(236, 94, 163, 1, NULL, 46.00, 0);

INSERT INTO movimenti_testata (id, tipo, socio, categoria_socio_id, note, data_movimento) VALUES
(95, 'uscita', 'Zani Martin', 2, NULL, '2026-03-03');
INSERT INTO movimenti_righe (id, testata_id, variante_id, quantita, prezzo_acquisto, prezzo_vendita, tassa_sociale) VALUES
(237, 95, 143, 1, NULL, 65.00, 0);

INSERT INTO movimenti_testata (id, tipo, socio, categoria_socio_id, note, data_movimento) VALUES
(96, 'uscita', 'Pedroni Nicole', 6, NULL, '2026-03-03');
INSERT INTO movimenti_righe (id, testata_id, variante_id, quantita, prezzo_acquisto, prezzo_vendita, tassa_sociale) VALUES
(238, 96, 46, 1, NULL, 8.00, 0), 
(239, 96, 56, 1, NULL, 80.00, 0), 
(240, 96, 90, 1, NULL, 65.00, 0), 
(241, 96, 151, 1, NULL, 65.00, 0);

INSERT INTO movimenti_testata (id, tipo, socio, categoria_socio_id, note, data_movimento) VALUES
(97, 'uscita', 'Pedroni Omar', 8, NULL, '2026-03-03');
INSERT INTO movimenti_righe (id, testata_id, variante_id, quantita, prezzo_acquisto, prezzo_vendita, tassa_sociale) VALUES
(242, 97, 47, 1, NULL, 8.00, 0), 
(243, 97, 138, 1, NULL, 65.00, 0);

INSERT INTO movimenti_testata (id, tipo, socio, categoria_socio_id, note, data_movimento) VALUES
(98, 'uscita', 'Pedroni Cristian', 4, NULL, '2026-03-03');
INSERT INTO movimenti_righe (id, testata_id, variante_id, quantita, prezzo_acquisto, prezzo_vendita, tassa_sociale) VALUES
(244, 98, 45, 1, NULL, 8.00, 0), 
(245, 98, 154, 1, NULL, 65.00, 0);

INSERT INTO movimenti_testata (id, tipo, socio, categoria_socio_id, note, data_movimento) VALUES
(99, 'uscita', 'Silvani Nina', 6, NULL, '2026-03-03');
INSERT INTO movimenti_righe (id, testata_id, variante_id, quantita, prezzo_acquisto, prezzo_vendita, tassa_sociale) VALUES
(246, 99, 45, 1, NULL, 8.00, 0), 
(247, 99, 56, 1, NULL, 80.00, 0), 
(248, 99, 91, 1, NULL, 65.00, 0);

INSERT INTO movimenti_testata (id, tipo, socio, categoria_socio_id, note, data_movimento) VALUES
(100, 'uscita', 'Carbone Demis', 4, NULL, '2026-03-03');
INSERT INTO movimenti_righe (id, testata_id, variante_id, quantita, prezzo_acquisto, prezzo_vendita, tassa_sociale) VALUES
(249, 100, 154, 1, NULL, 65.00, 0);

INSERT INTO movimenti_testata (id, tipo, socio, categoria_socio_id, note, data_movimento) VALUES
(101, 'uscita', 'Veri Roran', 6, NULL, '2026-03-03');
INSERT INTO movimenti_righe (id, testata_id, variante_id, quantita, prezzo_acquisto, prezzo_vendita, tassa_sociale) VALUES
(250, 101, 118, 1, NULL, 100.00, 0), 
(251, 101, 142, 1, NULL, 65.00, 0);

INSERT INTO movimenti_testata (id, tipo, socio, categoria_socio_id, note, data_movimento) VALUES
(102, 'uscita', 'Veri Ailim', 7, NULL, '2026-03-03');
INSERT INTO movimenti_righe (id, testata_id, variante_id, quantita, prezzo_acquisto, prezzo_vendita, tassa_sociale) VALUES
(252, 102, 46, 1, NULL, 8.00, 0), 
(253, 102, 116, 1, NULL, 100.00, 0), 
(254, 102, 140, 1, NULL, 65.00, 0);

INSERT INTO movimenti_testata (id, tipo, socio, categoria_socio_id, note, data_movimento) VALUES
(103, 'uscita', 'Silvani Erik', 4, NULL, '2026-03-03');
INSERT INTO movimenti_righe (id, testata_id, variante_id, quantita, prezzo_acquisto, prezzo_vendita, tassa_sociale) VALUES
(255, 103, 45, 1, NULL, 8.00, 0), 
(256, 103, 94, 1, NULL, 65.00, 0), 
(257, 103, 154, 1, NULL, 65.00, 0);
