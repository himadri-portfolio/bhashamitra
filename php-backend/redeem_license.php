<?php
require_once __DIR__ . '/db.php';

$user = bm_require_user($conn);
$data = bm_read_json_body();
$key = trim($data['key'] ?? '');

if (!$key) {
    http_response_code(400);
    echo json_encode(["message" => "লাইসেন্স কী প্রদান করুন।"]);
    exit;
}

$hash = hash('sha256', $key);

try {
    $conn->beginTransaction();

    // 1. Check if key exists and is valid
    $stmt = $conn->prepare("SELECT id, redeemed_by_user_id, revoked FROM license_keys WHERE key_hash = ? LIMIT 1");
    $stmt->execute([$hash]);
    $license = $stmt->fetch();

    if (!$license) {
        throw new Exception("ভুল লাইসেন্স কী।");
    }
    if ($license['revoked']) {
        throw new Exception("এই কী-টি বাতিল করা হয়েছে।");
    }
    if ($license['redeemed_by_user_id']) {
        throw new Exception("এই কী-টি ইতিমধ্যেই ব্যবহার করা হয়েছে।");
    }

    // 2. Mark key as redeemed
    $updateKey = $conn->prepare("UPDATE license_keys SET redeemed_by_user_id = ?, redeemed_at = NOW() WHERE id = ?");
    $updateKey->execute([$user['id'], $license['id']]);

    // 3. Upgrade user plan
    $updateUser = $conn->prepare("UPDATE users SET plan = 'pro', pro_activated_at = NOW() WHERE id = ?");
    $updateUser->execute([$user['id']]);

    $conn->commit();

    echo json_encode([
        "ok" => true,
        "message" => "অভিনন্দন! আপনার প্রো প্ল্যান অ্যাক্টিভেট হয়েছে।",
        "plan" => "pro"
    ]);

} catch (Exception $e) {
    if ($conn->inTransaction()) $conn->rollBack();
    http_response_code(400);
    echo json_encode(["message" => $e->getMessage()]);
}
?>
