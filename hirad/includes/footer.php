<?php
declare(strict_types=1);
$siteName = getSetting('site_name', 'گالری کارت دعوت عروسی هیراد');
$aboutShort = getSetting('about_short');
$phone = getSetting('gallery_phone');
$address = getSetting('gallery_address');
$instagram = safeExternalUrl(getSetting('instagram_url'));
$telegram = safeExternalUrl(getSetting('telegram_url'));
$rubikaUrl = safeExternalUrl(getSetting('rubika_url'));
$eitaaUrl = safeExternalUrl(getSetting('eitaa_url'));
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
        <li><a href="articles.php">مقالات و راهنمای انتخاب</a></li>
        <li><a href="terms.php">قوانین و شرایط سفارش</a></li>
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
        <?php if ($instagram): ?><a href="<?= e($instagram) ?>" target="_blank" rel="noopener noreferrer">اینستاگرام</a><?php endif; ?>
        <?php if ($telegram): ?><a href="<?= e($telegram) ?>" target="_blank" rel="noopener noreferrer">تلگرام</a><?php endif; ?>
      </div>
    </div>
  </div>
  <div class="container footer-bottom">
    <span>تمامی حقوق متعلق به <?= e($siteName) ?> است.</span>
    <a href="admin/index.php">پنل مدیریت</a>
  </div>
</footer>

<div class="floating-chat-wrap">
  <div id="floatingChatMenu" class="floating-chat-menu" hidden>
    <div class="floating-chat-head">
      <strong>گفت‌وگو با گالری هیراد</strong>
      <button type="button" id="floatingChatClose" class="floating-chat-close" aria-label="بستن">×</button>
    </div>
    <p class="floating-chat-sub">پاسخ‌گویی مستقیم در پیام‌رسان‌های داخلی</p>
    <?php if ($rubikaUrl !== ''): ?>
      <a href="<?= e($rubikaUrl) ?>" target="_blank" rel="noopener noreferrer" class="floating-chat-link rubika">
        <span>پیام در روبیکا</span>
        <small>پیوی شخصی</small>
      </a>
    <?php else: ?>
      <div class="floating-chat-link disabled"><span>روبیکا</span><small>در تنظیمات ثبت نشده</small></div>
    <?php endif; ?>
    <?php if ($eitaaUrl !== ''): ?>
      <a href="<?= e($eitaaUrl) ?>" target="_blank" rel="noopener noreferrer" class="floating-chat-link eitaa">
        <span>پیام در ایتا</span>
        <small>پیوی شخصی</small>
      </a>
    <?php else: ?>
      <div class="floating-chat-link disabled"><span>ایتا</span><small>در تنظیمات ثبت نشده</small></div>
    <?php endif; ?>
  </div>
  <button type="button" id="floatingChatBtn" class="floating-chat-btn" aria-label="گفت‌وگو در روبیکا و ایتا" aria-expanded="false">
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path>
    </svg>
  </button>
</div>

<div id="productModal" class="modal-backdrop" hidden>
  <div class="modal-box" role="dialog" aria-modal="true">
    <button type="button" id="modalCloseBtn" class="modal-close" aria-label="بستن">×</button>
    <div id="modalBody"></div>
  </div>
</div>
<div id="toastStack" class="toast-stack"></div>
<script src="assets/js/app.js?v=8"></script>
</body>
</html>
