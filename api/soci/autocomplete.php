<?php
/**
 * Soci autocomplete endpoint.
 * GET ?q=... — valori distinti del campo socio che contengono la stringa q
 */

require_once __DIR__ . '/../../vendor/autoload.php';

$method = $_SERVER['REQUEST_METHOD'];

require_once __DIR__ . '/../../includes/auth_check.php';

if ($method !== 'GET') {
    http_response_code(405);
    echo json_encode(['error' => 'Metodo non consentito']);
    exit;
}

$q = trim($_GET['q'] ?? '');
if (strlen($q) < 2) {
    echo json_encode(['soci' => []]);
    exit;
}

$stmt = $pdo->prepare(
    "SELECT DISTINCT socio FROM movimenti_testata
     WHERE socio LIKE :q AND socio IS NOT NULL AND socio != ''
     ORDER BY socio LIMIT 20"
);
$escapedQ = str_replace(['%', '_'], ['\\%', '\\_'], $q);
$stmt->execute([':q' => "%$escapedQ%"]);
$soci = $stmt->fetchAll(PDO::FETCH_COLUMN);

echo json_encode(['soci' => $soci]);
