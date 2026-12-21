<?php
declare(strict_types=1);
require_once __DIR__ . '/includes/functions.php';

$slug = trim((string)($_GET['slug'] ?? ''));
$article = null;
if ($slug !== '') {
    try {
        $pdo = getPDO();
        $stmt = $pdo->prepare('SELECT * FROM articles WHERE slug = ? AND is_published = 1 LIMIT 1');
        $stmt->execute([$slug]);
        $article = $stmt->fetch();
    } catch (Throwable $err) {
        $article = null;
    }
}

if (!$article) {
    http_response_code(404);
    require __DIR__ . '/404.php';
    exit;
}

$pageTitle = $article['title'] . ' | مجله ' . getSetting('site_name', 'گالری هیراد');
$pageDescription = (string)($article['meta_description'] ?: $article['excerpt']);
$pageOgType = 'article';
$pageOgImage = !empty($article['cover_image']) ? (string)$article['cover_image'] : '';
$pageJsonLd = json_encode([
    '@context' => 'https://schema.org',
    '@type' => 'BlogPosting',
    'headline' => (string)$article['title'],
    'description' => $pageDescription,
    'articleSection' => (string)$article['category'],
    'keywords' => (string)($article['keywords'] ?? ''),
    'datePublished' => (string)$article['created_at'],
    'dateModified' => (string)$article['updated_at'],
    'inLanguage' => 'fa-IR',
    'author' => [
        '@type' => 'Organization',
        'name' => getSetting('site_name', 'گالری کارت دعوت عروسی هیراد'),
    ],
], JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_HEX_TAG);

require __DIR__ . '/includes/header.php';
?>
<article class="container section-block article-detail-wrap">
  <a href="articles.php" class="btn-outline article-back-btn">→ بازگشت به فهرست مقالات</a>

  <div class="article-detail-card">
    <?php if (!empty($article['cover_image'])): ?>
      <div class="article-detail-cover">
        <img src="<?= e((string)$article['cover_image']) ?>" alt="<?= e((string)$article['title']) ?>">
      </div>
    <?php endif; ?>

    <div class="article-detail-content">
      <div class="article-meta">
        <span class="article-cat"><?= e((string)$article['category']) ?></span>
        <span>·</span>
        <span><?= e(toPersianDigits($article['reading_minutes'])) ?> دقیقه مطالعه</span>
      </div>
      <h1><?= e((string)$article['title']) ?></h1>
      <?php if (!empty($article['excerpt'])): ?>
        <p class="article-excerpt"><?= e((string)$article['excerpt']) ?></p>
      <?php endif; ?>

      <div class="article-body">
        <?= renderSafeArticleBody((string)$article['content']) ?>
      </div>

      <?php if (!empty($article['keywords'])): ?>
        <p class="article-keywords"><strong>کلیدواژه‌ها:</strong> <?= e((string)$article['keywords']) ?></p>
      <?php endif; ?>

      <div class="article-cta-box">
        <div>
          <strong>آماده انتخاب کارت دعوت مراسم خود هستید؟</strong>
          <p class="muted-text">بیش از ۱۳۰ مدل کارت مخملی، طلقی، گراف و فانتزی در گالری هیراد آماده سفارش هستند.</p>
        </div>
        <a href="gallery.php" class="btn-gold">مشاهده گالری کارت‌ها</a>
      </div>
    </div>
  </div>
</article>
<?php require __DIR__ . '/includes/footer.php'; ?>
