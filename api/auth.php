<?php
/**
 * Authentication endpoint.
 * POST /api/auth.php  { action: "login", username: "...", password: "..." }
 * POST /api/auth.php  { action: "logout" }
 * GET  /api/auth.php  -> returns current user info (session check)
 */

require_once __DIR__ . '/../vendor/autoload.php';

// Security headers
header('Content-Type: application/json; charset=utf-8');
header('X-Frame-Options: DENY');
header('X-Content-Type-Options: nosniff');
header('Referrer-Policy: strict-origin-when-cross-origin');
header('Strict-Transport-Security: max-age=31536000; includeSubDomains');

// Session configuration
$isTest = getenv('APP_ENV') === 'test';
$sessionOptions = [
    'cookie_httponly' => true,
    'cookie_samesite' => 'Strict',
    'gc_maxlifetime' => 7200,
    'cookie_lifetime' => 0,
];
if (!$isTest) {
    $sessionOptions['cookie_secure'] = true;
}

if (session_status() === PHP_SESSION_NONE) {
    session_start($sessionOptions);
}

require_once __DIR__ . '/../includes/db.php';
require_once __DIR__ . '/../includes/csrf.php';

$auth = new \Delight\Auth\Auth($pdo);

$method = $_SERVER['REQUEST_METHOD'];

if ($method === 'GET') {
    // Session check / "me" endpoint
    if (!$auth->isLoggedIn()) {
        http_response_code(401);
        echo json_encode(['error' => 'Non autenticato']);
        exit;
    }

    echo json_encode([
        'user_id' => $auth->getUserId(),
        'username' => $auth->getUsername(),
        'role' => $auth->hasRole(\Delight\Auth\Role::ADMIN) ? 'admin' : 'magazziniere',
        'csrf_token' => $_SESSION['csrf_token'] ?? null,
    ]);
    exit;
}

if ($method === 'POST') {
    $input = json_decode(file_get_contents('php://input'), true);
    $action = $input['action'] ?? '';

    if ($action === 'login') {
        $username = trim($input['username'] ?? '');
        $password = $input['password'] ?? '';

        if (!$username || !$password) {
            http_response_code(422);
            echo json_encode(['error' => 'Username e password obbligatori']);
            exit;
        }

        try {
            $auth->loginWithUsername($username, $password);

            // Regenerate session ID (delight-im/PHP-Auth does this internally)
            $_SESSION['last_activity'] = time();

            // Generate CSRF token
            $csrfToken = csrf_generate();

            echo json_encode([
                'success' => true,
                'user_id' => $auth->getUserId(),
                'username' => $auth->getUsername(),
                'role' => $auth->hasRole(\Delight\Auth\Role::ADMIN) ? 'admin' : 'magazziniere',
                'csrf_token' => $csrfToken,
            ]);
        } catch (\Delight\Auth\InvalidPasswordException $e) {
            http_response_code(401);
            echo json_encode(['error' => 'Credenziali non valide']);
        } catch (\Delight\Auth\UnknownUsernameException $e) {
            http_response_code(401);
            echo json_encode(['error' => 'Credenziali non valide']);
        } catch (\Delight\Auth\AttemptCancelledException $e) {
            http_response_code(401);
            echo json_encode(['error' => 'Credenziali non valide']);
        } catch (\Delight\Auth\TooManyRequestsException $e) {
            http_response_code(429);
            echo json_encode(['error' => 'Troppi tentativi. Riprova più tardi.']);
        }
        exit;
    }

    if ($action === 'logout') {
        if (csrf_validate() === false) {
            http_response_code(403);
            echo json_encode(['error' => 'CSRF token mancante o non valido']);
            exit;
        }
        try {
            $auth->logOut();
        } catch (\Delight\Auth\NotLoggedInException $e) {
            // Ignore — already logged out
        }
        // Destroy session completely
        $_SESSION = [];
        if (ini_get('session.use_cookies')) {
            $params = session_get_cookie_params();
            setcookie(session_name(), '', time() - 42000,
                $params['path'], $params['domain'],
                $params['secure'], $params['httponly']
            );
        }
        session_destroy();

        echo json_encode(['success' => true]);
        exit;
    }

    http_response_code(400);
    echo json_encode(['error' => 'Azione non valida']);
    exit;
}

http_response_code(405);
echo json_encode(['error' => 'Metodo non consentito']);
