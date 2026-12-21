<?php
declare(strict_types=1);
require_once __DIR__ . '/includes/functions.php';

$pdo = getPDO();
$articles = [];
try {
    $articles = $pdo->query('SELECT * FROM articles WHERE is_published = 1 ORDER BY created_at DESC, id DESC')->fetchAll();
} catch (Throwable $err) {
    $articles = [];
}

$pageTitle = 'مقالات و راهنمای انتخاب کارت دعوت عروسی | ' . getSetting('site_name', 'گالری هیراد');
$pageDescription = 'نکات تخصصی درباره انتخاب جنس کارت عروسی، محاسبه تعداد تیراژ، متن دعوت‌نامه و راهنمای سفارش آنلاین از گالری هیراد.';
require __DIR__ . '/includes/header.php';
?>
<section class="container section-block">
  <div class="section-header">
    <div>
      <p class="eyebrow">مجله و راهنمای هیراد</p>
      <h1>مقالات و راهنمای انتخاب کارت عروسی</h1>
    </div>
  </div>

  <?php if (empty($articles)): ?>
    <div class="empty-box">
      <p>هنوز مقاله‌ای منتشر نشده است. به‌زودی مطالب آموزشی و راهنماهای جدید در این بخش قرار می‌گیرند.</p>
    </div>
  <?php else: ?>
    <div class="cards-grid articles-grid">
      <?php foreach ($articles as $a): ?>
        <a href="article.php?slug=<?= e(rawurlencode((string)$a['slug'])) ?>" class="article-card">
          <div class="article-cover">
            <?php if (!empty($a['cover_image'])): ?>
              <img src="<?= e((string)$a['cover_image']) ?>" alt="<?= e((string)$a['title']) ?>" loading="lazy">
            <?php else: ?>
              <div class="article-cover-placeholder">
                <span><?= e((string)$a['category']) ?></span>
              </div>
            <?php endif; ?>
          </div>
          <div class="article-card-body">
            <div class="article-meta">
              <span class="article-cat"><?= e((string)$a['category']) ?></span>
              <span><?= e(toPersianDigits($a['reading_minutes'])) ?> دقیقه مطالعه</span>
            </div>
            <h2><?= e((string)$a['title']) ?></h2>
            <p class="muted-text"><?= e((string)($a['excerpt'] ?: $a['meta_description'])) ?></p>
            <span class="text-link">مطالعه مقاله ←</span>
          </div>
        </a>
      <?php endforeach; ?>
    </div>
  <?php endif; ?>
</section>
<?php require __DIR__ . '/includes/footer.php'; ?>
