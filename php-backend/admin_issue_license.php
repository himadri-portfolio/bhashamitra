<?php
declare(strict_types=1);

require_once __DIR__ . '/db.php';

/**
 * Admin API: Issue/Revoke License Key
 */

header('Content-Type: application/json; charset=utf-8');
bm_require_admin();

$data = bm_read_json_body();
$id   = (int)($data['id'] ?? 0);

if ($id <= 0) {
    http_response_code(400);
    echo json_encode(["message" => "Invalid ID"]);
    exit;
}

try {
    if (isset($data['revoked'])) {
        $revoked = $data['revoked'] ? 1 : 0;
        $stmt = $conn->prepare("UPDATE license_keys SET revoked = ? WHERE id = ?");
        $stmt->execute([$revoked, $id]);
        echo json_encode(["message" => $revoked ? "Key revoked" : "Key un-revoked"]);
        exit;
    }

    $issued_to = trim($data['issued_to'] ?? '');
    $notes     = trim($data['notes'] ?? '');

    if ($issued_to === '') {
        throw new Exception("Customer email/name is required to issue.");
    }

    // Check if redeemed
    $stmt = $conn->prepare("SELECT redeemed_by_user_id FROM license_keys WHERE id = ?");
    $stmt->execute([$id]);
    $row = $stmt->fetch();
    if ($row && $row['redeemed_by_user_id']) {
        throw new Exception("এই কি-টি ইতিমধ্যেই রিডিম করা হয়েছে।");
    }

    $stmt = $conn->prepare("UPDATE license_keys SET issued_to = ?, issued_at = NOW(), notes = ? WHERE id = ?");
    $stmt->execute([$issued_to, $notes, $id]);

    echo json_encode(["message" => "License issued to $issued_to"]);

} catch (Throwable $e) {
    http_response_code(400);
    echo json_encode(["message" => $e->getMessage()]);
}
