<?php
// ============================================================
// ARC KITCHEN CATERING MANAGEMENT SYSTEM
// FILE: /backend/auth/logout.php
// PURPOSE: Admin logout — destroys session and redirects
// ============================================================

require_once '../../config/database.php';

// ============================================================
// DESTROY SESSION
// ============================================================

// Clear all session variables
$_SESSION = [];

// Delete the session cookie
if (ini_get('session.use_cookies')) {
    $params = session_get_cookie_params();
    setcookie(
        session_name(),
        '',
        time() - 42000,
        $params['path'],
        $params['domain'],
        $params['secure'],
        $params['httponly']
    );
}

// Destroy the session
session_destroy();

// ============================================================
// REDIRECT TO LOGIN PAGE
// ============================================================
header('Location: ../../frontend/admin/login.html');
exit();
?>