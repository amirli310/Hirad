<?php
declare(strict_types=1);
require_once __DIR__ . '/includes/functions.php';

$pdo = getPDO();
$id = (int)($_GET['id'] ?? 0);
$stmt = $pdo->prepare('SELECT * FROM products WHERE id = ? AND is_active = 1 LIMIT 1');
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
      <a href="order.php?product_id=<?= (int)$product['id'] ?>" class="btn-gold full-width">ثبت سفارش این کارت</a>
    </div>
  </div>
</section>
<?php require __DIR__ . '/includes/footer.php'; ?>
