<?php
/**
 * Authentication and authorization middleware.
 * Include this at the top of every protected endpoint.
 *
 * Provides: $pdo, $auth, $currentUserId, $currentUsername
 * Exits with 401 if not authenticated.
 * For mutating requests (POST/PUT/DELETE): exits with 403 if CSRF token is missing/invalid.
 *
 * Optional: set $requiredRole before including this file to enforce role check.
 */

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
    'gc_maxlifetime' => 7200, // 120 minutes
    'cookie_lifetime' => 0,   // Session cookie (expires on browser close)
];
if (!$isTest) {
    $sessionOptions['cookie_secure'] = true;
}

if (session_status() === PHP_SESSION_NONE) {
    session_start($sessionOptions);
}

require_once __DIR__ . '/db.php';
require_once __DIR__ . '/csrf.php';

$auth = new \Delight\Auth\Auth($pdo);

// Check session timeout (120 minutes of inactivity)
if (isset($_SESSION['last_activity']) && (time() - $_SESSION['last_activity'] > 7200)) {
    $auth->logOut();
    http_response_code(401);
    echo json_encode(['error' => 'Sessione scaduta. Effettua nuovamente il login.']);
    exit;
}
$_SESSION['last_activity'] = time();

// Check authentication
if (!$auth->isLoggedIn()) {
    http_response_code(401);
    echo json_encode(['error' => 'Non autenticato']);
    exit;
}

$currentUserId = $auth->getUserId();
$currentUsername = $auth->getUsername();

// Check role if required
if (isset($requiredRole) && !$auth->hasRole($requiredRole)) {
    http_response_code(403);
    echo json_encode(['error' => 'Accesso negato']);
    exit;
}

// CSRF validation for mutating requests
$method = $_SERVER['REQUEST_METHOD'];
$newCsrfToken = null;
if (in_array($method, ['POST', 'PUT', 'DELETE'])) {
    $newCsrfToken = csrf_validate();
    if ($newCsrfToken === false) {
        http_response_code(403);
        echo json_encode(['error' => 'CSRF token mancante o non valido']);
        exit;
    }
    // Send rotated token via header so it's always available, even on error responses
    header('X-CSRF-Token: ' . $newCsrfToken);
}
