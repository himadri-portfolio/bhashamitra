<?php
require_once __DIR__ . '/db.php';

$user = bm_require_user($conn);

echo json_encode([
    "user" => [
        "uid" => (string)$user['id'],
        "displayName" => $user['name'],
        "email" => $user['email'],
        "plan" => $user['plan']
    ]
]);
?>
