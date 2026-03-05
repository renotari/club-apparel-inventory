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

function csrf_validate(): bool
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

    return hash_equals($_SESSION['csrf_token'], $token);
}
