<?php
declare(strict_types=1);

require_once __DIR__ . '/db.php';

/**
 * Admin Users API
 * Security updates:
 * - Requires admin auth via: Authorization: Bearer <ADMIN_API_KEY>
 *   (Reads ADMIN_API_KEY from php-backend/.env via db.php)
 * - Tightened CORS is handled in db.php
 *
 * Endpoints:
 * - GET    /admin_users.php               => list users
 * - DELETE /admin_users.php?id=123        => delete user by id
 *
 * Notes:
 * - Uses query param for DELETE for simplicity.
 */

// Admin auth required for all methods here
bm_require_admin();

$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';

try {
    if ($method === 'GET') {
        // Fetch users joined with license_keys
        // Order by users.id desc and licenses.id desc
        $sql = "SELECT u.id, u.name, u.email, u.created_at, u.plan, u.pro_activated_at,
                       lk.id as lk_id, lk.key_hash, lk.redeemed_at, lk.revoked
                FROM users u 
                LEFT JOIN license_keys lk ON lk.redeemed_by_user_id = u.id 
                ORDER BY u.id DESC, lk.id DESC";
        
        $stmt = $conn->prepare($sql);
        $stmt->execute();
        $rows = $stmt->fetchAll();
        
        $users = [];
        foreach ($rows as $row) {
            $uid = (int)$row['id'];
            if (!isset($users[$uid])) {
                $users[$uid] = [
                    'id' => $uid,
                    'name' => $row['name'],
                    'email' => $row['email'],
                    'created_at' => $row['created_at'],
                    'plan' => $row['plan'],
                    'pro_activated_at' => $row['pro_activated_at'],
                    'license_count' => 0,
                    'latest_license' => null,
                    'licenses' => []
                ];
            }
            
            // Add license if exists
            if ($row['lk_id']) {
                $license = [
                    'id' => (int)$row['lk_id'],
                    'key_hash' => $row['key_hash'],
                    'redeemed_at' => $row['redeemed_at'],
                    'revoked' => (int)$row['revoked']
                ];
                $users[$uid]['licenses'][] = $license;
                $users[$uid]['license_count']++;
                
                // Since ordered by lk.id DESC, the first one seen per user is the latest
                if ($users[$uid]['latest_license'] === null) {
                    $users[$uid]['latest_license'] = $license;
                }
            }
        }
        
        echo json_encode(array_values($users));
        exit;
    }

    if ($method === 'DELETE') {
        $id = $_GET['id'] ?? null;

        if ($id === null || $id === '' || !ctype_digit((string)$id)) {
            http_response_code(400);
            echo json_encode(["message" => "Invalid user id"]);
            exit;
        }

        $conn->beginTransaction();
        try {
            // First unlink from license_keys to avoid FK constraint error
            $stmt = $conn->prepare("UPDATE license_keys SET redeemed_by_user_id = NULL WHERE redeemed_by_user_id = :id");
            $stmt->execute(['id' => (int)$id]);

            // Then delete user
            $stmt = $conn->prepare("DELETE FROM users WHERE id = :id LIMIT 1");
            $stmt->execute(['id' => (int)$id]);

            $rowCount = $stmt->rowCount();
            
            if ($rowCount > 0) {
                $conn->commit();
                echo json_encode(["message" => "User deleted"]);
            } else {
                $conn->rollBack();
                http_response_code(404);
                echo json_encode(["message" => "User not found"]);
            }
        } catch (Throwable $e) {
            $conn->rollBack();
            throw $e;
        }
        exit;
    }

    http_response_code(405);
    echo json_encode(["message" => "Method not allowed"]);
    exit;

} catch (Throwable $e) {
    http_response_code(500);
    echo json_encode(["message" => "Server error"]);
    exit;
}