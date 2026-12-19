<?php
declare(strict_types=1);

require_once __DIR__ . '/db.php';

/**
 * Admin API: Reveal License Key
 */

header('Content-Type: application/json; charset=utf-8');
bm_require_admin();

$id = (int)($_GET['id'] ?? 0);

if ($id <= 0) {
    http_response_code(400);
    echo json_encode(["message" => "Invalid ID"]);
    exit;
}

try {
    $stmt = $conn->prepare("SELECT key_ciphertext, key_iv, key_tag, revoked FROM license_keys WHERE id = ? LIMIT 1");
    $stmt->execute([$id]);
    $row = $stmt->fetch();

    if (!$row) {
        throw new Exception("License not found");
    }

    if (!$row['key_ciphertext']) {
        throw new Exception("This is a legacy HashOnly key and cannot be revealed.");
    }

    // Load encryption key
    $encKeyBase64 = bm_env('LICENSE_ENC_KEY', '');
    $encKey = base64_decode($encKeyBase64);

    $ciphertext = base64_decode($row['key_ciphertext']);
    $iv = base64_decode($row['key_iv']);
    $tag = base64_decode($row['key_tag']);

    $plaintext = openssl_decrypt($ciphertext, 'aes-256-gcm', $encKey, OPENSSL_RAW_DATA, $iv, $tag);

    if ($plaintext === false) {
        throw new Exception("Decryption failed. Check LICENSE_ENC_KEY.");
    }

    echo json_encode([
        "id" => $id,
        "key" => $plaintext,
        "revoked" => (bool)$row['revoked']
    ]);

} catch (Throwable $e) {
    http_response_code(400);
    echo json_encode(["message" => $e->getMessage()]);
}
