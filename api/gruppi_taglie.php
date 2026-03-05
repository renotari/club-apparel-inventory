<?php
/**
 * Gruppi taglie endpoint (admin only for mutations).
 * GET               — lista gruppi con taglie
 * POST              — crea gruppo (admin)
 * PUT    ?id=N      — modifica gruppo (admin)
 * DELETE ?id=N      — elimina gruppo (admin, bloccato se articoli lo usano)
 * POST   ?action=add_taglia — aggiunge taglia a gruppo (admin)
 */

require_once __DIR__ . '/../vendor/autoload.php';

$method = $_SERVER['REQUEST_METHOD'];

if ($method === 'POST' || $method === 'PUT' || $method === 'DELETE') {
    $requiredRole = \Delight\Auth\Role::ADMIN;
}

require_once __DIR__ . '/../includes/auth_check.php';

if ($method === 'GET') {
    $stmt = $pdo->query("SELECT * FROM gruppi_taglie ORDER BY nome");
    $gruppi = $stmt->fetchAll(PDO::FETCH_ASSOC);

    if ($gruppi) {
        $ids = array_column($gruppi, 'id');
        $placeholders = implode(',', array_fill(0, count($ids), '?'));
        $taglieStmt = $pdo->prepare(
            "SELECT * FROM taglie WHERE gruppo_id IN ($placeholders) ORDER BY ordinamento"
        );
        $taglieStmt->execute($ids);
        $allTaglie = $taglieStmt->fetchAll(PDO::FETCH_ASSOC);

        $taglieMap = [];
        foreach ($allTaglie as $t) {
            $taglieMap[$t['gruppo_id']][] = $t;
        }
        foreach ($gruppi as &$g) {
            $g['taglie'] = $taglieMap[$g['id']] ?? [];
        }
        unset($g);
    }

    echo json_encode(['gruppi_taglie' => $gruppi]);
    exit;
}

if ($method === 'POST') {
    $input = json_decode(file_get_contents('php://input'), true);
    $action = $input['action'] ?? '';

    // Add taglia to existing group
    if ($action === 'add_taglia') {
        $gruppoId = (int)($input['gruppo_id'] ?? 0);
        $etichetta = trim($input['etichetta'] ?? '');
        $ordinamento = (int)($input['ordinamento'] ?? 0);

        if (!$gruppoId || !$etichetta) {
            http_response_code(422);
            echo json_encode(['error' => 'gruppo_id e etichetta obbligatori']);
            exit;
        }

        $pdo->beginTransaction();
        try {
            $stmt = $pdo->prepare("INSERT INTO taglie (gruppo_id, etichetta, ordinamento) VALUES (?, ?, ?)");
            $stmt->execute([$gruppoId, $etichetta, $ordinamento]);
            $tagliaId = (int)$pdo->lastInsertId();

            // Create variants for all articles using this group
            $artStmt = $pdo->prepare("SELECT id FROM articoli WHERE gruppo_taglie_id = ?");
            $artStmt->execute([$gruppoId]);
            $articoli = $artStmt->fetchAll(PDO::FETCH_COLUMN);

            $insertVariante = $pdo->prepare("INSERT INTO varianti (articolo_id, taglia_id) VALUES (?, ?)");
            $insertGiacenza = $pdo->prepare("INSERT INTO giacenza (variante_id, quantita) VALUES (?, 0)");

            foreach ($articoli as $artId) {
                $insertVariante->execute([$artId, $tagliaId]);
                $varianteId = (int)$pdo->lastInsertId();
                $insertGiacenza->execute([$varianteId]);
            }

            $pdo->commit();
            http_response_code(201);
            echo json_encode([
                'success' => true,
                'taglia_id' => $tagliaId,
                'varianti_create' => count($articoli),
                'csrf_token' => $newCsrfToken,
            ]);
            exit;
        } catch (\Exception $e) {
            $pdo->rollBack();
            http_response_code(500);
            error_log('gruppi_taglie.php: ' . $e->getMessage());
            echo json_encode(['error' => 'Errore interno del server']);
            exit;
        }
    }

    // Create new group
    $nome = trim($input['nome'] ?? '');
    $tipo = trim($input['tipo'] ?? 'alpha');
    $descrizione = trim($input['descrizione'] ?? '');

    if (!$nome) {
        http_response_code(422);
        echo json_encode(['error' => 'Nome obbligatorio']);
        exit;
    }

    $stmt = $pdo->prepare("INSERT INTO gruppi_taglie (nome, tipo, descrizione) VALUES (?, ?, ?)");
    $stmt->execute([$nome, $tipo, $descrizione]);
    http_response_code(201);
    echo json_encode(['success' => true, 'id' => (int)$pdo->lastInsertId(), 'csrf_token' => $newCsrfToken]);
    exit;
}

if ($method === 'PUT') {
    $id = (int)($_GET['id'] ?? 0);
    if (!$id) {
        http_response_code(422);
        echo json_encode(['error' => 'ID obbligatorio']);
        exit;
    }
    $input = json_decode(file_get_contents('php://input'), true);
    $updates = [];
    $params = [':id' => $id];
    foreach (['nome', 'tipo', 'descrizione'] as $campo) {
        if (array_key_exists($campo, $input)) {
            $updates[] = "$campo = :$campo";
            $params[":$campo"] = trim($input[$campo]);
        }
    }
    if ($updates) {
        $pdo->prepare("UPDATE gruppi_taglie SET " . implode(', ', $updates) . " WHERE id = :id")->execute($params);
    }
    echo json_encode(['success' => true, 'csrf_token' => $newCsrfToken]);
    exit;
}

if ($method === 'DELETE') {
    $id = (int)($_GET['id'] ?? 0);
    if (!$id) {
        http_response_code(422);
        echo json_encode(['error' => 'ID obbligatorio']);
        exit;
    }
    $stmt = $pdo->prepare("SELECT COUNT(*) FROM articoli WHERE gruppo_taglie_id = ?");
    $stmt->execute([$id]);
    if ((int)$stmt->fetchColumn() > 0) {
        http_response_code(409);
        echo json_encode(['error' => 'Impossibile eliminare: articoli usano questo gruppo taglie']);
        exit;
    }
    $pdo->prepare("DELETE FROM taglie WHERE gruppo_id = ?")->execute([$id]);
    $pdo->prepare("DELETE FROM gruppi_taglie WHERE id = ?")->execute([$id]);
    echo json_encode(['success' => true, 'csrf_token' => $newCsrfToken]);
    exit;
}

http_response_code(405);
echo json_encode(['error' => 'Metodo non consentito']);
