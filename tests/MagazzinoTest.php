<?php
/**
 * Test M01–M05: Giacenze e Magazzino
 */

namespace Tests;

use GuzzleHttp\Client;
use GuzzleHttp\Cookie\CookieJar;

require_once __DIR__ . '/ApiTestCase.php';

class MagazzinoTest extends ApiTestCase
{

    private static ?Client $adminClient = null;

    private static function extractCsrf(\Psr\Http\Message\ResponseInterface $response): void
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

    /**
     * M01: GET /api/magazzino restituisce articoli con giacenze nell'ordine configurato.
     */
    public function testM01MagazzinoConGiacenze(): void
    {
        $response = self::$adminClient->get('/api/magazzino.php');
        $this->assertEquals(200, $response->getStatusCode());

        $data = json_decode($response->getBody(), true);
        $this->assertArrayHasKey('articoli', $data);
        $this->assertNotEmpty($data['articoli']);

        // Check Maglia Test present with correct seed stock
        $magliaTrovata = false;
        foreach ($data['articoli'] as $art) {
            if ($art['nome'] === 'Maglia Test') {
                $magliaTrovata = true;
                $stockByTaglia = [];
                foreach ($art['varianti'] as $v) {
                    $stockByTaglia[$v['taglia']] = $v['giacenza'];
                }
                $this->assertEquals(5, $stockByTaglia['S']);
                $this->assertEquals(3, $stockByTaglia['M']);
                $this->assertEquals(1, $stockByTaglia['L']);
            }
        }
        $this->assertTrue($magliaTrovata, 'Maglia Test not found in magazzino');
    }

    /**
     * M02: Giacenze riflettono i movimenti registrati.
     */
    public function testM02GiacenzaDopoMovimento(): void
    {
        // Add 3 to Maglia M
        $response = self::$adminClient->post('/api/movimenti.php', [
            'json' => [
                'csrf_token' => self::$csrfToken,
                'tipo' => 'entrata',
                'data_movimento' => '2026-01-25',
                'righe' => [
                    ['variante_id' => 3, 'quantita' => 3],
                ],
            ],
        ]);
        self::extractCsrf($response);
        $this->assertEquals(201, $response->getStatusCode());

        // Check magazzino: M should be 6
        $response = self::$adminClient->get('/api/magazzino.php');
        $data = json_decode($response->getBody(), true);
        foreach ($data['articoli'] as $art) {
            if ($art['nome'] === 'Maglia Test') {
                foreach ($art['varianti'] as $v) {
                    if ($v['taglia'] === 'M') {
                        $this->assertEquals(6, $v['giacenza']);
                    }
                }
            }
        }
    }

    /**
     * M03: Totale CHF esclude varianti senza prezzo.
     */
    public function testM03TotaleCHFEscludeNullPrezzo(): void
    {
        $response = self::$adminClient->get('/api/magazzino.php');
        $data = json_decode($response->getBody(), true);

        $this->assertArrayHasKey('totale_chf', $data);
        $this->assertArrayHasKey('varianti_senza_prezzo', $data);
        $this->assertGreaterThan(0, $data['totale_chf']);
    }

    /**
     * M04: Articolo disattivato non appare in /api/magazzino.
     */
    public function testM04ArticoloDisattivatoNonVisibile(): void
    {
        // Deactivate Guanti Test
        $response = self::$adminClient->put('/api/articoli.php?id=2', [
            'json' => [
                'csrf_token' => self::$csrfToken,
                'attivo' => 0,
                'force' => true,
            ],
        ]);
        self::extractCsrf($response);

        $response = self::$adminClient->get('/api/magazzino.php');
        $data = json_decode($response->getBody(), true);
        foreach ($data['articoli'] as $art) {
            $this->assertNotEquals('Guanti Test', $art['nome'],
                'Deactivated article should not appear in magazzino');
        }

        // Reactivate
        $response = self::$adminClient->put('/api/articoli.php?id=2', [
            'json' => [
                'csrf_token' => self::$csrfToken,
                'attivo' => 1,
            ],
        ]);
        self::extractCsrf($response);
    }

    /**
     * M05: Ordine visualizzazione rispettato.
     */
    public function testM05OrdineVisualizzazione(): void
    {
        $response = self::$adminClient->get('/api/magazzino.php');
        $data = json_decode($response->getBody(), true);

        $nomi = array_column($data['articoli'], 'nome');
        $posMaglia = array_search('Maglia Test', $nomi);
        $posGuanti = array_search('Guanti Test', $nomi);

        $this->assertNotFalse($posMaglia);
        $this->assertNotFalse($posGuanti);
        $this->assertLessThan($posGuanti, $posMaglia,
            'Maglia Test (ordine=1) should come before Guanti Test (ordine=2)');
    }
}
