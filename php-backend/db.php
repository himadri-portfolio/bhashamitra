<?php
declare(strict_types=1);

/**
 * Central bootstrap for:
 * - .env loading (php-backend/.env)
 * - CORS (tightened, origin allow-list)
 * - PDO connection ($conn)
 * - Admin auth helper (Bearer token)
 */

header('Content-Type: application/json; charset=utf-8');

/* -------------------------------------------------------------------------- */
/*                              .env LOADER                                   */
/* -------------------------------------------------------------------------- */

function bm_load_env_file(string $filePath): void
{
    if (!is_readable($filePath)) return;

    $lines = file($filePath, FILE_IGNORE_NEW_LINES | FILE_SKIP_EMPTY_LINES);
    if (!$lines) return;

    foreach ($lines as $line) {
        $line = trim($line);
        if ($line === '' || str_starts_with($line, '#')) continue;

        $pos = strpos($line, '=');
        if ($pos === false) continue;

        $key = trim(substr($line, 0, $pos));
        $val = trim(substr($line, $pos + 1));

        // strip quotes
        if ((str_starts_with($val, '"') && str_ends_with($val, '"')) ||
            (str_starts_with($val, "'") && str_ends_with($val, "'"))) {
            $val = substr($val, 1, -1);
        }

        if ($key !== '' && getenv($key) === false) {
            putenv("$key=$val");
            $_ENV[$key] = $val;
        }
    }
}

function bm_env(string $key, ?string $default = null): ?string
{
    $v = getenv($key);
    if ($v === false || $v === '') return $default;
    return $v;
}

// Load php-backend/.env (এই ফাইলটি সার্ভারে রাখবেন)
bm_load_env_file(__DIR__ . '/.env');


/* -------------------------------------------------------------------------- */
/*                                   CORS                                     */
/* -------------------------------------------------------------------------- */

$allowedOrigins = array_values(array_filter(array_map(
    'trim',
    explode(',', bm_env('CORS_ALLOWED_ORIGINS', 'https://bhashamitra.top,https://localhost:3000'))
)));

$origin = $_SERVER['HTTP_ORIGIN'] ?? '';

// NOTE: কিছু environment এ Origin "null" আসতে পারে। দরকার হলে .env এ "null" যোগ করতে পারেন।
if ($origin !== '') {
    if (in_array($origin, $allowedOrigins, true)) {
        header("Access-Control-Allow-Origin: {$origin}");
        header('Vary: Origin');
    } else {
        http_response_code(403);
        echo json_encode(['message' => 'CORS blocked: Origin not allowed']);
        exit;
    }
}

header('Access-Control-Allow-Methods: GET, POST, DELETE, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type, Authorization, X-Admin-Secret, x-admin-secret');
header('Access-Control-Max-Age: 86400');

if (($_SERVER['REQUEST_METHOD'] ?? '') === 'OPTIONS') {
    http_response_code(204);
    exit;
}


/* -------------------------------------------------------------------------- */
/*                                 DB CONNECT                                 */
/* -------------------------------------------------------------------------- */

$host     = bm_env('DB_HOST', 'localhost');
$db_name  = bm_env('DB_NAME', '');
$username = bm_env('DB_USER', '');
$password = bm_env('DB_PASS', '');

if ($db_name === '' || $username === '') {
    http_response_code(500);
    echo json_encode(['message' => 'Server misconfigured: DB credentials missing']);
    exit;
}

try {
    $dsn = "mysql:host={$host};dbname={$db_name};charset=utf8mb4";
    $conn = new PDO($dsn, $username, $password, [
        PDO::ATTR_ERRMODE            => PDO::ERRMODE_EXCEPTION,
        PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
        PDO::ATTR_EMULATE_PREPARES   => false,
    ]);
} catch (PDOException $e) {
    http_response_code(500);
    echo json_encode(['message' => 'Database connection error']);
    exit;
}


/* -------------------------------------------------------------------------- */
/*                             REQUEST HELPERS                                */
/* -------------------------------------------------------------------------- */

function bm_getallheaders_safe(): array
{
    if (function_exists('getallheaders')) {
        $h = getallheaders();
        return is_array($h) ? $h : [];
    }

    // Fallback for non-Apache SAPIs
    $headers = [];
    foreach ($_SERVER as $name => $value) {
        if (str_starts_with($name, 'HTTP_')) {
            $key = str_replace(' ', '-', ucwords(strtolower(str_replace('_', ' ', substr($name, 5)))));
            $headers[$key] = $value;
        }
    }
    return $headers;
}

function bm_get_bearer_token(): string
{
    $headers = bm_getallheaders_safe();

    // Normalize lookup for Authorization
    $auth = $headers['Authorization'] ?? $headers['authorization'] ?? ($_SERVER['HTTP_AUTHORIZATION'] ?? '');
    if (!$auth) return '';

    if (preg_match('/Bearer\s+(.+)/i', $auth, $m)) {
        return trim($m[1]);
    }
    return '';
}

function bm_read_json_body(): array
{
    $raw = file_get_contents('php://input') ?: '';
    if ($raw === '') return [];
    $data = json_decode($raw, true);
    return is_array($data) ? $data : [];
}

/**
 * Stronger admin auth:
 * - Require Authorization: Bearer <ADMIN_API_KEY>
 * - Secret stored in php-backend/.env (not hardcoded)
 *
 * Backward-compat:
 * - also accepts header "x-admin-secret" for now (optional), if you want remove later.
 */
function bm_require_admin(): void
{
    $adminKey = bm_env('ADMIN_API_KEY', '');
    if ($adminKey === '') {
        http_response_code(500);
        echo json_encode(['message' => 'Server misconfigured: ADMIN_API_KEY missing']);
        exit;
    }

    $bearer = bm_get_bearer_token();

    $headers = bm_getallheaders_safe();
    $legacy = $headers['x-admin-secret'] ?? $headers['X-Admin-Secret'] ?? '';

    $provided = $bearer !== '' ? $bearer : $legacy;

    if ($provided === '') {
        http_response_code(401);
        echo json_encode(['message' => 'Unauthorized: admin token missing']);
        exit;
    }

    if (!hash_equals($adminKey, $provided)) {
        http_response_code(403);
        echo json_encode(['message' => 'Access Denied']);
        exit;
    }
}

/**
 * Identify user by Bearer token (session_token)
 */
function bm_auth_user(PDO $conn): ?array
{
    $token = bm_get_bearer_token();
    if (!$token) return null;

    $stmt = $conn->prepare("SELECT id, name, email, plan FROM users WHERE session_token = :t AND token_expires_at > NOW() LIMIT 1");
    $stmt->execute(['t' => $token]);
    $user = $stmt->fetch();

    return $user ?: null;
}

/**
 * Require user auth or 401
 */
function bm_require_user(PDO $conn): array
{
    $user = bm_auth_user($conn);
    if (!$user) {
        http_response_code(401);
        echo json_encode(['message' => 'Unauthorized: please login again']);
        exit;
    }
    return $user;
}
?>