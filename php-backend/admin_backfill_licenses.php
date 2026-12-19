<?php
declare(strict_types=1);

require_once __DIR__ . '/db.php';

/**
 * Admin API: Backfill Licenses (One-time use)
 */

header('Content-Type: application/json; charset=utf-8');
bm_require_admin();

$data = bm_read_json_body();
$keys = $data['keys'] ?? [];

if (!is_array($keys) || empty($keys)) {
    http_response_code(400);
    echo json_encode(["message" => "No keys provided"]);
    exit;
}

try {
    // Load encryption key
    $encKeyBase64 = bm_env('LICENSE_ENC_KEY', '');
    if (!$encKeyBase64) throw new Exception("LICENSE_ENC_KEY is missing");
    $encKey = base64_decode($encKeyBase64);

    $matched = 0;
    $missing = 0;
    $skipped = 0;

    $stmtFind = $conn->prepare("SELECT id, key_ciphertext FROM license_keys WHERE key_hash = ? LIMIT 1");
    $stmtUpdate = $conn->prepare("UPDATE license_keys SET key_ciphertext = ?, key_iv = ?, key_tag = ?, key_last4 = ? WHERE id = ?");

    foreach ($keys as $key) {
        $key = trim($key);
        if (!$key) continue;

        $hash = hash('sha256', $key);
        $stmtFind->execute([$hash]);
        $row = $stmtFind->fetch();

        if ($row) {
            if ($row['key_ciphertext'] !== null) {
                $skipped++;
                continue;
            }

            // Encrypt and update
            $iv = random_bytes(12);
            $tag = "";
            $ciphertext = openssl_encrypt($key, 'aes-256-gcm', $encKey, OPENSSL_RAW_DATA, $iv, $tag);
            $last4 = substr($key, -8);

            $stmtUpdate->execute([
                base64_encode($ciphertext),
                base64_encode($iv),
                base64_encode($tag),
                $last4,
                $row['id']
            ]);
            $matched++;
        } else {
            $missing++;
        }
    }

    echo json_encode([
        "requested" => count($keys),
        "matched_updated" => $matched,
        "missing" => $missing,
        "skipped_already_encrypted" => $skipped
    ]);

} catch (Throwable $e) {
    http_response_code(500);
    echo json_encode(["message" => $e->getMessage()]);
}
