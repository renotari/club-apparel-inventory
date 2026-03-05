<?php
/**
 * Test A01–A07: Autenticazione
 */

namespace Tests;

use GuzzleHttp\Client;
use GuzzleHttp\Cookie\CookieJar;

require_once __DIR__ . '/ApiTestCase.php';

class AuthTest extends ApiTestCase
{
    /**
     * A01: Login con credenziali corrette.
     * HTTP 200, sessione creata, ruolo restituito.
     */
    public function testA01LoginCorretto(): void
    {
        $client = $this->freshClient();
        $response = $client->post('/api/auth.php', [
            'json' => [
                'action' => 'login',
                'username' => 'test_admin',
                'password' => 'test1234',
            ],
        ]);

        $this->assertEquals(200, $response->getStatusCode());

        $body = json_decode($response->getBody(), true);
        $this->assertTrue($body['success']);
        $this->assertEquals('test_admin', $body['username']);
        $this->assertEquals('admin', $body['role']);
        $this->assertNotEmpty($body['csrf_token']);
        $this->assertNotEmpty($body['user_id']);
    }

    /**
     * A02: Login con password errata.
     * HTTP 401, nessuna sessione creata.
     */
    public function testA02LoginPasswordErrata(): void
    {
        $client = $this->freshClient();
        $response = $client->post('/api/auth.php', [
            'json' => [
                'action' => 'login',
                'username' => 'test_admin',
                'password' => 'password_sbagliata',
            ],
        ]);

        $this->assertEquals(401, $response->getStatusCode());

        $body = json_decode($response->getBody(), true);
        $this->assertEquals('Credenziali non valide', $body['error']);
    }

    /**
     * A03: Login con username inesistente.
     * HTTP 401, messaggio generico (nessuna distinzione username/password).
     */
    public function testA03LoginUsernameInesistente(): void
    {
        $client = $this->freshClient();
        $response = $client->post('/api/auth.php', [
            'json' => [
                'action' => 'login',
                'username' => 'utente_che_non_esiste',
                'password' => 'qualsiasi',
            ],
        ]);

        $this->assertEquals(401, $response->getStatusCode());

        $body = json_decode($response->getBody(), true);
        // Same generic message as wrong password — no distinction
        $this->assertEquals('Credenziali non valide', $body['error']);
    }

    /**
     * A04: Accesso endpoint protetto senza sessione.
     * HTTP 401 su ogni endpoint /api/*.
     */
    public function testA04AccessoSenzaSessione(): void
    {
        $client = $this->freshClient();

        // GET /api/magazzino.php — protected, requires auth
        $response = $client->get('/api/magazzino.php');
        $this->assertEquals(401, $response->getStatusCode());

        // GET /api/auth.php — session check
        $response = $client->get('/api/auth.php');
        $this->assertEquals(401, $response->getStatusCode());
    }

    /**
     * A05: Accesso endpoint admin con ruolo magazziniere.
     * HTTP 403 su POST /api/articoli.php.
     */
    public function testA05AccessoAdminConMagazziniere(): void
    {
        $jar = new CookieJar();
        $client = new Client([
            'base_uri' => self::$baseUrl,
            'cookies' => $jar,
            'http_errors' => false,
        ]);

        // Login as magazziniere
        $response = $client->post('/api/auth.php', [
            'json' => [
                'action' => 'login',
                'username' => 'test_magazziniere',
                'password' => 'test1234',
            ],
        ]);
        $this->assertEquals(200, $response->getStatusCode());
        $body = json_decode($response->getBody(), true);
        $this->assertEquals('magazziniere', $body['role']);
        $csrfToken = $body['csrf_token'];

        // POST /api/articoli.php — admin only
        $response = $client->post('/api/articoli.php', [
            'json' => [
                'csrf_token' => $csrfToken,
                'nome' => 'Test',
            ],
        ]);
        $this->assertEquals(403, $response->getStatusCode());
    }

    /**
     * A06: Richiesta mutante senza CSRF token.
     * HTTP 403.
     */
    public function testA06RichiestaSenzaCsrf(): void
    {
        $jar = new CookieJar();
        $client = new Client([
            'base_uri' => self::$baseUrl,
            'cookies' => $jar,
            'http_errors' => false,
        ]);

        // Login as admin
        $response = $client->post('/api/auth.php', [
            'json' => [
                'action' => 'login',
                'username' => 'test_admin',
                'password' => 'test1234',
            ],
        ]);
        $this->assertEquals(200, $response->getStatusCode());

        // POST /api/articoli.php WITHOUT csrf_token
        $response = $client->post('/api/articoli.php', [
            'json' => [
                'nome' => 'Test senza CSRF',
            ],
        ]);
        $this->assertEquals(403, $response->getStatusCode());

        $body = json_decode($response->getBody(), true);
        $this->assertStringContainsString('CSRF', $body['error']);
    }

    /**
     * A07: Logout.
     * HTTP 200, sessione distrutta, successivo accesso restituisce 401.
     */
    public function testA07Logout(): void
    {
        $jar = new CookieJar();
        $client = new Client([
            'base_uri' => self::$baseUrl,
            'cookies' => $jar,
            'http_errors' => false,
        ]);

        // Login
        $response = $client->post('/api/auth.php', [
            'json' => [
                'action' => 'login',
                'username' => 'test_admin',
                'password' => 'test1234',
            ],
        ]);
        $this->assertEquals(200, $response->getStatusCode());
        $loginBody = json_decode($response->getBody(), true);
        $csrfToken = $loginBody['csrf_token'];

        // Verify session is active
        $response = $client->get('/api/auth.php');
        $this->assertEquals(200, $response->getStatusCode());

        // Logout
        $response = $client->post('/api/auth.php', [
            'json' => ['action' => 'logout', 'csrf_token' => $csrfToken],
        ]);
        $this->assertEquals(200, $response->getStatusCode());

        // Verify session is destroyed
        $response = $client->get('/api/auth.php');
        $this->assertEquals(401, $response->getStatusCode());
    }
}
