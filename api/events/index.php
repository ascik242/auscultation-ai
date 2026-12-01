<?php
// api/events/index.php

require_once '../../config/config.php';
require_once '../../config/database.php';

header('Access-Control-Allow-Origin: *');
header('Content-Type: application/json; charset=utf-8');

try {
    $stmt = $pdo->query("SELECT id, device, status, ip_address, created_at FROM contact_events ORDER BY id DESC LIMIT 100");
    $events = $stmt->fetchAll();
    
    http_response_code(200);
    echo json_encode([
        "success" => true,
        "events" => $events
    ]);
} catch (PDOException $e) {
    error_log("DB Select Error: " . $e->getMessage());
    http_response_code(500);
    echo json_encode(["success" => false, "message" => "Internal server error"]);
}
