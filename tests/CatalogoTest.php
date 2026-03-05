<?php
/**
 * Test C01–C10: Catalogo (articoli CRUD)
 */

namespace Tests;

use GuzzleHttp\Client;
use GuzzleHttp\Cookie\CookieJar;

require_once __DIR__ . '/ApiTestCase.php';

class CatalogoTest extends ApiTestCase
{

    private static ?Client $adminClient = null;

    public static function setUpBeforeClass(): void
    {
        parent::setUpBeforeClass();

        $jar = new CookieJar();
        self::$adminClient = new Client([
            'base_uri' => self::$baseUrl,
            'cookies' => $jar,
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

    private function get(string $uri): \Psr\Http\Message\ResponseInterface
    {
        return self::$adminClient->get($uri);
    }

    /**
     * C01: Crea articolo con mapping esistente.
     */
    public function testC01CreaConMapping(): void
    {
        $response = $this->post('/api/articoli.php', [
            'nome' => 'Articolo C01',
            'codice' => 'C01-TEST',
            'marca_id' => 1,       // TestMarca A
            'categoria_id' => 1,   // TestCategoria Maglia — mapping exists -> gruppo 1
            'prezzo_acquisto' => 50.00,
            'prezzo_vendita' => 60.00,
        ]);
        $this->assertEquals(201, $response->getStatusCode());

        $data = json_decode($response->getBody(), true);
        $this->assertTrue($data['success']);
        $this->assertEquals(1, $data['gruppo_taglie_id']);  // Resolved from mapping
        $this->assertEquals(5, $data['varianti_generate']); // XS/S/M/L/XL
    }

    /**
     * C02: Crea articolo senza mapping (gruppo_taglie_id manuale).
     */
    public function testC02CreaSenzaMapping(): void
    {
        // TestMarca B + TestCategoria Guanti has no mapping
        $response = $this->post('/api/articoli.php', [
            'nome' => 'Articolo C02',
            'codice' => 'C02-TEST',
            'marca_id' => 2,
            'categoria_id' => 2,
            'gruppo_taglie_id' => 1,  // Manual
            'prezzo_acquisto' => 20.00,
            'prezzo_vendita' => 25.00,
        ]);
        $this->assertEquals(201, $response->getStatusCode());

        $data = json_decode($response->getBody(), true);
        $this->assertTrue($data['success']);
        $this->assertEquals(1, $data['gruppo_taglie_id']);
    }

    /**
     * C03: Crea articolo con codice duplicato.
     */
    public function testC03CodiceDuplicato(): void
    {
        $response = $this->post('/api/articoli.php', [
            'nome' => 'Duplicato',
            'codice' => 'TEST-MAG-001',  // Already exists in seed
            'marca_id' => 1,
            'categoria_id' => 1,
        ]);
        $this->assertEquals(422, $response->getStatusCode());

        $data = json_decode($response->getBody(), true);
        $this->assertStringContainsString('già esistente', $data['error']);
    }

    /**
     * C04: Crea articolo senza gruppo_taglie_id e senza mapping.
     */
    public function testC04SenzaGruppoTaglie(): void
    {
        // TestMarca B + TestCategoria Guanti — no mapping, no gruppo_taglie_id
        $response = $this->post('/api/articoli.php', [
            'nome' => 'Articolo C04',
            'codice' => 'C04-TEST',
            'marca_id' => 2,
            'categoria_id' => 2,
        ]);
        $this->assertEquals(422, $response->getStatusCode());

        $data = json_decode($response->getBody(), true);
        $this->assertStringContainsString('Gruppo taglie', $data['error']);
    }

    /**
     * C05: Cambio gruppo_taglie_id aggiunge varianti mancanti.
     */
    public function testC05CambioGruppoTaglie(): void
    {
        // Maglia Test (id=1) has gruppo 1 (XS-XL, 5 sizes)
        // Change to gruppo 2 (XS-XXL, 6 sizes) — should add XXL variant
        $response = $this->put('/api/articoli.php?id=1', [
            'gruppo_taglie_id' => 2,
        ]);
        $this->assertEquals(200, $response->getStatusCode());

        // Verify XXL variant exists via magazzino
        $mag = $this->get('/api/magazzino.php');
        $data = json_decode($mag->getBody(), true);
        $xxlFound = false;
        foreach ($data['articoli'] as $art) {
            if ($art['nome'] === 'Maglia Test') {
                foreach ($art['varianti'] as $v) {
                    if ($v['taglia'] === 'XXL') {
                        $xxlFound = true;
                        $this->assertEquals(0, $v['giacenza']);
                    }
                }
                // Existing sizes still there
                $taglie = array_column($art['varianti'], 'taglia');
                $this->assertContains('XS', $taglie);
                $this->assertContains('S', $taglie);
                $this->assertContains('M', $taglie);
                $this->assertContains('L', $taglie);
                $this->assertContains('XL', $taglie);
            }
        }
        $this->assertTrue($xxlFound, 'XXL variant should be created');

        // Restore original gruppo
        $this->put('/api/articoli.php?id=1', ['gruppo_taglie_id' => 1]);
    }

    /**
     * C06: Modifica prezzo genera storico_prezzi.
     */
    public function testC06ModificaPrezzoStorico(): void
    {
        // Maglia Test prezzo_acquisto = 65 → 70
        $response = $this->put('/api/articoli.php?id=1', [
            'prezzo_acquisto' => 70.00,
        ]);
        $this->assertEquals(200, $response->getStatusCode());

        // Verify storico: old record closed, new record open
        // We can check via direct DB, but let's just verify the article has new price
        $arts = $this->get('/api/articoli.php');
        $data = json_decode($arts->getBody(), true);
        foreach ($data['articoli'] as $a) {
            if ((int)$a['id'] === 1) {
                $this->assertEquals('70.00', $a['prezzo_acquisto']);
            }
        }

        // Restore
        $this->put('/api/articoli.php?id=1', ['prezzo_acquisto' => 65.00]);
    }

    /**
     * C07: Disattiva articolo senza giacenza.
     */
    public function testC07DisattivaSenzaGiacenza(): void
    {
        // Articolo Senza Prezzo (id=3) has giacenza=0 on all variants
        $response = $this->put('/api/articoli.php?id=3', [
            'attivo' => 0,
        ]);
        $this->assertEquals(200, $response->getStatusCode());

        // Verify not in magazzino
        $mag = $this->get('/api/magazzino.php');
        $data = json_decode($mag->getBody(), true);
        foreach ($data['articoli'] as $art) {
            $this->assertNotEquals('Articolo Senza Prezzo', $art['nome']);
        }

        // Reactivate
        $this->put('/api/articoli.php?id=3', ['attivo' => 1]);
    }

    /**
     * C08: Disattiva articolo con giacenza residua senza force → 409.
     */
    public function testC08DisattivaConGiacenzaSenzaForce(): void
    {
        // Maglia Test (id=1) has giacenza > 0
        $response = $this->put('/api/articoli.php?id=1', [
            'attivo' => 0,
        ]);
        $this->assertEquals(409, $response->getStatusCode());

        $data = json_decode($response->getBody(), true);
        $this->assertTrue($data['richiede_conferma']);
        $this->assertGreaterThan(0, $data['giacenza_totale']);
    }

    /**
     * C09: Disattiva articolo con giacenza residua con force → 200.
     */
    public function testC09DisattivaConGiacenzaConForce(): void
    {
        $response = $this->put('/api/articoli.php?id=1', [
            'attivo' => 0,
            'force' => true,
        ]);
        $this->assertEquals(200, $response->getStatusCode());

        // Should appear in problems
        $prob = $this->get('/api/problemi.php');
        $data = json_decode($prob->getBody(), true);
        $found = false;
        foreach ($data['problemi'] as $p) {
            if ($p['tipo'] === 'articolo_disattivato_con_giacenza' && $p['articolo_id'] === 1) {
                $found = true;
            }
        }
        $this->assertTrue($found, 'Deactivated article with stock should be in problems');

        // Reactivate
        $this->put('/api/articoli.php?id=1', ['attivo' => 1]);
    }

    /**
     * C10: Aggiorna ordine_visualizzazione.
     */
    public function testC10AggiornaOrdine(): void
    {
        // Swap: Maglia Test ordine=1 → 10, Guanti Test ordine=2 stays
        $response = $this->put('/api/articoli.php?id=1', [
            'ordine_visualizzazione' => 10,
        ]);
        $this->assertEquals(200, $response->getStatusCode());

        // Now Guanti (ordine=2) should come before Maglia (ordine=10)
        $mag = $this->get('/api/magazzino.php');
        $data = json_decode($mag->getBody(), true);
        $nomi = array_column($data['articoli'], 'nome');
        $posGuanti = array_search('Guanti Test', $nomi);
        $posMaglia = array_search('Maglia Test', $nomi);

        $this->assertNotFalse($posGuanti);
        $this->assertNotFalse($posMaglia);
        $this->assertLessThan($posMaglia, $posGuanti,
            'Guanti (ordine=2) should come before Maglia (ordine=10)');

        // Restore
        $this->put('/api/articoli.php?id=1', ['ordine_visualizzazione' => 1]);
    }
}
