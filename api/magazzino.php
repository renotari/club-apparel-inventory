<?php
/**
 * Magazzino endpoint.
 * GET /api/magazzino.php — giacenze per articolo+taglia, ordinate per ordine_visualizzazione
 */

require_once __DIR__ . '/../vendor/autoload.php';

$method = $_SERVER['REQUEST_METHOD'];

require_once __DIR__ . '/../includes/auth_check.php';

if ($method === 'GET') {
    // Fetch active articles with variants, sizes and stock
    $sql = "SELECT a.id AS articolo_id, a.codice, a.nome, a.prezzo_acquisto, a.prezzo_vendita,
                   a.ordine_visualizzazione,
                   m.nome AS marca, c.nome AS categoria,
                   v.id AS variante_id, tg.etichetta AS taglia, tg.ordinamento AS taglia_ord,
                   COALESCE(g.quantita, 0) AS giacenza
            FROM articoli a
            JOIN marche m ON a.marca_id = m.id
            JOIN categorie c ON a.categoria_id = c.id
            JOIN varianti v ON v.articolo_id = a.id AND v.attiva = 1
            JOIN taglie tg ON v.taglia_id = tg.id
            LEFT JOIN giacenza g ON g.variante_id = v.id
            WHERE a.attivo = 1
            ORDER BY a.ordine_visualizzazione, a.id, tg.ordinamento";

    $stmt = $pdo->query($sql);
    $rows = $stmt->fetchAll(PDO::FETCH_ASSOC);

    // Group by article
    $articoli = [];
    $totaleCHF = 0;
    $variantiSenzaPrezzo = 0;

    foreach ($rows as $row) {
        $aid = $row['articolo_id'];
        if (!isset($articoli[$aid])) {
            $articoli[$aid] = [
                'id' => (int)$aid,
                'codice' => $row['codice'],
                'nome' => $row['nome'],
                'marca' => $row['marca'],
                'categoria' => $row['categoria'],
                'prezzo_acquisto' => $row['prezzo_acquisto'],
                'prezzo_vendita' => $row['prezzo_vendita'],
                'ordine_visualizzazione' => (int)$row['ordine_visualizzazione'],
                'varianti' => [],
            ];
        }

        $giacenza = (int)$row['giacenza'];
        $articoli[$aid]['varianti'][] = [
            'variante_id' => (int)$row['variante_id'],
            'taglia' => $row['taglia'],
            'giacenza' => $giacenza,
        ];

        // Calculate total CHF (giacenza * prezzo_acquisto) — exclude variants without price
        if ($row['prezzo_acquisto'] !== null && $giacenza > 0) {
            $totaleCHF += $giacenza * (float)$row['prezzo_acquisto'];
        } elseif ($row['prezzo_acquisto'] === null && $giacenza > 0) {
            $variantiSenzaPrezzo++;
        }
    }

    echo json_encode([
        'articoli' => array_values($articoli),
        'totale_chf' => round($totaleCHF, 2),
        'varianti_senza_prezzo' => $variantiSenzaPrezzo,
    ]);
    exit;
}

http_response_code(405);
echo json_encode(['error' => 'Metodo non consentito']);
