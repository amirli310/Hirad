<?php
declare(strict_types=1);
require_once __DIR__ . '/includes/functions.php';

$pdo = getPDO();
$id = (int)($_GET['id'] ?? 0);
$stmt = $pdo->prepare("SELECT * FROM products WHERE id = ? AND is_active = 1 AND stock_status = 'in_stock' AND stock_count > 0 LIMIT 1");
$stmt->execute([$id]);
$product = $stmt->fetch();

if (!$product) {
    http_response_code(404);
    require __DIR__ . '/404.php';
    exit;
}

$images = getProductImages((int)$product['id']);
$features = json_decode((string)($product['features_json'] ?? '[]'), true) ?: [];
$pageTitle = $product['name'] . ' | ' . getSetting('site_name');
$pageDescription = (string)($product['short_description'] ?: ('خرید و سفارش ' . $product['name'] . ' از گالری کارت دعوت عروسی هیراد.'));
$pageOgType = 'product';
$pageOgImage = !empty($images[0]) ? (string)$images[0] : '';
$pageJsonLd = json_encode([
    '@context' => 'https://schema.org',
    '@type' => 'Product',
    'name' => (string)$product['name'],
    'sku' => (string)$product['code'],
    'description' => $pageDescription,
    'offers' => [
        '@type' => 'Offer',
        'priceCurrency' => 'IRR',
        'price' => ((int)$product['price']) * 10,
        'availability' => 'https://schema.org/InStock',
    ],
], JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_HEX_TAG);
require __DIR__ . '/includes/header.php';
?>
<section class="container section-block">
  <div class="product-detail-box">
    <div class="detail-gallery">
      <img id="mainDetailImg" src="<?= e($images[0] ?? '') ?>" alt="<?= e($product['name']) ?>" class="detail-main-img">
      <?php if (count($images) > 1): ?>
        <div class="thumb-row">
          <?php foreach ($images as $img): ?>
            <button type="button" class="thumb-btn" onclick="document.getElementById('mainDetailImg').src='<?= e($img) ?>'">
              <img src="<?= e($img) ?>" alt="<?= e($product['name']) ?>">
            </button>
          <?php endforeach; ?>
        </div>
      <?php endif; ?>
    </div>
    <div class="detail-info">
      <div class="meta-line"><?= e($product['material_name']) ?> · <?= e($product['shape_name']) ?> · کد <?= e($product['code']) ?></div>
      <h1><?= e($product['name']) ?></h1>
      <p class="price-large"><?= e(formatToman((int)$product['price'])) ?></p>
      <p class="muted-text">حداقل تعداد سفارش: <?= e(toPersianDigits($product['min_order'])) ?> عدد · <?= e(stockStatusLabel((string)$product['stock_status'])) ?></p>
      <p class="detail-desc"><?= e($product['full_description']) ?></p>
      <?php if ($features): ?>
        <ul class="feature-list">
          <?php foreach ($features as $f): ?>
            <li><?= e($f) ?></li>
          <?php endforeach; ?>
        </ul>
      <?php endif; ?>
      <p class="notice-text">ثبت سفارش به منزله پرداخت نیست. پرداخت هزینه به صورت حضوری انجام می‌شود.</p>
      <div class="detail-actions-row">
        <a href="order.php?product_id=<?= (int)$product['id'] ?>" class="btn-gold">ثبت سفارش این کارت</a>
        <button type="button" class="btn-outline like-detail-btn js-like-btn" data-id="<?= (int)$product['id'] ?>" aria-label="پسندیدن کارت" aria-pressed="false">
          <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"></path></svg>
          <span class="js-like-label">پسندیدن</span>
        </button>
      </div>
    </div>
  </div>
</section>
<?php require __DIR__ . '/includes/footer.php'; ?>
