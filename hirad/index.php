<?php
declare(strict_types=1);
require_once __DIR__ . '/includes/functions.php';

$pdo = getPDO();
$newCards = $pdo->query("SELECT * FROM products WHERE is_active = 1 AND stock_status = 'in_stock' AND stock_count > 0 AND is_new = 1 ORDER BY id DESC LIMIT 3")->fetchAll();
$popularCards = $pdo->query("SELECT * FROM products WHERE is_active = 1 AND stock_status = 'in_stock' AND stock_count > 0 AND is_featured = 1 ORDER BY id DESC LIMIT 3")->fetchAll();
$shapes = $pdo->query("SELECT * FROM categories WHERE type = 'shape' ORDER BY sort_order ASC")->fetchAll();
$materials = $pdo->query("SELECT * FROM categories WHERE type = 'material' ORDER BY sort_order ASC")->fetchAll();

$pageTitle = getSetting('site_name', 'گالری کارت دعوت عروسی هیراد') . ' | زیبایی آغاز یک زندگی مشترک';
require __DIR__ . '/includes/header.php';
?>
<section class="hero-section">
  <div class="container hero-grid">
    <div class="hero-copy">
      <p class="eyebrow"><?= e(getSetting('site_name')) ?></p>
      <h1><?= e(getSetting('hero_title', 'زیبایی آغاز یک زندگی مشترک')) ?></h1>
      <p class="hero-subtitle"><?= e(getSetting('hero_subtitle', 'انتخابی خاص برای خاص‌ترین روز زندگی شما')) ?></p>
      <div class="gold-divider"></div>
      <div class="hero-actions">
        <a href="gallery.php" class="btn-gold"><?= e(getSetting('hero_cta_text', 'مشاهده گالری کارت‌ها')) ?></a>
        <a href="categories.php" class="btn-outline">مشاهده دسته‌بندی‌ها</a>
      </div>
    </div>
    <div class="hero-media">
      <img src="assets/images/hero_hirad_wedding_suite_1796808585828.jpg" alt="کارت دعوت عروسی گالری هیراد" loading="eager">
    </div>
  </div>
  <div class="container hero-highlights">
    <div class="hero-highlight-item">
      <strong>کاغذ کتان و مخمل ممتاز</strong>
      <span>انتخاب متریال دست‌چین با چاپ و برش دقیق</span>
    </div>
    <div class="hero-highlight-item">
      <strong>طلاکوب مات و مهر موم</strong>
      <span>جزئیات ظریف و اختصاصی برای آغاز زندگی مشترک</span>
    </div>
    <div class="hero-highlight-item">
      <strong>سفارش ساده، پرداخت حضوری</strong>
      <span>ثبت آنلاین سفارش و هماهنگی نهایی در گالری هیراد</span>
    </div>
  </div>
</section>

<section class="container section-block">
  <div class="section-head">
    <div>
      <p class="eyebrow">تازه‌ترین طراحی‌ها</p>
      <h2>کارت‌های جدید</h2>
    </div>
    <a href="gallery.php" class="text-link">مشاهده همه مدل‌ها</a>
  </div>
  <div class="product-grid cols-3">
    <?php foreach ($newCards as $card): $imgs = getProductImages((int)$card['id']); ?>
      <article class="product-card" data-product-id="<?= (int)$card['id'] ?>">
        <div class="card-thumb-wrap">
          <button type="button" class="card-thumb js-open-product" data-id="<?= (int)$card['id'] ?>">
            <?php if (!empty($imgs[0])): ?>
              <img src="<?= e($imgs[0]) ?>" alt="<?= e($card['name']) ?>" loading="lazy">
            <?php else: ?>
              <div class="card-placeholder">
                <strong><?= e($card['name']) ?></strong>
                <span>کد <?= e($card['code']) ?></span>
              </div>
            <?php endif; ?>
          </button>
          <button type="button" class="like-btn js-like-btn" data-id="<?= (int)$card['id'] ?>" aria-label="پسندیدن کارت" aria-pressed="false">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"></path></svg>
          </button>
        </div>
        <div class="card-body">
          <div class="meta-line"><?= e($card['material_name']) ?> · <?= e($card['shape_name']) ?> · <?= e($card['code']) ?></div>
          <h3><button type="button" class="js-open-product" data-id="<?= (int)$card['id'] ?>"><?= e($card['name']) ?></button></h3>
          <p class="card-desc"><?= e($card['short_description']) ?></p>
          <div class="card-footer">
            <div>
              <strong class="price-text"><?= e(formatToman((int)$card['price'])) ?></strong>
              <span class="sub-meta">حداقل <?= e(toPersianDigits($card['min_order'])) ?> عدد</span>
            </div>
            <button type="button" class="btn-outline-sm js-open-product" data-id="<?= (int)$card['id'] ?>">مشاهده جزئیات</button>
          </div>
        </div>
      </article>
    <?php endforeach; ?>
  </div>
</section>

<section class="ivory-band">
  <div class="container section-block">
    <div class="two-col-cats">
      <div>
        <p class="eyebrow">برش و تناسب</p>
        <h2>دسته‌بندی شکل کارت‌ها</h2>
        <div class="mini-cat-grid">
          <?php foreach ($shapes as $s): ?>
            <a href="gallery.php?shape=<?= urlencode($s['name']) ?>" class="mini-cat-card">
              <strong><?= e($s['name']) ?></strong>
              <span><?= e($s['description']) ?></span>
            </a>
          <?php endforeach; ?>
        </div>
      </div>
      <div>
        <p class="eyebrow">بافت و متریال</p>
        <h2>دسته‌بندی جنس کارت‌ها</h2>
        <div class="mini-cat-grid">
          <?php foreach ($materials as $m): ?>
            <a href="gallery.php?material=<?= urlencode($m['name']) ?>" class="mini-cat-card">
              <strong><?= e($m['name']) ?></strong>
              <span><?= e($m['description']) ?></span>
            </a>
          <?php endforeach; ?>
        </div>
      </div>
    </div>
  </div>
</section>

<section class="container section-block">
  <div class="section-head">
    <div>
      <p class="eyebrow">انتخاب زوج‌های خوش‌سلیقه</p>
      <h2>کارت‌های محبوب</h2>
    </div>
    <a href="gallery.php" class="text-link">مشاهده گالری کامل</a>
  </div>
  <div class="product-grid cols-3">
    <?php foreach ($popularCards as $card): $imgs = getProductImages((int)$card['id']); ?>
      <article class="product-card" data-product-id="<?= (int)$card['id'] ?>">
        <div class="card-thumb-wrap">
          <button type="button" class="card-thumb js-open-product" data-id="<?= (int)$card['id'] ?>">
            <?php if (!empty($imgs[0])): ?>
              <img src="<?= e($imgs[0]) ?>" alt="<?= e($card['name']) ?>" loading="lazy">
            <?php else: ?>
              <div class="card-placeholder">
                <strong><?= e($card['name']) ?></strong>
                <span>کد <?= e($card['code']) ?></span>
              </div>
            <?php endif; ?>
          </button>
          <button type="button" class="like-btn js-like-btn" data-id="<?= (int)$card['id'] ?>" aria-label="پسندیدن کارت" aria-pressed="false">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"></path></svg>
          </button>
        </div>
        <div class="card-body">
          <div class="meta-line"><?= e($card['material_name']) ?> · <?= e($card['shape_name']) ?> · <?= e($card['code']) ?></div>
          <h3><button type="button" class="js-open-product" data-id="<?= (int)$card['id'] ?>"><?= e($card['name']) ?></button></h3>
          <p class="card-desc"><?= e($card['short_description']) ?></p>
          <div class="card-footer">
            <div>
              <strong class="price-text"><?= e(formatToman((int)$card['price'])) ?></strong>
              <span class="sub-meta">حداقل <?= e(toPersianDigits($card['min_order'])) ?> عدد</span>
            </div>
            <button type="button" class="btn-outline-sm js-open-product" data-id="<?= (int)$card['id'] ?>">مشاهده جزئیات</button>
          </div>
        </div>
      </article>
    <?php endforeach; ?>
  </div>
</section>

<section class="ivory-band cta-band">
  <div class="container center-narrow">
    <p class="eyebrow">اصالت در طراحی و چاپ</p>
    <h2><?= e(getSetting('site_name')) ?></h2>
    <p class="muted-text"><?= e(getSetting('about_short')) ?></p>
    <div class="hero-actions center">
      <a href="gallery.php" class="btn-gold">مشاهده و سفارش از گالری</a>
      <a href="about.php" class="btn-outline">درباره گالری هیراد</a>
    </div>
  </div>
</section>
<?php require __DIR__ . '/includes/footer.php'; ?>
