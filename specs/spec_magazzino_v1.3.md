# Club Magazzino Vestiario
## Specifiche Tecniche — v1.3
*Documento preparato per review e implementazione con Claude Code*

---

## 1. Panoramica del Sistema

Gestionale web per il magazzino vestiario di un club sportivo svizzero. Consente al magazziniere di registrare entrate e uscite del materiale, monitorare le giacenze in tempo reale ed esportare lo stato del magazzino in Excel. Uso puramente interno.

L'interfaccia e **mobile-first**: ottimizzata per smartphone, funzionante su desktop e tablet.

## 1.1 Obiettivi

- Tracciare entrate e uscite per articolo+taglia
- Supportare movimenti multi-articolo in una singola transazione
- Visualizzare giacenze in tempo reale
- Storico completo dei movimenti filtrabile
- Gestione catalogo con taglie, prezzi e ordinamento (solo admin)
- Esportazione Excel del magazzino
- Accesso con autenticazione a due ruoli

## 1.2 Utenti


| Ruolo | Permessi |
|---|---|
| magazziniere | Registra movimenti, consulta magazzino e storico |
| admin | Tutto quanto, piu gestione catalogo articoli, taglie e utenti |

---

## 2. Stack Tecnico

| Livello | Tecnologia |
|---|---|
| Frontend | HTML5 + JavaScript ES6 + Bootstrap 5 |
| Backend | PHP 8.3+ (endpoint REST leggeri) |
| Database | MySQL (hosted su cyon.ch) |
| Export Excel | PhpSpreadsheet (via Composer) |
| Autenticazione | delight-im/PHP-Auth (via Composer) + CSRF token |
| Protocollo | HTTPS (gia attivo sul sito) |
| Hosting | cyon.ch — SSH incluso, PHP 8.3/8.4, MySQL |

> **Architettura**: SPA leggera — una singola pagina HTML, navigazione client-side via JS, chiamate fetch verso endpoint PHP. Nessun framework pesante, nessun build process.

> **Deployment**: eseguire `composer install` in locale, poi caricare `vendor/` via SFTP. Non eseguire Composer sul server. Abilitare PHP `proc_open` dal pannello my.cyon > Impostazioni PHP prima del primo deploy.

---

## 3. Schema Database MySQL

## 3.1 Panoramica tabelle


| Tabella | Descrizione |
|---|---|
| marche | Anagrafica marche (Nike, Assos, Decathlon...) |
| categorie | Categorie articoli (T-Shirt, Guanti, Scarpe...) |
| gruppi_taglie | Template di taglie riutilizzabili (Alpha S-XXL, Scarpe EU...) |
| taglie | Valori taglia per ogni gruppo, con ordinamento |
| mapping_marca_categoria | Associa marca+categoria al gruppo taglie (helper, non prerequisito bloccante) |
| articoli | Catalogo articoli con prezzi acquisto/vendita e ordine visualizzazione |
| varianti | Combinazione articolo+taglia = unita minima di magazzino (SKU) |
| giacenza | Quantita attuale per variante |
| categorie_soci | Categorie socio configurabili dall'admin (U7, U9, Adulti...) |
| movimenti_testata | Testata di un movimento: tipo, data, socio, note |
| movimenti_righe | Righe di un movimento: variante, quantita, prezzi, flag tassa_sociale |
| storico_prezzi | Storico automatico delle variazioni di prezzo per articolo |
| utenti | Credenziali e ruoli (gestita da delight-im/PHP-Auth) |

## 3.2 Modello taglie


Ogni articolo ha il proprio `gruppo_taglie_id NOT NULL` direttamente nella tabella `articoli`. Il mapping marca+categoria funge da pre-compilazione automatica al momento della creazione articolo — non e piu un prerequisito bloccante. Se il mapping non esiste, l'admin seleziona manualmente il gruppo taglie.

## 3.3 Modello movimenti multi-articolo


I movimenti sono strutturati in due livelli:

- **movimenti_testata**: dati dell'operazione complessiva (tipo, data, socio, categoria_socio, note)
- **movimenti_righe**: singole righe articolo/taglia/quantita, ciascuna con prezzo e flag `tassa_sociale`

Testata + righe + aggiornamento giacenze vengono salvati in una singola **transazione atomica**.

## 3.4 Modello prezzi


Ogni articolo ha due prezzi distinti:

- `prezzo_acquisto`: costo fornitore — per calcolare il valore del magazzino
- `prezzo_vendita`: prezzo di cessione al socio — default sovrascrivibile riga per riga al momento del movimento

Al momento della registrazione i prezzi correnti vengono **copiati sulla riga** (snapshot storico): sia `prezzo_acquisto` che `prezzo_vendita`, per ogni movimento indipendentemente dal tipo. Se i prezzi cambiano nell'anagrafica, i movimenti passati mantengono il prezzo reale al momento della transazione. Questo permette analisi future su margini e costo del venduto anche per cessioni a tassa_sociale.

Ogni modifica di prezzo genera automaticamente una riga in `storico_prezzi` con il vecchio valore e la data di fine validita, prima di sovrascrivere.

Il flag `tassa_sociale` su una riga di uscita imposta automaticamente `prezzo_vendita = 0` per quella riga.

> **Snapshot con prezzo NULL**: se si registra un movimento su una variante il cui articolo non ha prezzo definito, lo snapshot sulla riga viene salvato con `NULL`. Non e bloccante — il movimento e valido, ma la variante appare nel pannello Problemi come "prezzo mancante".

> **Nota**: la logica di pricing avanzata (tassa sociale per categoria, pacchetti articoli) e demandata a una versione futura. In v1.3 il prezzo di vendita e un campo libero per riga, con default dall'anagrafica articolo.

> **storico_prezzi — precisione timestamp**: `valido_dal` e `valido_al` sono DATETIME (non DATE) per gestire correttamente piu modifiche di prezzo nella stessa giornata senza ambiguita.

> **storico_prezzi — record iniziale**: alla creazione di un articolo con `prezzo_acquisto` o `prezzo_vendita` valorizzati, il backend inserisce automaticamente il primo record in `storico_prezzi` con `valido_dal = NOW()` e `valido_al = NULL`. Senza questo, il primo prezzo non sarebbe tracciato.

> **storico_prezzi — procedura di aggiornamento**: quando un prezzo cambia, il backend esegue sempre in questa sequenza: (1) `UPDATE storico_prezzi SET valido_al = NOW() WHERE articolo_id = X AND tipo = Y AND valido_al IS NULL`; (2) `INSERT` nuovo record con `valido_dal = NOW()` e `valido_al = NULL`. Questo garantisce che ci sia sempre esattamente un record aperto per ogni articolo+tipo e nessuna sovrapposizione.

## 3.5 DDL completo


```sql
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
  -- creato_da referenzia la tabella utenti gestita da delight-im/PHP-Auth (users)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- MOVIMENTI RIGHE
CREATE TABLE movimenti_righe (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  testata_id INT UNSIGNED NOT NULL,
  variante_id INT UNSIGNED NOT NULL,
  quantita INT NOT NULL,
  prezzo_acquisto DECIMAL(10,2) NULL,   -- snapshot costo al momento del movimento (sempre)
  prezzo_vendita DECIMAL(10,2) NULL,    -- snapshot prezzo cessione al momento del movimento (sempre)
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
```

---

## 4. Autenticazione e Sicurezza

## 4.1 Libreria di autenticazione


L'autenticazione e gestita tramite **delight-im/PHP-Auth** (via Composer). Gestisce internamente sessioni sicure, hashing bcrypt, rate limiting e rigenerazione ID di sessione. Nessuna implementazione custom da zero.

Non e prevista registrazione pubblica ne recupero password automatico. L'admin crea e resetta le credenziali dalla sezione Catalogo > Utenti.

## 4.2 Flusso di autenticazione


- Login con username + password tramite form HTML
- Verifica tramite delight-im/PHP-Auth (bcrypt)
- Sessione PHP con ID rigenerato al login
- CSRF token su tutte le chiamate mutanti (POST/PUT/DELETE)
- Timeout sessione dopo 120 minuti di inattivita
- Logout con distruzione completa della sessione
- HTTPS obbligatorio

## 4.3 Protezione endpoint


Ogni endpoint verifica: sessione valida, ruolo sufficiente, CSRF token (per mutanti). Verifica sempre server-side — il frontend non gestisce autorizzazioni.

## 4.4 Sicurezza applicativa


- **SQL Injection**: PDO prepared statements per tutte le query con input utente. Vietato concatenare stringhe.
- **XSS**: output HTML escapato con `htmlspecialchars()`. API restituisce sempre `Content-Type: application/json`.
- **Header HTTP**: `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `Content-Security-Policy: default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'`
- **Cookie sessione**: `HttpOnly`, `Secure`, `SameSite=Strict`
- **Produzione**: `display_errors = Off`, `log_errors = On`. Nessun dettaglio tecnico esposto all'utente.

---

## 5. Setup Iniziale

Sequenza obbligatoria al primo deploy:

**1. `composer install` in locale**
Genera la cartella `vendor/` sul proprio computer.

**2. Upload via SFTP**
Caricare tutto su cyon.ch inclusa `vendor/`. Non eseguire Composer sul server.

**3. Eseguire `schema.sql`**
Crea le tabelle sul database MySQL di cyon.ch (via phpMyAdmin o SSH).

**4. Eseguire `seed.sql`**
Carica articoli, taglie e giacenze iniziali.

**5. Creare il primo utente admin con `setup.php`**
Modificare `setup.php` con le credenziali desiderate, caricarlo sul server, visitarne l'URL una volta, poi **eliminarlo immediatamente dal server**.

```php
<?php
// setup.php — DA ELIMINARE DOPO L'USO
require __DIR__ . '/vendor/autoload.php';
require __DIR__ . '/includes/db.php';

$auth = new \Delight\Auth\Auth($pdo);
try {
    $userId = $auth->admin()->createUser(
        'admin@club.interno',   // email fittizia (richiesta dalla libreria)
        'PASSWORD_DA_CAMBIARE', // password temporanea
        'admin'                 // username
    );
    echo 'Utente admin creato con ID: ' . $userId;
} catch (\Exception $e) {
    echo 'Errore: ' . $e->getMessage();
}
```

> **IMPORTANTE**: eliminare `setup.php` dal server immediatamente dopo l'esecuzione. La sua presenza e un rischio di sicurezza.

**6. Login e configurazione iniziale**
Accedere con le credenziali create. Dal Catalogo creare gli altri utenti e configurare l'ordine di visualizzazione degli articoli tramite le frecce nella tab Articoli.

---

## 6. Schermate dell'Applicazione

Interfaccia mobile-first. Vedere **sezione 13 — UI Reference** per i mockup interattivi.

## 6.1 Login


- Form username + password
- Redirect a Magazzino dopo login riuscito
- Messaggio errore generico (nessuna distinzione username/password)
- HTTP 401 -> redirect login con messaggio "Sessione scaduta. Effettua nuovamente il login."

## 6.2 Magazzino


- Lista articoli attivi nell'ordine configurato (`ordine_visualizzazione`)
- Per ogni articolo: griglia taglie **flex-wrap** con semaforo (verde >2, giallo 1-2, rosso 0)
- Campo ricerca per nome o marca
- Valore totale magazzino in CHF in alto, calcolato come somma di `giacenza * prezzo_acquisto` per variante (esclude varianti senza `prezzo_acquisto`, con nota esplicativa)
- Pulsante Esporta Excel (esporta l'anno corrente; dropdown per selezionare anno specifico)
- Pulsante + Movimento

## 6.3 Registra Movimento


Form multi-articolo in **due step**.

**Step 1 — Compilazione:**
- Toggle Uscita / Entrata
- Testata: Data (default oggi, non futura), Socio (testo libero con **autocomplete** sui valori gia inseriti in passato, **obbligatorio per uscite**), Categoria socio (opzionale, dropdown da `categorie_soci`), Note (opzionale)
- Lista piatta articoli attivi nell'ordine configurato. Per ogni articolo: dropdown taglia. Vuoto = escluso dal movimento.
- Righe selezionate evidenziate visivamente. Riepilogo articoli selezionati in fondo alla lista.
- Pulsante **"Rivedi (N)"**: disabilitato finche le condizioni non sono soddisfatte; si abilita (e mostra il conteggio N) quando almeno 1 articolo e selezionato e, per le uscite, il socio e compilato.

**Step 2 — Conferma:**
- Riepilogo testata (tipo, socio, nome categoria se presente, data, note se presenti)
- Elenco articoli con taglia
- Per ogni riga: campo prezzo pre-compilato dall'anagrafica (`prezzo_acquisto` per entrate, `prezzo_vendita` per uscite), modificabile
- Per uscite: flag **tassa_sociale** per riga (checkbox) — se attivo, `prezzo_vendita = 0`
- Pulsante "Modifica" per tornare allo step 1
- Pulsante "**Registra**" verde per confermare e salvare

> **Giacenza negativa**: se una o piu righe portano la giacenza sotto zero, il sistema mostra un dialog di conferma con lista varianti problematiche e giacenze risultanti (Annulla / Procedi). Se confermato, `{"force": true}` inviato nel body al backend. Controllo atomico con `SELECT FOR UPDATE`.

> **Nota UI**: i campi prezzo e il flag `tassa_sociale` sono visibili nello step 2, non nello step 1. Lo step 1 e ottimizzato per velocita di selezione.

> **Resilienza sessione**: lo stato del form (step 1 e step 2) viene salvato in `sessionStorage` ad ogni modifica. Se la sessione scade e l'utente effettua nuovamente il login, il form viene ripristinato automaticamente dallo stato salvato. Lo stato in `sessionStorage` viene cancellato dopo una registrazione riuscita.

## 6.4 Storico Movimenti


- Lista paginata, ordine cronologico inverso, raggruppata per data con separatore visivo
- Ogni movimento: card con testata (badge tipo, socio/descrizione, data, categoria, n. articoli) e righe espandibili/collassabili
- Righe: nome articolo, taglia, quantita (se >1 mostrata come `N x`)
- Pulsanti **Modifica** ed **Elimina** su ogni card
- Filtri (panel espandibile): tipo (tutti/entrate/uscite), periodo da/a, socio (testo libero), articolo (dropdown)
- **Modifica**: bottom sheet con campi testuali della testata (socio, categoria_socio, note) e, per ogni riga, flag `tassa_sociale` e prezzo (`prezzo_acquisto` per entrate, `prezzo_vendita` per uscite) — articolo, taglia e quantita rimangono immutabili
- **Elimina**: bottom sheet di conferma con avviso che l'operazione e irreversibile

## 6.5 Pannello Problemi


Accessibile tramite icona nella navbar con badge numerico rosso. Mostra:

- Varianti con giacenza negativa — con link allo storico filtrato
- Articoli disattivati con giacenza residua > 0
- Varianti senza prezzo definito — escluse dal totale CHF

> Badge aggiornato dopo operazioni di scrittura, non ad ogni navigazione.

## 6.6 Catalogo (solo admin)


5 tab: **Articoli**, **Marche & Categorie**, **Gruppi Taglie**, **Categorie Soci**, **Utenti**.

**Tab Articoli:**
- Colonna ordine con frecce per riordinare manualmente. L'ordine determina la sequenza in tutte le schermate.
- Filtri per categoria, marca, stato (attivi/disattivati)
- Aggiunta/modifica articolo: nome, codice, marca, categoria, gruppo_taglie (pre-compilato dal mapping se esiste), prezzo_acquisto, prezzo_vendita
- Modifica prezzo -> genera riga automatica in `storico_prezzi` prima di sovrascrivere
- Cambio `gruppo_taglie_id`: aggiunge varianti mancanti senza rimuovere quelle esistenti
- Disattivazione con giacenza > 0: richiede conferma esplicita con pezzi/valore

**Tab Marche & Categorie:**
- Gestione marche e categorie (aggiungi/modifica/disattiva)
- Disattivazione bloccata se ci sono articoli attivi associati

**Tab Gruppi Taglie:**
- Lista gruppi a sinistra, dettaglio a destra
- Aggiunta taglia: crea varianti automaticamente su tutti gli articoli (attivi e disattivi) che usano il gruppo, giacenza = 0
- Tabella mapping marca+categoria per ogni gruppo (aggiungi/rimuovi)
- Eliminazione gruppo bloccata se esistono articoli (attivi o disattivati) che lo usano

**Tab Categorie Soci:**
- Lista categorie con nome e ordinamento
- Aggiungi/modifica/disattiva categorie
- Ordinamento manuale con frecce (determina l'ordine nel dropdown del form Movimento)
- Disattivazione bloccata se ci sono movimenti che usano quella categoria

**Tab Utenti:**
- Lista utenti con username, ruolo, data creazione, stato
- Crea utente (username, password, ruolo), reset password, disattiva

---

## 7. Endpoint PHP

## 7.1 Autenticazione


| Metodo | Endpoint | Descrizione |
|---|---|---|
| POST | /api/login | Login, crea sessione |
| POST | /api/logout | Distrugge sessione |

## 7.2 Lettura (tutti gli utenti)


| Metodo | Endpoint | Descrizione |
|---|---|---|
| GET | /api/magazzino | Giacenze per articolo+taglia, ordinate per ordine_visualizzazione |
| GET | /api/articoli | Lista articoli attivi con taglie |
| GET | /api/movimenti | Storico movimenti testata+righe. Parametri: `tipo`, `articolo_id`, `socio`, `da`, `a`, `page` (default 1), `limit` (default 20). |
| GET | /api/soci/autocomplete?q=... | Valori distinti del campo `socio` che contengono la stringa `q`, per autocomplete nel form Movimento |
| GET | /api/problemi | Anomalie attive con conteggio |
| GET | /api/export/magazzino | Download Excel |

## 7.3 Movimenti (tutti gli utenti)


| Metodo | Endpoint | Descrizione |
|---|---|---|
| POST | /api/movimenti | Registra movimento multi-articolo (atomico) |
| PUT | /api/movimenti/:id | Modifica campi testuali testata (socio, categoria_socio_id, note) e per ogni riga: `tassa_sociale`, `prezzo_acquisto`/`prezzo_vendita`. Articolo, taglia e quantita immutabili. |
| DELETE | /api/movimenti/:id | Elimina movimento. Se causa giacenza negativa senza `"force": true` nel body -> HTTP 409. Con `"force": true` procede. |
| DELETE | /api/movimenti/:id | Elimina movimento (testata + righe) con conferma |

> **POST /api/movimenti**: se una riga causa giacenza negativa senza `"force": true` nel body JSON -> HTTP 409 con lista varianti problematiche e giacenze risultanti. Con `"force": true` nel body salva tutto atomicamente con `SELECT FOR UPDATE`.

## 7.4 Catalogo (solo admin)


| Metodo | Endpoint | Descrizione |
|---|---|---|
| POST | /api/articoli | Crea articolo. Genera automaticamente le varianti per tutte le taglie del `gruppo_taglie_id` assegnato (giacenza = 0). Inserisce record iniziale in `storico_prezzi` se i prezzi sono valorizzati. |
| PUT | /api/articoli/:id | Modifica articolo (aggiorna storico_prezzi se prezzo cambia) |
| DELETE | /api/articoli/:id | Disattiva articolo (soft delete) |
| PUT | /api/articoli/:id/ordine | Aggiorna ordine_visualizzazione |
| POST/PUT/DELETE | /api/marche | Gestione marche |
| POST/PUT/DELETE | /api/categorie | Gestione categorie |
| POST/PUT/DELETE | /api/gruppi-taglie | Gestione gruppi taglie e valori. DELETE bloccato se esistono articoli (attivi o disattivati) che usano il gruppo. |
| POST/PUT/DELETE | /api/mapping | Gestione mapping marca+categoria |
| POST/PUT/DELETE | /api/categorie-soci | Gestione categorie socio (nome, ordinamento, attiva) |
| POST/PUT/DELETE | /api/utenti | Gestione utenti e ruoli |
| POST | /api/admin/ricalcola-giacenze | Ricalcola tutte le giacenze dallo storico movimenti. Solo admin. Da usare solo in caso di anomalie accertate. |

---

## 8. Export Excel

Libreria: PhpSpreadsheet (via Composer). Il file contiene tre fogli.

**Foglio 1 — Magazzino (stato attuale):** Colonne: Articolo, Codice, Marca, Categoria, Taglia, Giacenza, Prezzo acquisto, Prezzo vendita, Valore. Cella Valore con sfondo giallo se prezzo mancante. Riga totale in fondo.

**Foglio 2 — Movimenti (anno corrente):** Colonne: ID Testata, Data, Tipo, Socio, Categoria socio, Note, Articolo, Codice, Taglia, Quantita, Prezzo acquisto riga, Prezzo vendita riga, Tassa sociale, Registrato il. Default: solo movimenti dell'anno solare corrente. Parametro opzionale `?anno=YYYY` per esportare un anno specifico. Motivazione: PhpSpreadsheet e esoso in RAM; lo storico completo su hosting condiviso puo causare Fatal Error su dataset grandi.

**Foglio 3 — Catalogo (anagrafica):** Colonne: Articolo, Codice, Marca, Categoria, Gruppo taglie, Prezzo acquisto, Prezzo vendita, Ordine, Attivo. Articoli disattivati con sfondo grigio.

Nome file generato: `magazzino_YYYY-MM-DD.xlsx`

> Funge da backup operativo dei dati di magazzino (giacenze, movimenti, anagrafica articoli). Non include utenti, storico_prezzi, mapping o gruppi_taglie — per un backup strutturale completo usare il dump MySQL di cyon.ch. Esportare periodicamente (es. fine stagione).

---

## 9. Struttura File Consigliata

```
club-magazzino/
|-- index.html
|-- assets/
|   |-- app.js
|   `-- style.css
|-- api/
|   |-- auth.php
|   |-- magazzino.php
|   |-- movimenti.php
|   |-- articoli.php
|   |-- catalogo.php
|   |-- problemi.php
|   |-- categorie_soci.php
    `-- utenti.php
|-- includes/
|   |-- db.php
|   |-- auth_check.php
|   `-- csrf.php
|-- sql/
|   |-- schema.sql
|   |-- seed.sql
|   `-- seed_test.sql
|-- config/
|   `-- test.php
|-- tests/
|   |-- ApiTestCase.php
|   |-- reset_db.php
|   |-- AuthTest.php
|   |-- MovimentiTest.php
|   |-- MagazzinoTest.php
|   |-- ProblemiTest.php
|   |-- CatalogoTest.php
|   |-- ExportTest.php
|   `-- e2e/
|-- mockup/                    <- non deployare sul server
|   |-- magazzino_mockup.jsx
|   |-- movimento_mockup_v3.jsx
|   |-- storico_mockup.jsx
|   `-- catalogo_mockup.jsx
|-- docker-compose.yml
|-- Dockerfile
|-- .env.test                  <- non committare su git
|-- setup.php                  <- eliminare dopo il primo deploy
|-- vendor/                    <- non committare su git
|-- composer.json
`-- composer.lock
```

---

## 10. Dati Iniziali (Seed)

Il seed conterra:
- 28 articoli con nome, codice, marca, `prezzo_acquisto`, `prezzo_vendita`
- Taglie disponibili per ogni articolo
- Ordine di visualizzazione iniziale
- Giacenze attuali come movimenti di entrata con `note = 'Giacenza iniziale'` e `data_movimento = '2026-01-01'`

> Il file Excel attuale non registra la data di entrata della merce. I movimenti di seed sono identificabili dallo storico tramite la nota "Giacenza iniziale".

> Il seed deve popolare la tabella `categorie_soci` con i valori iniziali: U7, U9, U11, U13, U15, U17, U19, Adulti, Soci_sostenitori, Altro — con ordinamento progressivo.

---

## 11. Vincoli e Regole di Business

- La giacenza puo scendere sotto zero con conferma esplicita. Varianti negative segnalate nel pannello Problemi.
- Ogni movimento (testata + righe + giacenze) e **atomico**: singola transazione con `SELECT FOR UPDATE` e isolamento REPEATABLE READ (default MySQL InnoDB). La giacenza e aggiornata **incrementalmente** (`quantita += N` o `-= N`) — non viene mai ricalcolata da zero dallo storico.
- I movimenti possono essere **eliminati** con conferma esplicita. Se l'eliminazione porta una giacenza sotto zero, il backend risponde HTTP 409 con lista varianti e giacenze risultanti; con `{"force": true}` nel body procede comunque.
- Nella testata sono modificabili: `socio`, `categoria_socio`, `note`. Nelle righe sono modificabili: `tassa_sociale` e il prezzo (`prezzo_acquisto` o `prezzo_vendita`). Articolo, taglia e quantita sono immutabili dopo la registrazione. La modifica di `tassa_sociale` imposta automaticamente `prezzo_vendita = 0` (o lo ripristina al `prezzo_vendita` corrente dell'anagrafica se deselezionato — non allo snapshot originale del movimento, che potrebbe essere diverso se il prezzo e cambiato nel frattempo).
- Gli articoli non si cancellano fisicamente: **soft delete**. Non appaiono nel Magazzino ne nel form Movimenti, restano nello storico.
- Non e possibile disattivare marca o categoria con articoli attivi associati.
- Cambio `gruppo_taglie_id` su articolo: aggiunge varianti mancanti senza rimuovere quelle esistenti.
- **Socio obbligatorio per uscite.** Categoria_socio opzionale.
- Data movimento non puo essere futura. Validato server-side indipendentemente dal frontend.
- Varianti senza `prezzo_acquisto` escluse dal totale CHF (calcolato su `giacenza * prezzo_acquisto`) e segnalate visivamente.
- Modifica prezzo nell'anagrafica genera automaticamente riga in `storico_prezzi` con vecchio valore e data di fine validita.
- Flag `tassa_sociale` su riga uscita imposta `prezzo_vendita = 0`.
- `ordine_visualizzazione` configurato dall'admin determina la sequenza degli articoli in tutte le schermate.

---

## 12. Edge Cases e Casistiche Particolari

## 12.1 Movimento multi-articolo con giacenza negativa parziale


Solo una riga su tre porta la giacenza sotto zero. Backend risponde HTTP 409 con lista varianti problematiche e giacenze risultanti. Il frontend mostra il dialog di conferma. Se confermato (`force=true`), l'intero movimento viene salvato atomicamente.

## 12.2 Cambio prezzo articolo


Admin aggiorna `prezzo_acquisto` da 60 a 65 CHF. Backend salva in `storico_prezzi` il vecchio valore con `valido_al = oggi`, poi aggiorna `articoli.prezzo_acquisto`. I movimenti passati mantengono il prezzo al momento della registrazione.

## 12.3 Eliminazione movimento

Se l'eliminazione causa giacenza negativa, il backend risponde HTTP 409 con lista varianti problematiche e giacenze risultanti — stessa logica della registrazione. Con `{"force": true}` nel body, procede comunque. La variante apparira nel pannello Problemi.

## 12.4 Sessione scaduta durante compilazione


HTTP 401 -> redirect login con messaggio "Sessione scaduta. Effettua nuovamente il login." I dati del form vanno persi.

## 12.5 Aggiunta taglia a gruppo con articoli esistenti


Aggiungere "XXXL" al gruppo Alpha S-XXL usato da 14 articoli crea automaticamente 14 nuove varianti con giacenza = 0. Appaiono subito nel Magazzino e nel form Movimenti.

---

## 13. UI Reference

I file JSX nella cartella `mockup/` sono il **riferimento primario** per layout, palette colori e comportamenti UI. Non vengono deployati sul server.

| File | Schermata | Note |
|---|---|---|
| magazzino_mockup.jsx | Magazzino | Griglia taglie flex-wrap, semaforo, ricerca |
| movimento_mockup_v3.jsx | Registra Movimento | Lista piatta articoli, two-step, mobile-first |
| storico_mockup.jsx | Storico Movimenti | Card raggruppate per data, filtri, modifica/elimina |
| catalogo_mockup.jsx | Catalogo | 5 tab: Articoli, Marche & Categorie, Gruppi Taglie, Categorie Soci, Utenti |

**Palette colori** (da rispettare in tutti i componenti):

| Nome | Hex | Uso |
|---|---|---|
| primary | #1A3A5C | Navbar, titoli principali |
| accent | #2F7BE8 | Azioni principali, uscite |
| green | #1A9E6B | Entrate, giacenza OK (>2), conferma |
| red | #D94040 | Errori, giacenza zero, elimina |
| yellow | #E8A000 | Avvisi, giacenza bassa (1-2) |
| bg | #F2F4F7 | Sfondo generale |
| surface | #FFFFFF | Card e pannelli |
| border | #E2E6ED | Bordi e separatori |

---

## 14. Ambiente di Sviluppo e Test

Ambiente locale con Docker che replica fedelmente cyon.ch (PHP 8.3, MySQL 8, utf8mb4). I test girano esclusivamente contro il DB locale — mai contro il DB di produzione.

### 14.1 docker-compose.yml

Claude Code deve creare questo file nella root del progetto:

```yaml
services:
  db:
    image: mysql:8.0
    environment:
      MYSQL_ROOT_PASSWORD: root
      MYSQL_DATABASE: magazzino_test
      MYSQL_USER: magazzino
      MYSQL_PASSWORD: magazzino
    ports:
      - "3306:3306"
    volumes:
      - db_data:/var/lib/mysql
      - ./sql/schema.sql:/docker-entrypoint-initdb.d/01_schema.sql
    command: --character-set-server=utf8mb4 --collation-server=utf8mb4_unicode_ci

  php:
    build: .
    ports:
      - "8080:80"
    volumes:
      - .:/var/www/html
    environment:
      - APP_ENV=test
    depends_on:
      - db

volumes:
  db_data:
```

### 14.2 Dockerfile

```dockerfile
FROM php:8.3-apache

RUN apt-get update && apt-get install -y     libzip-dev zip unzip     && docker-php-ext-install pdo pdo_mysql zip

COPY --from=composer:latest /usr/bin/composer /usr/bin/composer

WORKDIR /var/www/html
```

### 14.3 Configurazione ambiente

**File `.env.test`** (escluso da git):

```
DB_HOST=db
DB_PORT=3306
DB_NAME=magazzino_test
DB_USER=magazzino
DB_PASS=magazzino
APP_ENV=test
APP_URL=http://localhost:8080
```

**File `includes/db.php`** deve leggere da variabili d'ambiente con fallback:

```php
<?php
$host = getenv('DB_HOST') ?: 'localhost';
$port = getenv('DB_PORT') ?: '3306';
$name = getenv('DB_NAME') ?: 'magazzino';
$user = getenv('DB_USER') ?: 'magazzino';
$pass = getenv('DB_PASS') ?: '';

$pdo = new PDO(
    "mysql:host=$host;port=$port;dbname=$name;charset=utf8mb4",
    $user, $pass,
    [PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION]
);
```

**File `config/test.php`** (caricato automaticamente dai test):

```php
<?php
// Carica .env.test se presente
$envFile = __DIR__ . '/../.env.test';
if (file_exists($envFile)) {
    foreach (file($envFile, FILE_IGNORE_NEW_LINES | FILE_SKIP_EMPTY_LINES) as $line) {
        if (str_starts_with($line, '#')) continue;
        [$key, $value] = explode('=', $line, 2);
        putenv("$key=$value");
    }
}
```

### 14.4 Reset DB per i test

Script da eseguire prima di ogni suite PHPUnit (`tests/reset_db.php`):

```php
<?php
require __DIR__ . '/../config/test.php';

$host = getenv('DB_HOST') ?: 'db';
$port = getenv('DB_PORT') ?: '3306';
$name = getenv('DB_NAME') ?: 'magazzino_test';
$user = getenv('DB_USER') ?: 'magazzino';
$pass = getenv('DB_PASS') ?: '';

$pdo = new PDO("mysql:host=$host;port=$port;charset=utf8mb4", $user, $pass,
    [PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION]);

$pdo->exec("DROP DATABASE IF EXISTS `$name`");
$pdo->exec("CREATE DATABASE `$name` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci");
$pdo->exec("USE `$name`");

$schema = file_get_contents(__DIR__ . '/../sql/schema.sql');
foreach (array_filter(array_map('trim', explode(';', $schema))) as $stmt) {
    $pdo->exec($stmt);
}

$seed = file_get_contents(__DIR__ . '/../sql/seed_test.sql');
foreach (array_filter(array_map('trim', explode(';', $seed))) as $stmt) {
    $pdo->exec($stmt);
}

echo "DB reset OK
";
```

Viene richiamato dalla classe base `tests/ApiTestCase.php` nel metodo `setUpBeforeClass()`.

### 14.5 Comandi di riferimento

```bash
# Avviare l'ambiente
docker compose up -d

# Fermare l'ambiente
docker compose down

# Reset manuale del DB di test
docker compose exec php php tests/reset_db.php

# Eseguire tutti i test API
docker compose exec php ./vendor/bin/phpunit tests/

# Eseguire una singola suite
docker compose exec php ./vendor/bin/phpunit tests/MovimentiTest.php

# Test E2E con Playwright (in locale, punta a http://localhost:8080)
npx playwright test

# Log PHP in tempo reale
docker compose logs -f php
```

> **Nota**: Playwright gira in locale (non nel container) e punta ad `APP_URL` definito in `.env.test`. Il DB di test e il PHP girano nel container Docker. Nessun test tocca mai il DB di produzione su cyon.ch.

---

## 15. Operazioni di Manutenzione

### 16.1 Backup completo del database

Il backup strutturale completo si esegue tramite `mysqldump` via SSH su cyon.ch. Include tutto: schema, dati, storico_prezzi, utenti, mapping, gruppi_taglie — tutto ciò che l'export Excel non contiene.

**Backup manuale:**
```bash
# Connettiti via SSH a cyon.ch, poi:
mysqldump -u UTENTE_DB -p NOME_DB > ~/backups/magazzino_$(date +%Y%m%d).sql
```

**Script di backup automatico** (`bin/backup.sh`):
```bash
#!/bin/bash
BACKUP_DIR=~/backups/magazzino
DB_USER=UTENTE_DB
DB_NAME=NOME_DB
KEEP_DAYS=30

mkdir -p $BACKUP_DIR
mysqldump -u $DB_USER -p$DB_PASS $DB_NAME > $BACKUP_DIR/backup_$(date +%Y%m%d_%H%M).sql

# Elimina backup più vecchi di KEEP_DAYS giorni
find $BACKUP_DIR -name "*.sql" -mtime +$KEEP_DAYS -delete
```

> Conservare le credenziali DB in una variabile d'ambiente o file `.env` escluso da git — mai hardcoded nello script.

### 16.2 Automazione con cron

Dal pannello cyon.ch > Cron Jobs, aggiungere un job settimanale:

```
0 3 * * 0   /bin/bash ~/backups/bin/backup.sh
```

Esegue ogni domenica alle 03:00. Adattare la frequenza in base alla quantità di movimenti registrati.

### 16.3 Ripristino

```bash
mysql -u UTENTE_DB -p NOME_DB < ~/backups/magazzino/backup_20260101_0300.sql
```

> **Attenzione**: il ripristino sovrascrive tutti i dati esistenti nel DB. Eseguire solo in caso di necessità conclamata e mai sul DB di produzione senza prima verificare il file di backup.

---

## 16. Possibili Estensioni Future

- Pricing avanzato: tassa sociale per categoria, pacchetti articoli a prezzo fisso
- Statistiche e report per categoria socio, storico stagionale
- Notifiche giacenza minima configurabile
- Gestione ordini al fornitore
- Multi-stagione
- Log di accesso (audit trail)

---

*Club Magazzino Vestiario — Specifiche v1.3*