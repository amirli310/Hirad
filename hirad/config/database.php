<?php
declare(strict_types=1);

// تنظیمات اتصال به پایگاه داده MySQL در هاست DirectAdmin
define('DB_HOST', 'localhost');
define('DB_NAME', 'hirad_gallery');
define('DB_USER', 'hirad_user');
define('DB_PASS', 'CHANGE_THIS_STRONG_PASSWORD');
define('DB_CHARSET', 'utf8mb4');

function getPDO(): PDO
{
    static $pdo = null;
    if ($pdo instanceof PDO) {
        return $pdo;
    }

    $dsn = sprintf(
        'mysql:host=%s;dbname=%s;charset=%s',
        DB_HOST,
        DB_NAME,
        DB_CHARSET
    );

    $options = [
        PDO::ATTR_ERRMODE            => PDO::ERRMODE_EXCEPTION,
        PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
        PDO::ATTR_EMULATE_PREPARES   => false,
    ];

    $pdo = new PDO($dsn, DB_USER, DB_PASS, $options);
    return $pdo;
}
