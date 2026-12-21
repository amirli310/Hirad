<?php
declare(strict_types=1);
require_once __DIR__ . '/includes/functions.php';
$pageTitle = 'سفارش‌های من | ' . getSetting('site_name');
require __DIR__ . '/includes/header.php';
?>
<section class="container section-block narrow">
  <div class="form-panel">
    <h1>سفارش‌های من</h1>
    <p class="muted-text">شماره تلفن همراه و یکی از کدهای پیگیری دریافتی خود را جهت مشاهده سوابق وارد کنید.</p>
    <form id="myOrdersForm" class="inline-form-grid">
      <input type="tel" name="phone" class="input-field" placeholder="شماره تلفن همراه (۰۹۱۲۳۴۵۶۷۸۹)" required>
      <input type="text" name="verification_code" class="input-field" placeholder="کد پیگیری (مثلاً HRD-482190)" required>
      <button type="submit" class="btn-gold">مشاهده سوابق</button>
    </form>
    <div id="myOrdersResult" style="margin-top:1.5rem;"></div>
  </div>
</section>
<?php require __DIR__ . '/includes/footer.php'; ?>
