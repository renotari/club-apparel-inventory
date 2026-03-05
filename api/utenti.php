<?php
/**
 * Utenti endpoint (admin only).
 * GET             — lista utenti
 * POST            — crea utente
 * PUT   ?id=N     — modifica utente (reset password, cambio ruolo)
 * DELETE ?id=N    — disattiva utente
 */

require_once __DIR__ . '/../vendor/autoload.php';

$method = $_SERVER['REQUEST_METHOD'];
$requiredRole = \Delight\Auth\Role::ADMIN;

require_once __DIR__ . '/../includes/auth_check.php';

if ($method === 'GET') {
    $stmt = $pdo->query(
        "SELECT id, email, username, status, roles_mask, registered, last_login
         FROM users ORDER BY username"
    );
    $users = $stmt->fetchAll(PDO::FETCH_ASSOC);
    foreach ($users as &$u) {
        $u['role'] = ((int)$u['roles_mask'] & \Delight\Auth\Role::ADMIN) ? 'admin' : 'magazziniere';
        unset($u['roles_mask']);
    }
    unset($u);
    echo json_encode(['utenti' => $users]);
    exit;
}

if ($method === 'POST') {
    $input = json_decode(file_get_contents('php://input'), true);
    $username = trim($input['username'] ?? '');
    $password = $input['password'] ?? '';
    $email = trim($input['email'] ?? ($username . '@interno'));
    $role = $input['role'] ?? 'magazziniere';

    if (!$username || !$password) {
        http_response_code(422);
        echo json_encode(['error' => 'Username e password obbligatori']);
        exit;
    }

    try {
        $userId = $auth->admin()->createUser($email, $password, $username);
        if ($role === 'admin') {
            $auth->admin()->addRoleForUserById($userId, \Delight\Auth\Role::ADMIN);
        }
        http_response_code(201);
        echo json_encode(['success' => true, 'user_id' => $userId, 'csrf_token' => $newCsrfToken]);
        exit;
    } catch (\Delight\Auth\DuplicateUsernameException $e) {
        http_response_code(422);
        echo json_encode(['error' => 'Username già esistente']);
        exit;
    } catch (\Exception $e) {
        http_response_code(500);
        error_log('utenti.php: ' . $e->getMessage());
        echo json_encode(['error' => 'Errore creazione utente']);
        exit;
    }
}

if ($method === 'PUT') {
    $id = (int)($_GET['id'] ?? 0);
    if (!$id) {
        http_response_code(422);
        echo json_encode(['error' => 'ID utente obbligatorio']);
        exit;
    }
    $input = json_decode(file_get_contents('php://input'), true);

    try {
        // Reset password
        if (!empty($input['password'])) {
            $auth->admin()->changePasswordForUserById($id, $input['password']);
        }

        // Change role
        if (array_key_exists('role', $input)) {
            if ($input['role'] === 'admin') {
                $auth->admin()->addRoleForUserById($id, \Delight\Auth\Role::ADMIN);
            } else {
                $auth->admin()->removeRoleForUserById($id, \Delight\Auth\Role::ADMIN);
            }
        }

        echo json_encode(['success' => true, 'csrf_token' => $newCsrfToken]);
        exit;
    } catch (\Exception $e) {
        http_response_code(500);
        error_log('utenti.php: ' . $e->getMessage());
        echo json_encode(['error' => 'Errore modifica utente']);
        exit;
    }
}

if ($method === 'DELETE') {
    $id = (int)($_GET['id'] ?? 0);
    if (!$id) {
        http_response_code(422);
        echo json_encode(['error' => 'ID utente obbligatorio']);
        exit;
    }
    // Don't allow deactivating yourself
    if ($id === $currentUserId) {
        http_response_code(422);
        echo json_encode(['error' => 'Non puoi disattivare il tuo account']);
        exit;
    }
    // Deactivate (ban) the user
    try {
        $pdo->prepare("UPDATE users SET status = 1 WHERE id = ?")->execute([$id]);
        echo json_encode(['success' => true, 'csrf_token' => $newCsrfToken]);
        exit;
    } catch (\Exception $e) {
        http_response_code(500);
        error_log('utenti.php: ' . $e->getMessage());
        echo json_encode(['error' => 'Errore disattivazione utente']);
        exit;
    }
}

http_response_code(405);
echo json_encode(['error' => 'Metodo non consentito']);
