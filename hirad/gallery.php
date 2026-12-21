<?php
declare(strict_types=1);
require_once __DIR__ . '/includes/functions.php';

$pdo = getPDO();
$shapes = $pdo->query("SELECT * FROM categories WHERE type = 'shape' ORDER BY sort_order ASC")->fetchAll();
$materials = $pdo->query("SELECT * FROM categories WHERE type = 'material' ORDER BY sort_order ASC")->fetchAll();
$initShape = trim((string)($_GET['shape'] ?? 'all'));
$initMaterial = trim((string)($_GET['material'] ?? 'all'));
$desktopCols = getSetting('grid_columns_desktop', '3') === '4' ? 'cols-4' : 'cols-3';
$mobileCols = getSetting('grid_columns_mobile', '2') === '1' ? 'm-cols-1' : 'm-cols-2';

$pageTitle = 'گالری کارت‌ها | ' . getSetting('site_name');
require __DIR__ . '/includes/header.php';
?>
<section class="container section-block">
  <div class="section-head">
    <div>
      <p class="eyebrow">کلکسیون کارت‌های دعوت عروسی</p>
      <h1>گالری کارت‌های هیراد</h1>
    </div>
    <div class="gallery-toolbar">
      <button type="button" id="filterFavBtn" class="fav-filter-btn" aria-pressed="false">
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"></path></svg>
        <span>پسندیده‌های من</span>
        <span id="favCountBadge" class="fav-count-badge" hidden>0</span>
      </button>
      <span id="resultsCount" class="muted-text">در حال بارگذاری...</span>
      <select id="filterSort" class="input-field">
        <option value="newest">جدیدترین مدل‌ها</option>
        <option value="popular">محبوب‌ترین‌ها</option>
        <option value="price_asc">ارزان‌ترین به گران‌ترین</option>
        <option value="price_desc">گران‌ترین به ارزان‌ترین</option>
      </select>
      <button type="button" id="openFilterDrawerBtn" class="btn-outline-sm mobile-only">فیلترها</button>
    </div>
  </div>

  <div class="gallery-layout">
    <aside id="filterSidebar" class="filter-sidebar">
      <div class="filter-card">
        <h3>جستجو و فیلتر پیشرفته</h3>
        <div class="filter-group">
          <label for="filterQuery">جستجو بر اساس نام یا کد کارت</label>
          <input type="text" id="filterQuery" class="input-field" placeholder="مثلاً آوا یا HRD-101">
        </div>
        <div class="filter-group">
          <label for="filterShape">شکل کارت</label>
          <select id="filterShape" class="input-field">
            <option value="all">همه شکل‌ها</option>
            <?php foreach ($shapes as $s): ?>
              <option value="<?= e($s['name']) ?>" <?= $initShape === $s['name'] ? 'selected' : '' ?>><?= e($s['name']) ?></option>
            <?php endforeach; ?>
          </select>
        </div>
        <div class="filter-group">
          <label for="filterMaterial">جنس کارت</label>
          <select id="filterMaterial" class="input-field">
            <option value="all">همه جنس‌ها</option>
            <?php foreach ($materials as $m): ?>
              <option value="<?= e($m['name']) ?>" <?= $initMaterial === $m['name'] ? 'selected' : '' ?>><?= e($m['name']) ?></option>
            <?php endforeach; ?>
          </select>
        </div>
        <div class="filter-group">
          <label>محدوده قیمت (تومان)</label>
          <div class="price-inputs">
            <input type="text" id="filterMinPrice" class="input-field" placeholder="حداقل">
            <input type="text" id="filterMaxPrice" class="input-field" placeholder="حداکثر">
          </div>
        </div>
        <button type="button" id="resetFiltersBtn" class="btn-outline full-width">پاک کردن تمام فیلترها</button>
      </div>
    </aside>

    <div class="gallery-main">
      <div id="galleryGrid" class="product-grid <?= e($desktopCols) ?> <?= e($mobileCols) ?>" data-ajax-gallery="1"></div>
    </div>
  </div>
</section>
<?php require __DIR__ . '/includes/footer.php'; ?>
