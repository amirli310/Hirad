<?php
declare(strict_types=1);
http_response_code(404);
require_once __DIR__ . '/includes/functions.php';
$pageTitle = 'صفحه یافت نشد (۴۰۴) | ' . getSetting('site_name');
require __DIR__ . '/includes/header.php';
?>
<section class="container section-block narrow" style="text-align:center;">
  <div class="form-panel">
    <p class="price-large">۴۰۴</p>
    <h1>صفحه مورد نظر یافت نشد</h1>
    <p class="muted-text">ممکن است نشانی صفحه تغییر کرده باشد یا کارت مورد نظر در دسترس نباشد.</p>
    <div class="hero-actions center">
      <a href="index.php" class="btn-gold">بازگشت به صفحه اصلی</a>
      <a href="gallery.php" class="btn-outline">گالری کارت‌ها</a>
    </div>
  </div>
</section>
<?php require __DIR__ . '/includes/footer.php'; ?>
