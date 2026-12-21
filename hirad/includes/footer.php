<?php
declare(strict_types=1);
$siteName = getSetting('site_name', 'گالری کارت دعوت عروسی هیراد');
$aboutShort = getSetting('about_short');
$phone = getSetting('gallery_phone');
$address = getSetting('gallery_address');
$instagram = getSetting('instagram_url');
$telegram = getSetting('telegram_url');
?>
</main>
<footer class="site-footer">
  <div class="container footer-grid">
    <div>
      <h3><?= e($siteName) ?></h3>
      <p class="muted-text"><?= e($aboutShort) ?></p>
      <p class="notice-text">ثبت سفارش به منزله پرداخت نیست؛ پرداخت هزینه به صورت حضوری و پس از هماهنگی انجام می‌شود.</p>
    </div>
    <div>
      <h4>دسترسی سریع</h4>
      <ul class="footer-links">
        <li><a href="gallery.php">گالری کارت‌ها</a></li>
        <li><a href="categories.php">دسته‌بندی‌ها</a></li>
        <li><a href="tracking.php">پیگیری سفارش</a></li>
        <li><a href="my-orders.php">سفارش‌های من</a></li>
        <li><a href="about.php">درباره ما</a></li>
        <li><a href="contact.php">تماس با ما</a></li>
      </ul>
    </div>
    <div>
      <h4>تماس و شبکه‌های اجتماعی</h4>
      <p class="muted-text">تلفن: <?= e($phone) ?></p>
      <p class="muted-text">نشانی: <?= e($address) ?></p>
      <div class="social-row">
        <?php if ($instagram): ?><a href="<?= e($instagram) ?>" target="_blank" rel="noreferrer">اینستاگرام</a><?php endif; ?>
        <?php if ($telegram): ?><a href="<?= e($telegram) ?>" target="_blank" rel="noreferrer">تلگرام</a><?php endif; ?>
      </div>
    </div>
  </div>
  <div class="container footer-bottom">
    <span>تمامی حقوق متعلق به <?= e($siteName) ?> است.</span>
    <a href="admin/index.php">پنل مدیریت</a>
  </div>
</footer>
<div id="productModal" class="modal-backdrop" hidden>
  <div class="modal-box" role="dialog" aria-modal="true">
    <button type="button" id="modalCloseBtn" class="modal-close" aria-label="بستن">×</button>
    <div id="modalBody"></div>
  </div>
</div>
<div id="toastStack" class="toast-stack"></div>
<script src="assets/js/app.js"></script>
</body>
</html>
