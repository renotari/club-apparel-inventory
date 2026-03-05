<?php
/**
 * Ricalcola giacenze endpoint (admin only).
 * POST — ricalcola tutte le giacenze dallo storico movimenti.
 */

require_once __DIR__ . '/../../vendor/autoload.php';

$method = $_SERVER['REQUEST_METHOD'];
$requiredRole = \Delight\Auth\Role::ADMIN;

require_once __DIR__ . '/../../includes/auth_check.php';

if ($method !== 'POST') {
    http_response_code(405);
    echo json_encode(['error' => 'Metodo non consentito']);
    exit;
}

$pdo->beginTransaction();
try {
    // Reset all quantities to 0
    $pdo->exec("UPDATE giacenza SET quantita = 0");

    // Recalculate from movements
    $stmt = $pdo->query(
        "SELECT r.variante_id,
                SUM(CASE WHEN t.tipo = 'entrata' THEN r.quantita ELSE -r.quantita END) AS totale
         FROM movimenti_righe r
         JOIN movimenti_testata t ON r.testata_id = t.id
         GROUP BY r.variante_id"
    );
    $totali = $stmt->fetchAll(PDO::FETCH_ASSOC);

    $update = $pdo->prepare("UPDATE giacenza SET quantita = ? WHERE variante_id = ?");
    foreach ($totali as $row) {
        $update->execute([$row['totale'], $row['variante_id']]);
    }

    $pdo->commit();
    echo json_encode([
        'success' => true,
        'varianti_aggiornate' => count($totali),
        'csrf_token' => $newCsrfToken,
    ]);
    exit;
} catch (\Exception $e) {
    $pdo->rollBack();
    http_response_code(500);
    error_log('ricalcola_giacenze.php: ' . $e->getMessage());
    echo json_encode(['error' => 'Errore ricalcolo giacenze']);
    exit;
}
