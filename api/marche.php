<?php
/**
 * Marche endpoint (admin only for mutations).
 * GET             — lista marche
 * POST            — crea marca (admin)
 * PUT   ?id=N     — modifica marca (admin)
 * DELETE ?id=N    — disattiva marca (admin)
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
    $stmt = $pdo->query("SELECT * FROM marche $where ORDER BY nome");
    echo json_encode(['marche' => $stmt->fetchAll(PDO::FETCH_ASSOC)]);
    exit;
}

if ($method === 'POST') {
    $input = json_decode(file_get_contents('php://input'), true);
    $nome = trim($input['nome'] ?? '');
    if (!$nome) {
        http_response_code(422);
        echo json_encode(['error' => 'Nome obbligatorio']);
        exit;
    }
    $stmt = $pdo->prepare("INSERT INTO marche (nome) VALUES (?)");
    $stmt->execute([$nome]);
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
    if (array_key_exists('nome', $input)) {
        $updates[] = 'nome = :nome';
        $params[':nome'] = trim($input['nome']);
    }
    if (array_key_exists('attiva', $input)) {
        $updates[] = 'attiva = :attiva';
        $params[':attiva'] = (int)$input['attiva'];
    }
    if ($updates) {
        $pdo->prepare("UPDATE marche SET " . implode(', ', $updates) . " WHERE id = :id")->execute($params);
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
    // Block if active articles use this brand
    $stmt = $pdo->prepare("SELECT COUNT(*) FROM articoli WHERE marca_id = ? AND attivo = 1");
    $stmt->execute([$id]);
    if ((int)$stmt->fetchColumn() > 0) {
        http_response_code(409);
        echo json_encode(['error' => 'Impossibile disattivare: articoli attivi usano questa marca']);
        exit;
    }
    $pdo->prepare("UPDATE marche SET attiva = 0 WHERE id = ?")->execute([$id]);
    echo json_encode(['success' => true]);
    exit;
}

http_response_code(405);
echo json_encode(['error' => 'Metodo non consentito']);
