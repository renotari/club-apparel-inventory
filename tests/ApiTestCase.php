<?php

namespace Tests;

use GuzzleHttp\Client;
use GuzzleHttp\Cookie\CookieJar;
use PHPUnit\Framework\TestCase;

class ApiTestCase extends TestCase
{
    protected static Client $http;
    protected static CookieJar $cookieJar;
    protected static string $baseUrl;
    public static function setUpBeforeClass(): void
    {
        // Reset DB before each test class for clean state
        self::resetDb();

        self::$baseUrl = getenv('APP_URL') ?: 'http://localhost:8080';
        self::$cookieJar = new CookieJar();
        self::$http = new Client([
            'base_uri' => self::$baseUrl,
            'cookies' => self::$cookieJar,
            'http_errors' => false,
        ]);
    }

    /**
     * Login as a specific user and return the CSRF token.
     */
    protected function login(string $username = 'test_admin', string $password = 'test1234'): string
    {
        $response = self::$http->post('/api/auth.php', [
            'json' => [
                'action' => 'login',
                'username' => $username,
                'password' => $password,
            ],
        ]);

        $this->assertEquals(200, $response->getStatusCode(),
            "Login failed for $username: " . $response->getBody());

        $body = json_decode($response->getBody(), true);
        return $body['csrf_token'] ?? '';
    }

    /**
     * Logout the current session.
     */
    protected function logout(): void
    {
        self::$http->post('/api/auth.php', [
            'json' => ['action' => 'logout'],
        ]);
    }

    /**
     * Create a fresh Guzzle client with a new cookie jar (new session).
     */
    protected function freshClient(): Client
    {
        return new Client([
            'base_uri' => self::$baseUrl,
            'cookies' => new CookieJar(),
            'http_errors' => false,
        ]);
    }

    /**
     * Helper: perform GET request.
     */
    protected function apiGet(string $uri, array $query = []): \Psr\Http\Message\ResponseInterface
    {
        return self::$http->get($uri, ['query' => $query]);
    }

    /**
     * Helper: perform POST request with JSON body and CSRF token.
     */
    protected function apiPost(string $uri, array $data, string $csrfToken = ''): \Psr\Http\Message\ResponseInterface
    {
        if ($csrfToken) {
            $data['csrf_token'] = $csrfToken;
        }
        return self::$http->post($uri, ['json' => $data]);
    }

    /**
     * Helper: perform PUT request with JSON body and CSRF token.
     */
    protected function apiPut(string $uri, array $data, string $csrfToken = ''): \Psr\Http\Message\ResponseInterface
    {
        if ($csrfToken) {
            $data['csrf_token'] = $csrfToken;
        }
        return self::$http->put($uri, ['json' => $data]);
    }

    /**
     * Helper: perform DELETE request with JSON body and CSRF token.
     */
    protected function apiDelete(string $uri, array $data = [], string $csrfToken = ''): \Psr\Http\Message\ResponseInterface
    {
        if ($csrfToken) {
            $data['csrf_token'] = $csrfToken;
        }
        return self::$http->delete($uri, ['json' => $data]);
    }

    /**
     * Reset the test database.
     */
    protected static function resetDb(): void
    {
        require_once __DIR__ . '/../config/test.php';
        require_once __DIR__ . '/../vendor/autoload.php';

        $host = getenv('DB_HOST') ?: 'db';
        $port = getenv('DB_PORT') ?: '3306';
        $dbName = getenv('DB_NAME') ?: 'magazzino_test';
        $user = getenv('DB_USER') ?: 'magazzino';
        $pass = getenv('DB_PASS') ?: '';

        $pdo = new \PDO(
            "mysql:host=$host;port=$port;charset=utf8mb4",
            $user,
            $pass,
            [\PDO::ATTR_ERRMODE => \PDO::ERRMODE_EXCEPTION]
        );

        $pdo->exec("DROP DATABASE IF EXISTS `$dbName`");
        $pdo->exec("CREATE DATABASE `$dbName` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci");
        $pdo->exec("USE `$dbName`");

        $schema = file_get_contents(__DIR__ . '/../sql/schema.sql');
        foreach (array_filter(array_map('trim', explode(';', $schema))) as $stmt) {
            $pdo->exec($stmt);
        }

        $seed = file_get_contents(__DIR__ . '/../sql/seed_test.sql');
        foreach (array_filter(array_map('trim', explode(';', $seed))) as $stmt) {
            $pdo->exec($stmt);
        }

        // Create test users via delight-im/PHP-Auth
        $pdo->exec("USE `$dbName`");
        $auth = new \Delight\Auth\Auth($pdo);
        $adminId = $auth->admin()->createUser(
            'admin@test.interno',
            'test1234',
            'test_admin'
        );
        $auth->admin()->addRoleForUserById(
            $adminId,
            \Delight\Auth\Role::ADMIN
        );
        $auth->admin()->createUser(
            'magazziniere@test.interno',
            'test1234',
            'test_magazziniere'
        );
    }
}
