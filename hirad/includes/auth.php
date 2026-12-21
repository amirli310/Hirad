<?php
declare(strict_types=1);

require_once __DIR__ . '/functions.php';

function startSecureSession(): void
{
    if (session_status() === PHP_SESSION_ACTIVE) {
        return;
    }
    $isHttps = (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off');
    session_set_cookie_params([
        'lifetime' => 0,
        'path'     => '/',
        'secure'   => $isHttps,
        'httponly' => true,
        'samesite' => 'Lax',
    ]);
    session_start();
}

function isAdminLoggedIn(): bool
{
    startSecureSession();
    return !empty($_SESSION['hirad_admin_id']);
}

function requireAdminAuth(): void
{
    if (!isAdminLoggedIn()) {
        header('Location: login.php');
        exit;
    }
}

function hasAnyAdminUser(): bool
{
    $pdo = getPDO();
    $count = (int)$pdo->query('SELECT COUNT(*) FROM admin_users')->fetchColumn();
    return $count > 0;
}
