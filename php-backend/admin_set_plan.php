<?php
declare(strict_types=1);

require_once __DIR__ . '/db.php';

/**
 * Admin API: Set User Plan
 * 
 * Endpoint: POST /admin_set_plan.php
 * Auth: Authorization: Bearer <ADMIN_API_KEY>
 * 
 * Request JSON:
 * {
 *   "userId": 123,
 *   "plan": "free" | "pro",
 *   "revokeLicenses": boolean (optional)
 * }
 */

// Admin auth required
bm_require_admin();

if (($_SERVER['REQUEST_METHOD'] ?? 'POST') !== 'POST') {
    http_response_code(405);
    echo json_encode(["message" => "Method not allowed"]);
    exit;
}

$data = bm_read_json_body();

$userId = isset($data['userId']) ? (int)$data['userId'] : 0;
$plan = isset($data['plan']) ? (string)$data['plan'] : '';
$revokeLicenses = isset($data['revokeLicenses']) ? (bool)$data['revokeLicenses'] : false;

if ($userId <= 0 || !in_array($plan, ['free', 'pro'], true)) {
    http_response_code(400);
    echo json_encode(["message" => "Id এবং সঠিক plan ('free'/'pro') দিন।"]);
    exit;
}

try {
    $conn->beginTransaction();

    // 1. Update user plan
    // If upgrading to pro, set pro_activated_at. If downgrading, set to NULL.
    if ($plan === 'pro') {
        $stmt = $conn->prepare("UPDATE users SET plan = 'pro', pro_activated_at = NOW() WHERE id = :id LIMIT 1");
        $stmt->execute(['id' => $userId]);
    } else {
        $stmt = $conn->prepare("UPDATE users SET plan = 'free', pro_activated_at = NULL WHERE id = :id LIMIT 1");
        $stmt->execute(['id' => $userId]);
    }

    if ($stmt->rowCount() === 0) {
        // Checking if user exists
        $test = $conn->prepare("SELECT id FROM users WHERE id = :id");
        $test->execute(['id' => $userId]);
        if (!$test->fetch()) {
            $conn->rollBack();
            http_response_code(404);
            echo json_encode(["message" => "ইউজার পাওয়া যায়নি।"]);
            exit;
        }
    }

    // 2. Optional License Revocation
    if ($plan === 'free' && $revokeLicenses === true) {
        $upd = $conn->prepare("UPDATE license_keys SET revoked = 1 WHERE redeemed_by_user_id = :uid");
        $upd->execute(['uid' => $userId]);
    }

    $conn->commit();

    // Fetch updated user for response
    $stmt = $conn->prepare("SELECT id, name, email, plan, pro_activated_at FROM users WHERE id = :id");
    $stmt->execute(['id' => $userId]);
    $user = $stmt->fetch();

    echo json_encode([
        "message" => "Plan updated successfully",
        "user" => $user,
        "revokeLicenses" => ($plan === 'free' && $revokeLicenses)
    ]);

} catch (Throwable $e) {
    if ($conn->inTransaction()) {
        $conn->rollBack();
    }
    http_response_code(500);
    echo json_encode(["message" => "Server error", "error" => $e->getMessage()]);
}
?>
