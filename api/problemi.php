<?php
/**
 * Problemi endpoint.
 * GET /api/problemi.php — anomalie attive con conteggio
 */

require_once __DIR__ . '/../vendor/autoload.php';

$method = $_SERVER['REQUEST_METHOD'];

require_once __DIR__ . '/../includes/auth_check.php';

if ($method === 'GET') {
    $problemi = [];

    // 1. Varianti con giacenza negativa
    $sql = "SELECT v.id AS variante_id, a.id AS articolo_id, a.nome AS articolo_nome, a.codice,
                   tg.etichetta AS taglia, g.quantita
            FROM giacenza g
            JOIN varianti v ON g.variante_id = v.id
            JOIN articoli a ON v.articolo_id = a.id
            JOIN taglie tg ON v.taglia_id = tg.id
            WHERE g.quantita < 0
            ORDER BY a.nome, tg.ordinamento";
    $stmt = $pdo->query($sql);
    foreach ($stmt->fetchAll(PDO::FETCH_ASSOC) as $row) {
        $problemi[] = [
            'tipo' => 'giacenza_negativa',
            'variante_id' => (int)$row['variante_id'],
            'articolo_id' => (int)$row['articolo_id'],
            'articolo' => $row['articolo_nome'],
            'codice' => $row['codice'],
            'taglia' => $row['taglia'],
            'giacenza' => (int)$row['quantita'],
        ];
    }

    // 2. Articoli disattivati con giacenza residua > 0
    $sql = "SELECT a.id AS articolo_id, a.nome AS articolo_nome, a.codice,
                   SUM(g.quantita) AS giacenza_totale
            FROM articoli a
            JOIN varianti v ON v.articolo_id = a.id
            JOIN giacenza g ON g.variante_id = v.id
            WHERE a.attivo = 0 AND g.quantita > 0
            GROUP BY a.id
            ORDER BY a.nome";
    $stmt = $pdo->query($sql);
    foreach ($stmt->fetchAll(PDO::FETCH_ASSOC) as $row) {
        $problemi[] = [
            'tipo' => 'articolo_disattivato_con_giacenza',
            'articolo_id' => (int)$row['articolo_id'],
            'articolo' => $row['articolo_nome'],
            'codice' => $row['codice'],
            'giacenza_totale' => (int)$row['giacenza_totale'],
        ];
    }

    // 3. Varianti senza prezzo definito (prezzo_acquisto NULL) con giacenza > 0
    $sql = "SELECT v.id AS variante_id, a.id AS articolo_id, a.nome AS articolo_nome, a.codice,
                   tg.etichetta AS taglia, g.quantita
            FROM articoli a
            JOIN varianti v ON v.articolo_id = a.id
            JOIN taglie tg ON v.taglia_id = tg.id
            JOIN giacenza g ON g.variante_id = v.id
            WHERE (a.prezzo_acquisto IS NULL OR a.prezzo_vendita IS NULL)
              AND g.quantita > 0
            ORDER BY a.nome, tg.ordinamento";
    $stmt = $pdo->query($sql);
    foreach ($stmt->fetchAll(PDO::FETCH_ASSOC) as $row) {
        $problemi[] = [
            'tipo' => 'prezzo_mancante',
            'variante_id' => (int)$row['variante_id'],
            'articolo_id' => (int)$row['articolo_id'],
            'articolo' => $row['articolo_nome'],
            'codice' => $row['codice'],
            'taglia' => $row['taglia'],
            'giacenza' => (int)$row['quantita'],
        ];
    }

    echo json_encode([
        'problemi' => $problemi,
        'count' => count($problemi),
    ]);
    exit;
}

http_response_code(405);
echo json_encode(['error' => 'Metodo non consentito']);
