<?php
declare(strict_types=1);

require_once __DIR__ . '/../includes/functions.php';
header('Content-Type: application/json; charset=utf-8');

$input = json_decode((string)file_get_contents('php://input'), true);
$phone = normalizeDigits((string)($input['phone'] ?? $_POST['phone'] ?? ''));
$code  = strtoupper(normalizeDigits((string)($input['verification_code'] ?? $_POST['verification_code'] ?? '')));

if (!isValidIranianMobile($phone) || mb_strlen($code) < 4) {
    http_response_code(400);
    echo json_encode(['error' => 'شماره همراه و کد پیگیری معتبر را وارد کنید.'], JSON_UNESCAPED_UNICODE);
    exit;
}

$pdo = getPDO();
$chk = $pdo->prepare('SELECT id FROM orders WHERE customer_phone = ? AND (tracking_code = ? OR tracking_code = ?) LIMIT 1');
$chk->execute([$phone, $code, 'HRD-' . ltrim($code, 'HRD-')]);
if (!$chk->fetchColumn()) {
    http_response_code(403);
    echo json_encode(['error' => 'سفارشی با این شماره و کد پیگیری یافت نشد.'], JSON_UNESCAPED_UNICODE);
    exit;
}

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

echo json_encode(['orders' => $orders], JSON_UNESCAPED_UNICODE);
