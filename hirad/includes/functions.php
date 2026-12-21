<?php
declare(strict_types=1);

require_once __DIR__ . '/../config/database.php';

function e(?string $value): string
{
    return htmlspecialchars((string)$value, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
}

function normalizeDigits(string $input): string
{
    $persian = ['۰', '۱', '۲', '۳', '۴', '۵', '۶', '۷', '۸', '۹'];
    $arabic  = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'];
    $latin   = ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9'];
    $out = str_replace($persian, $latin, $input);
    return trim(str_replace($arabic, $latin, $out));
}

function toPersianDigits(string|int|float $input): string
{
    $latin   = ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9'];
    $persian = ['۰', '۱', '۲', '۳', '۴', '۵', '۶', '۷', '۸', '۹'];
    return str_replace($latin, $persian, (string)$input);
}

function formatToman(int|float $amount): string
{
    return toPersianDigits(number_format((float)$amount)) . ' تومان';
}

function isValidIranianMobile(string $phone): bool
{
    return (bool)preg_match('/^09\d{9}$/', normalizeDigits($phone));
}

function getAllSettings(): array
{
    static $cache = null;
    if (is_array($cache)) {
        return $cache;
    }
    $pdo = getPDO();
    $rows = $pdo->query('SELECT setting_key, setting_value FROM settings')->fetchAll();
    $cache = [];
    foreach ($rows as $row) {
        $cache[$row['setting_key']] = $row['setting_value'];
    }
    return $cache;
}

function getSetting(string $key, string $default = ''): string
{
    $all = getAllSettings();
    return (string)($all[$key] ?? $default);
}

function orderStatusLabel(string $status): string
{
    return match ($status) {
        'pending'   => 'در انتظار تأیید',
        'confirmed' => 'تأیید شده',
        'preparing' => 'در حال آماده‌سازی',
        'ready'     => 'آماده تحویل',
        'delivered' => 'تحویل داده شده',
        'cancelled' => 'لغو شده',
        default     => $status,
    };
}

function stockStatusLabel(string $status): string
{
    return match ($status) {
        'in_stock'      => 'موجود و آماده سفارش',
        'made_to_order' => 'تولید سفارشی',
        'out_of_stock'  => 'ناموجود موقت',
        default         => $status,
    };
}

function getProductImages(int $productId): array
{
    $pdo = getPDO();
    $stmt = $pdo->prepare('SELECT image_path FROM product_images WHERE product_id = ? ORDER BY is_primary DESC, sort_order ASC, id ASC');
    $stmt->execute([$productId]);
    return array_column($stmt->fetchAll(), 'image_path');
}

function csrfToken(): string
{
    if (session_status() !== PHP_SESSION_ACTIVE) {
        session_start();
    }
    if (empty($_SESSION['hirad_csrf'])) {
        $_SESSION['hirad_csrf'] = bin2hex(random_bytes(32));
    }
    return $_SESSION['hirad_csrf'];
}

function verifyCsrfToken(?string $token): bool
{
    if (session_status() !== PHP_SESSION_ACTIVE) {
        session_start();
    }
    $expected = $_SESSION['hirad_csrf'] ?? '';
    return is_string($token) && $expected !== '' && hash_equals($expected, $token);
}

function logNotification(?int $orderId, string $trackingCode, string $channel, string $recipient, string $status, string $message): void
{
    try {
        $pdo = getPDO();
        $stmt = $pdo->prepare('INSERT INTO notification_logs (order_id, tracking_code, channel, recipient, status, message) VALUES (?, ?, ?, ?, ?, ?)');
        $stmt->execute([$orderId, $trackingCode, $channel, $recipient, $status, $message]);
    } catch (Throwable) {
        // جلوگیری از توقف فرایند ثبت سفارش در صورت خطای لاگ
    }
}
