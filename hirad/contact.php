<?php
declare(strict_types=1);
require_once __DIR__ . '/includes/functions.php';

$sentMessage = '';
$errorMessage = '';
if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    if (!verifyCsrfToken($_POST['csrf_token'] ?? '')) {
        $errorMessage = 'توکن امنیتی فرم نامعتبر است.';
    } else {
        $name = trim((string)($_POST['name'] ?? ''));
        $phone = normalizeDigits((string)($_POST['phone'] ?? ''));
        $subject = trim((string)($_POST['subject'] ?? ''));
        $message = trim((string)($_POST['message'] ?? ''));
        if (mb_strlen($name) < 2 || !isValidIranianMobile($phone) || mb_strlen($message) < 5) {
            $errorMessage = 'لطفاً نام، شماره تلفن معتبر و متن پیام را کامل وارد کنید.';
        } else {
            $pdo = getPDO();
            $stmt = $pdo->prepare('INSERT INTO contact_messages (name, phone, subject, message) VALUES (?, ?, ?, ?)');
            $stmt->execute([$name, $phone, $subject, $message]);
            $sentMessage = 'پیام شما با موفقیت ثبت شد. کارشناسان گالری هیراد با شما تماس خواهند گرفت.';
        }
    }
}

$pageTitle = 'تماس با ما | ' . getSetting('site_name');
require __DIR__ . '/includes/header.php';
?>
<section class="container section-block">
  <div class="order-layout">
    <div class="summary-panel">
      <h1>تماس با گالری هیراد</h1>
      <p class="muted-text">تلفن: <?= e(getSetting('gallery_phone')) ?></p>
      <p class="muted-text">نشانی: <?= e(getSetting('gallery_address')) ?></p>
      <p class="muted-text">ساعات کاری: <?= e(getSetting('working_hours')) ?></p>
    </div>
    <div class="form-panel">
      <h2>ارسال پیام</h2>
      <?php if ($sentMessage): ?><div class="alert-box success"><?= e($sentMessage) ?></div><?php endif; ?>
      <?php if ($errorMessage): ?><div class="alert-box error"><?= e($errorMessage) ?></div><?php endif; ?>
      <form method="post">
        <input type="hidden" name="csrf_token" value="<?= e(csrfToken()) ?>">
        <div class="form-grid-2">
          <div><label>نام و نام خانوادگی *</label><input type="text" name="name" class="input-field" required></div>
          <div><label>شماره تلفن همراه *</label><input type="tel" name="phone" class="input-field" required></div>
        </div>
        <div><label>موضوع</label><input type="text" name="subject" class="input-field"></div>
        <div><label>متن پیام *</label><textarea name="message" rows="4" class="input-field" required></textarea></div>
        <button type="submit" class="btn-gold">ارسال پیام</button>
      </form>
    </div>
  </div>
</section>
<?php require __DIR__ . '/includes/footer.php'; ?>
