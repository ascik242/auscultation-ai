<?php
// api/health/index.php
require_once '../../config/config.php';
require_once '../../config/database.php';

header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, POST, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type, X-API-Key');
header('Content-Type: application/json; charset=utf-8');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit;
}

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    // ESP32 kodini o'zgartirmaslik uchun API Key tekshiruvini olib tashladik
    /*
    $headers = getallheaders();
    $apiKey = $headers['X-API-Key'] ?? $headers['x-api-key'] ?? '';
    if ($apiKey !== API_KEY) {
        http_response_code(401);
        echo json_encode(["success" => false, "message" => "Unauthorized"]);
        exit;
    }
    */

    $input = file_get_contents('php://input');
    $data = json_decode($input, true);

    if (json_last_error() !== JSON_ERROR_NONE) {
        http_response_code(400);
        echo json_encode(["success" => false, "message" => "Invalid JSON"]);
        exit;
    }

    $device = $data['device'] ?? null;
    $contact = $data['contact'] ?? null;
    $event = $data['event'] ?? null;

    if (empty($device) || !isset($contact) || empty($event)) {
        http_response_code(422);
        echo json_encode(["success" => false, "message" => "Device, contact, and event are required"]);
        exit;
    }

    if (!preg_match('/_closed$/', $event) && !preg_match('/_opened$/', $event)) {
        http_response_code(400);
        echo json_encode(["success" => false, "message" => "Invalid event type"]);
        exit;
    }

    $ipAddress = $_SERVER['REMOTE_ADDR'] ?? '0.0.0.0';
    $userAgent = $_SERVER['HTTP_USER_AGENT'] ?? null;

    try {
        $stmt = $pdo->prepare("INSERT INTO health_events (device, contact, event, ip_address, user_agent) VALUES (?, ?, ?, ?, ?)");
        $stmt->execute([$device, $contact, $event, $ipAddress, $userAgent]);
        $insertedId = $pdo->lastInsertId();

        http_response_code(200);
        echo json_encode(["success" => true, "message" => "Event received", "event_id" => $insertedId]);
    } catch (PDOException $e) {
        error_log("DB Insert Error: " . $e->getMessage());
        http_response_code(500);
        echo json_encode(["success" => false, "message" => "Internal server error"]);
    }
    exit;
}

if ($_SERVER['REQUEST_METHOD'] === 'GET') {
    try {
        $stmt = $pdo->query("SELECT id, device, contact, event, created_at FROM health_events ORDER BY id DESC LIMIT 20");
        $events = $stmt->fetchAll();

        $lastEvent = null;
        $state = "unknown";
        if (count($events) > 0) {
            $lastEvent = $events[0];
            $state = preg_match('/_closed$/', $lastEvent['event']) ? 'closed' : 'opened';
        }

        echo json_encode([
            "success" => true,
            "device" => $lastEvent['device'] ?? "ESP32_01",
            "contact" => $lastEvent['contact'] ?? "N/A",
            "state" => $state,
            "last_event" => $lastEvent['event'] ?? null,
            "last_event_time" => $lastEvent['created_at'] ?? null,
            "events" => $events
        ]);
    } catch (PDOException $e) {
        http_response_code(500);
        echo json_encode(["success" => false, "message" => "Internal server error"]);
    }
    exit;
}

http_response_code(405);
echo json_encode(["success" => false, "message" => "Method not allowed"]);
