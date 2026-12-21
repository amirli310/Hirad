<?php
declare(strict_types=1);

require_once __DIR__ . '/functions.php';

function sendOrderAdminEmail(array $order): void
{
    $to       = trim(getSetting('admin_notify_email'));
    $smtpHost = trim(getSetting('smtp_host', 'smtp.gmail.com'));
    $smtpPort = (int)getSetting('smtp_port', '587');
    $smtpUser = trim(getSetting('smtp_user'));
    $smtpPass = getSetting('smtp_pass');

    if ($to === '' || $smtpHost === '' || $smtpUser === '' || $smtpPass === '') {
        logNotification((int)$order['id'], $order['tracking_code'], 'email', $to ?: 'تنظیم‌نشده', 'skipped', 'تنظیمات SMTP یا ایمیل جیمیل مدیر در پنل مدیریت تکمیل نشده است.');
        return;
    }

    $subject = 'سفارش جدید کارت دعوت هیراد - ' . $order['tracking_code'];
    $bodyLines = [
        'سفارش جدیدی در گالری کارت دعوت عروسی هیراد ثبت شد:',
        'کد سفارش: ' . $order['tracking_code'],
        'نام کارت: ' . $order['product_name'],
        'کد محصول: ' . $order['product_code'],
        'تعداد سفارش: ' . toPersianDigits($order['quantity']) . ' عدد',
        'قیمت واحد: ' . formatToman((int)$order['unit_price']),
        'مبلغ کل تخمینی: ' . formatToman((int)$order['total_estimated_amount']),
        'شماره تلفن مشتری: ' . $order['customer_phone'],
        'نام داماد: ' . $order['groom_name'],
        'نام عروس: ' . $order['bride_name'],
        'مکان مجلس: ' . $order['venue'],
        'تاریخ مجلس: ' . $order['event_date'],
        'ساعت مجلس: ' . $order['event_time'],
    ];
    if (!empty($order['no_children'])) {
        $bodyLines[] = 'گزینه اضافی: ورود کودکان ممنوع';
    }
    if (!empty($order['rsvp_notice'])) {
        $rsvpLine = 'گزینه اضافی: میهمان در صورت امکان نداشتن حضور، تا ۳ روز قبل از مراسم اطلاع دهد';
        if (!empty($order['rsvp_phone'])) {
            $rsvpLine .= ' (شماره چاپ روی کارت: ' . $order['rsvp_phone'] . ')';
        }
        $bodyLines[] = $rsvpLine;
    }
    $body = implode("\n", $bodyLines);

    $phpmailerLoaded = false;
    if (file_exists(__DIR__ . '/../vendor/autoload.php')) {
        require_once __DIR__ . '/../vendor/autoload.php';
        $phpmailerLoaded = class_exists('PHPMailer\\PHPMailer\\PHPMailer');
    } elseif (file_exists(__DIR__ . '/phpmailer/PHPMailer.php')) {
        require_once __DIR__ . '/phpmailer/Exception.php';
        require_once __DIR__ . '/phpmailer/PHPMailer.php';
        require_once __DIR__ . '/phpmailer/SMTP.php';
        $phpmailerLoaded = class_exists('PHPMailer\\PHPMailer\\PHPMailer');
    }

    if (!$phpmailerLoaded) {
        logNotification((int)$order['id'], $order['tracking_code'], 'email', $to, 'failed', 'کتابخانه PHPMailer در مسیر vendor یا includes/phpmailer نصب نشده است.');
        return;
    }

    try {
        $mail = new \PHPMailer\PHPMailer\PHPMailer(true);
        $mail->CharSet = 'UTF-8';
        $mail->isSMTP();
        $mail->Host       = $smtpHost;
        $mail->SMTPAuth   = true;
        $mail->Username   = $smtpUser;
        $mail->Password   = $smtpPass;
        $mail->SMTPSecure = ($smtpPort === 465)
            ? \PHPMailer\PHPMailer\PHPMailer::ENCRYPTION_SMTPS
            : \PHPMailer\PHPMailer\PHPMailer::ENCRYPTION_STARTTLS;
        $mail->Port       = $smtpPort;

        $mail->setFrom($smtpUser, 'گالری کارت دعوت عروسی هیراد');
        $mail->addAddress($to);
        $mail->Subject = $subject;
        $mail->Body    = $body;
        $mail->send();

        logNotification((int)$order['id'], $order['tracking_code'], 'email', $to, 'sent', 'ایمیل اطلاع‌رسانی با موفقیت ارسال شد.');
    } catch (Throwable $ex) {
        logNotification((int)$order['id'], $order['tracking_code'], 'email', $to, 'failed', 'خطا در ارسال ایمیل: ' . $ex->getMessage());
    }
}
