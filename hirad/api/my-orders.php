<?php
declare(strict_types=1);

require_once __DIR__ . '/../includes/functions.php';
header('Content-Type: application/json; charset=utf-8');

$pdo = getPDO();

function fetchCustomerOrdersList(PDO $pdo, string $phone): array
{
    $stmt = $pdo->prepare(
        'SELECT o.*, oi.product_name, oi.product_code, oi.quantity, oi.unit_price
         FROM orders o
         LEFT JOIN order_items oi ON oi.order_id = o.id
         WHERE o.customer_phone = ?
         ORDER BY o.id DESC'
    );
    $stmt->execute([$phone]);
    $orders = $stmt->fetchAll();
    foreach ($orders as &$o) {
        $o['status_label'] = orderStatusLabel((string)$o['status']);
        $o['total_formatted'] = formatToman((int)$o['total_estimated_amount']);
    }
    unset($o);
    return $orders;
}

if ($_SERVER['REQUEST_METHOD'] === 'GET') {
    $sessionCust = getCustomerSession();
    if (!$sessionCust) {
        echo json_encode([
            'authenticated' => false,
            'orders'        => [],
            'favorite_ids'  => [],
        ], JSON_UNESCAPED_UNICODE);
        exit;
    }
    $orders = fetchCustomerOrdersList($pdo, $sessionCust['phone']);
    $favoriteIds = getCustomerFavorites($sessionCust['id']);
    echo json_encode([
        'authenticated' => true,
        'customer'      => [
            'phone'        => $sessionCust['phone'],
            'primary_name' => $sessionCust['primary_name'],
        ],
        'orders'        => $orders,
        'favorite_ids'  => $favoriteIds,
    ], JSON_UNESCAPED_UNICODE);
    exit;
}

if (!isSameOriginRequest()) {
    http_response_code(403);
    echo json_encode(['error' => 'درخواست نامعتبر است.'], JSON_UNESCAPED_UNICODE);
    exit;
}

$input = json_decode((string)file_get_contents('php://input'), true);
if (!is_array($input)) {
    $input = $_POST;
}

if (($input['action'] ?? '') === 'logout') {
    clearCustomerSession();
    echo json_encode(['message' => 'از حساب کاربری خود خارج شدید.'], JSON_UNESCAPED_UNICODE);
    exit;
}

$phone = normalizeDigits((string)($input['phone'] ?? ''));
$code  = strtoupper(normalizeDigits((string)($input['verification_code'] ?? '')));

if (!isValidIranianMobile($phone) || mb_strlen($code) < 4) {
    http_response_code(400);
    echo json_encode(['error' => 'شماره همراه و کد پیگیری معتبر را وارد کنید.'], JSON_UNESCAPED_UNICODE);
    exit;
}

$chk = $pdo->prepare('SELECT id, customer_id, groom_name, bride_name FROM orders WHERE customer_phone = ? AND (tracking_code = ? OR tracking_code = ?) LIMIT 1');
$chk->execute([$phone, $code, 'HRD-' . ltrim($code, 'HRD-')]);
$match = $chk->fetch();
if (!$match) {
    http_response_code(403);
    echo json_encode(['error' => 'سفارشی با این شماره و کد پیگیری یافت نشد.'], JSON_UNESCAPED_UNICODE);
    exit;
}

$customerId = (int)($match['customer_id'] ?? 0);
$primaryName = trim((string)($match['groom_name'] ?? '') . ' و ' . (string)($match['bride_name'] ?? ''));
if ($customerId <= 0) {
    $cStmt = $pdo->prepare('SELECT id, primary_name FROM customers WHERE phone = ? LIMIT 1');
    $cStmt->execute([$phone]);
    $cRow = $cStmt->fetch();
    if ($cRow) {
        $customerId = (int)$cRow['id'];
        $primaryName = (string)($cRow['primary_name'] ?: $primaryName);
    } else {
        $ins = $pdo->prepare('INSERT INTO customers (phone, primary_name) VALUES (?, ?)');
        $ins->execute([$phone, $primaryName]);
        $customerId = (int)$pdo->lastInsertId();
    }
}

$guestFavs = isset($input['favorite_ids']) && is_array($input['favorite_ids']) ? $input['favorite_ids'] : [];
$favoriteIds = mergeCustomerFavorites($customerId, $guestFavs);
setCustomerSession($customerId, $phone, $primaryName);

$orders = fetchCustomerOrdersList($pdo, $phone);

echo json_encode([
    'authenticated' => true,
    'customer'      => [
        'phone'        => $phone,
        'primary_name' => $primaryName,
    ],
    'orders'        => $orders,
    'favorite_ids'  => $favoriteIds,
], JSON_UNESCAPED_UNICODE);
