<?php
declare(strict_types=1);
require_once __DIR__ . '/includes/functions.php';
$pageTitle = 'پیگیری سفارش | ' . getSetting('site_name');
require __DIR__ . '/includes/header.php';
?>
<section class="container section-block narrow">
  <div class="form-panel">
    <h1>پیگیری وضعیت سفارش</h1>
    <p class="muted-text">کد پیگیری اختصاصی و شماره تلفن همراه ثبت‌شده را وارد کنید.</p>
    <form id="trackingForm" class="inline-form-grid">
      <input type="text" name="code" class="input-field" placeholder="کد پیگیری (HRD-482190)" required>
      <input type="tel" name="phone" class="input-field" placeholder="شماره تلفن همراه" required>
      <button type="submit" class="btn-gold">بررسی وضعیت</button>
    </form>
    <div id="trackingResult" style="margin-top:1.5rem;"></div>
  </div>
</section>
<?php require __DIR__ . '/includes/footer.php'; ?>
