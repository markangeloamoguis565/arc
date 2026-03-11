<?php
// ============================================================
// ARC KITCHEN CATERING MANAGEMENT SYSTEM
// FILE: /config/database.php
// PURPOSE: MySQL database connection using PDO
// ============================================================

// Database configuration constants
define('DB_HOST', 'localhost');
define('DB_USER', 'root');       // Default XAMPP MySQL username
define('DB_PASS', '');           // Default XAMPP MySQL password (empty)
define('DB_NAME', 'arc_kitchen');
define('DB_CHARSET', 'utf8mb4');

// ============================================================
// PDO Database Connection Function
// Returns a PDO connection object
// ============================================================
function getDBConnection() {
    $dsn = 'mysql:host=' . DB_HOST . 
           ';dbname=' . DB_NAME . 
           ';charset=' . DB_CHARSET;

    $options = [
        PDO::ATTR_ERRMODE            => PDO::ERRMODE_EXCEPTION,
        PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
        PDO::ATTR_EMULATE_PREPARES   => false,
    ];

    try {
        $pdo = new PDO($dsn, DB_USER, DB_PASS, $options);
        return $pdo;

    } catch (PDOException $e) {
        // Log error and stop execution
        error_log('Database Connection Error: ' . $e->getMessage());
        http_response_code(500);
        echo json_encode([
            'success' => false,
            'message' => 'Database connection failed. Please contact the administrator.'
        ]);
        exit();
    }
}

// ============================================================
// Session Configuration
// Start session if not already started
// ============================================================
if (session_status() === PHP_SESSION_NONE) {
    session_start();
}

// ============================================================
// Global Helper: Check if Admin is Logged In
// Redirect to login if not authenticated
// ============================================================
function requireAdminLogin() {
    if (!isset($_SESSION['admin_id']) || empty($_SESSION['admin_id'])) {
        header('Location: ../../frontend/admin/login.html');
        exit();
    }
}

// ============================================================
// Global Helper: Send JSON Response
// Standardizes all API responses
// ============================================================
function sendResponse($success, $message, $data = null) {
    header('Content-Type: application/json');
    $response = [
        'success' => $success,
        'message' => $message,
    ];
    if ($data !== null) {
        $response['data'] = $data;
    }
    echo json_encode($response);
    exit();
}

// ============================================================
// Global Helper: Sanitize Input
// Prevents XSS by sanitizing user input
// ============================================================
function sanitizeInput($input) {
    return htmlspecialchars(strip_tags(trim($input)));
}
?>