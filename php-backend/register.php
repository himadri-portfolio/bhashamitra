<?php
include 'db.php';

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') { exit(0); } // Handle Preflight

$data = json_decode(file_get_contents("php://input"));

if (!empty($data->name) && !empty($data->email) && !empty($data->password)) {
    
    // Check if email exists
    $checkQuery = "SELECT id FROM users WHERE email = :email";
    $stmt = $conn->prepare($checkQuery);
    $stmt->execute(['email' => $data->email]);
    
    if ($stmt->rowCount() > 0) {
        http_response_code(400);
        echo json_encode(["message" => "এই ইমেইল দিয়ে ইতিমধ্যে একাউন্ট আছে।"]);
    } else {
        // Create User
        $query = "INSERT INTO users (name, email, password) VALUES (:name, :email, :password)";
        $stmt = $conn->prepare($query);
        
        $password_hash = password_hash($data->password, PASSWORD_BCRYPT);
        
        if ($stmt->execute(['name' => $data->name, 'email' => $data->email, 'password' => $password_hash])) {
            $user_id = $conn->lastInsertId();
            $token = bin2hex(random_bytes(32));
            $expires = date('Y-m-d H:i:s', strtotime('+30 days'));

            $update = $conn->prepare("UPDATE users SET session_token = :t, token_expires_at = :e WHERE id = :id");
            $update->execute(['t' => $token, 'e' => $expires, 'id' => $user_id]);
            
            http_response_code(201);
            echo json_encode([
                "message" => "রেজিস্ট্রেশন সফল!",
                "token" => $token,
                "user" => [
                    "uid" => (string)$user_id, 
                    "displayName" => $data->name, 
                    "email" => $data->email,
                    "plan" => "free"
                ]
            ]);
        } else {
            http_response_code(503);
            echo json_encode(["message" => "সার্ভার এরর।"]);
        }
    }
} else {
    http_response_code(400);
    echo json_encode(["message" => "অসম্পূর্ণ তথ্য।"]);
}
?>