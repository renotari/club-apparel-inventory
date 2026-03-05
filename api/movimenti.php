<?php
/**
 * Movimenti endpoint.
 * GET    /api/movimenti.php         — lista movimenti con filtri
 * POST   /api/movimenti.php         — registra movimento multi-articolo (atomico)
 * PUT    /api/movimenti.php?id=N    — modifica campi testata + prezzi/tassa_sociale righe
 * DELETE /api/movimenti.php?id=N    — elimina movimento
 */

require_once __DIR__ . '/../vendor/autoload.php';

$method = $_SERVER['REQUEST_METHOD'];

require_once __DIR__ . '/../includes/auth_check.php';

// ============================================================
// GET — lista movimenti con filtri e paginazione
// ============================================================
if ($method === 'GET') {
    $tipo = $_GET['tipo'] ?? null;
    $articoloId = isset($_GET['articolo_id']) ? (int)$_GET['articolo_id'] : null;
    $socio = $_GET['socio'] ?? null;
    $da = $_GET['da'] ?? null;
    $a = $_GET['a'] ?? null;
    $page = max(1, (int)($_GET['page'] ?? 1));
    $limit = max(1, min(100, (int)($_GET['limit'] ?? 20)));
    $offset = ($page - 1) * $limit;

    // Build query with filters
    $where = [];
    $params = [];

    if ($tipo && in_array($tipo, ['entrata', 'uscita'])) {
        $where[] = 't.tipo = :tipo';
        $params[':tipo'] = $tipo;
    }
    if ($socio) {
        $where[] = 't.socio LIKE :socio';
        $escapedSocio = str_replace(['%', '_'], ['\\%', '\\_'], $socio);
        $params[':socio'] = "%$escapedSocio%";
    }
    if ($da) {
        $where[] = 't.data_movimento >= :da';
        $params[':da'] = $da;
    }
    if ($a) {
        $where[] = 't.data_movimento <= :a';
        $params[':a'] = $a;
    }
    if ($articoloId) {
        $where[] = 't.id IN (SELECT r.testata_id FROM movimenti_righe r JOIN varianti v ON r.variante_id = v.id WHERE v.articolo_id = :articolo_id)';
        $params[':articolo_id'] = $articoloId;
    }

    $whereClause = $where ? 'WHERE ' . implode(' AND ', $where) : '';

    // Count total
    $countSql = "SELECT COUNT(*) FROM movimenti_testata t $whereClause";
    $countStmt = $pdo->prepare($countSql);
    $countStmt->execute($params);
    $total = (int)$countStmt->fetchColumn();

    // Fetch testate
    $sql = "SELECT t.*, cs.nome AS categoria_socio_nome
            FROM movimenti_testata t
            LEFT JOIN categorie_soci cs ON t.categoria_socio_id = cs.id
            $whereClause
            ORDER BY t.data_movimento DESC, t.id DESC
            LIMIT $limit OFFSET $offset";
    $stmt = $pdo->prepare($sql);
    $stmt->execute($params);
    $testate = $stmt->fetchAll(PDO::FETCH_ASSOC);

    // Fetch righe for each testata
    if ($testate) {
        $ids = array_column($testate, 'id');
        $placeholders = implode(',', array_fill(0, count($ids), '?'));
        $righeSql = "SELECT r.*, a.nome AS articolo_nome, a.codice AS articolo_codice,
                            tg.etichetta AS taglia_etichetta, v.articolo_id
                     FROM movimenti_righe r
                     JOIN varianti v ON r.variante_id = v.id
                     JOIN articoli a ON v.articolo_id = a.id
                     JOIN taglie tg ON v.taglia_id = tg.id
                     WHERE r.testata_id IN ($placeholders)
                     ORDER BY r.id";
        $righeStmt = $pdo->prepare($righeSql);
        $righeStmt->execute($ids);
        $allRighe = $righeStmt->fetchAll(PDO::FETCH_ASSOC);

        // Group righe by testata_id
        $righeMap = [];
        foreach ($allRighe as $riga) {
            $righeMap[$riga['testata_id']][] = $riga;
        }

        foreach ($testate as &$t) {
            $t['righe'] = $righeMap[$t['id']] ?? [];
        }
        unset($t);
    }

    echo json_encode([
        'movimenti' => $testate,
        'total' => $total,
        'page' => $page,
        'limit' => $limit,
    ]);
    exit;
}

// ============================================================
// POST — registra movimento multi-articolo (atomico)
// ============================================================
if ($method === 'POST') {
    $input = json_decode(file_get_contents('php://input'), true);

    $tipo = $input['tipo'] ?? '';
    $dataMovimento = $input['data_movimento'] ?? '';
    $socio = trim($input['socio'] ?? '');
    $categoriaSocioId = isset($input['categoria_socio_id']) ? (int)$input['categoria_socio_id'] : null;
    $note = trim($input['note'] ?? '');
    $righe = $input['righe'] ?? [];
    $force = !empty($input['force']);

    // Validation
    if (!in_array($tipo, ['entrata', 'uscita'])) {
        http_response_code(422);
        echo json_encode(['error' => 'Tipo movimento non valido']);
        exit;
    }

    if (!$dataMovimento || !preg_match('/^\d{4}-\d{2}-\d{2}$/', $dataMovimento)) {
        http_response_code(422);
        echo json_encode(['error' => 'Data movimento obbligatoria e in formato YYYY-MM-DD']);
        exit;
    }

    if ($dataMovimento > date('Y-m-d')) {
        http_response_code(422);
        echo json_encode(['error' => 'La data del movimento non può essere futura']);
        exit;
    }

    if ($tipo === 'uscita' && !$socio) {
        http_response_code(422);
        echo json_encode(['error' => 'Il socio è obbligatorio per le uscite']);
        exit;
    }

    if (empty($righe) || !is_array($righe)) {
        http_response_code(422);
        echo json_encode(['error' => 'Almeno una riga è obbligatoria']);
        exit;
    }

    // Validate each row
    $varianteIds = [];
    foreach ($righe as $i => $riga) {
        $qta = (int)($riga['quantita'] ?? 0);
        $vid = (int)($riga['variante_id'] ?? 0);
        if ($qta <= 0) {
            http_response_code(422);
            echo json_encode(['error' => "Quantità non valida alla riga " . ($i + 1)]);
            exit;
        }
        if ($vid <= 0) {
            http_response_code(422);
            echo json_encode(['error' => "Variante non valida alla riga " . ($i + 1)]);
            exit;
        }
        $varianteIds[] = $vid;
    }

    // Begin atomic transaction
    $pdo->beginTransaction();
    try {
        // Verify all varianti exist, are active, and belong to active articles
        $placeholders = implode(',', array_fill(0, count($varianteIds), '?'));
        $checkSql = "SELECT v.id, v.articolo_id, v.attiva AS variante_attiva,
                            a.attivo AS articolo_attivo, a.nome AS articolo_nome,
                            a.prezzo_acquisto, a.prezzo_vendita,
                            tg.etichetta AS taglia
                     FROM varianti v
                     JOIN articoli a ON v.articolo_id = a.id
                     JOIN taglie tg ON v.taglia_id = tg.id
                     WHERE v.id IN ($placeholders)";
        $checkStmt = $pdo->prepare($checkSql);
        $checkStmt->execute($varianteIds);
        $variantiInfo = [];
        foreach ($checkStmt->fetchAll(PDO::FETCH_ASSOC) as $v) {
            $variantiInfo[$v['id']] = $v;
        }

        // Check all varianti found and active
        foreach ($varianteIds as $vid) {
            if (!isset($variantiInfo[$vid])) {
                $pdo->rollBack();
                http_response_code(422);
                echo json_encode(['error' => "Variante $vid non trovata"]);
                exit;
            }
            if (!$variantiInfo[$vid]['articolo_attivo']) {
                $pdo->rollBack();
                http_response_code(422);
                echo json_encode(['error' => "L'articolo '{$variantiInfo[$vid]['articolo_nome']}' è disattivato"]);
                exit;
            }
        }

        // Lock giacenze with SELECT FOR UPDATE
        $lockSql = "SELECT g.variante_id, g.quantita
                    FROM giacenza g
                    WHERE g.variante_id IN ($placeholders)
                    FOR UPDATE";
        $lockStmt = $pdo->prepare($lockSql);
        $lockStmt->execute($varianteIds);
        $giacenze = [];
        foreach ($lockStmt->fetchAll(PDO::FETCH_ASSOC) as $g) {
            $giacenze[$g['variante_id']] = (int)$g['quantita'];
        }

        // Check for negative stock (only for uscite)
        if ($tipo === 'uscita' && !$force) {
            $problematiche = [];
            foreach ($righe as $riga) {
                $vid = (int)$riga['variante_id'];
                $qta = (int)$riga['quantita'];
                $attuale = $giacenze[$vid] ?? 0;
                $risultante = $attuale - $qta;
                if ($risultante < 0) {
                    $info = $variantiInfo[$vid];
                    $problematiche[] = [
                        'variante_id' => $vid,
                        'articolo' => $info['articolo_nome'],
                        'taglia' => $info['taglia'],
                        'giacenza_attuale' => $attuale,
                        'giacenza_risultante' => $risultante,
                    ];
                }
            }
            if ($problematiche) {
                $pdo->rollBack();
                http_response_code(409);
                echo json_encode([
                    'richiede_conferma' => true,
                    'varianti_problematiche' => $problematiche,
                ]);
                exit;
            }
        }

        // Insert testata
        $insertTestata = $pdo->prepare(
            "INSERT INTO movimenti_testata (tipo, socio, categoria_socio_id, note, data_movimento, creato_da)
             VALUES (:tipo, :socio, :cat, :note, :data, :creato_da)"
        );
        $insertTestata->execute([
            ':tipo' => $tipo,
            ':socio' => $socio ?: null,
            ':cat' => $categoriaSocioId,
            ':note' => $note ?: null,
            ':data' => $dataMovimento,
            ':creato_da' => $currentUserId,
        ]);
        $testataId = (int)$pdo->lastInsertId();

        // Insert righe and update giacenze
        $insertRiga = $pdo->prepare(
            "INSERT INTO movimenti_righe (testata_id, variante_id, quantita, prezzo_acquisto, prezzo_vendita, tassa_sociale)
             VALUES (:tid, :vid, :qta, :pa, :pv, :ts)"
        );
        $updateGiacenza = $pdo->prepare(
            "UPDATE giacenza SET quantita = quantita + :delta WHERE variante_id = :vid"
        );

        foreach ($righe as $i => $riga) {
            $vid = (int)$riga['variante_id'];
            $qta = (int)$riga['quantita'];
            $tassaSociale = !empty($riga['tassa_sociale']) ? 1 : 0;
            $info = $variantiInfo[$vid];

            // Price snapshot: use row override if provided, else article default
            $prezzoAcquisto = array_key_exists('prezzo_acquisto', $riga)
                ? $riga['prezzo_acquisto']
                : $info['prezzo_acquisto'];
            $prezzoVendita = array_key_exists('prezzo_vendita', $riga)
                ? $riga['prezzo_vendita']
                : $info['prezzo_vendita'];

            if ($prezzoAcquisto !== null && !is_numeric($prezzoAcquisto)) {
                $pdo->rollBack();
                http_response_code(422);
                echo json_encode(['error' => 'Prezzo acquisto non valido alla riga ' . ($i + 1)]);
                exit;
            }
            if ($prezzoVendita !== null && !is_numeric($prezzoVendita)) {
                $pdo->rollBack();
                http_response_code(422);
                echo json_encode(['error' => 'Prezzo vendita non valido alla riga ' . ($i + 1)]);
                exit;
            }

            // tassa_sociale forces prezzo_vendita = 0
            if ($tassaSociale) {
                $prezzoVendita = '0.00';
            }

            $insertRiga->execute([
                ':tid' => $testataId,
                ':vid' => $vid,
                ':qta' => $qta,
                ':pa' => $prezzoAcquisto,
                ':pv' => $prezzoVendita,
                ':ts' => $tassaSociale,
            ]);

            // Update giacenza: +qta for entrata, -qta for uscita
            $delta = $tipo === 'entrata' ? $qta : -$qta;
            $updateGiacenza->execute([':delta' => $delta, ':vid' => $vid]);
        }

        $pdo->commit();

        http_response_code(201);
        echo json_encode([
            'success' => true,
            'testata_id' => $testataId,
            'csrf_token' => $newCsrfToken,
        ]);
        exit;

    } catch (\Exception $e) {
        $pdo->rollBack();
        http_response_code(500);
        error_log('movimenti.php: ' . $e->getMessage());
        echo json_encode(['error' => 'Errore interno del server']);
        exit;
    }
}

// ============================================================
// PUT — modifica movimento
// ============================================================
if ($method === 'PUT') {
    $id = (int)($_GET['id'] ?? 0);
    if (!$id) {
        http_response_code(422);
        echo json_encode(['error' => 'ID movimento obbligatorio']);
        exit;
    }

    $input = json_decode(file_get_contents('php://input'), true);

    // Verify movement exists
    $stmt = $pdo->prepare("SELECT * FROM movimenti_testata WHERE id = ?");
    $stmt->execute([$id]);
    $testata = $stmt->fetch(PDO::FETCH_ASSOC);
    if (!$testata) {
        http_response_code(404);
        echo json_encode(['error' => 'Movimento non trovato']);
        exit;
    }

    // Access control: only creator or admin can edit
    if ((int)$testata['creato_da'] !== $currentUserId && !$auth->hasRole(\Delight\Auth\Role::ADMIN)) {
        http_response_code(403);
        echo json_encode(['error' => 'Non autorizzato a modificare questo movimento']);
        exit;
    }

    $pdo->beginTransaction();
    try {
        // Update testata text fields
        $updates = [];
        $params = [];
        if (array_key_exists('socio', $input)) {
            $updates[] = 'socio = :socio';
            $params[':socio'] = $input['socio'] ?: null;
        }
        if (array_key_exists('categoria_socio_id', $input)) {
            $updates[] = 'categoria_socio_id = :cat';
            $params[':cat'] = $input['categoria_socio_id'] ?: null;
        }
        if (array_key_exists('note', $input)) {
            $updates[] = 'note = :note';
            $params[':note'] = $input['note'] ?: null;
        }

        if ($updates) {
            $params[':id'] = $id;
            $sql = "UPDATE movimenti_testata SET " . implode(', ', $updates) . " WHERE id = :id";
            $pdo->prepare($sql)->execute($params);
        }

        // Update righe (tassa_sociale and prices only)
        if (isset($input['righe']) && is_array($input['righe'])) {
            foreach ($input['righe'] as $rigaUpdate) {
                $rigaId = (int)($rigaUpdate['id'] ?? 0);
                if (!$rigaId) continue;

                // Validate price fields
                if (array_key_exists('prezzo_acquisto', $rigaUpdate)
                    && $rigaUpdate['prezzo_acquisto'] !== null
                    && !is_numeric($rigaUpdate['prezzo_acquisto'])) {
                    $pdo->rollBack();
                    http_response_code(422);
                    echo json_encode(['error' => "Prezzo acquisto non valido per riga $rigaId"]);
                    exit;
                }
                if (array_key_exists('prezzo_vendita', $rigaUpdate)
                    && $rigaUpdate['prezzo_vendita'] !== null
                    && !is_numeric($rigaUpdate['prezzo_vendita'])) {
                    $pdo->rollBack();
                    http_response_code(422);
                    echo json_encode(['error' => "Prezzo vendita non valido per riga $rigaId"]);
                    exit;
                }

                $rigaUpdates = [];
                $rigaParams = [':id' => $rigaId, ':tid' => $id];

                if (array_key_exists('tassa_sociale', $rigaUpdate)) {
                    $ts = !empty($rigaUpdate['tassa_sociale']) ? 1 : 0;
                    $rigaUpdates[] = 'tassa_sociale = :ts';
                    $rigaParams[':ts'] = $ts;

                    if ($ts) {
                        $rigaUpdates[] = 'prezzo_vendita = 0.00';
                    } elseif (array_key_exists('prezzo_vendita', $rigaUpdate)) {
                        $rigaUpdates[] = 'prezzo_vendita = :pv';
                        $rigaParams[':pv'] = $rigaUpdate['prezzo_vendita'];
                    }
                }

                if (array_key_exists('prezzo_acquisto', $rigaUpdate)) {
                    $rigaUpdates[] = 'prezzo_acquisto = :pa';
                    $rigaParams[':pa'] = $rigaUpdate['prezzo_acquisto'];
                }

                if (array_key_exists('prezzo_vendita', $rigaUpdate)
                    && !array_key_exists('tassa_sociale', $rigaUpdate)) {
                    $rigaUpdates[] = 'prezzo_vendita = :pv';
                    $rigaParams[':pv'] = $rigaUpdate['prezzo_vendita'];
                }

                if ($rigaUpdates) {
                    $sql = "UPDATE movimenti_righe SET " . implode(', ', $rigaUpdates)
                         . " WHERE id = :id AND testata_id = :tid";
                    $pdo->prepare($sql)->execute($rigaParams);
                }
            }
        }

        $pdo->commit();
        echo json_encode(['success' => true, 'csrf_token' => $newCsrfToken]);
        exit;

    } catch (\Exception $e) {
        $pdo->rollBack();
        http_response_code(500);
        error_log('movimenti.php: ' . $e->getMessage());
        echo json_encode(['error' => 'Errore interno del server']);
        exit;
    }
}

// ============================================================
// DELETE — elimina movimento
// ============================================================
if ($method === 'DELETE') {
    $id = (int)($_GET['id'] ?? 0);
    if (!$id) {
        http_response_code(422);
        echo json_encode(['error' => 'ID movimento obbligatorio']);
        exit;
    }

    $input = json_decode(file_get_contents('php://input'), true) ?? [];
    $force = !empty($input['force']);

    $pdo->beginTransaction();
    try {
        // Get testata
        $stmt = $pdo->prepare("SELECT * FROM movimenti_testata WHERE id = ?");
        $stmt->execute([$id]);
        $testata = $stmt->fetch(PDO::FETCH_ASSOC);
        if (!$testata) {
            $pdo->rollBack();
            http_response_code(404);
            echo json_encode(['error' => 'Movimento non trovato']);
            exit;
        }

        // Access control: only creator or admin can delete
        if ((int)$testata['creato_da'] !== $currentUserId && !$auth->hasRole(\Delight\Auth\Role::ADMIN)) {
            $pdo->rollBack();
            http_response_code(403);
            echo json_encode(['error' => 'Non autorizzato a eliminare questo movimento']);
            exit;
        }

        // Get righe
        $stmt = $pdo->prepare("SELECT r.*, v.id AS vid FROM movimenti_righe r JOIN varianti v ON r.variante_id = v.id WHERE r.testata_id = ?");
        $stmt->execute([$id]);
        $righe = $stmt->fetchAll(PDO::FETCH_ASSOC);

        // Lock giacenze
        $varianteIds = array_column($righe, 'variante_id');
        if ($varianteIds) {
            $placeholders = implode(',', array_fill(0, count($varianteIds), '?'));
            $lockStmt = $pdo->prepare("SELECT variante_id, quantita FROM giacenza WHERE variante_id IN ($placeholders) FOR UPDATE");
            $lockStmt->execute($varianteIds);
            $giacenze = [];
            foreach ($lockStmt->fetchAll(PDO::FETCH_ASSOC) as $g) {
                $giacenze[$g['variante_id']] = (int)$g['quantita'];
            }

            // Check if reversal causes negative stock
            if (!$force) {
                $problematiche = [];
                foreach ($righe as $riga) {
                    $vid = (int)$riga['variante_id'];
                    $qta = (int)$riga['quantita'];
                    $attuale = $giacenze[$vid] ?? 0;
                    // Reversing: entrata→subtract, uscita→add
                    $delta = $testata['tipo'] === 'entrata' ? -$qta : $qta;
                    $risultante = $attuale + $delta;
                    if ($risultante < 0) {
                        // Get article info
                        $infoStmt = $pdo->prepare("SELECT a.nome, tg.etichetta FROM varianti v JOIN articoli a ON v.articolo_id = a.id JOIN taglie tg ON v.taglia_id = tg.id WHERE v.id = ?");
                        $infoStmt->execute([$vid]);
                        $info = $infoStmt->fetch(PDO::FETCH_ASSOC);
                        $problematiche[] = [
                            'variante_id' => $vid,
                            'articolo' => $info['nome'],
                            'taglia' => $info['etichetta'],
                            'giacenza_attuale' => $attuale,
                            'giacenza_risultante' => $risultante,
                        ];
                    }
                }
                if ($problematiche) {
                    $pdo->rollBack();
                    http_response_code(409);
                    echo json_encode([
                        'richiede_conferma' => true,
                        'varianti_problematiche' => $problematiche,
                    ]);
                    exit;
                }
            }

            // Reverse giacenze
            $updateGiacenza = $pdo->prepare("UPDATE giacenza SET quantita = quantita + :delta WHERE variante_id = :vid");
            foreach ($righe as $riga) {
                $vid = (int)$riga['variante_id'];
                $qta = (int)$riga['quantita'];
                $delta = $testata['tipo'] === 'entrata' ? -$qta : $qta;
                $updateGiacenza->execute([':delta' => $delta, ':vid' => $vid]);
            }
        }

        // Delete righe then testata
        $pdo->prepare("DELETE FROM movimenti_righe WHERE testata_id = ?")->execute([$id]);
        $pdo->prepare("DELETE FROM movimenti_testata WHERE id = ?")->execute([$id]);

        $pdo->commit();
        echo json_encode(['success' => true, 'csrf_token' => $newCsrfToken]);
        exit;

    } catch (\Exception $e) {
        $pdo->rollBack();
        http_response_code(500);
        error_log('movimenti.php: ' . $e->getMessage());
        echo json_encode(['error' => 'Errore interno del server']);
        exit;
    }
}

http_response_code(405);
echo json_encode(['error' => 'Metodo non consentito']);
