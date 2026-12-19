<?php
include 'db.php';

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') { exit(0); }

$data = json_decode(file_get_contents("php://input"));

if (!empty($data->email) && !empty($data->password)) {
    $query = "SELECT id, name, email, password FROM users WHERE email = :email";
    $stmt = $conn->prepare($query);
    $stmt->execute(['email' => $data->email]);
    $user = $stmt->fetch(PDO::FETCH_ASSOC);

    if ($user && password_verify($data->password, $user['password'])) {
        $token = bin2hex(random_bytes(32)); 
        $expires = date('Y-m-d H:i:s', strtotime('+30 days'));

        $update = $conn->prepare("UPDATE users SET session_token = :t, token_expires_at = :e WHERE id = :id");
        $update->execute(['t' => $token, 'e' => $expires, 'id' => $user['id']]);

        http_response_code(200);
        echo json_encode([
            "message" => "লগইন সফল!",
            "token" => $token,
            "user" => [
                "uid" => $user['id'], 
                "displayName" => $user['name'], 
                "email" => $user['email'],
                "plan" => $user['plan'] ?? 'free'
            ]
        ]);
    } else {
        http_response_code(401);
        echo json_encode(["message" => "ইমেইল বা পাসওয়ার্ড ভুল।"]);
    }
} else {
    http_response_code(400);
    echo json_encode(["message" => "ইমেইল ও পাসওয়ার্ড দিন।"]);
}
?>