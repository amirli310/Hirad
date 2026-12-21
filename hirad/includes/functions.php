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

function toPersianDigits($input): string
{
    $latin   = ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9'];
    $persian = ['۰', '۱', '۲', '۳', '۴', '۵', '۶', '۷', '۸', '۹'];
    return str_replace($latin, $persian, (string)$input);
}

function formatToman($amount): string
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
    switch ($status) {
        case 'pending':
            return 'در انتظار تأیید';
        case 'confirmed':
            return 'تأیید شده';
        case 'preparing':
            return 'در حال آماده‌سازی';
        case 'ready':
            return 'آماده تحویل';
        case 'delivered':
            return 'تحویل داده شده';
        case 'cancelled':
            return 'لغو شده';
        default:
            return $status;
    }
}

function stockStatusLabel(string $status): string
{
    switch ($status) {
        case 'in_stock':
            return 'موجود و آماده سفارش';
        case 'made_to_order':
            return 'تولید سفارشی';
        case 'out_of_stock':
            return 'ناموجود موقت';
        default:
            return $status;
    }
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
    } catch (Throwable $ex) {
        // جلوگیری از توقف فرایند ثبت سفارش در صورت خطای لاگ
    }
}

function safeExternalUrl(?string $raw): string
{
    $url = trim((string)$raw);
    if ($url === '') {
        return '';
    }
    $parts = parse_url($url);
    $scheme = strtolower((string)($parts['scheme'] ?? ''));
    if ($scheme !== 'https' && $scheme !== 'http') {
        return '';
    }
    return $url;
}

function sanitizeSlug(string $raw, string $fallback): string
{
    $cleaned = mb_strtolower(normalizeDigits($raw), 'UTF-8');
    $cleaned = (string)preg_replace('/[^\p{L}\p{N}\-_]+/u', '-', $cleaned);
    $cleaned = (string)preg_replace('/-+/', '-', $cleaned);
    $cleaned = trim($cleaned, '-');
    if (mb_strlen($cleaned) > 120) {
        $cleaned = mb_substr($cleaned, 0, 120);
    }
    return $cleaned !== '' ? $cleaned : $fallback;
}

function extractCardCodeFromFilename(string $filename): string
{
    $base = basename($filename);
    $withoutExt = (string)preg_replace('/\.(jpe?g|png|webp)$/i', '', $base);
    $normalized = trim(normalizeDigits($withoutExt));
    if (preg_match('/^([A-Za-z0-9]+(?:-[A-Za-z0-9]+)?)(?:[_\-\s]+(?:[0-9]{1,2}|front|back|main|side|open|cover))?$/i', $normalized, $m)) {
        return strtoupper($m[1]);
    }
    return strtoupper($normalized);
}

function renderSafeArticleBody(string $raw): string
{
    $lines = explode("\n", str_replace("\r\n", "\n", $raw));
    $html = '';
    $inList = false;

    foreach ($lines as $rawLine) {
        $line = trim($rawLine);
        if ($line === '') {
            if ($inList) {
                $html .= "</ul>\n";
                $inList = false;
            }
            continue;
        }
        if (strpos($line, '### ') === 0) {
            if ($inList) {
                $html .= "</ul>\n";
                $inList = false;
            }
            $html .= '<h3>' . e(trim(substr($line, 4))) . "</h3>\n";
        } elseif (strpos($line, '## ') === 0) {
            if ($inList) {
                $html .= "</ul>\n";
                $inList = false;
            }
            $html .= '<h2>' . e(trim(substr($line, 3))) . "</h2>\n";
        } elseif (strpos($line, '# ') === 0) {
            if ($inList) {
                $html .= "</ul>\n";
                $inList = false;
            }
            $html .= '<h2>' . e(trim(substr($line, 2))) . "</h2>\n";
        } elseif (strpos($line, '- ') === 0 || strpos($line, '* ') === 0 || strpos($line, '• ') === 0) {
            if (!$inList) {
                $html .= "<ul>\n";
                $inList = true;
            }
            $itemText = (string)preg_replace('/^(\-|\*|•)\s+/u', '', $line);
            $html .= '<li>' . e(trim($itemText)) . "</li>\n";
        } else {
            if ($inList) {
                $html .= "</ul>\n";
                $inList = false;
            }
            $html .= '<p>' . e($line) . "</p>\n";
        }
    }
    if ($inList) {
        $html .= "</ul>\n";
    }
    return $html;
}

function ensureCustomerSessionStarted(): void
{
    if (session_status() === PHP_SESSION_ACTIVE) {
        return;
    }
    $isHttps = (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off')
        || (isset($_SERVER['SERVER_PORT']) && (int)$_SERVER['SERVER_PORT'] === 443);
    session_set_cookie_params([
        'lifetime' => 60 * 60 * 24 * 30,
        'path'     => '/',
        'secure'   => $isHttps,
        'httponly' => true,
        'samesite' => 'Lax',
    ]);
    session_start();
}

function isSameOriginRequest(): bool
{
    $origin = trim((string)($_SERVER['HTTP_ORIGIN'] ?? ''));
    if ($origin === '') {
        return true;
    }
    $originHost = strtolower((string)(parse_url($origin, PHP_URL_HOST) ?? ''));
    $reqHostRaw = strtolower(trim((string)($_SERVER['HTTP_HOST'] ?? '')));
    $reqHost = preg_replace('/:\d+$/', '', $reqHostRaw);
    return $originHost !== '' && $reqHost !== '' && hash_equals((string)$reqHost, $originHost);
}

function setCustomerSession(int $customerId, string $phone, string $primaryName = ''): void
{
    ensureCustomerSessionStarted();
    session_regenerate_id(true);
    $_SESSION['hirad_customer'] = [
        'id'           => $customerId,
        'phone'        => normalizeDigits($phone),
        'primary_name' => $primaryName,
    ];
}

function getCustomerSession(): ?array
{
    ensureCustomerSessionStarted();
    $cust = $_SESSION['hirad_customer'] ?? null;
    if (!is_array($cust) || empty($cust['id']) || empty($cust['phone'])) {
        return null;
    }
    return [
        'id'           => (int)$cust['id'],
        'phone'        => (string)$cust['phone'],
        'primary_name' => (string)($cust['primary_name'] ?? ''),
    ];
}

function clearCustomerSession(): void
{
    ensureCustomerSessionStarted();
    unset($_SESSION['hirad_customer']);
}

function sanitizeFavoriteIds($rawIds): array
{
    if (!is_array($rawIds)) {
        return [];
    }
    $clean = [];
    foreach ($rawIds as $val) {
        $id = (int)$val;
        if ($id > 0 && !in_array($id, $clean, true)) {
            $clean[] = $id;
        }
        if (count($clean) >= 200) {
            break;
        }
    }
    return $clean;
}

function getCustomerFavorites(int $customerId): array
{
    try {
        $pdo = getPDO();
        $stmt = $pdo->prepare('SELECT product_id FROM customer_favorites WHERE customer_id = ? ORDER BY created_at DESC');
        $stmt->execute([$customerId]);
        $rows = $stmt->fetchAll(PDO::FETCH_COLUMN);
        $ids = [];
        foreach ($rows as $r) {
            $ids[] = (int)$r;
        }
        return $ids;
    } catch (Throwable $ex) {
        return [];
    }
}

function mergeCustomerFavorites(int $customerId, array $rawIds): array
{
    $ids = sanitizeFavoriteIds($rawIds);
    if ($ids) {
        try {
            $pdo = getPDO();
            $chk = $pdo->prepare('SELECT id FROM products WHERE id = ? LIMIT 1');
            $ins = $pdo->prepare('INSERT IGNORE INTO customer_favorites (customer_id, product_id) VALUES (?, ?)');
            foreach ($ids as $pid) {
                $chk->execute([$pid]);
                if ($chk->fetchColumn()) {
                    $ins->execute([$customerId, $pid]);
                }
            }
        } catch (Throwable $ex) {
            // جدول علاقه‌مندی‌ها هنوز ایمپورت نشده است
        }
    }
    return getCustomerFavorites($customerId);
}

function toggleCustomerFavorite(int $customerId, int $productId): array
{
    $pdo = getPDO();
    $pChk = $pdo->prepare('SELECT id FROM products WHERE id = ? LIMIT 1');
    $pChk->execute([$productId]);
    if (!$pChk->fetchColumn()) {
        return ['error' => 'محصول معتبر نیست.'];
    }
    try {
        $exists = $pdo->prepare('SELECT 1 FROM customer_favorites WHERE customer_id = ? AND product_id = ? LIMIT 1');
        $exists->execute([$customerId, $productId]);
        if ($exists->fetchColumn()) {
            $del = $pdo->prepare('DELETE FROM customer_favorites WHERE customer_id = ? AND product_id = ?');
            $del->execute([$customerId, $productId]);
            $liked = false;
        } else {
            $ins = $pdo->prepare('INSERT IGNORE INTO customer_favorites (customer_id, product_id) VALUES (?, ?)');
            $ins->execute([$customerId, $productId]);
            $liked = true;
        }
        return [
            'liked'        => $liked,
            'favorite_ids' => getCustomerFavorites($customerId),
        ];
    } catch (Throwable $ex) {
        return ['error' => 'ذخیره‌سازی در دیتابیس انجام نشد. لطفاً فایل update_customer_favorites.sql را ایمپورت کنید.'];
    }
}
