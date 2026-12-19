<?php
declare(strict_types=1);

require_once __DIR__ . '/db.php';

/**
 * Admin API: Get Licenses
 */

header('Content-Type: application/json; charset=utf-8');
bm_require_admin();

$search = trim($_GET['search'] ?? '');
$status = trim($_GET['status'] ?? '');
$offset = (int)($_GET['offset'] ?? 0);
$limit  = (int)($_GET['limit'] ?? 1000);

try {
    $where = ["1=1"];
    $params = [];

    if ($search !== '') {
        $where[] = "(lk.issued_to LIKE :s1 OR u.email LIKE :s2 OR lk.key_last4 LIKE :s3)";
        $params['s1'] = "%$search%";
        $params['s2'] = "%$search%";
        $params['s3'] = "%$search%";
    }

    if ($status !== '') {
        if ($status === 'Revoked') {
            $where[] = "lk.revoked = 1";
        } elseif ($status === 'Redeemed') {
            $where[] = "lk.redeemed_by_user_id IS NOT NULL AND lk.revoked = 0";
        } elseif ($status === 'Issued') {
            $where[] = "lk.issued_to IS NOT NULL AND lk.redeemed_by_user_id IS NULL AND lk.revoked = 0";
        } elseif ($status === 'HashOnly') {
            $where[] = "lk.key_ciphertext IS NULL";
        } elseif ($status === 'Available') {
            $where[] = "lk.issued_to IS NULL AND lk.redeemed_by_user_id IS NULL AND lk.revoked = 0 AND lk.key_ciphertext IS NOT NULL";
        }
    }

    $whereStr = implode(" AND ", $where);

    $sql = "SELECT lk.id, lk.key_hash, lk.key_last4, lk.issued_to, lk.issued_at, lk.notes, lk.revoked, lk.redeemed_at, 
                   u.email as redeemed_by_email, lk.key_ciphertext
            FROM license_keys lk
            LEFT JOIN users u ON lk.redeemed_by_user_id = u.id
            WHERE $whereStr
            ORDER BY lk.id DESC
            LIMIT $limit OFFSET $offset";

    $stmt = $conn->prepare($sql);
    $stmt->execute($params);
    $rows = $stmt->fetchAll();

    $licenses = [];
    foreach ($rows as $row) {
        $st = "Available";
        if ($row['revoked']) $st = "Revoked";
        elseif ($row['redeemed_by_email']) $st = "Redeemed";
        elseif ($row['issued_to']) $st = "Issued";
        elseif ($row['key_ciphertext'] === null) $st = "HashOnly";

        $licenses[] = [
            "id" => $row['id'],
            "masked_key" => "BM-PRO-****-****-****-" . ($row['key_last4'] ?? "****"),
            "status" => $st,
            "issued_to" => $row['issued_to'],
            "issued_at" => $row['issued_at'],
            "redeemed_by" => $row['redeemed_by_email'],
            "redeemed_at" => $row['redeemed_at'],
            "notes" => $row['notes']
        ];
    }

    echo json_encode([
        "ok" => true,
        "licenses" => $licenses
    ]);

} catch (Throwable $e) {
    http_response_code(500);
    echo json_encode(["message" => "Server error: " . $e->getMessage()]);
}
