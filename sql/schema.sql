-- Club Magazzino Vestiario — Schema v1.3

-- =============================================
-- TABELLE delight-im/PHP-Auth
-- =============================================

CREATE TABLE `users` (
  `id` int unsigned NOT NULL AUTO_INCREMENT,
  `email` varchar(249) COLLATE utf8mb4_unicode_ci NOT NULL,
  `password` varchar(255) CHARACTER SET latin1 COLLATE latin1_general_cs NOT NULL,
  `username` varchar(100) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `status` tinyint unsigned NOT NULL DEFAULT '0',
  `verified` tinyint unsigned NOT NULL DEFAULT '0',
  `resettable` tinyint unsigned NOT NULL DEFAULT '1',
  `roles_mask` int unsigned NOT NULL DEFAULT '0',
  `registered` int unsigned NOT NULL,
  `last_login` int unsigned DEFAULT NULL,
  `force_logout` mediumint unsigned NOT NULL DEFAULT '0',
  PRIMARY KEY (`id`),
  UNIQUE KEY `email` (`email`)
) ENGINE=MyISAM DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `users_confirmations` (
  `id` int unsigned NOT NULL AUTO_INCREMENT,
  `user_id` int unsigned NOT NULL,
  `email` varchar(249) COLLATE utf8mb4_unicode_ci NOT NULL,
  `selector` varchar(16) CHARACTER SET latin1 COLLATE latin1_general_cs NOT NULL,
  `token` varchar(255) CHARACTER SET latin1 COLLATE latin1_general_cs NOT NULL,
  `expires` int unsigned NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `selector` (`selector`),
  KEY `email_expires` (`email`,`expires`),
  KEY `user_id` (`user_id`)
) ENGINE=MyISAM DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `users_remembered` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `user` int unsigned NOT NULL,
  `selector` varchar(24) CHARACTER SET latin1 COLLATE latin1_general_cs NOT NULL,
  `token` varchar(255) CHARACTER SET latin1 COLLATE latin1_general_cs NOT NULL,
  `expires` int unsigned NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `selector` (`selector`),
  KEY `user` (`user`)
) ENGINE=MyISAM DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `users_resets` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `user` int unsigned NOT NULL,
  `selector` varchar(20) CHARACTER SET latin1 COLLATE latin1_general_cs NOT NULL,
  `token` varchar(255) CHARACTER SET latin1 COLLATE latin1_general_cs NOT NULL,
  `expires` int unsigned NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `selector` (`selector`),
  KEY `user_expires` (`user`,`expires`)
) ENGINE=MyISAM DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `users_throttling` (
  `bucket` varchar(44) CHARACTER SET latin1 COLLATE latin1_general_cs NOT NULL,
  `tokens` float NOT NULL,
  `replenished_at` int unsigned NOT NULL,
  `expires_at` int unsigned NOT NULL,
  PRIMARY KEY (`bucket`),
  KEY `expires_at` (`expires_at`)
) ENGINE=MyISAM DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- =============================================
-- TABELLE APPLICAZIONE
-- =============================================

-- MARCHE
CREATE TABLE marche (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  nome VARCHAR(100) NOT NULL UNIQUE,
  attiva TINYINT(1) DEFAULT 1
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- CATEGORIE
CREATE TABLE categorie (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  nome VARCHAR(100) NOT NULL UNIQUE,
  attiva TINYINT(1) DEFAULT 1
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- GRUPPI TAGLIE
CREATE TABLE gruppi_taglie (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  nome VARCHAR(100) NOT NULL,
  tipo ENUM('alpha','numeric','shoe_eu','shoe_us') NOT NULL,
  descrizione VARCHAR(255)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- TAGLIE
CREATE TABLE taglie (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  gruppo_id INT UNSIGNED NOT NULL,
  etichetta VARCHAR(20) NOT NULL,
  ordinamento INT NOT NULL DEFAULT 0,
  FOREIGN KEY (gruppo_id) REFERENCES gruppi_taglie(id),
  UNIQUE KEY uq_gruppo_etichetta (gruppo_id, etichetta)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- MAPPING MARCA x CATEGORIA -> GRUPPO TAGLIE
CREATE TABLE mapping_marca_categoria (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  marca_id INT UNSIGNED NOT NULL,
  categoria_id INT UNSIGNED NOT NULL,
  gruppo_taglie_id INT UNSIGNED NOT NULL,
  FOREIGN KEY (marca_id) REFERENCES marche(id),
  FOREIGN KEY (categoria_id) REFERENCES categorie(id),
  FOREIGN KEY (gruppo_taglie_id) REFERENCES gruppi_taglie(id),
  UNIQUE KEY uq_marca_cat (marca_id, categoria_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ARTICOLI
CREATE TABLE articoli (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  codice VARCHAR(50) NOT NULL UNIQUE,
  nome VARCHAR(255) NOT NULL,
  marca_id INT UNSIGNED NOT NULL,
  categoria_id INT UNSIGNED NOT NULL,
  gruppo_taglie_id INT UNSIGNED NOT NULL,
  prezzo_acquisto DECIMAL(10,2) NULL,
  prezzo_vendita DECIMAL(10,2) NULL,
  ordine_visualizzazione INT NOT NULL DEFAULT 0,
  attivo TINYINT(1) DEFAULT 1,
  creato_il TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (marca_id) REFERENCES marche(id),
  FOREIGN KEY (categoria_id) REFERENCES categorie(id),
  FOREIGN KEY (gruppo_taglie_id) REFERENCES gruppi_taglie(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- VARIANTI (articolo + taglia = SKU)
CREATE TABLE varianti (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  articolo_id INT UNSIGNED NOT NULL,
  taglia_id INT UNSIGNED NOT NULL,
  attiva TINYINT(1) DEFAULT 1,
  FOREIGN KEY (articolo_id) REFERENCES articoli(id),
  FOREIGN KEY (taglia_id) REFERENCES taglie(id),
  UNIQUE KEY uq_articolo_taglia (articolo_id, taglia_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- GIACENZA
CREATE TABLE giacenza (
  variante_id INT UNSIGNED PRIMARY KEY,
  quantita INT NOT NULL DEFAULT 0,
  aggiornata_il TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (variante_id) REFERENCES varianti(id)
) ENGINE=InnoDB;

-- CATEGORIE SOCI
CREATE TABLE categorie_soci (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  nome VARCHAR(100) NOT NULL UNIQUE,
  ordinamento INT NOT NULL DEFAULT 0,
  attiva TINYINT(1) DEFAULT 1
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- MOVIMENTI TESTATA
CREATE TABLE movimenti_testata (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  tipo ENUM('entrata','uscita') NOT NULL,
  socio VARCHAR(255) NULL,
  categoria_socio_id INT UNSIGNED NULL,
  note TEXT NULL,
  data_movimento DATE NOT NULL,
  creato_il TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  creato_da INT UNSIGNED NULL,
  aggiornato_il TIMESTAMP NULL ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_data (data_movimento),
  FOREIGN KEY (categoria_socio_id) REFERENCES categorie_soci(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- MOVIMENTI RIGHE
CREATE TABLE movimenti_righe (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  testata_id INT UNSIGNED NOT NULL,
  variante_id INT UNSIGNED NOT NULL,
  quantita INT NOT NULL,
  prezzo_acquisto DECIMAL(10,2) NULL,
  prezzo_vendita DECIMAL(10,2) NULL,
  tassa_sociale TINYINT(1) NOT NULL DEFAULT 0,
  CONSTRAINT chk_quantita CHECK (quantita > 0),
  FOREIGN KEY (testata_id) REFERENCES movimenti_testata(id),
  FOREIGN KEY (variante_id) REFERENCES varianti(id),
  INDEX idx_variante (variante_id),
  INDEX idx_testata (testata_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- STORICO PREZZI
CREATE TABLE storico_prezzi (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  articolo_id INT UNSIGNED NOT NULL,
  tipo ENUM('acquisto','vendita') NOT NULL,
  prezzo DECIMAL(10,2) NOT NULL,
  valido_dal DATETIME NOT NULL,
  valido_al DATETIME NULL,
  FOREIGN KEY (articolo_id) REFERENCES articoli(id),
  INDEX idx_articolo (articolo_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
