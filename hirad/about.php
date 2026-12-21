<?php
declare(strict_types=1);
require_once __DIR__ . '/includes/functions.php';
$pageTitle = 'درباره ما | ' . getSetting('site_name');
require __DIR__ . '/includes/header.php';
?>
<section class="container section-block">
  <div class="hero-grid">
    <div class="hero-copy">
      <p class="eyebrow">داستان گالری هیراد</p>
      <h1>هنر، اصالت و ظرافت در نخستین یادگار جشن شما</h1>
      <p class="muted-text"><?= e(getSetting('about_short')) ?></p>
      <p class="muted-text">تمام سفارش‌ها پس از ثبت اولیه، با مشاوره تخصصی کارشناسان گالری هیراد هماهنگ شده و پرداخت هزینه به صورت حضوری انجام می‌شود.</p>
      <a href="gallery.php" class="btn-gold">مشاهده گالری کارت‌ها</a>
    </div>
    <div class="hero-media">
      <img src="assets/images/hero_hirad_wedding_suite_1796808585828.jpg" alt="درباره گالری کارت دعوت عروسی هیراد">
    </div>
  </div>
</section>
<?php require __DIR__ . '/includes/footer.php'; ?>
