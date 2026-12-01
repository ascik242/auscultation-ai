<?php
require_once 'config/database.php';

try {
    $sql = "CREATE TABLE IF NOT EXISTS health_events (
        id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
        device VARCHAR(100) NOT NULL,
        contact INT NOT NULL,
        event VARCHAR(100) NOT NULL,
        ip_address VARCHAR(45) DEFAULT NULL,
        user_agent VARCHAR(255) DEFAULT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )";
    
    $pdo->exec($sql);
    echo "<h1>Muvaffaqiyatli!</h1>";
    echo "<p><b>health_events</b> jadvali bazada yaratildi.</p>";
    echo "<p>Endi <a href='/admin/'>Admin panelga</a> o'tishingiz mumkin. API xatosiz ishlaydi.</p>";
} catch (PDOException $e) {
    echo "<h1>Xatolik yuz berdi:</h1>";
    echo "<p>" . $e->getMessage() . "</p>";
}
