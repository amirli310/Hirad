<?php
declare(strict_types=1);
require_once __DIR__ . '/includes/functions.php';

$sessionCust = getCustomerSession();
$initialOrders = [];
if ($sessionCust) {
    $pdo = getPDO();
    $stmt = $pdo->prepare(
        'SELECT o.*, oi.product_name, oi.product_code, oi.quantity, oi.unit_price
         FROM orders o
         LEFT JOIN order_items oi ON oi.order_id = o.id
         WHERE o.customer_phone = ?
         ORDER BY o.id DESC'
    );
    $stmt->execute([$sessionCust['phone']]);
    $initialOrders = $stmt->fetchAll();
}

$pageTitle = 'سفارش‌های من | ' . getSetting('site_name');
require __DIR__ . '/includes/header.php';
?>
<section class="container section-block narrow">
  <div class="form-panel">
    <?php if ($sessionCust): ?>
      <div class="customer-session-bar">
        <div>
          <p class="eyebrow">ورود خودکار فعال است</p>
          <h1>سفارش‌های من</h1>
          <p class="muted-text">
            شماره ثبت‌شده: <strong><?= e(toPersianDigits($sessionCust['phone'])) ?></strong>
            <?= $sessionCust['primary_name'] !== '' ? ' · ' . e($sessionCust['primary_name']) : '' ?>
          </p>
        </div>
        <button type="button" id="customerLogoutBtn" class="btn-outline-sm">خروج از حساب</button>
      </div>

      <div id="myOrdersResult" style="margin-top:1.5rem;">
        <?php if ($initialOrders): ?>
          <?php foreach ($initialOrders as $o): ?>
            <div class="summary-panel" style="margin-bottom:12px;">
              <strong>کد پیگیری: <?= e($o['tracking_code']) ?></strong>
              · <?= e((string)$o['product_name']) ?> (<?= e(toPersianDigits($o['quantity'])) ?> عدد)
              · <?= e(formatToman((int)$o['total_estimated_amount'])) ?>
              · وضعیت: <strong><?= e(orderStatusLabel((string)$o['status'])) ?></strong>
              <?php if (!empty($o['no_children'])): ?> · ورود کودکان ممنوع<?php endif; ?>
              <?php if (!empty($o['rsvp_notice'])): ?> · اطلاع‌رسانی عدم حضور تا ۳ روز قبل<?= !empty($o['rsvp_phone']) ? ' (' . e($o['rsvp_phone']) . ')' : '' ?><?php endif; ?>
            </div>
          <?php endforeach; ?>
        <?php else: ?>
          <p class="muted-text">هنوز سفارشی برای این شماره ثبت نشده است.</p>
        <?php endif; ?>
      </div>
    <?php else: ?>
      <h1>سفارش‌های من</h1>
      <p class="muted-text">
        پس از ثبت اولین سفارش، این دستگاه به‌صورت خودکار وارد حساب شما می‌شود. برای مشاهده سفارش‌ها روی دستگاه جدید، جهت حفظ حریم خصوصی مراسم شما، شماره تلفن همراه و یکی از کدهای پیگیری دریافتی را وارد کنید.
      </p>
      <form id="myOrdersForm" class="inline-form-grid">
        <input type="tel" name="phone" class="input-field" placeholder="شماره تلفن همراه (۰۹۱۲۳۴۵۶۷۸۹)" required>
        <input type="text" name="verification_code" class="input-field" placeholder="کد پیگیری (مثلاً HRD-482190)" required>
        <button type="submit" class="btn-gold">مشاهده سوابق</button>
      </form>
      <div id="myOrdersResult" style="margin-top:1.5rem;"></div>
    <?php endif; ?>
  </div>

  <div class="form-panel" style="margin-top:24px;">
    <div class="section-head" style="margin-bottom:12px;">
      <div>
        <h2 style="margin:0;">کارت‌های پسندیده‌شده من</h2>
        <?php if (!$sessionCust): ?>
          <p class="muted-text" style="margin:6px 0 0;">با ثبت اولین سفارش، کارت‌های پسندیده‌شده به‌صورت خودکار روی شماره شما ذخیره می‌شوند.</p>
        <?php endif; ?>
      </div>
      <a href="gallery.php" class="text-link">رفتن به گالری کارت‌ها</a>
    </div>
    <div id="myFavoritesGrid" class="product-grid cols-3 m-cols-2" data-favorites-page="1">
      <p class="muted-text">در حال بارگذاری...</p>
    </div>
  </div>
</section>
<?php require __DIR__ . '/includes/footer.php'; ?>
