<?php
require __DIR__ . '/../config/test.php';
require __DIR__ . '/../vendor/autoload.php';

$host = getenv('DB_HOST') ?: 'db';
$port = getenv('DB_PORT') ?: '3306';
$name = getenv('DB_NAME') ?: 'magazzino_test';
$user = getenv('DB_USER') ?: 'magazzino';
$pass = getenv('DB_PASS') ?: '';

$pdo = new PDO("mysql:host=$host;port=$port;charset=utf8mb4", $user, $pass,
    [PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION]);

$pdo->exec("DROP DATABASE IF EXISTS `$name`");
$pdo->exec("CREATE DATABASE `$name` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci");
$pdo->exec("USE `$name`");

$schema = file_get_contents(__DIR__ . '/../sql/schema.sql');
foreach (array_filter(array_map('trim', explode(';', $schema))) as $stmt) {
    $pdo->exec($stmt);
}

$seedFile = getenv('SEED_FILE') ?: 'seed_test.sql';
$seed = file_get_contents(__DIR__ . '/../sql/' . $seedFile);
foreach (array_filter(array_map('trim', explode(';', $seed))) as $stmt) {
    $pdo->exec($stmt);
}

// Crea utenti di test tramite delight-im/PHP-Auth
$pdo->exec("USE `$name`");
$auth = new \Delight\Auth\Auth($pdo);

// test_admin (ruolo admin, roles_mask = 1)
$adminId = $auth->admin()->createUser(
    'admin@test.interno',
    'test1234',
    'test_admin'
);
$auth->admin()->addRoleForUserById($adminId, \Delight\Auth\Role::ADMIN);

// test_magazziniere (ruolo base, roles_mask = 0)
$auth->admin()->createUser(
    'magazziniere@test.interno',
    'test1234',
    'test_magazziniere'
);

echo "DB reset OK\n";
