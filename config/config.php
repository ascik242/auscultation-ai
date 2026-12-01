<?php
// config/config.php

define('API_KEY', 'CHANGE_THIS_SECRET_KEY');
define('RATE_LIMIT_MAX_REQUESTS', 60);
define('RATE_LIMIT_TIME_WINDOW_SEC', 60);

// Admin session settings
define('ADMIN_SESSION_NAME', 'esp32_admin_session');

// Error reporting (disable for production, keep log on)
ini_set('display_errors', 0);
ini_set('log_errors', 1);
ini_set('error_log', __DIR__ . '/../logs/php-error.log');
