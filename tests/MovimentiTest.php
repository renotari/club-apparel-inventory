<?php
/**
 * Test E01–E08 (Entrate), U01–U09 (Uscite), S01–S07 (Storico), R01–R04 (Modifica/Elimina)
 */

namespace Tests;

use GuzzleHttp\Client;
use GuzzleHttp\Cookie\CookieJar;

require_once __DIR__ . '/ApiTestCase.php';

class MovimentiTest extends ApiTestCase
{

    private static ?Client $adminClient = null;
    private static ?CookieJar $adminJar = null;

    public static function setUpBeforeClass(): void
    {
        parent::setUpBeforeClass();

        // Login as admin for all tests
        self::$adminJar = new CookieJar();
        self::$adminClient = new Client([
            'base_uri' => self::$baseUrl,
            'cookies' => self::$adminJar,
            'http_errors' => false,
        ]);

        $response = self::$adminClient->post('/api/auth.php', [
            'json' => [
                'action' => 'login',
                'username' => 'test_admin',
                'password' => 'test1234',
            ],
        ]);
        $body = json_decode($response->getBody(), true);
        self::$csrfToken = $body['csrf_token'];
    }

    private function updateCsrf(\Psr\Http\Message\ResponseInterface $response): void
    {
        $headerToken = $response->getHeaderLine('X-CSRF-Token');
        if ($headerToken) {
            self::$csrfToken = $headerToken;
            return;
        }
        $body = (string) $response->getBody();
        $response->getBody()->rewind();
        $data = json_decode($body, true);
        if (isset($data['csrf_token'])) {
            self::$csrfToken = $data['csrf_token'];
        }
    }

    private function post(string $uri, array $data): \Psr\Http\Message\ResponseInterface
    {
        $data['csrf_token'] = self::$csrfToken;
        $response = self::$adminClient->post($uri, ['json' => $data]);
        $this->updateCsrf($response);
        return $response;
    }

    private function put(string $uri, array $data): \Psr\Http\Message\ResponseInterface
    {
        $data['csrf_token'] = self::$csrfToken;
        $response = self::$adminClient->put($uri, ['json' => $data]);
        $this->updateCsrf($response);
        return $response;
    }

    private function delete(string $uri, array $data = []): \Psr\Http\Message\ResponseInterface
    {
        $data['csrf_token'] = self::$csrfToken;
        $response = self::$adminClient->delete($uri, ['json' => $data]);
        $this->updateCsrf($response);
        return $response;
    }

    private function get(string $uri, array $query = []): \Psr\Http\Message\ResponseInterface
    {
        return self::$adminClient->get($uri, ['query' => $query]);
    }

    // ============================================================
    // ENTRATE E01–E08
    // ============================================================

    /**
     * E01: Registra entrata multi-articolo valida.
     * Maglia Test S=5 → 8, Guanti Test S=2 → 5
     */
    public function testE01EntrataMultiArticoloValida(): void
    {
        $response = $this->post('/api/movimenti.php', [
            'tipo' => 'entrata',
            'data_movimento' => '2026-01-15',
            'note' => 'Test entrata multi',
            'righe' => [
                ['variante_id' => 2, 'quantita' => 3],  // Maglia S: 5+3=8
                ['variante_id' => 6, 'quantita' => 3],  // Guanti S: 2+3=5
            ],
        ]);

        $this->assertEquals(201, $response->getStatusCode());
        $body = json_decode($response->getBody(), true);
        $this->assertTrue($body['success']);
        $this->assertNotEmpty($body['testata_id']);

        // Verify stock updated
        $mag = $this->get('/api/magazzino.php');
        $data = json_decode($mag->getBody(), true);
        $articoli = $data['articoli'];

        // Find Maglia Test S
        foreach ($articoli as $art) {
            if ($art['nome'] === 'Maglia Test') {
                foreach ($art['varianti'] as $v) {
                    if ($v['taglia'] === 'S') {
                        $this->assertEquals(8, $v['giacenza']);
                    }
                }
            }
            if ($art['nome'] === 'Guanti Test') {
                foreach ($art['varianti'] as $v) {
                    if ($v['taglia'] === 'S') {
                        $this->assertEquals(5, $v['giacenza']);
                    }
                }
            }
        }
    }

    /**
     * E02: Entrata con prezzo_acquisto per riga.
     */
    public function testE02EntrataConPrezzoAcquisto(): void
    {
        $response = $this->post('/api/movimenti.php', [
            'tipo' => 'entrata',
            'data_movimento' => '2026-01-15',
            'righe' => [
                ['variante_id' => 3, 'quantita' => 1, 'prezzo_acquisto' => 70.00],  // Maglia M
            ],
        ]);

        $this->assertEquals(201, $response->getStatusCode());
        $body = json_decode($response->getBody(), true);

        // Verify the row has the specified price
        $mov = $this->get('/api/movimenti.php');
        $data = json_decode($mov->getBody(), true);
        $found = false;
        foreach ($data['movimenti'] as $m) {
            if ($m['id'] == $body['testata_id']) {
                foreach ($m['righe'] as $r) {
                    if ((int)$r['variante_id'] === 3) {
                        $this->assertEquals('70.00', $r['prezzo_acquisto']);
                        $found = true;
                    }
                }
            }
        }
        $this->assertTrue($found, 'Row with snapshot prezzo_acquisto=70.00 not found');
    }

    /**
     * E03: Entrata senza prezzo_acquisto per riga — saved with NULL.
     */
    public function testE03EntrataSenzaPrezzo(): void
    {
        $response = $this->post('/api/movimenti.php', [
            'tipo' => 'entrata',
            'data_movimento' => '2026-01-15',
            'righe' => [
                ['variante_id' => 9, 'quantita' => 2],  // Articolo Senza Prezzo S
            ],
        ]);

        $this->assertEquals(201, $response->getStatusCode());
        $body = json_decode($response->getBody(), true);

        // Verify the row has NULL price
        $mov = $this->get('/api/movimenti.php');
        $data = json_decode($mov->getBody(), true);
        foreach ($data['movimenti'] as $m) {
            if ($m['id'] == $body['testata_id']) {
                foreach ($m['righe'] as $r) {
                    if ((int)$r['variante_id'] === 9) {
                        $this->assertNull($r['prezzo_acquisto']);
                    }
                }
            }
        }
    }

    /**
     * E04: Entrata con quantità zero o negativa → 422.
     */
    public function testE04EntrataQuantitaNonValida(): void
    {
        $response = $this->post('/api/movimenti.php', [
            'tipo' => 'entrata',
            'data_movimento' => '2026-01-15',
            'righe' => [
                ['variante_id' => 2, 'quantita' => 0],
            ],
        ]);
        $this->assertEquals(422, $response->getStatusCode());

        $response = $this->post('/api/movimenti.php', [
            'tipo' => 'entrata',
            'data_movimento' => '2026-01-15',
            'righe' => [
                ['variante_id' => 2, 'quantita' => -1],
            ],
        ]);
        $this->assertEquals(422, $response->getStatusCode());
    }

    /**
     * E05: Entrata con data futura → 422.
     */
    public function testE05EntrataDataFutura(): void
    {
        $tomorrow = date('Y-m-d', strtotime('+1 day'));
        $response = $this->post('/api/movimenti.php', [
            'tipo' => 'entrata',
            'data_movimento' => $tomorrow,
            'righe' => [
                ['variante_id' => 2, 'quantita' => 1],
            ],
        ]);
        $this->assertEquals(422, $response->getStatusCode());
    }

    /**
     * E06: Entrata su variante inesistente → 422.
     */
    public function testE06EntrataVarianteInesistente(): void
    {
        $response = $this->post('/api/movimenti.php', [
            'tipo' => 'entrata',
            'data_movimento' => '2026-01-15',
            'righe' => [
                ['variante_id' => 9999, 'quantita' => 1],
            ],
        ]);
        $this->assertEquals(422, $response->getStatusCode());
    }

    /**
     * E07: Entrata su articolo disattivato → 422.
     */
    public function testE07EntrataArticoloDisattivato(): void
    {
        // First deactivate an article via direct SQL (admin action)
        // We use the Guanti Test (id=2), deactivate it
        // Need direct DB access — use a helper endpoint or SQL
        // For now, we'll skip direct DB and use the articoli endpoint
        // Actually, let's just use a PUT to deactivate
        $this->put('/api/articoli.php?id=2', ['attivo' => 0, 'force' => true]);

        $response = $this->post('/api/movimenti.php', [
            'tipo' => 'entrata',
            'data_movimento' => '2026-01-15',
            'righe' => [
                ['variante_id' => 6, 'quantita' => 1],  // Guanti S (deactivated)
            ],
        ]);
        $this->assertEquals(422, $response->getStatusCode());

        // Reactivate for subsequent tests
        $this->put('/api/articoli.php?id=2', ['attivo' => 1]);
    }

    /**
     * E08: Entrata con array righe vuoto → 422.
     */
    public function testE08EntrataRigheVuote(): void
    {
        $response = $this->post('/api/movimenti.php', [
            'tipo' => 'entrata',
            'data_movimento' => '2026-01-15',
            'righe' => [],
        ]);
        $this->assertEquals(422, $response->getStatusCode());
    }

    // ============================================================
    // USCITE U01–U09
    // ============================================================

    /**
     * U01: Registra uscita multi-articolo valida.
     */
    public function testU01UscitaMultiArticoloValida(): void
    {
        $response = $this->post('/api/movimenti.php', [
            'tipo' => 'uscita',
            'data_movimento' => '2026-01-20',
            'socio' => 'Mario Rossi',
            'categoria_socio_id' => 8,  // Adulti
            'righe' => [
                ['variante_id' => 2, 'quantita' => 1],  // Maglia S
                ['variante_id' => 6, 'quantita' => 1],  // Guanti S
            ],
        ]);

        $this->assertEquals(201, $response->getStatusCode());
        $body = json_decode($response->getBody(), true);
        $this->assertTrue($body['success']);
    }

    /**
     * U02: Uscita senza socio → 422.
     */
    public function testU02UscitaSenzaSocio(): void
    {
        $response = $this->post('/api/movimenti.php', [
            'tipo' => 'uscita',
            'data_movimento' => '2026-01-20',
            'righe' => [
                ['variante_id' => 2, 'quantita' => 1],
            ],
        ]);
        $this->assertEquals(422, $response->getStatusCode());
    }

    /**
     * U03: Uscita con tassa_sociale=true → prezzo_vendita=0.
     */
    public function testU03UscitaTassaSociale(): void
    {
        $response = $this->post('/api/movimenti.php', [
            'tipo' => 'uscita',
            'data_movimento' => '2026-01-20',
            'socio' => 'Luca Bianchi',
            'righe' => [
                ['variante_id' => 2, 'quantita' => 1, 'tassa_sociale' => true],
            ],
        ]);

        $this->assertEquals(201, $response->getStatusCode());
        $body = json_decode($response->getBody(), true);

        // Verify prezzo_vendita=0 on the row
        $mov = $this->get('/api/movimenti.php');
        $data = json_decode($mov->getBody(), true);
        foreach ($data['movimenti'] as $m) {
            if ($m['id'] == $body['testata_id']) {
                foreach ($m['righe'] as $r) {
                    $this->assertEquals(1, (int)$r['tassa_sociale']);
                    $this->assertEquals('0.00', $r['prezzo_vendita']);
                }
            }
        }
    }

    /**
     * U04: Uscita con prezzo_vendita override.
     */
    public function testU04UscitaPrezzoOverride(): void
    {
        $response = $this->post('/api/movimenti.php', [
            'tipo' => 'uscita',
            'data_movimento' => '2026-01-20',
            'socio' => 'Anna Verdi',
            'righe' => [
                ['variante_id' => 2, 'quantita' => 1, 'prezzo_vendita' => 50.00],
            ],
        ]);

        $this->assertEquals(201, $response->getStatusCode());
        $body = json_decode($response->getBody(), true);

        $mov = $this->get('/api/movimenti.php');
        $data = json_decode($mov->getBody(), true);
        foreach ($data['movimenti'] as $m) {
            if ($m['id'] == $body['testata_id']) {
                foreach ($m['righe'] as $r) {
                    $this->assertEquals('50.00', $r['prezzo_vendita']);
                }
            }
        }
    }

    /**
     * U05: Uscita che porta giacenza a zero.
     */
    public function testU05UscitaGiacenzaZero(): void
    {
        // Check current stock of Maglia L (started at 1, untouched so far)
        $mag = $this->get('/api/magazzino.php');
        $data = json_decode($mag->getBody(), true);
        $giacenzaL = 0;
        foreach ($data['articoli'] as $art) {
            if ($art['nome'] === 'Maglia Test') {
                foreach ($art['varianti'] as $v) {
                    if ($v['taglia'] === 'L') {
                        $giacenzaL = $v['giacenza'];
                    }
                }
            }
        }

        $response = $this->post('/api/movimenti.php', [
            'tipo' => 'uscita',
            'data_movimento' => '2026-01-20',
            'socio' => 'Test Socio Zero',
            'righe' => [
                ['variante_id' => 4, 'quantita' => $giacenzaL],  // Maglia L → 0
            ],
        ]);

        $this->assertEquals(201, $response->getStatusCode());

        // Verify giacenza=0
        $mag = $this->get('/api/magazzino.php');
        $data = json_decode($mag->getBody(), true);
        foreach ($data['articoli'] as $art) {
            if ($art['nome'] === 'Maglia Test') {
                foreach ($art['varianti'] as $v) {
                    if ($v['taglia'] === 'L') {
                        $this->assertEquals(0, $v['giacenza']);
                    }
                }
            }
        }

        // Verify not in problems
        $prob = $this->get('/api/problemi.php');
        $probData = json_decode($prob->getBody(), true);
        foreach ($probData['problemi'] as $p) {
            if ($p['tipo'] === 'giacenza_negativa' && ($p['variante_id'] ?? 0) === 4) {
                $this->fail('Giacenza zero should not be a problem');
            }
        }
    }

    /**
     * U06: Uscita che porta giacenza sotto zero (confermata con force=true).
     */
    public function testU06UscitaNegativaConfermata(): void
    {
        // Maglia XL has giacenza=0
        $response = $this->post('/api/movimenti.php', [
            'tipo' => 'uscita',
            'data_movimento' => '2026-01-20',
            'socio' => 'Test Socio Negativo',
            'force' => true,
            'righe' => [
                ['variante_id' => 5, 'quantita' => 1],  // Maglia XL: 0-1=-1
            ],
        ]);

        $this->assertEquals(201, $response->getStatusCode());

        // Verify negative stock in problemi
        $prob = $this->get('/api/problemi.php');
        $probData = json_decode($prob->getBody(), true);
        $found = false;
        foreach ($probData['problemi'] as $p) {
            if ($p['tipo'] === 'giacenza_negativa' && ($p['variante_id'] ?? 0) === 5) {
                $found = true;
                $this->assertEquals(-1, $p['giacenza']);
            }
        }
        $this->assertTrue($found, 'Negative stock should appear in problems');
    }

    /**
     * U07: Uscita che porta giacenza sotto zero (non confermata) → 409.
     */
    public function testU07UscitaNegativaNonConfermata(): void
    {
        // Maglia XS has giacenza=0
        $response = $this->post('/api/movimenti.php', [
            'tipo' => 'uscita',
            'data_movimento' => '2026-01-20',
            'socio' => 'Test Socio',
            'righe' => [
                ['variante_id' => 1, 'quantita' => 1],  // Maglia XS: 0-1=-1
            ],
        ]);

        $this->assertEquals(409, $response->getStatusCode());
        $body = json_decode($response->getBody(), true);
        $this->assertTrue($body['richiede_conferma']);
        $this->assertNotEmpty($body['varianti_problematiche']);
        $this->assertEquals(1, $body['varianti_problematiche'][0]['variante_id']);
        $this->assertEquals(-1, $body['varianti_problematiche'][0]['giacenza_risultante']);
    }

    /**
     * U08: Race condition — two simultaneous exits on giacenza=1 (simulated sequentially).
     * One succeeds, the other gets 409.
     */
    public function testU08RaceCondition(): void
    {
        // First set Guanti M to exactly 1
        // Guanti M (variante_id=7) started at 0, let's add 1
        $this->post('/api/movimenti.php', [
            'tipo' => 'entrata',
            'data_movimento' => '2026-01-20',
            'righe' => [
                ['variante_id' => 7, 'quantita' => 1],
            ],
        ]);

        // First exit: should succeed
        $response1 = $this->post('/api/movimenti.php', [
            'tipo' => 'uscita',
            'data_movimento' => '2026-01-20',
            'socio' => 'Race 1',
            'righe' => [
                ['variante_id' => 7, 'quantita' => 1],  // Guanti M: 1-1=0
            ],
        ]);
        $this->assertEquals(201, $response1->getStatusCode());

        // Second exit: stock is now 0, should get 409
        $response2 = $this->post('/api/movimenti.php', [
            'tipo' => 'uscita',
            'data_movimento' => '2026-01-20',
            'socio' => 'Race 2',
            'righe' => [
                ['variante_id' => 7, 'quantita' => 1],  // Guanti M: 0-1=-1
            ],
        ]);
        $this->assertEquals(409, $response2->getStatusCode());
    }

    /**
     * U09: Categoria socio opzionale — uscita senza categoria.
     */
    public function testU09CategoriaSocioOpzionale(): void
    {
        $response = $this->post('/api/movimenti.php', [
            'tipo' => 'uscita',
            'data_movimento' => '2026-01-20',
            'socio' => 'Socio Senza Categoria',
            'righe' => [
                ['variante_id' => 2, 'quantita' => 1],
            ],
        ]);

        $this->assertEquals(201, $response->getStatusCode());

        // Verify categoria_socio is null
        $body = json_decode($response->getBody(), true);
        $mov = $this->get('/api/movimenti.php');
        $data = json_decode($mov->getBody(), true);
        foreach ($data['movimenti'] as $m) {
            if ($m['id'] == $body['testata_id']) {
                $this->assertNull($m['categoria_socio_id']);
            }
        }
    }

    // ============================================================
    // STORICO S01–S07
    // ============================================================

    /**
     * S01: GET /api/movimenti restituisce tutti i movimenti ordinati per data DESC.
     */
    public function testS01ListaMovimenti(): void
    {
        $response = $this->get('/api/movimenti.php');
        $this->assertEquals(200, $response->getStatusCode());
        $data = json_decode($response->getBody(), true);
        $this->assertNotEmpty($data['movimenti']);
        $this->assertGreaterThan(0, $data['total']);
    }

    /**
     * S02: Risposta include righe per ogni testata.
     */
    public function testS02RigheIncluse(): void
    {
        $response = $this->get('/api/movimenti.php');
        $data = json_decode($response->getBody(), true);
        foreach ($data['movimenti'] as $m) {
            $this->assertArrayHasKey('righe', $m);
            $this->assertNotEmpty($m['righe']);
            foreach ($m['righe'] as $r) {
                $this->assertArrayHasKey('articolo_nome', $r);
                $this->assertArrayHasKey('taglia_etichetta', $r);
                $this->assertArrayHasKey('quantita', $r);
            }
        }
    }

    /**
     * S03: Filtro per tipo=uscita.
     */
    public function testS03FiltroTipo(): void
    {
        $response = $this->get('/api/movimenti.php', ['tipo' => 'uscita']);
        $data = json_decode($response->getBody(), true);
        foreach ($data['movimenti'] as $m) {
            $this->assertEquals('uscita', $m['tipo']);
        }
    }

    /**
     * S04: Filtro per articolo_id.
     */
    public function testS04FiltroArticolo(): void
    {
        $response = $this->get('/api/movimenti.php', ['articolo_id' => 1]);  // Maglia Test
        $data = json_decode($response->getBody(), true);
        $this->assertNotEmpty($data['movimenti']);
        foreach ($data['movimenti'] as $m) {
            $hasArticle = false;
            foreach ($m['righe'] as $r) {
                if ((int)$r['articolo_id'] === 1) {
                    $hasArticle = true;
                }
            }
            $this->assertTrue($hasArticle, 'Movement should contain rows for articolo_id=1');
        }
    }

    /**
     * S05: Filtro per intervallo date.
     */
    public function testS05FiltroDate(): void
    {
        $response = $this->get('/api/movimenti.php', ['da' => '2026-01-20', 'a' => '2026-01-20']);
        $data = json_decode($response->getBody(), true);
        foreach ($data['movimenti'] as $m) {
            $this->assertEquals('2026-01-20', $m['data_movimento']);
        }
    }

    /**
     * S06: Filtro per socio.
     */
    public function testS06FiltroSocio(): void
    {
        $response = $this->get('/api/movimenti.php', ['socio' => 'Mario']);
        $data = json_decode($response->getBody(), true);
        foreach ($data['movimenti'] as $m) {
            $this->assertStringContainsString('Mario', $m['socio']);
        }
    }

    /**
     * S07: Filtri combinati.
     */
    public function testS07FiltriCombinati(): void
    {
        $response = $this->get('/api/movimenti.php', [
            'tipo' => 'uscita',
            'da' => '2026-01-20',
            'a' => '2026-01-20',
        ]);
        $data = json_decode($response->getBody(), true);
        foreach ($data['movimenti'] as $m) {
            $this->assertEquals('uscita', $m['tipo']);
            $this->assertEquals('2026-01-20', $m['data_movimento']);
        }
    }

    // ============================================================
    // MODIFICA/ELIMINA R01–R04
    // ============================================================

    /**
     * R01: PUT modifica campi testuali.
     */
    public function testR01ModificaCampiTestuali(): void
    {
        // Create a movement first
        $resp = $this->post('/api/movimenti.php', [
            'tipo' => 'uscita',
            'data_movimento' => '2026-02-01',
            'socio' => 'Originale Socio',
            'note' => 'Note originali',
            'righe' => [
                ['variante_id' => 2, 'quantita' => 1],
            ],
        ]);
        $id = json_decode($resp->getBody(), true)['testata_id'];

        // Modify
        $response = $this->put("/api/movimenti.php?id=$id", [
            'socio' => 'Nuovo Socio',
            'note' => 'Note aggiornate',
            'categoria_socio_id' => 3,  // U11
        ]);
        $this->assertEquals(200, $response->getStatusCode());

        // Verify
        $mov = $this->get('/api/movimenti.php');
        $data = json_decode($mov->getBody(), true);
        foreach ($data['movimenti'] as $m) {
            if ((int)$m['id'] === $id) {
                $this->assertEquals('Nuovo Socio', $m['socio']);
                $this->assertEquals('Note aggiornate', $m['note']);
                $this->assertEquals(3, (int)$m['categoria_socio_id']);
            }
        }
    }

    /**
     * R02: PUT non permette modifica di quantità/variante nelle righe.
     */
    public function testR02PutNonModificaRighe(): void
    {
        // Create a movement
        $resp = $this->post('/api/movimenti.php', [
            'tipo' => 'entrata',
            'data_movimento' => '2026-02-08',
            'righe' => [
                ['variante_id' => 2, 'quantita' => 5],  // Maglia S +5
            ],
        ]);
        $this->assertEquals(201, $resp->getStatusCode());
        $id = json_decode($resp->getBody(), true)['testata_id'];

        // Get the riga id
        $movResp = $this->get('/api/movimenti.php');
        $movData = json_decode($movResp->getBody(), true);
        $rigaId = null;
        foreach ($movData['movimenti'] as $m) {
            if ((int)$m['id'] === $id) {
                $rigaId = (int)$m['righe'][0]['id'];
                break;
            }
        }
        $this->assertNotNull($rigaId);

        // Try to change quantita and variante_id via PUT
        $response = $this->put("/api/movimenti.php?id=$id", [
            'righe' => [
                [
                    'id' => $rigaId,
                    'quantita' => 999,      // Should be ignored
                    'variante_id' => 6,     // Should be ignored
                ],
            ],
        ]);
        $this->assertEquals(200, $response->getStatusCode());

        // Verify quantita and variante_id unchanged
        $movResp2 = $this->get('/api/movimenti.php');
        $movData2 = json_decode($movResp2->getBody(), true);
        foreach ($movData2['movimenti'] as $m) {
            if ((int)$m['id'] === $id) {
                foreach ($m['righe'] as $r) {
                    if ((int)$r['id'] === $rigaId) {
                        $this->assertEquals(5, (int)$r['quantita'],
                            'Quantita should not be modified by PUT');
                        $this->assertEquals(2, (int)$r['variante_id'],
                            'Variante_id should not be modified by PUT');
                    }
                }
            }
        }
    }

    /**
     * R03: DELETE elimina testata e righe, aggiorna giacenze.
     */
    public function testR03EliminaMovimento(): void
    {
        // Get current stock of Maglia M
        $mag = $this->get('/api/magazzino.php');
        $data = json_decode($mag->getBody(), true);
        $stockBefore = 0;
        foreach ($data['articoli'] as $art) {
            if ($art['nome'] === 'Maglia Test') {
                foreach ($art['varianti'] as $v) {
                    if ($v['taglia'] === 'M') {
                        $stockBefore = $v['giacenza'];
                    }
                }
            }
        }

        // Create an entry
        $resp = $this->post('/api/movimenti.php', [
            'tipo' => 'entrata',
            'data_movimento' => '2026-02-05',
            'righe' => [
                ['variante_id' => 3, 'quantita' => 10],  // Maglia M +10
            ],
        ]);
        $id = json_decode($resp->getBody(), true)['testata_id'];

        // Verify stock went up
        $mag = $this->get('/api/magazzino.php');
        $data = json_decode($mag->getBody(), true);
        foreach ($data['articoli'] as $art) {
            if ($art['nome'] === 'Maglia Test') {
                foreach ($art['varianti'] as $v) {
                    if ($v['taglia'] === 'M') {
                        $this->assertEquals($stockBefore + 10, $v['giacenza']);
                    }
                }
            }
        }

        // Delete the movement
        $response = $this->delete("/api/movimenti.php?id=$id");
        $this->assertEquals(200, $response->getStatusCode());

        // Verify stock went back down
        $mag = $this->get('/api/magazzino.php');
        $data = json_decode($mag->getBody(), true);
        foreach ($data['articoli'] as $art) {
            if ($art['nome'] === 'Maglia Test') {
                foreach ($art['varianti'] as $v) {
                    if ($v['taglia'] === 'M') {
                        $this->assertEquals($stockBefore, $v['giacenza']);
                    }
                }
            }
        }
    }

    /**
     * R04: DELETE che causa giacenza negativa procede con force=true.
     */
    public function testR04EliminaCausaNegativa(): void
    {
        // Create entry of 2 for Guanti L (giacenza=0)
        $resp = $this->post('/api/movimenti.php', [
            'tipo' => 'entrata',
            'data_movimento' => '2026-02-05',
            'righe' => [
                ['variante_id' => 8, 'quantita' => 2],  // Guanti L: 0+2=2
            ],
        ]);
        $entryId = json_decode($resp->getBody(), true)['testata_id'];

        // Create exit of 2 for Guanti L (giacenza=2, now 0)
        $this->post('/api/movimenti.php', [
            'tipo' => 'uscita',
            'data_movimento' => '2026-02-05',
            'socio' => 'Test R04',
            'righe' => [
                ['variante_id' => 8, 'quantita' => 2],  // Guanti L: 2-2=0
            ],
        ]);

        // Now delete the entry — would cause giacenza -2
        // Without force: 409
        $response = $this->delete("/api/movimenti.php?id=$entryId");
        $this->assertEquals(409, $response->getStatusCode());

        // With force: 200
        $response = $this->delete("/api/movimenti.php?id=$entryId", ['force' => true]);
        $this->assertEquals(200, $response->getStatusCode());

        // Verify negative stock in problems
        $prob = $this->get('/api/problemi.php');
        $probData = json_decode($prob->getBody(), true);
        $found = false;
        foreach ($probData['problemi'] as $p) {
            if ($p['tipo'] === 'giacenza_negativa' && ($p['variante_id'] ?? 0) === 8) {
                $found = true;
            }
        }
        $this->assertTrue($found, 'Negative stock should appear after forced delete');
    }
}
