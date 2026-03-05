<?php
/**
 * Articoli endpoint.
 * GET             — lista articoli attivi con taglie (tutti gli utenti)
 * POST            — crea articolo (solo admin)
 * PUT   ?id=N     — modifica articolo (solo admin)
 * DELETE ?id=N    — disattiva articolo / soft delete (solo admin)
 */

require_once __DIR__ . '/../vendor/autoload.php';

$method = $_SERVER['REQUEST_METHOD'];

if ($method === 'POST' || $method === 'PUT' || $method === 'DELETE') {
    $requiredRole = \Delight\Auth\Role::ADMIN;
}

require_once __DIR__ . '/../includes/auth_check.php';

// ============================================================
// GET — lista articoli attivi con taglie
// ============================================================
if ($method === 'GET') {
    $sql = "SELECT a.*, m.nome AS marca_nome, c.nome AS categoria_nome,
                   gt.nome AS gruppo_taglie_nome
            FROM articoli a
            JOIN marche m ON a.marca_id = m.id
            JOIN categorie c ON a.categoria_id = c.id
            JOIN gruppi_taglie gt ON a.gruppo_taglie_id = gt.id
            WHERE a.attivo = 1
            ORDER BY a.ordine_visualizzazione, a.id";
    $stmt = $pdo->query($sql);
    $articoli = $stmt->fetchAll(PDO::FETCH_ASSOC);

    // Fetch taglie for each article
    if ($articoli) {
        $ids = array_column($articoli, 'id');
        $placeholders = implode(',', array_fill(0, count($ids), '?'));
        $taglieSql = "SELECT v.articolo_id, v.id AS variante_id, t.etichetta, t.ordinamento
                      FROM varianti v
                      JOIN taglie t ON v.taglia_id = t.id
                      WHERE v.articolo_id IN ($placeholders) AND v.attiva = 1
                      ORDER BY t.ordinamento";
        $taglieStmt = $pdo->prepare($taglieSql);
        $taglieStmt->execute($ids);
        $allTaglie = $taglieStmt->fetchAll(PDO::FETCH_ASSOC);

        $taglieMap = [];
        foreach ($allTaglie as $t) {
            $taglieMap[$t['articolo_id']][] = [
                'variante_id' => (int)$t['variante_id'],
                'taglia' => $t['etichetta'],
            ];
        }

        foreach ($articoli as &$a) {
            $a['taglie'] = $taglieMap[$a['id']] ?? [];
        }
        unset($a);
    }

    echo json_encode(['articoli' => $articoli]);
    exit;
}

// ============================================================
// POST — crea articolo
// ============================================================
if ($method === 'POST') {
    $input = json_decode(file_get_contents('php://input'), true);

    $nome = trim($input['nome'] ?? '');
    $codice = trim($input['codice'] ?? '');
    $marcaId = (int)($input['marca_id'] ?? 0);
    $categoriaId = (int)($input['categoria_id'] ?? 0);
    $prezzoAcquisto = array_key_exists('prezzo_acquisto', $input) ? $input['prezzo_acquisto'] : null;
    $prezzoVendita = array_key_exists('prezzo_vendita', $input) ? $input['prezzo_vendita'] : null;
    $ordine = (int)($input['ordine_visualizzazione'] ?? 0);

    // Validation
    if (!$nome || !$codice) {
        http_response_code(422);
        echo json_encode(['error' => 'Nome e codice obbligatori']);
        exit;
    }
    if (!$marcaId || !$categoriaId) {
        http_response_code(422);
        echo json_encode(['error' => 'Marca e categoria obbligatori']);
        exit;
    }

    // Resolve gruppo_taglie_id: from input, or from mapping
    $gruppoTaglieId = isset($input['gruppo_taglie_id']) ? (int)$input['gruppo_taglie_id'] : null;
    if (!$gruppoTaglieId) {
        // Try mapping
        $mapStmt = $pdo->prepare(
            "SELECT gruppo_taglie_id FROM mapping_marca_categoria WHERE marca_id = ? AND categoria_id = ?"
        );
        $mapStmt->execute([$marcaId, $categoriaId]);
        $mapped = $mapStmt->fetchColumn();
        if ($mapped) {
            $gruppoTaglieId = (int)$mapped;
        }
    }

    if (!$gruppoTaglieId) {
        http_response_code(422);
        echo json_encode(['error' => 'Gruppo taglie obbligatorio (nessun mapping trovato)']);
        exit;
    }

    // Check duplicate codice
    $dupStmt = $pdo->prepare("SELECT 1 FROM articoli WHERE codice = ?");
    $dupStmt->execute([$codice]);
    if ($dupStmt->fetchColumn()) {
        http_response_code(422);
        echo json_encode(['error' => 'Codice articolo già esistente']);
        exit;
    }

    $pdo->beginTransaction();
    try {
        // Insert articolo
        $stmt = $pdo->prepare(
            "INSERT INTO articoli (codice, nome, marca_id, categoria_id, gruppo_taglie_id,
                                   prezzo_acquisto, prezzo_vendita, ordine_visualizzazione)
             VALUES (:codice, :nome, :marca, :cat, :gruppo, :pa, :pv, :ordine)"
        );
        $stmt->execute([
            ':codice' => $codice,
            ':nome' => $nome,
            ':marca' => $marcaId,
            ':cat' => $categoriaId,
            ':gruppo' => $gruppoTaglieId,
            ':pa' => $prezzoAcquisto,
            ':pv' => $prezzoVendita,
            ':ordine' => $ordine,
        ]);
        $articoloId = (int)$pdo->lastInsertId();

        // Generate variants for all taglie in the group
        $taglieStmt = $pdo->prepare("SELECT id FROM taglie WHERE gruppo_id = ?");
        $taglieStmt->execute([$gruppoTaglieId]);
        $taglie = $taglieStmt->fetchAll(PDO::FETCH_COLUMN);

        $insertVariante = $pdo->prepare("INSERT INTO varianti (articolo_id, taglia_id) VALUES (?, ?)");
        $insertGiacenza = $pdo->prepare("INSERT INTO giacenza (variante_id, quantita) VALUES (?, 0)");

        foreach ($taglie as $tagliaId) {
            $insertVariante->execute([$articoloId, $tagliaId]);
            $varianteId = (int)$pdo->lastInsertId();
            $insertGiacenza->execute([$varianteId]);
        }

        // Insert initial storico_prezzi records
        if ($prezzoAcquisto !== null) {
            $pdo->prepare(
                "INSERT INTO storico_prezzi (articolo_id, tipo, prezzo, valido_dal) VALUES (?, 'acquisto', ?, NOW())"
            )->execute([$articoloId, $prezzoAcquisto]);
        }
        if ($prezzoVendita !== null) {
            $pdo->prepare(
                "INSERT INTO storico_prezzi (articolo_id, tipo, prezzo, valido_dal) VALUES (?, 'vendita', ?, NOW())"
            )->execute([$articoloId, $prezzoVendita]);
        }

        $pdo->commit();

        http_response_code(201);
        echo json_encode([
            'success' => true,
            'articolo_id' => $articoloId,
            'varianti_generate' => count($taglie),
            'gruppo_taglie_id' => $gruppoTaglieId,
            'csrf_token' => $newCsrfToken,
        ]);
        exit;

    } catch (\Exception $e) {
        $pdo->rollBack();
        http_response_code(500);
        error_log('articoli.php: ' . $e->getMessage());
        echo json_encode(['error' => 'Errore interno del server']);
        exit;
    }
}

// ============================================================
// PUT — modifica articolo
// ============================================================
if ($method === 'PUT') {
    $id = (int)($_GET['id'] ?? 0);
    if (!$id) {
        http_response_code(422);
        echo json_encode(['error' => 'ID articolo obbligatorio']);
        exit;
    }

    $input = json_decode(file_get_contents('php://input'), true);

    // Verify article exists
    $stmt = $pdo->prepare("SELECT * FROM articoli WHERE id = ?");
    $stmt->execute([$id]);
    $articolo = $stmt->fetch(PDO::FETCH_ASSOC);
    if (!$articolo) {
        http_response_code(404);
        echo json_encode(['error' => 'Articolo non trovato']);
        exit;
    }

    $pdo->beginTransaction();
    try {
        $updates = [];
        $params = [':id' => $id];

        // Handle attivo flag (soft delete / reactivation)
        if (array_key_exists('attivo', $input)) {
            $newAttivo = (int)$input['attivo'];

            // Deactivation with stock check
            if ($newAttivo === 0 && $articolo['attivo'] == 1) {
                $stockStmt = $pdo->prepare(
                    "SELECT COALESCE(SUM(g.quantita), 0) AS totale
                     FROM varianti v JOIN giacenza g ON g.variante_id = v.id
                     WHERE v.articolo_id = ?"
                );
                $stockStmt->execute([$id]);
                $stock = (int)$stockStmt->fetchColumn();

                if ($stock > 0 && empty($input['force'])) {
                    $pdo->rollBack();
                    http_response_code(409);
                    echo json_encode([
                        'richiede_conferma' => true,
                        'giacenza_totale' => $stock,
                    ]);
                    exit;
                }
            }

            $updates[] = 'attivo = :attivo';
            $params[':attivo'] = $newAttivo;
        }

        // Handle price changes (with storico_prezzi)
        foreach (['prezzo_acquisto', 'prezzo_vendita'] as $campo) {
            if (array_key_exists($campo, $input)) {
                $nuovoPrezzo = $input[$campo];
                $vecchioPrezzo = $articolo[$campo];

                if ($vecchioPrezzo !== null && $nuovoPrezzo != $vecchioPrezzo) {
                    // Close current price record
                    $tipoStorico = $campo === 'prezzo_acquisto' ? 'acquisto' : 'vendita';
                    $pdo->prepare(
                        "UPDATE storico_prezzi SET valido_al = NOW()
                         WHERE articolo_id = :aid AND tipo = :tipo AND valido_al IS NULL"
                    )->execute([':aid' => $id, ':tipo' => $tipoStorico]);

                    // Insert new price record
                    if ($nuovoPrezzo !== null) {
                        $pdo->prepare(
                            "INSERT INTO storico_prezzi (articolo_id, tipo, prezzo, valido_dal)
                             VALUES (:aid, :tipo, :prezzo, NOW())"
                        )->execute([':aid' => $id, ':tipo' => $tipoStorico, ':prezzo' => $nuovoPrezzo]);
                    }
                }

                $updates[] = "$campo = :$campo";
                $params[":$campo"] = $nuovoPrezzo;
            }
        }

        // Other fields
        foreach (['nome', 'codice', 'marca_id', 'categoria_id', 'ordine_visualizzazione'] as $campo) {
            if (array_key_exists($campo, $input)) {
                $updates[] = "$campo = :$campo";
                $params[":$campo"] = $input[$campo];
            }
        }

        // Handle gruppo_taglie_id change (add missing variants)
        if (array_key_exists('gruppo_taglie_id', $input) && $input['gruppo_taglie_id'] != $articolo['gruppo_taglie_id']) {
            $newGruppo = (int)$input['gruppo_taglie_id'];
            $updates[] = 'gruppo_taglie_id = :gruppo_taglie_id';
            $params[':gruppo_taglie_id'] = $newGruppo;

            // Add missing variants
            $taglieSql = "SELECT id FROM taglie WHERE gruppo_id = ?";
            $taglieStmt = $pdo->prepare($taglieSql);
            $taglieStmt->execute([$newGruppo]);
            $nuoveTaglie = $taglieStmt->fetchAll(PDO::FETCH_COLUMN);

            foreach ($nuoveTaglie as $tagliaId) {
                $existsStmt = $pdo->prepare("SELECT 1 FROM varianti WHERE articolo_id = ? AND taglia_id = ?");
                $existsStmt->execute([$id, $tagliaId]);
                if (!$existsStmt->fetchColumn()) {
                    $pdo->prepare("INSERT INTO varianti (articolo_id, taglia_id) VALUES (?, ?)")
                        ->execute([$id, $tagliaId]);
                    $varianteId = $pdo->lastInsertId();
                    $pdo->prepare("INSERT INTO giacenza (variante_id, quantita) VALUES (?, 0)")
                        ->execute([$varianteId]);
                }
            }
        }

        if ($updates) {
            $sql = "UPDATE articoli SET " . implode(', ', $updates) . " WHERE id = :id";
            $pdo->prepare($sql)->execute($params);
        }

        $pdo->commit();
        echo json_encode(['success' => true, 'csrf_token' => $newCsrfToken]);
        exit;

    } catch (\Exception $e) {
        $pdo->rollBack();
        http_response_code(500);
        error_log('articoli.php: ' . $e->getMessage());
        echo json_encode(['error' => 'Errore interno del server']);
        exit;
    }
}

// ============================================================
// DELETE — disattiva articolo (soft delete)
// ============================================================
if ($method === 'DELETE') {
    $id = (int)($_GET['id'] ?? 0);
    if (!$id) {
        http_response_code(422);
        echo json_encode(['error' => 'ID articolo obbligatorio']);
        exit;
    }

    $pdo->prepare("UPDATE articoli SET attivo = 0 WHERE id = ?")->execute([$id]);
    echo json_encode(['success' => true, 'csrf_token' => $newCsrfToken]);
    exit;
}

http_response_code(405);
echo json_encode(['error' => 'Metodo non consentito']);
