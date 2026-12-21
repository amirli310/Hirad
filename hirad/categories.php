<?php
declare(strict_types=1);
require_once __DIR__ . '/includes/functions.php';

$pdo = getPDO();
$shapes = $pdo->query("SELECT * FROM categories WHERE type = 'shape' ORDER BY sort_order ASC")->fetchAll();
$materials = $pdo->query("SELECT * FROM categories WHERE type = 'material' ORDER BY sort_order ASC")->fetchAll();
$pageTitle = 'دسته‌بندی‌ها | ' . getSetting('site_name');
require __DIR__ . '/includes/header.php';
?>
<section class="container section-block">
  <div class="section-head">
    <div>
      <p class="eyebrow">طبقه‌بندی تخصصی گالری</p>
      <h1>دسته‌بندی شکل و جنس کارت‌ها</h1>
    </div>
  </div>

  <h2 class="sub-heading">بر اساس شکل کارت</h2>
  <div class="product-grid cols-3">
    <?php foreach ($shapes as $s): ?>
      <a href="gallery.php?shape=<?= urlencode($s['name']) ?>" class="mini-cat-card">
        <strong><?= e($s['name']) ?></strong>
        <span><?= e($s['description']) ?></span>
        <span class="text-link">مشاهده کارت‌های <?= e($s['name']) ?></span>
      </a>
    <?php endforeach; ?>
  </div>

  <h2 class="sub-heading" style="margin-top:2.5rem;">بر اساس جنس کارت</h2>
  <div class="product-grid cols-3">
    <?php foreach ($materials as $m): ?>
      <a href="gallery.php?material=<?= urlencode($m['name']) ?>" class="mini-cat-card">
        <strong><?= e($m['name']) ?></strong>
        <span><?= e($m['description']) ?></span>
        <span class="text-link">مشاهده کارت‌های <?= e($m['name']) ?></span>
      </a>
    <?php endforeach; ?>
  </div>
</section>
<?php require __DIR__ . '/includes/footer.php'; ?>
