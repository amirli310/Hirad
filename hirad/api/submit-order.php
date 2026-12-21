<?php
declare(strict_types=1);

require_once __DIR__ . '/../includes/functions.php';
require_once __DIR__ . '/../includes/mailer.php';
require_once __DIR__ . '/../includes/sms.php';

header('Content-Type: application/json; charset=utf-8');

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    echo json_encode(['error' => 'متد درخواست مجاز نیست.'], JSON_UNESCAPED_UNICODE);
    exit;
}

$input = json_decode((string)file_get_contents('php://input'), true);
if (!is_array($input)) {
    $input = $_POST;
}

$productId     = (int)($input['product_id'] ?? 0);
$quantity      = (int)normalizeDigits((string)($input['quantity'] ?? '0'));
$customerPhone = normalizeDigits((string)($input['customer_phone'] ?? ''));
$groomName     = trim((string)($input['groom_name'] ?? ''));
$brideName     = trim((string)($input['bride_name'] ?? ''));
$venue         = trim((string)($input['venue'] ?? ''));
$eventDate     = normalizeDigits(trim((string)($input['event_date'] ?? '')));
$eventTime     = normalizeDigits(trim((string)($input['event_time'] ?? '')));
$notes         = mb_substr(trim((string)($input['notes'] ?? '')), 0, 500);
$noChildren    = !empty($input['no_children']) ? 1 : 0;
$rsvpNotice    = !empty($input['rsvp_notice']) ? 1 : 0;
$rsvpPhone     = $rsvpNotice === 1 ? normalizeDigits(trim((string)($input['rsvp_phone'] ?? ''))) : '';

$pdo = getPDO();
$stmt = $pdo->prepare('SELECT * FROM products WHERE id = ? AND is_active = 1 LIMIT 1');
$stmt->execute([$productId]);
$product = $stmt->fetch();

if (!$product) {
    http_response_code(404);
    echo json_encode(['error' => 'کارت انتخاب‌شده در دسترس نیست.'], JSON_UNESCAPED_UNICODE);
    exit;
}
if ($product['stock_status'] !== 'in_stock' || (int)$product['stock_count'] <= 0) {
    http_response_code(400);
    echo json_encode(['error' => 'این مدل در حال حاضر ناموجود است.'], JSON_UNESCAPED_UNICODE);
    exit;
}
if ($quantity < (int)$product['min_order']) {
    http_response_code(400);
    echo json_encode(['error' => 'تعداد سفارش از حداقل مجاز کمتر است.'], JSON_UNESCAPED_UNICODE);
    exit;
}
if (!isValidIranianMobile($customerPhone)) {
    http_response_code(400);
    echo json_encode(['error' => 'شماره تلفن همراه وارد شده معتبر نیست.'], JSON_UNESCAPED_UNICODE);
    exit;
}
if (mb_strlen($groomName) < 2 || mb_strlen($brideName) < 2 || mb_strlen($venue) < 3 || $eventDate === '' || $eventTime === '') {
    http_response_code(400);
    echo json_encode(['error' => 'لطفاً تمام فیلدهای ضروری فرم سفارش را تکمیل کنید.'], JSON_UNESCAPED_UNICODE);
    exit;
}
if ($rsvpNotice === 1 && !preg_match('/^0\d{7,11}$/', $rsvpPhone)) {
    http_response_code(400);
    echo json_encode(['error' => 'لطفاً شماره تلفن معتبری برای اطلاع‌رسانی عدم حضور (چاپ روی کارت) وارد کنید.'], JSON_UNESCAPED_UNICODE);
    exit;
}

$unitPrice = (int)$product['price'];
$totalAmount = $unitPrice * $quantity;

try {
    $pdo->beginTransaction();

    $cStmt = $pdo->prepare('SELECT id FROM customers WHERE phone = ? LIMIT 1');
    $cStmt->execute([$customerPhone]);
    $customerId = $cStmt->fetchColumn();

    if (!$customerId) {
        $insCust = $pdo->prepare('INSERT INTO customers (phone, primary_name) VALUES (?, ?)');
        $insCust->execute([$customerPhone, $groomName . ' و ' . $brideName]);
        $customerId = (int)$pdo->lastInsertId();
    } else {
        $customerId = (int)$customerId;
    }

    do {
        $trackingCode = 'HRD-' . random_int(100000, 999999);
        $chk = $pdo->prepare('SELECT id FROM orders WHERE tracking_code = ? LIMIT 1');
        $chk->execute([$trackingCode]);
    } while ($chk->fetchColumn());

    $insOrder = $pdo->prepare(
        'INSERT INTO orders (tracking_code, customer_id, customer_phone, groom_name, bride_name, venue, event_date, event_time, notes, no_children, rsvp_notice, rsvp_phone, total_estimated_amount, status)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
    );
    $insOrder->execute([
        $trackingCode,
        $customerId,
        $customerPhone,
        $groomName,
        $brideName,
        $venue,
        $eventDate,
        $eventTime,
        $notes,
        $noChildren,
        $rsvpNotice,
        $rsvpPhone !== '' ? $rsvpPhone : null,
        $totalAmount,
        'pending',
    ]);
    $orderId = (int)$pdo->lastInsertId();

    $insItem = $pdo->prepare(
        'INSERT INTO order_items (order_id, product_id, product_name, product_code, unit_price, quantity, line_total)
         VALUES (?, ?, ?, ?, ?, ?, ?)'
    );
    $insItem->execute([
        $orderId,
        (int)$product['id'],
        $product['name'],
        $product['code'],
        $unitPrice,
        $quantity,
        $totalAmount,
    ]);

    $pdo->commit();

    $orderData = [
        'id'                     => $orderId,
        'tracking_code'          => $trackingCode,
        'product_name'           => $product['name'],
        'product_code'           => $product['code'],
        'unit_price'             => $unitPrice,
        'quantity'               => $quantity,
        'total_estimated_amount' => $totalAmount,
        'customer_phone'         => $customerPhone,
        'groom_name'             => $groomName,
        'bride_name'             => $brideName,
        'venue'                  => $venue,
        'event_date'             => $eventDate,
        'event_time'             => $eventTime,
        'no_children'            => $noChildren,
        'rsvp_notice'            => $rsvpNotice,
        'rsvp_phone'             => $rsvpPhone !== '' ? $rsvpPhone : null,
    ];

    sendOrderAdminEmail($orderData);
    sendOrderAdminSms($orderData);

    $favoriteIds = [];
    $guestFavs = isset($input['favorite_ids']) && is_array($input['favorite_ids']) ? $input['favorite_ids'] : [];
    $favoriteIds = mergeCustomerFavorites($customerId, $guestFavs);
    setCustomerSession($customerId, $customerPhone, $groomName . ' و ' . $brideName);

    echo json_encode([
        'order'        => $orderData,
        'favorite_ids' => $favoriteIds,
        'customer'     => [
            'phone'        => $customerPhone,
            'primary_name' => $groomName . ' و ' . $brideName,
        ],
        'message'      => 'سفارش شما با موفقیت ثبت شد و شماره شما برای پیگیری آسان و ذخیره علاقه‌مندی‌ها در سیستم ثبت گردید. پرداخت هزینه به صورت حضوری انجام می‌شود.',
    ], JSON_UNESCAPED_UNICODE);
} catch (Throwable $ex) {
    if ($pdo->inTransaction()) {
        $pdo->rollBack();
    }
    http_response_code(500);
    echo json_encode(['error' => 'خطایی در ثبت سفارش رخ داد. لطفاً دوباره تلاش کنید.'], JSON_UNESCAPED_UNICODE);
}
