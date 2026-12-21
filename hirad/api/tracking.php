<?php
declare(strict_types=1);

require_once __DIR__ . '/../includes/functions.php';
header('Content-Type: application/json; charset=utf-8');

$code  = strtoupper(normalizeDigits(trim((string)($_GET['code'] ?? ''))));
$phone = normalizeDigits(trim((string)($_GET['phone'] ?? '')));

if ($code === '' || !isValidIranianMobile($phone)) {
    http_response_code(400);
    echo json_encode(['error' => 'کد پیگیری و شماره تلفن همراه معتبر الزامی است.'], JSON_UNESCAPED_UNICODE);
    exit;
}

$pdo = getPDO();
$stmt = $pdo->prepare(
    'SELECT o.*, oi.product_name, oi.product_code, oi.quantity
     FROM orders o
     LEFT JOIN order_items oi ON oi.order_id = o.id
     WHERE (o.tracking_code = ? OR o.tracking_code = ?) AND o.customer_phone = ?
     LIMIT 1'
);
$stmt->execute([$code, 'HRD-' . ltrim($code, 'HRD-'), $phone]);
$order = $stmt->fetch();

if (!$order) {
    http_response_code(404);
    echo json_encode(['error' => 'سفارشی با این مشخصات یافت نشد.'], JSON_UNESCAPED_UNICODE);
    exit;
}

$order['status_label'] = orderStatusLabel((string)$order['status']);
$order['total_formatted'] = formatToman((int)$order['total_estimated_amount']);
echo json_encode(['order' => $order], JSON_UNESCAPED_UNICODE);
