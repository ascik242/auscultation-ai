<?php
// api/contact/index.php

require_once '../../config/config.php';
require_once '../../config/database.php';

// CORS & Preflight
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: POST, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type, X-API-Key');
header('Content-Type: application/json; charset=utf-8');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit;
}

// Only POST allowed
if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    echo json_encode(["success" => false, "message" => "Method not allowed. Use POST."]);
    exit;
}

// Check API Key
$headers = getallheaders();
$apiKey = $headers['X-API-Key'] ?? $headers['x-api-key'] ?? '';
if ($apiKey !== API_KEY) {
    http_response_code(401);
    echo json_encode(["success" => false, "message" => "Unauthorized"]);
    exit;
}

// Rate Limiting
$ipAddress = $_SERVER['REMOTE_ADDR'] ?? '0.0.0.0';
try {
    $stmt = $pdo->prepare("SELECT request_count, last_request FROM rate_limits WHERE ip_address = ?");
    $stmt->execute([$ipAddress]);
    $rateLimit = $stmt->fetch();
    
    if ($rateLimit) {
        $lastRequestTime = strtotime($rateLimit['last_request']);
        if (time() - $lastRequestTime < RATE_LIMIT_TIME_WINDOW_SEC) {
            if ($rateLimit['request_count'] >= RATE_LIMIT_MAX_REQUESTS) {
                http_response_code(429);
                echo json_encode(["success" => false, "message" => "Too many requests"]);
                exit;
            } else {
                $pdo->prepare("UPDATE rate_limits SET request_count = request_count + 1, last_request = CURRENT_TIMESTAMP WHERE ip_address = ?")->execute([$ipAddress]);
            }
        } else {
            $pdo->prepare("UPDATE rate_limits SET request_count = 1, last_request = CURRENT_TIMESTAMP WHERE ip_address = ?")->execute([$ipAddress]);
        }
    } else {
        $pdo->prepare("INSERT INTO rate_limits (ip_address, request_count) VALUES (?, 1)")->execute([$ipAddress]);
    }
} catch (PDOException $e) {
    error_log("Rate limit error: " . $e->getMessage());
}

// Parse JSON Body
$input = file_get_contents('php://input');
$data = json_decode($input, true);

if (json_last_error() !== JSON_ERROR_NONE) {
    http_response_code(400);
    echo json_encode(["success" => false, "message" => "Invalid JSON"]);
    exit;
}

$device = $data['device'] ?? null;
$status = $data['status'] ?? null;

// Validate Inputs
if (empty($device)) {
    http_response_code(422);
    echo json_encode(["success" => false, "message" => "Device is required"]);
    exit;
}

if (empty($status)) {
    http_response_code(422);
    echo json_encode(["success" => false, "message" => "Status is required"]);
    exit;
}

if (strlen($device) > 100 || strlen($status) > 100) {
    http_response_code(400);
    echo json_encode(["success" => false, "message" => "Input too long"]);
    exit;
}

// Save to DB
$userAgent = $_SERVER['HTTP_USER_AGENT'] ?? null;

try {
    $stmt = $pdo->prepare("INSERT INTO contact_events (device, status, ip_address, user_agent) VALUES (?, ?, ?, ?)");
    $stmt->execute([$device, $status, $ipAddress, $userAgent]);
    $insertedId = $pdo->lastInsertId();
    
    // Fetch inserted record to get created_at
    $stmt = $pdo->prepare("SELECT created_at FROM contact_events WHERE id = ?");
    $stmt->execute([$insertedId]);
    $event = $stmt->fetch();
    
    http_response_code(200);
    echo json_encode([
        "success" => true,
        "message" => "Contact event received",
        "device" => htmlspecialchars($device),
        "status" => htmlspecialchars($status),
        "received_at" => $event['created_at']
    ]);
} catch (PDOException $e) {
    error_log("DB Insert Error: " . $e->getMessage());
    http_response_code(500);
    echo json_encode(["success" => false, "message" => "Internal server error"]);
    exit;
}
