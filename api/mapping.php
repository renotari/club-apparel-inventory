<?php
/**
 * Mapping marca+categoria endpoint (admin only).
 * GET             — lista mapping
 * POST            — crea mapping
 * DELETE ?id=N    — elimina mapping
 */

require_once __DIR__ . '/../vendor/autoload.php';

$method = $_SERVER['REQUEST_METHOD'];
$requiredRole = \Delight\Auth\Role::ADMIN;

require_once __DIR__ . '/../includes/auth_check.php';

if ($method === 'GET') {
    $stmt = $pdo->query(
        "SELECT mmc.*, m.nome AS marca_nome, c.nome AS categoria_nome, gt.nome AS gruppo_taglie_nome
         FROM mapping_marca_categoria mmc
         JOIN marche m ON mmc.marca_id = m.id
         JOIN categorie c ON mmc.categoria_id = c.id
         JOIN gruppi_taglie gt ON mmc.gruppo_taglie_id = gt.id
         ORDER BY m.nome, c.nome"
    );
    echo json_encode(['mapping' => $stmt->fetchAll(PDO::FETCH_ASSOC)]);
    exit;
}

if ($method === 'POST') {
    $input = json_decode(file_get_contents('php://input'), true);
    $marcaId = (int)($input['marca_id'] ?? 0);
    $categoriaId = (int)($input['categoria_id'] ?? 0);
    $gruppoTaglieId = (int)($input['gruppo_taglie_id'] ?? 0);

    if (!$marcaId || !$categoriaId || !$gruppoTaglieId) {
        http_response_code(422);
        echo json_encode(['error' => 'marca_id, categoria_id e gruppo_taglie_id obbligatori']);
        exit;
    }

    // Check duplicate
    $stmt = $pdo->prepare("SELECT 1 FROM mapping_marca_categoria WHERE marca_id = ? AND categoria_id = ?");
    $stmt->execute([$marcaId, $categoriaId]);
    if ($stmt->fetchColumn()) {
        http_response_code(422);
        echo json_encode(['error' => 'Mapping già esistente per questa combinazione']);
        exit;
    }

    $stmt = $pdo->prepare(
        "INSERT INTO mapping_marca_categoria (marca_id, categoria_id, gruppo_taglie_id) VALUES (?, ?, ?)"
    );
    $stmt->execute([$marcaId, $categoriaId, $gruppoTaglieId]);
    http_response_code(201);
    echo json_encode(['success' => true, 'id' => (int)$pdo->lastInsertId()]);
    exit;
}

if ($method === 'DELETE') {
    $id = (int)($_GET['id'] ?? 0);
    if (!$id) {
        http_response_code(422);
        echo json_encode(['error' => 'ID obbligatorio']);
        exit;
    }
    $pdo->prepare("DELETE FROM mapping_marca_categoria WHERE id = ?")->execute([$id]);
    echo json_encode(['success' => true]);
    exit;
}

http_response_code(405);
echo json_encode(['error' => 'Metodo non consentito']);
