<?php
declare(strict_types=1);

require_once __DIR__ . '/functions.php';

function sendOrderAdminSms(array $order): void
{
    $adminPhone = normalizeDigits(getSetting('admin_notify_phone'));
    $provider   = getSetting('sms_provider', 'kavenegar');
    $apiKey     = trim(getSetting('sms_api_key'));
    $sender     = trim(getSetting('sms_sender_number'));

    if ($adminPhone === '' || $apiKey === '') {
        logNotification((int)$order['id'], $order['tracking_code'], 'sms', $adminPhone ?: 'تنظیم‌نشده', 'skipped', 'شماره مدیر یا کلید وب‌سرویس پیامک تنظیم نشده است.');
        return;
    }

    $extraParts = [];
    if (!empty($order['no_children'])) {
        $extraParts[] = 'ورود کودکان ممنوع';
    }
    if (!empty($order['rsvp_notice'])) {
        $extraParts[] = 'اطلاع عدم حضور تا ۳ روز قبل' . (!empty($order['rsvp_phone']) ? ': ' . $order['rsvp_phone'] : '');
    }
    $messageLines = [
        'سفارش جدید - گالری هیراد',
        'کد پیگیری: ' . $order['tracking_code'],
        'نام کارت: ' . $order['product_name'],
        'تعداد: ' . toPersianDigits($order['quantity']) . ' عدد',
        'تلفن مشتری: ' . $order['customer_phone'],
    ];
    if (!empty($extraParts)) {
        $messageLines[] = 'گزینه‌ها: ' . implode(' | ', $extraParts);
    }
    $message = implode("\n", $messageLines);

    try {
        $ch = curl_init();
        curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
        curl_setopt($ch, CURLOPT_TIMEOUT, 8);
        curl_setopt($ch, CURLOPT_POST, true);

        if ($provider === 'kavenegar') {
            $url = 'https://api.kavenegar.com/v1/' . urlencode($apiKey) . '/sms/send.json';
            $payload = http_build_query(array_filter([
                'receptor' => $adminPhone,
                'message'  => $message,
                'sender'   => $sender,
            ]));
            curl_setopt($ch, CURLOPT_URL, $url);
            curl_setopt($ch, CURLOPT_POSTFIELDS, $payload);
        } elseif ($provider === 'smsir') {
            curl_setopt($ch, CURLOPT_URL, 'https://api.sms.ir/v1/send/bulk');
            curl_setopt($ch, CURLOPT_HTTPHEADER, [
                'Content-Type: application/json',
                'X-API-KEY: ' . $apiKey,
            ]);
            curl_setopt($ch, CURLOPT_POSTFIELDS, json_encode([
                'lineNumber'  => $sender !== '' ? (int)$sender : null,
                'messageText' => $message,
                'mobiles'     => [$adminPhone],
            ], JSON_UNESCAPED_UNICODE));
        } else {
            curl_setopt($ch, CURLOPT_URL, 'https://rest.payamak-panel.com/api/SendSMS/SendSMS');
            curl_setopt($ch, CURLOPT_HTTPHEADER, ['Content-Type: application/json']);
            curl_setopt($ch, CURLOPT_POSTFIELDS, json_encode([
                'username' => $apiKey,
                'to'       => $adminPhone,
                'from'     => $sender,
                'text'     => $message,
            ], JSON_UNESCAPED_UNICODE));
        }

        $response = curl_exec($ch);
        $httpCode = (int)curl_getinfo($ch, CURLINFO_HTTP_CODE);
        $curlErr  = curl_error($ch);
        curl_close($ch);

        if ($response === false || $httpCode >= 400) {
            throw new RuntimeException($curlErr ?: ('کد وضعیت HTTP ' . $httpCode));
        }

        logNotification((int)$order['id'], $order['tracking_code'], 'sms', $adminPhone, 'sent', 'پیامک اطلاع‌رسانی سفارش با موفقیت ارسال شد.');
    } catch (Throwable $ex) {
        logNotification((int)$order['id'], $order['tracking_code'], 'sms', $adminPhone, 'failed', 'خطا در ارسال پیامک: ' . $ex->getMessage());
    }
}
