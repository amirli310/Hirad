<?php
declare(strict_types=1);
require_once __DIR__ . '/../includes/auth.php';
requireAdminAuth();

$pdo = getPDO();
$rows = $pdo->query(
    'SELECT o.*, oi.product_name, oi.product_code, oi.quantity, oi.unit_price
     FROM orders o
     LEFT JOIN order_items oi ON oi.order_id = o.id
     ORDER BY o.id DESC'
)->fetchAll();

header('Content-Type: text/csv; charset=utf-8');
header('Content-Disposition: attachment; filename="hirad-orders.csv"');

$out = fopen('php://output', 'w');
fwrite($out, "\xEF\xBB\xBF");
fputcsv($out, ['کد پیگیری', 'نام کارت', 'کد محصول', 'تعداد', 'قیمت واحد', 'مبلغ تخمینی', 'تلفن مشتری', 'داماد', 'عروس', 'مکان مجلس', 'تاریخ مجلس', 'ساعت', 'گزینه‌های اضافی', 'شماره اطلاع‌رسانی عدم حضور', 'وضعیت']);

foreach ($rows as $r) {
    $safe = static function ($v): string {
        $s = (string)$v;
        return preg_match('/^[=+\-@\t\r]/', $s) ? "'" . $s : $s;
    };
    $extras = [];
    if (!empty($r['no_children'])) {
        $extras[] = 'ورود کودکان ممنوع';
    }
    if (!empty($r['rsvp_notice'])) {
        $extras[] = 'اطلاع‌رسانی عدم حضور تا ۳ روز قبل';
    }
    fputcsv($out, [
        $safe($r['tracking_code']),
        $safe($r['product_name']),
        $safe($r['product_code']),
        $safe($r['quantity']),
        $safe($r['unit_price']),
        $safe($r['total_estimated_amount']),
        $safe($r['customer_phone']),
        $safe($r['groom_name']),
        $safe($r['bride_name']),
        $safe($r['venue']),
        $safe($r['event_date']),
        $safe($r['event_time']),
        $safe(implode(' | ', $extras)),
        $safe(!empty($r['rsvp_notice']) ? (string)($r['rsvp_phone'] ?? '') : ''),
        $safe(orderStatusLabel((string)$r['status'])),
    ]);
}
fclose($out);
