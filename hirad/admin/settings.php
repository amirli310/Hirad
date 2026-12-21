<?php
declare(strict_types=1);
require_once __DIR__ . '/../includes/auth.php';
requireAdminAuth();

$pdo = getPDO();
$message = '';

$keys = [
    'site_name', 'logo_text', 'gallery_phone', 'gallery_address', 'working_hours',
    'hero_title', 'hero_subtitle', 'hero_cta_text', 'about_short',
    'grid_columns_desktop', 'grid_columns_mobile', 'instagram_url', 'telegram_url',
    'rubika_url', 'eitaa_url',
    'admin_notify_phone', 'admin_notify_email', 'smtp_host', 'smtp_port',
    'smtp_user', 'smtp_pass', 'sms_provider', 'sms_api_key', 'sms_sender_number',
    'ai_base_url', 'ai_model', 'ai_api_key',
];

if ($_SERVER['REQUEST_METHOD'] === 'POST' && verifyCsrfToken($_POST['csrf_token'] ?? '')) {
    $stmt = $pdo->prepare('INSERT INTO settings (setting_key, setting_value) VALUES (?, ?) ON DUPLICATE KEY UPDATE setting_value = VALUES(setting_value)');
    foreach ($keys as $k) {
        $val = trim((string)($_POST[$k] ?? ''));
        if (($k === 'smtp_pass' || $k === 'sms_api_key' || $k === 'ai_api_key') && $val === '********') {
            continue;
        }
        $stmt->execute([$k, $val]);
    }
    $message = 'تنظیمات با موفقیت ذخیره شد.';
}

$settings = getAllSettings();
?>
<!doctype html>
<html lang="fa" dir="rtl">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>تنظیمات سایت | گالری هیراد</title>
  <link href="https://fonts.googleapis.com/css2?family=Vazirmatn:wght@400;600;700&display=swap" rel="stylesheet">
  <link rel="stylesheet" href="../assets/css/style.css?v=7">
</head>
<body class="admin-body">
  <header class="admin-header">
    <div class="container admin-nav-wrap">
      <strong>پنل مدیریت گالری هیراد</strong>
      <nav class="admin-nav">
        <a href="dashboard.php">داشبورد</a>
        <a href="products.php">محصولات</a>
        <a href="articles.php">مقالات</a>
        <a href="orders.php">سفارش‌ها</a>
        <a href="customers.php">مشتریان</a>
        <a href="settings.php" class="active">تنظیمات</a>
        <a href="logout.php">خروج</a>
      </nav>
    </div>
  </header>

  <main class="container section-block">
    <?php if ($message): ?><div class="alert-box success"><?= e($message) ?></div><?php endif; ?>
    <div class="form-panel">
      <h1>تنظیمات سایت، ایمیل و پیامک</h1>
      <form method="post">
        <input type="hidden" name="csrf_token" value="<?= e(csrfToken()) ?>">
        <div class="form-grid-2">
          <div><label>نام سایت</label><input type="text" name="site_name" class="input-field" value="<?= e($settings['site_name'] ?? '') ?>"></div>
          <div><label>متن لوگو</label><input type="text" name="logo_text" class="input-field" value="<?= e($settings['logo_text'] ?? '') ?>"></div>
          <div><label>تلفن گالری</label><input type="text" name="gallery_phone" class="input-field" value="<?= e($settings['gallery_phone'] ?? '') ?>"></div>
          <div><label>آدرس گالری</label><input type="text" name="gallery_address" class="input-field" value="<?= e($settings['gallery_address'] ?? '') ?>"></div>
          <div><label>ساعات کاری</label><input type="text" name="working_hours" class="input-field" value="<?= e($settings['working_hours'] ?? '') ?>"></div>
          <div><label>عنوان صفحه اصلی</label><input type="text" name="hero_title" class="input-field" value="<?= e($settings['hero_title'] ?? '') ?>"></div>
          <div><label>زیرعنوان صفحه اصلی</label><input type="text" name="hero_subtitle" class="input-field" value="<?= e($settings['hero_subtitle'] ?? '') ?>"></div>
          <div><label>متن دکمه اصلی</label><input type="text" name="hero_cta_text" class="input-field" value="<?= e($settings['hero_cta_text'] ?? '') ?>"></div>
          <div><label>تعداد ستون دسکتاپ</label><select name="grid_columns_desktop" class="input-field"><option value="3" <?= ($settings['grid_columns_desktop'] ?? '3') === '3' ? 'selected' : '' ?>>۳</option><option value="4" <?= ($settings['grid_columns_desktop'] ?? '') === '4' ? 'selected' : '' ?>>۴</option></select></div>
          <div><label>تعداد ستون موبایل</label><select name="grid_columns_mobile" class="input-field"><option value="2" <?= ($settings['grid_columns_mobile'] ?? '2') === '2' ? 'selected' : '' ?>>۲</option><option value="1" <?= ($settings['grid_columns_mobile'] ?? '') === '1' ? 'selected' : '' ?>>۱</option></select></div>
          <div><label>اینستاگرام</label><input type="url" name="instagram_url" class="input-field" value="<?= e($settings['instagram_url'] ?? '') ?>"></div>
          <div><label>تلگرام</label><input type="url" name="telegram_url" class="input-field" value="<?= e($settings['telegram_url'] ?? '') ?>"></div>
          <div><label>لینک پیوی شخصی روبیکا (چت شناور)</label><input type="url" name="rubika_url" dir="ltr" class="input-field" placeholder="https://rubika.ir/your_id" value="<?= e($settings['rubika_url'] ?? '') ?>"></div>
          <div><label>لینک پیوی شخصی ایتا (چت شناور)</label><input type="url" name="eitaa_url" dir="ltr" class="input-field" placeholder="https://eitaa.com/your_id" value="<?= e($settings['eitaa_url'] ?? '') ?>"></div>
          <div><label>ایمیل جیمیل مقصد مدیر</label><input type="email" name="admin_notify_email" class="input-field" value="<?= e($settings['admin_notify_email'] ?? '') ?>"></div>
          <div><label>سرور SMTP</label><input type="text" name="smtp_host" class="input-field" value="<?= e($settings['smtp_host'] ?? 'smtp.gmail.com') ?>"></div>
          <div><label>پورت SMTP</label><input type="text" name="smtp_port" class="input-field" value="<?= e($settings['smtp_port'] ?? '587') ?>"></div>
          <div><label>نام کاربری SMTP</label><input type="text" name="smtp_user" class="input-field" value="<?= e($settings['smtp_user'] ?? '') ?>"></div>
          <div><label>رمز عبور SMTP</label><input type="password" name="smtp_pass" class="input-field" value="<?= !empty($settings['smtp_pass']) ? '********' : '' ?>"></div>
          <div><label>شماره مدیر برای پیامک</label><input type="tel" name="admin_notify_phone" class="input-field" value="<?= e($settings['admin_notify_phone'] ?? '') ?>"></div>
          <div><label>سرویس‌دهنده پیامک</label><select name="sms_provider" class="input-field"><option value="kavenegar">کاوه‌نگار</option><option value="smsir">اس‌ام‌اس آی‌آر</option><option value="melipayamak">ملی‌پیامک</option></select></div>
          <div><label>کلید وب‌سرویس پیامک</label><input type="password" name="sms_api_key" class="input-field" value="<?= !empty($settings['sms_api_key']) ? '********' : '' ?>"></div>
          <div><label>شماره خط پیامک</label><input type="text" name="sms_sender_number" class="input-field" value="<?= e($settings['sms_sender_number'] ?? '') ?>"></div>
          <div><label>Base URL هوش مصنوعی (حتماً https://)</label><input type="url" name="ai_base_url" dir="ltr" class="input-field" placeholder="https://api.openai.com/v1" value="<?= e($settings['ai_base_url'] ?? 'https://api.openai.com/v1') ?>"></div>
          <div><label>نام مدل هوش مصنوعی</label><input type="text" name="ai_model" dir="ltr" class="input-field" placeholder="gpt-4o-mini" value="<?= e($settings['ai_model'] ?? 'gpt-4o-mini') ?>"></div>
          <div><label>API Key هوش مصنوعی</label><input type="password" name="ai_api_key" dir="ltr" class="input-field" placeholder="sk-..." value="<?= !empty($settings['ai_api_key']) ? '********' : '' ?>"></div>
        </div>
        <div><label>معرفی کوتاه گالری</label><textarea name="about_short" rows="3" class="input-field"><?= e($settings['about_short'] ?? '') ?></textarea></div>
        <button type="submit" class="btn-gold">ذخیره تنظیمات</button>
      </form>
    </div>
  </main>
</body>
</html>
