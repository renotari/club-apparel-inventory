<?php
// Carica .env.test se presente
$envFile = __DIR__ . '/../.env.test';
if (file_exists($envFile)) {
    foreach (file($envFile, FILE_IGNORE_NEW_LINES | FILE_SKIP_EMPTY_LINES) as $line) {
        if (str_starts_with($line, '#')) continue;
        [$key, $value] = explode('=', $line, 2);
        // Don't override env vars already set (e.g. by Docker)
        if (getenv($key) === false) {
            putenv("$key=$value");
        }
    }
}
