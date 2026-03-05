<?php
/**
 * Categorie soci endpoint.
 * GET             — lista categorie soci (tutti)
 * POST            — crea categoria socio (admin)
 * PUT   ?id=N     — modifica (admin)
 * DELETE ?id=N    — disattiva (admin, bloccato se movimenti la usano)
 */

require_once __DIR__ . '/../vendor/autoload.php';

$method = $_SERVER['REQUEST_METHOD'];

if ($method === 'POST' || $method === 'PUT' || $method === 'DELETE') {
    $requiredRole = \Delight\Auth\Role::ADMIN;
}

require_once __DIR__ . '/../includes/auth_check.php';

if ($method === 'GET') {
    $includeInactive = isset($_GET['all']);
    $where = $includeInactive ? '' : 'WHERE attiva = 1';
    $stmt = $pdo->query("SELECT * FROM categorie_soci $where ORDER BY ordinamento");
    echo json_encode(['categorie_soci' => $stmt->fetchAll(PDO::FETCH_ASSOC)]);
    exit;
}

if ($method === 'POST') {
    $input = json_decode(file_get_contents('php://input'), true);
    $nome = trim($input['nome'] ?? '');
    $ordinamento = (int)($input['ordinamento'] ?? 0);

    if (!$nome) {
        http_response_code(422);
        echo json_encode(['error' => 'Nome obbligatorio']);
        exit;
    }

    $stmt = $pdo->prepare("INSERT INTO categorie_soci (nome, ordinamento) VALUES (?, ?)");
    $stmt->execute([$nome, $ordinamento]);
    http_response_code(201);
    echo json_encode(['success' => true, 'id' => (int)$pdo->lastInsertId()]);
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
    foreach (['nome', 'ordinamento', 'attiva'] as $campo) {
        if (array_key_exists($campo, $input)) {
            $updates[] = "$campo = :$campo";
            $params[":$campo"] = $input[$campo];
        }
    }
    if ($updates) {
        $pdo->prepare("UPDATE categorie_soci SET " . implode(', ', $updates) . " WHERE id = :id")->execute($params);
    }
    echo json_encode(['success' => true]);
    exit;
}

if ($method === 'DELETE') {
    $id = (int)($_GET['id'] ?? 0);
    if (!$id) {
        http_response_code(422);
        echo json_encode(['error' => 'ID obbligatorio']);
        exit;
    }
    // Block if movements use this category
    $stmt = $pdo->prepare("SELECT COUNT(*) FROM movimenti_testata WHERE categoria_socio_id = ?");
    $stmt->execute([$id]);
    if ((int)$stmt->fetchColumn() > 0) {
        http_response_code(409);
        echo json_encode(['error' => 'Impossibile disattivare: movimenti usano questa categoria']);
        exit;
    }
    $pdo->prepare("UPDATE categorie_soci SET attiva = 0 WHERE id = ?")->execute([$id]);
    echo json_encode(['success' => true]);
    exit;
}

http_response_code(405);
echo json_encode(['error' => 'Metodo non consentito']);
