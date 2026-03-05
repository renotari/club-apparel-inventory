<?php
/**
 * Test P01–P06: Pannello Problemi
 */

namespace Tests;

use GuzzleHttp\Client;
use GuzzleHttp\Cookie\CookieJar;

require_once __DIR__ . '/ApiTestCase.php';

class ProblemiTest extends ApiTestCase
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
     * P01: Nessun problema con dati corretti (seed pulito).
     */
    public function testP01NessunProblema(): void
    {
        $response = self::$adminClient->get('/api/problemi.php');
        $this->assertEquals(200, $response->getStatusCode());
        $data = json_decode($response->getBody(), true);
        $this->assertArrayHasKey('problemi', $data);
        $this->assertArrayHasKey('count', $data);
        // Seed has no negative stock and no deactivated articles with stock
        // But Articolo Senza Prezzo has giacenza=0, so no prezzo_mancante problem
        $this->assertEquals(0, $data['count']);
    }

    /**
     * P02: Giacenza negativa segnalata.
     */
    public function testP02GiacenzaNegativa(): void
    {
        // Create exit that goes negative (force)
        $response = self::$adminClient->post('/api/movimenti.php', [
            'json' => [
                'csrf_token' => self::$csrfToken,
                'tipo' => 'uscita',
                'data_movimento' => '2026-02-10',
                'socio' => 'Test P02',
                'force' => true,
                'righe' => [
                    ['variante_id' => 1, 'quantita' => 1],  // Maglia XS: 0-1=-1
                ],
            ],
        ]);
        self::extractCsrf($response);
        $this->assertEquals(201, $response->getStatusCode());

        // Check problems
        $response = self::$adminClient->get('/api/problemi.php');
        $data = json_decode($response->getBody(), true);
        $found = false;
        foreach ($data['problemi'] as $p) {
            if ($p['tipo'] === 'giacenza_negativa' && $p['variante_id'] === 1) {
                $found = true;
                $this->assertEquals(-1, $p['giacenza']);
            }
        }
        $this->assertTrue($found, 'Negative stock problem should be reported');
    }

    /**
     * P03: Articolo disattivato con giacenza residua.
     */
    public function testP03ArticoloDisattivatoConGiacenza(): void
    {
        // Deactivate Maglia Test (has stock)
        $response = self::$adminClient->put('/api/articoli.php?id=1', [
            'json' => [
                'csrf_token' => self::$csrfToken,
                'attivo' => 0,
                'force' => true,
            ],
        ]);
        self::extractCsrf($response);

        $response = self::$adminClient->get('/api/problemi.php');
        $data = json_decode($response->getBody(), true);
        $found = false;
        foreach ($data['problemi'] as $p) {
            if ($p['tipo'] === 'articolo_disattivato_con_giacenza' && $p['articolo_id'] === 1) {
                $found = true;
            }
        }
        $this->assertTrue($found, 'Deactivated article with stock should be reported');

        // Reactivate
        $response = self::$adminClient->put('/api/articoli.php?id=1', [
            'json' => [
                'csrf_token' => self::$csrfToken,
                'attivo' => 1,
            ],
        ]);
        self::extractCsrf($response);
    }

    /**
     * P04: Variante senza prezzo con giacenza > 0.
     */
    public function testP04PrezzMancante(): void
    {
        // Add stock to Articolo Senza Prezzo
        $response = self::$adminClient->post('/api/movimenti.php', [
            'json' => [
                'csrf_token' => self::$csrfToken,
                'tipo' => 'entrata',
                'data_movimento' => '2026-02-10',
                'righe' => [
                    ['variante_id' => 9, 'quantita' => 1],  // Articolo Senza Prezzo S
                ],
            ],
        ]);
        self::extractCsrf($response);

        $response = self::$adminClient->get('/api/problemi.php');
        $data = json_decode($response->getBody(), true);
        $found = false;
        foreach ($data['problemi'] as $p) {
            if ($p['tipo'] === 'prezzo_mancante' && $p['variante_id'] === 9) {
                $found = true;
            }
        }
        $this->assertTrue($found, 'Variant without price should be reported when stock > 0');
    }

    /**
     * P05: Problema risolto scompare dalla lista.
     */
    public function testP05ProblemaRisolto(): void
    {
        // Fix the negative stock from P02 by adding 2 to Maglia XS
        $response = self::$adminClient->post('/api/movimenti.php', [
            'json' => [
                'csrf_token' => self::$csrfToken,
                'tipo' => 'entrata',
                'data_movimento' => '2026-02-10',
                'righe' => [
                    ['variante_id' => 1, 'quantita' => 2],  // Maglia XS: -1+2=1
                ],
            ],
        ]);
        self::extractCsrf($response);

        $response = self::$adminClient->get('/api/problemi.php');
        $data = json_decode($response->getBody(), true);
        $stillNegative = false;
        foreach ($data['problemi'] as $p) {
            if ($p['tipo'] === 'giacenza_negativa' && ($p['variante_id'] ?? 0) === 1) {
                $stillNegative = true;
            }
        }
        $this->assertFalse($stillNegative, 'Resolved negative stock should not appear in problems');
    }

    /**
     * P06: Conteggio problemi coerente.
     */
    public function testP06ConteggioCoerente(): void
    {
        $response = self::$adminClient->get('/api/problemi.php');
        $data = json_decode($response->getBody(), true);
        $this->assertEquals(count($data['problemi']), $data['count']);
    }
}
