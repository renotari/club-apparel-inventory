<?php
/**
 * CSRF token management.
 * Requires an active session.
 */

function csrf_generate(): string
{
    $token = bin2hex(random_bytes(32));
    $_SESSION['csrf_token'] = $token;
    return $token;
}

/**
 * Validate CSRF token and rotate it on success.
 * Returns the new token string on success, or false on failure.
 */
function csrf_validate(): string|false
{
    // Read token from JSON body or X-CSRF-Token header
    $token = null;

    $input = json_decode(file_get_contents('php://input'), true);
    if (isset($input['csrf_token'])) {
        $token = $input['csrf_token'];
    } elseif (isset($_SERVER['HTTP_X_CSRF_TOKEN'])) {
        $token = $_SERVER['HTTP_X_CSRF_TOKEN'];
    }

    if (!$token || !isset($_SESSION['csrf_token'])) {
        return false;
    }

    if (!hash_equals($_SESSION['csrf_token'], $token)) {
        return false;
    }

    // Rotate token after successful validation
    $newToken = bin2hex(random_bytes(32));
    $_SESSION['csrf_token'] = $newToken;
    return $newToken;
}
