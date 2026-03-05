# Club Magazzino Vestiario
## Piano di Test — v1.3
*Test API (PHPUnit) e End-to-End (Playwright)*

---

## 1. Strategia e Infrastruttura

### 1.1 Approccio

Il piano di test combina due livelli complementari:

- **Test API (PHPUnit)**: testano gli endpoint REST direttamente, senza browser. Coprono la logica di business critica, le regole di validazione e i casi limite. Veloci, stabili, facili da mantenere.
- **Test E2E (Playwright)**: testano i flussi completi nel browser, simulando l'utente reale. Coprono l'integrazione frontend-backend e i comportamenti visivi. Più lenti, usati solo per i flussi principali.

> Priorità: i test API coprono tutta la logica critica. I test E2E coprono solo i flussi che coinvolgono interazioni UI non banali (two-step movimento, dialog conferma giacenza, badge pannello problemi). Non tutto deve essere testato E2E.

### 1.2 Ambiente di test

L'ambiente di test gira in locale tramite Docker (vedere spec v1.3 sezione 14). I test non toccano mai il DB di produzione su cyon.ch.

- **DB di test**: container MySQL locale (`magazzino_test`), distinto dal DB di produzione
- **PHP**: container PHP 8.3 locale, stesso stack di produzione
- **Reset DB**: `tests/reset_db.php` esegue DROP + CREATE + `schema.sql` + `seed_test.sql` prima di ogni suite
- **I test sono idempotenti**: possono girare più volte senza effetti cumulativi
- **Playwright**: gira in locale (non nel container), punta a `http://localhost:8080`

### 1.3 Seed di test (seed_test.sql)

Il seed contiene dati minimi e controllati, distinti dai dati reali del club:

- 2 marche: `TestMarca A`, `TestMarca B`
- 2 categorie: `TestCategoria Maglia`, `TestCategoria Guanti`
- 1 gruppo taglie alpha: `XS / S / M / L / XL`
- Mapping: `TestMarca A` + `TestCategoria Maglia` → gruppo alpha
- 3 articoli:
  - `Maglia Test` — `prezzo_acquisto=65.00`, `prezzo_vendita=70.00`, `ordine_visualizzazione=1`
  - `Guanti Test` — `prezzo_acquisto=30.00`, `prezzo_vendita=35.00`, `ordine_visualizzazione=2`
  - `Articolo Senza Prezzo` — `prezzo_acquisto=NULL`, `prezzo_vendita=NULL`, `ordine_visualizzazione=3`
- Varianti: Maglia Test in tutte le taglie (XS/S/M/L/XL), Guanti Test in S/M/L
- Giacenze iniziali: Maglia Test S=5, M=3, L=1 / Guanti Test S=2, M=0, L=0
- 2 utenti: `test_admin` (ruolo admin) / `test_magazziniere` (ruolo magazziniere)

---

## 2. Test API — PHPUnit

> I test API usano PHPUnit via Composer (`--dev`). Ogni test chiama gli endpoint HTTP reali del container PHP tramite Guzzle, verifica il codice di risposta e il payload JSON. Non testano il DOM.

### 2.1 Autenticazione

| ID | Descrizione | Precondizioni | Risultato atteso | Tipo |
|---|---|---|---|---|
| A01 | Login con credenziali corrette | Utente `test_admin` esiste | HTTP 200, sessione creata, ruolo restituito | API |
| A02 | Login con password errata | Utente `test_admin` esiste | HTTP 401, nessuna sessione creata | API |
| A03 | Login con username inesistente | DB di test pulito | HTTP 401, messaggio generico (nessuna distinzione) | API |
| A04 | Accesso endpoint protetto senza sessione | Nessuna sessione attiva | HTTP 401 su ogni endpoint `/api/*` | API |
| A05 | Accesso endpoint admin con ruolo magazziniere | Sessione magazziniere attiva | HTTP 403 su POST `/api/articoli` e simili | API |
| A06 | Richiesta mutante senza CSRF token | Sessione admin attiva | HTTP 403 | API |
| A07 | Logout | Sessione attiva | HTTP 200, sessione distrutta, successivo accesso restituisce 401 | API |

### 2.2 Giacenze e Magazzino

| ID | Descrizione | Precondizioni | Risultato atteso | Tipo |
|---|---|---|---|---|
| M01 | GET /api/magazzino restituisce articoli con giacenze nell'ordine configurato | Seed caricato | JSON con Maglia Test (pos.1) e Guanti Test (pos.2), giacenze corrette per taglia | API |
| M02 | Giacenze riflettono i movimenti registrati | Entrata +3 su Maglia Test M registrata | GET /api/magazzino mostra Maglia Test M = 6 | API |
| M03 | Totale CHF esclude varianti senza prezzo | Articolo Senza Prezzo in magazzino | Totale CHF calcolato su soli articoli con `prezzo_acquisto`, campo separato indica N varianti escluse | API |
| M04 | Articolo disattivato non appare in /api/magazzino | Maglia Test disattivata | JSON non contiene Maglia Test | API |
| M05 | Ordine visualizzazione rispettato | `ordine_visualizzazione` configurato nel seed | Risposta ordinata: Maglia Test prima di Guanti Test | API |

### 2.3 Movimenti — Entrate

I movimenti usano la struttura testata+righe. Il payload di POST `/api/movimenti` contiene una testata e un array di righe.

| ID | Descrizione | Precondizioni | Risultato atteso | Tipo |
|---|---|---|---|---|
| E01 | Registra entrata multi-articolo valida | Maglia Test S=5, Guanti Test S=2 | HTTP 201, testata creata, 2 righe create, giacenze aggiornate (S=8, Guanti S=5) | API |
| E02 | Entrata con prezzo_acquisto per riga | Riga con `prezzo_acquisto=70.00` | Riga salvata con snapshot `prezzo_acquisto=70.00` | API |
| E03 | Entrata senza prezzo_acquisto per riga | Campo `prezzo_acquisto` omesso | HTTP 201, riga salvata con `prezzo_acquisto=NULL` | API |
| E04 | Entrata con quantità zero o negativa | Qualsiasi variante | HTTP 422, errore di validazione | API |
| E05 | Entrata con data futura | `data_movimento` = domani | HTTP 422, errore di validazione | API |
| E06 | Entrata su variante inesistente | `variante_id` non esiste | HTTP 404 o 422 | API |
| E07 | Entrata su articolo disattivato | Maglia Test disattivata | HTTP 422, operazione rifiutata | API |
| E08 | Entrata con array righe vuoto | Payload senza righe | HTTP 422, errore di validazione | API |

### 2.4 Movimenti — Uscite

| ID | Descrizione | Precondizioni | Risultato atteso | Tipo |
|---|---|---|---|---|
| U01 | Registra uscita multi-articolo valida | Maglia Test S=5, socio e categoria presenti | HTTP 201, testata e righe create, giacenze aggiornate | API |
| U02 | Uscita senza socio | Campo `socio` omesso | HTTP 422, errore validazione (socio obbligatorio per uscite) | API |
| U03 | Uscita con tassa_sociale=true su riga | Flag `tassa_sociale=1` su riga | HTTP 201, `prezzo_vendita=0` sulla riga salvata | API |
| U04 | Uscita con prezzo_vendita override | `prezzo_vendita=50.00` sulla riga | Riga salvata con snapshot `prezzo_vendita=50.00` | API |
| U05 | Uscita che porta giacenza a zero | Maglia Test S giacenza=1, uscita=1 | HTTP 201, giacenza=0, nessun problema segnalato | API |
| U06 | Uscita che porta giacenza sotto zero (confermata) | Maglia Test S=1, `force=true` | HTTP 201, giacenza=-1, variante appare in `/api/problemi` | API |
| U07 | Uscita che porta giacenza sotto zero (non confermata) | Maglia Test S=1, `force` assente | HTTP 409 con `{richiede_conferma: true, varianti_problematiche: [...]}` | API |
| U08 | Race condition: due uscite simultanee su giacenza=1 | Maglia Test S=1 | Una uscita HTTP 201, l'altra HTTP 409 con `richiede_conferma` | API |
| U09 | Categoria socio opzionale | `categoria_socio` omessa, `socio` presente | HTTP 201, movimento salvato con `categoria_socio=NULL` | API |

### 2.5 Storico Movimenti

La risposta di GET `/api/movimenti` restituisce testate con righe annegate (o riferimenti alle righe).

| ID | Descrizione | Precondizioni | Risultato atteso | Tipo |
|---|---|---|---|---|
| S01 | GET /api/movimenti restituisce tutti i movimenti | Seed con movimenti registrati | JSON con lista completa, ordinata per `data_movimento` DESC | API |
| S02 | Risposta include righe per ogni testata | Movimento con 2 righe | Ogni testata contiene array `righe` con articolo, taglia, quantità, prezzi | API |
| S03 | Filtro per tipo=uscita | Mix di entrate e uscite | Solo movimenti con `tipo=uscita` | API |
| S04 | Filtro per articolo_id | Movimenti su più articoli | Solo movimenti che contengono righe dell'articolo specificato | API |
| S05 | Filtro per intervallo date | Movimenti su date diverse | Solo movimenti nel range da/a specificato | API |
| S06 | Filtro per socio (testo libero) | Più uscite con soci diversi | Solo movimenti con socio che contiene la stringa cercata | API |
| S07 | Filtri combinati | tipo=uscita + articolo_id + range date | Intersezione corretta dei filtri | API |

### 2.6 Modifica e Eliminazione Movimenti

| ID | Descrizione | Precondizioni | Risultato atteso | Tipo |
|---|---|---|---|---|
| R01 | PUT /api/movimenti/:id modifica campi testuali | Movimento registrato | HTTP 200, `socio`, `categoria_socio`, `note` aggiornati | API |
| R02 | PUT non permette modifica di righe | Payload con righe modificate | HTTP 422 o righe ignorate — articoli e quantità immutabili | API |
| R03 | DELETE /api/movimenti/:id elimina testata e righe | Movimento con 2 righe | HTTP 200, testata e righe eliminate, giacenze aggiornate di conseguenza | API |
| R04 | DELETE che causa giacenza negativa procede comunque | Eliminazione di entrata, giacenza risultante negativa | HTTP 200, operazione completata, variante appare in `/api/problemi` | API |

### 2.7 Pannello Problemi

| ID | Descrizione | Precondizioni | Risultato atteso | Tipo |
|---|---|---|---|---|
| P01 | Nessun problema con dati corretti | Seed pulito, nessuna anomalia | GET /api/problemi restituisce lista vuota | API |
| P02 | Giacenza negativa segnalata | Uscita confermata con `force=true` su giacenza=0 | Variante appare con `tipo=giacenza_negativa` | API |
| P03 | Articolo disattivato con giacenza residua | Maglia Test disattivata con giacenza=2 | Appare con `tipo=articolo_disattivato_con_giacenza` | API |
| P04 | Variante senza prezzo | Articolo Senza Prezzo con giacenza>0 | Appare con `tipo=prezzo_mancante` | API |
| P05 | Problema risolto scompare dalla lista | Giacenza negativa presente | Dopo entrata correttiva, variante scompare da `/api/problemi` | API |
| P06 | Conteggio problemi coerente | 3 anomalie attive | GET `/api/problemi` restituisce `count=3` | API |

### 2.8 Catalogo — Articoli (admin)

| ID | Descrizione | Precondizioni | Risultato atteso | Tipo |
|---|---|---|---|---|
| C01 | Crea articolo con mapping esistente | Sessione admin, mapping TestMarca A + TestCategoria Maglia | HTTP 201, articolo creato con `gruppo_taglie_id` pre-compilato, varianti generate automaticamente | API |
| C02 | Crea articolo senza mapping (selezione manuale) | Nessun mapping per la combinazione | HTTP 201, articolo creato con `gruppo_taglie_id` specificato manualmente nel payload | API |
| C03 | Crea articolo con codice duplicato | Codice già esistente nel DB | HTTP 422, errore unique constraint | API |
| C04 | Crea articolo senza gruppo_taglie_id | Campo omesso e nessun mapping | HTTP 422, errore validazione | API |
| C05 | Cambio gruppo_taglie_id aggiunge varianti mancanti | Maglia Test con gruppo alpha (XS-XL), cambio a gruppo extended (XS-XXL) | HTTP 200, variante XXL creata con giacenza=0, varianti esistenti intatte | API |
| C06 | Modifica prezzo genera storico_prezzi | `prezzo_acquisto` modificato da 65 a 70 | HTTP 200, riga in `storico_prezzi` con vecchio valore e `valido_al=oggi` | API |
| C07 | Disattiva articolo senza giacenza | Giacenza=0 su tutte le varianti | HTTP 200, articolo disattivato | API |
| C08 | Disattiva articolo con giacenza residua (senza conferma) | Maglia Test giacenza>0, `force` assente | HTTP 409 con `{richiede_conferma: true, giacenza_totale: N, valore_stimato: X}` | API |
| C09 | Disattiva articolo con giacenza residua (con conferma) | Maglia Test giacenza>0, `force=true` | HTTP 200, articolo disattivato, appare in pannello problemi | API |
| C10 | Aggiorna ordine_visualizzazione | Sessione admin | HTTP 200, ordine aggiornato, GET /api/magazzino riflette nuovo ordine | API |

### 2.9 Export Excel

| ID | Descrizione | Precondizioni | Risultato atteso | Tipo |
|---|---|---|---|---|
| X01 | Download file Excel generato correttamente | Seed caricato, sessione attiva | HTTP 200, `Content-Type: application/vnd.openxmlformats...`, file scaricabile | API |
| X02 | Foglio 1 Magazzino contiene varianti attive con prezzi | Seed con 3 articoli | Righe per ogni variante attiva con giacenza, `prezzo_acquisto`, `prezzo_vendita`, valore | API |
| X03 | Foglio 1 cella Valore gialla se prezzo mancante | Articolo Senza Prezzo con giacenza>0 | Cella Valore con sfondo giallo per le righe senza prezzo | API |
| X04 | Foglio 2 Movimenti contiene storico completo con righe | 3 movimenti registrati | Foglio 2 ha una riga per ogni riga-movimento (non per testata), con tutti i campi incluso `tassa_sociale` | API |
| X05 | Foglio 3 Catalogo include articoli disattivati | 1 articolo disattivato | Foglio 3 include l'articolo disattivato, contrassegnato con sfondo grigio | API |
| X06 | Riga totale corretta nel foglio Magazzino | Giacenze e prezzi noti | Totale CHF = somma attesa, righe senza prezzo escluse con nota esplicativa | API |

---

## 3. Test E2E — Playwright

> I test E2E simulano l'utente nel browser. Girano in locale puntando a `http://localhost:8080` (container Docker). Ogni test parte da pagina pulita con sessione non autenticata, salvo diversa indicazione. Focus sui flussi che coinvolgono interazioni UI non triviali.

### 3.1 Autenticazione

| ID | Descrizione | Precondizioni | Risultato atteso | Tipo |
|---|---|---|---|---|
| EA01 | Login riuscito reindirizza a Magazzino | Pagina login aperta | Inseriti username+password corretti, redirect a schermata Magazzino | E2E |
| EA02 | Login fallito mostra messaggio generico | Pagina login aperta | Password errata, messaggio errore visibile, nessuna distinzione username/password | E2E |
| EA03 | Sessione scaduta reindirizza con messaggio | Sessione attiva, sessione scaduta lato server | Prossima chiamata fetch riceve 401, redirect a login con messaggio "Sessione scaduta" | E2E |
| EA04 | Logout funzionante | Sessione attiva | Click logout, redirect a login, accesso diretto a URL protetto mostra login | E2E |

### 3.2 Schermata Magazzino

| ID | Descrizione | Precondizioni | Risultato atteso | Tipo |
|---|---|---|---|---|
| EM01 | Semaforo giacenze visualizzato correttamente | Maglia Test S=5 (verde), M=1 (giallo), L=0 (rosso) | Tre colori corretti sui rispettivi box taglia | E2E |
| EM02 | Articoli nell'ordine configurato | `ordine_visualizzazione` dal seed | Maglia Test appare prima di Guanti Test | E2E |
| EM03 | Ricerca filtra articoli in tempo reale | Schermata Magazzino caricata | Digitando "Maglia" scompaiono i Guanti; digitando "xyz" lista vuota | E2E |
| EM04 | Badge pannello problemi visibile con anomalie | 1 giacenza negativa presente | Badge rosso con numero 1 visibile nella navbar | E2E |
| EM05 | Badge assente senza anomalie | Nessun problema attivo | Nessun badge nella navbar | E2E |
| EM06 | Totale CHF visibile e corretto | Giacenze e prezzi noti | Totale CHF mostrato in alto corrisponde al valore calcolato | E2E |

### 3.3 Registra Movimento — Step 1

| ID | Descrizione | Precondizioni | Risultato atteso | Tipo |
|---|---|---|---|---|
| EV01 | Lista articoli nell'ordine configurato | Form Movimento aperto | Maglia Test appare prima di Guanti Test nella lista | E2E |
| EV02 | Dropdown taglia si popola per ogni articolo | Form aperto, tipo=Uscita | Selezionata taglia S per Maglia Test, dropdown mostra XS/S/M/L/XL | E2E |
| EV03 | Articolo selezionato evidenziato visivamente | Taglia S scelta per Maglia Test | Riga Maglia Test evidenziata, riepilogo in fondo mostra "1 articolo selezionato" | E2E |
| EV04 | Campi socio visibili solo per uscite | tipo=Entrata attivo | Campi Socio e Categoria socio nascosti; passando a Uscita diventano visibili | E2E |
| EV05 | Pulsante Rivedi disabilitato senza selezioni | Form aperto, nessuna selezione | Pulsante "Rivedi (0)" disabilitato | E2E |
| EV06 | Pulsante Rivedi disabilitato se uscita senza socio | 1 articolo selezionato, tipo=Uscita, socio vuoto | Pulsante disabilitato nonostante articolo selezionato | E2E |
| EV07 | Pulsante Rivedi abilitato quando condizioni soddisfatte | 1 articolo selezionato, tipo=Uscita, socio compilato | Pulsante "Rivedi (1)" abilitato | E2E |
| EV08 | Data futura non accettata | Campo data impostato a domani | Messaggio errore visibile, pulsante Rivedi disabilitato | E2E |

### 3.4 Registra Movimento — Step 2

| ID | Descrizione | Precondizioni | Risultato atteso | Tipo |
|---|---|---|---|---|
| EV09 | Step 2 mostra riepilogo corretto | Step 1 completato con 2 articoli | Riepilogo testata e lista articoli con taglie visibili | E2E |
| EV10 | Prezzi pre-compilati dall'anagrafica | Uscita con Maglia Test S | Campo prezzo pre-compilato con `prezzo_vendita=70.00`, modificabile | E2E |
| EV11 | Flag tassa_sociale azzera prezzo visivamente | Checkbox tassa_sociale attivato su riga | Campo prezzo diventa 0 e viene disabilitato | E2E |
| EV12 | Pulsante Modifica riporta allo step 1 | Step 2 visualizzato | Click "Modifica" torna allo step 1 con selezioni intatte | E2E |
| EV13 | Conferma registra movimento e aggiorna magazzino | Step 2, Maglia Test S=5, uscita=1 | Click "Registra", redirect (o messaggio OK), tornando in Magazzino giacenza S=4 | E2E |
| EV14 | Dialog giacenza negativa nello step 2 | Guanti Test S=2, uscita=5 | Dialog visibile con lista varianti problematiche e giacenze risultanti; Annulla chiude, Procedi registra | E2E |
| EV15 | Uscita confermata sotto zero aggiorna badge problemi | Nessun problema attivo, giacenza=1, uscita=2 confermata | Dopo conferma, badge problemi appare con count=1 | E2E |

### 3.5 Storico Movimenti

| ID | Descrizione | Precondizioni | Risultato atteso | Tipo |
|---|---|---|---|---|
| ES01 | Movimenti raggruppati per data con separatore | Movimenti su date diverse | Separatori data visibili, movimenti raggruppati correttamente | E2E |
| ES02 | Card espandibile mostra righe | Movimento con 2 articoli | Click su card espande le righe con nome articolo, taglia | E2E |
| ES03 | Filtri funzionanti | Mix di entrate e uscite | Filtro "Uscite" mostra solo uscite; filtro socio filtra per testo | E2E |
| ES04 | Modifica aggiorna campi testuali | Movimento uscita registrato | Bottom sheet modifica: cambio socio e note salvati correttamente | E2E |
| ES05 | Elimina richiede conferma e aggiorna giacenze | Movimento registrato | Bottom sheet conferma visibile; dopo elimina, giacenza torna al valore precedente | E2E |

### 3.6 Pannello Problemi

| ID | Descrizione | Precondizioni | Risultato atteso | Tipo |
|---|---|---|---|---|
| EP01 | Pannello mostra lista anomalie con dettagli | Giacenza negativa + variante senza prezzo | Pannello aperto dal badge, lista con 2 righe, tipo e articolo leggibili | E2E |
| EP02 | Link allo storico filtrato funzionante | Giacenza negativa su Maglia Test S | Click su link nella riga apre storico filtrato per quella variante | E2E |
| EP03 | Pannello vuoto quando nessun problema | Nessuna anomalia | Pannello aperto mostra messaggio "Nessun problema rilevato" | E2E |

### 3.7 Catalogo — Flussi Admin

| ID | Descrizione | Precondizioni | Risultato atteso | Tipo |
|---|---|---|---|---|
| EC01 | Catalogo non accessibile al magazziniere | Sessione magazziniere attiva | Voce Catalogo assente dalla navbar; accesso diretto all'URL reindirizza | E2E |
| EC02 | Riordino articoli con frecce aggiorna sequenza | Sessione admin, tab Articoli | Click freccia su sposta Guanti Test sopra Maglia Test; schermata Magazzino riflette nuovo ordine | E2E |
| EC03 | Disattivazione articolo con giacenza mostra warning | Maglia Test giacenza>0 | Dialog con numero pezzi e valore; Annulla non disattiva | E2E |
| EC04 | Nuovo articolo senza mapping crea varianti con selezione manuale | Nessun mapping per nuova combinazione | Form mostra dropdown gruppo taglie; dopo selezione manuale, articolo creato con varianti | E2E |
| EC05 | Aggiunta taglia a gruppo crea varianti automaticamente | Gruppo alpha esistente con 2 articoli | Aggiunta taglia "XXXL" crea 2 nuove varianti visibili nel Magazzino | E2E |

---

## 4. Priorità di Esecuzione

In fase di sviluppo, eseguire i test in questo ordine:

**Fase 1 — Core (eseguire ad ogni modifica)**
- A01–A07: autenticazione completa
- E01, E04, E05, E08: validazioni entrata multi-articolo
- U06–U08: logica giacenza sotto zero con conferma e race condition
- P02, P05: pannello problemi si aggiorna correttamente

**Fase 2 — Integrazione (eseguire prima di ogni deploy)**
- M01–M05: giacenze, magazzino e ordinamento
- U01–U09: uscite complete
- R01–R04: modifica ed eliminazione movimenti
- C01–C10: catalogo admin incluso storico_prezzi e ordine
- X01–X06: export Excel

**Fase 3 — E2E (eseguire prima del go-live e dopo modifiche UI)**
- EA01–EA04: autenticazione
- EV01–EV15: form movimento two-step completo
- EM01–EM06: schermata magazzino
- ES01–ES05: storico movimenti
- EP01–EP03: pannello problemi
- EC01–EC05: catalogo admin

> I test della Fase 1 sono i più critici. Se falliscono non ha senso procedere. Eseguirli verdi prima di ogni sessione di sviluppo.

---

## 5. Note per l'Implementazione

### 5.1 Struttura file test

```
tests/
|-- ApiTestCase.php        <- classe base: setup/teardown DB, helper HTTP (Guzzle)
|-- reset_db.php           <- DROP + CREATE + schema.sql + seed_test.sql
|-- AuthTest.php           <- A01–A07
|-- MagazzinoTest.php      <- M01–M05
|-- MovimentiTest.php      <- E01–E08, U01–U09, S01–S07
|-- ModificaTest.php       <- R01–R04
|-- ProblemiTest.php       <- P01–P06
|-- CatalogoTest.php       <- C01–C10
|-- ExportTest.php         <- X01–X06
`-- e2e/
    |-- auth.spec.js       <- EA01–EA04
    |-- magazzino.spec.js  <- EM01–EM06
    |-- movimento.spec.js  <- EV01–EV15
    |-- storico.spec.js    <- ES01–ES05
    |-- problemi.spec.js   <- EP01–EP03
    `-- catalogo.spec.js   <- EC01–EC05
```

### 5.2 Dipendenze

```json
// composer.json (sezione require-dev)
{
  "phpunit/phpunit": "^11",
  "guzzlehttp/guzzle": "^7"
}
```

```bash
# Playwright (in locale, non nel container)
npm install --save-dev @playwright/test
npx playwright install
```

### 5.3 Comandi

```bash
# Reset DB e run tutti i test API (dentro il container)
docker compose exec php php tests/reset_db.php
docker compose exec php ./vendor/bin/phpunit tests/

# Singola suite
docker compose exec php ./vendor/bin/phpunit tests/MovimentiTest.php

# Test E2E (in locale)
npx playwright test

# Singolo file E2E
npx playwright test tests/e2e/movimento.spec.js

# Report HTML Playwright
npx playwright show-report
```

---

*Club Magazzino Vestiario — Piano di Test v1.3*
