<?php
declare(strict_types=1);

require_once __DIR__ . '/db.php';

/**
 * Admin Password Reset API
 * Security updates:
 * - Requires admin auth via: Authorization: Bearer <ADMIN_API_KEY>
 *   (Reads ADMIN_API_KEY from php-backend/.env via db.php)
 *
 * Endpoint:
 * - POST /admin_reset.php
 *
 * Body (JSON):
 * {
 *   "email": "user@example.com",
 *   "newPassword": "NewStrongPassword123"
 * }
 */

// Admin auth required
bm_require_admin();

$method = $_SERVER['REQUEST_METHOD'] ?? 'POST';

if ($method !== 'POST') {
    http_response_code(405);
    echo json_encode(["message" => "Method not allowed"]);
    exit;
}

$data = bm_read_json_body();

$email = isset($data['email']) ? trim((string)$data['email']) : '';
$newPassword = isset($data['newPassword']) ? (string)$data['newPassword'] : '';

if ($email === '' || $newPassword === '') {
    http_response_code(400);
    echo json_encode(["message" => "ইমেইল এবং নতুন পাসওয়ার্ড দিন।"]);
    exit;
}

if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
    http_response_code(400);
    echo json_encode(["message" => "সঠিক ইমেইল দিন।"]);
    exit;
}

// Minimum password policy (basic)
if (mb_strlen($newPassword) < 6) {
    http_response_code(400);
    echo json_encode(["message" => "পাসওয়ার্ড কমপক্ষে ৬ অক্ষরের হতে হবে।"]);
    exit;
}

try {
    $new_hash = password_hash($newPassword, PASSWORD_BCRYPT);

    $stmt = $conn->prepare("UPDATE users SET password = :pass WHERE email = :email LIMIT 1");
    $stmt->execute([
        'pass'  => $new_hash,
        'email' => $email
    ]);

    if ($stmt->rowCount() > 0) {
        echo json_encode(["message" => "Password reset successful"]);
    } else {
        http_response_code(404);
        echo json_encode(["message" => "User not found"]);
    }
    exit;

} catch (Throwable $e) {
    http_response_code(500);
    echo json_encode(["message" => "Server error"]);
    exit;
}