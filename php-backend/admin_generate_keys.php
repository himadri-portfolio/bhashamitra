<?php
declare(strict_types=1);

require_once __DIR__ . '/db.php';

/**
 * Admin API: Generate License Keys
 * 
 * Endpoint: POST /admin_generate_keys.php
 * Auth: Authorization: Bearer <ADMIN_API_KEY>
 * 
 * Request JSON:
 * {
 *   "count": 100 | 1000 | etc.
 * }
 */

header('Content-Type: application/json; charset=utf-8');

// Admin auth required
bm_require_admin();

if (($_SERVER['REQUEST_METHOD'] ?? 'POST') !== 'POST') {
    http_response_code(405);
    echo json_encode(["message" => "Method not allowed"]);
    exit;
}

// Read JSON body
$raw = file_get_contents('php://input') ?: '';
if ($raw === '') {
    http_response_code(400);
    echo json_encode(["message" => "Empty request body"]);
    exit;
}
$data = json_decode($raw, true);
if (json_last_error() !== JSON_ERROR_NONE) {
    http_response_code(400);
    echo json_encode(["message" => "Invalid JSON"]);
    exit;
}

$count = isset($data['count']) ? (int)$data['count'] : 0;

if ($count <= 0 || $count > 5000) {
    http_response_code(400);
    echo json_encode(["message" => "সঠিক সংখ্যা (১-৫০০০) দিন।"]);
    exit;
}

$alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
$alphabetLen = strlen($alphabet);

function generatePlainKey(string $alphabet, int $alphabetLen): string {
    $parts = [];
    for ($i = 0; $i < 4; $i++) {
        $part = '';
        $bytes = random_bytes(4);
        for ($j = 0; $j < 4; $j++) {
            $part .= $alphabet[ord($bytes[$j]) % $alphabetLen];
        }
        $parts[] = $part;
    }
    return 'BM-PRO-' . implode('-', $parts);
}

try {
    $conn->beginTransaction();

    $plaintextKeys = [];
    $insertedCount = 0;
    $attempts = 0;
    $maxAttempts = $count * 10;

    // Load encryption key
    $encKeyBase64 = bm_env('LICENSE_ENC_KEY', '');
    if (!$encKeyBase64) {
        throw new Exception("LICENSE_ENC_KEY is missing in .env");
    }
    $encKey = base64_decode($encKeyBase64);
    if (strlen($encKey) !== 32) {
        throw new Exception("Invalid LICENSE_ENC_KEY length");
    }

    $stmt = $conn->prepare("INSERT IGNORE INTO license_keys (key_hash, key_ciphertext, key_iv, key_tag, key_last4) VALUES (:h, :c, :iv, :t, :l)");

    while ($insertedCount < $count && $attempts < $maxAttempts) {
        $attempts++;
        $key = generatePlainKey($alphabet, $alphabetLen);
        $hash = hash('sha256', $key);
        
        // Encrypt key
        $iv = random_bytes(12);
        $tag = "";
        $ciphertext = openssl_encrypt($key, 'aes-256-gcm', $encKey, OPENSSL_RAW_DATA, $iv, $tag);
        
        $last4 = substr($key, -8); // Store last 8 characters for masked display

        $stmt->execute([
            'h'   => $hash,
            'c'   => base64_encode($ciphertext),
            'iv'  => base64_encode($iv),
            't'   => base64_encode($tag),
            'l'   => $last4
        ]);
        
        // Only collect keys that were successfully inserted
        if ($stmt->rowCount() === 1) {
            $plaintextKeys[] = $key;
            $insertedCount++;
        }
    }

    if ($insertedCount < $count) {
        $conn->rollBack();
        http_response_code(500);
        echo json_encode(["message" => "Unique keys জেনারেট করা সম্ভব হয়নি। আবার চেষ্টা করুন।"]);
        exit;
    }

    $conn->commit();

    echo json_encode([
        "message" => "Keys generated successfully",
        "inserted" => $insertedCount,
        "keys" => $plaintextKeys
    ]);

} catch (Throwable $e) {
    if ($conn->inTransaction()) {
        $conn->rollBack();
    }
    http_response_code(500);
    echo json_encode(["message" => $e->getMessage()]);
}
?>
