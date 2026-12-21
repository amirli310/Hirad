<?php
declare(strict_types=1);
require_once __DIR__ . '/includes/functions.php';

$pdo = getPDO();
$productId = (int)($_GET['product_id'] ?? 0);
$stmt = $pdo->prepare("SELECT * FROM products WHERE id = ? AND is_active = 1 AND stock_status = 'in_stock' AND stock_count > 0 LIMIT 1");
$stmt->execute([$productId]);
$product = $stmt->fetch();

if (!$product) {
    header('Location: gallery.php');
    exit;
}

$images = getProductImages((int)$product['id']);
$pageTitle = 'ثبت سفارش ' . $product['name'] . ' | ' . getSetting('site_name');
require __DIR__ . '/includes/header.php';
?>
<section class="container section-block">
  <div class="order-layout">
    <div class="form-panel">
      <h1>ثبت سفارش کارت دعوت عروسی</h1>
      <div class="notice-box">ثبت سفارش به منزله پرداخت نیست. پرداخت هزینه سفارش به صورت حضوری و پس از هماهنگی با گالری هیراد انجام خواهد شد.</div>
      <div id="orderAlert" class="alert-box" hidden></div>

      <form id="hiradOrderForm" data-unit-price="<?= (int)$product['price'] ?>" data-min-order="<?= (int)$product['min_order'] ?>">
        <input type="hidden" name="product_id" value="<?= (int)$product['id'] ?>">
        <div class="form-grid-2">
          <div>
            <label for="ordQty">تعداد کارت مورد نیاز *</label>
            <input type="number" id="ordQty" name="quantity" class="input-field" min="<?= (int)$product['min_order'] ?>" value="<?= (int)$product['min_order'] ?>" required>
          </div>
          <div>
            <label for="ordPhone">شماره تلفن همراه *</label>
            <input type="tel" id="ordPhone" name="customer_phone" class="input-field" placeholder="۰۹۱۲۳۴۵۶۷۸۹" required>
          </div>
          <div>
            <label for="ordGroom">نام و نام خانوادگی داماد *</label>
            <input type="text" id="ordGroom" name="groom_name" class="input-field" required>
          </div>
          <div>
            <label for="ordBride">نام و نام خانوادگی عروس *</label>
            <input type="text" id="ordBride" name="bride_name" class="input-field" required>
          </div>
        </div>
        <div>
          <label for="ordVenue">مکان برگزاری مجلس *</label>
          <input type="text" id="ordVenue" name="venue" class="input-field" required>
        </div>
        <div class="form-grid-2">
          <div>
            <label for="ordDate">تاریخ برگزاری مجلس *</label>
            <input type="text" id="ordDate" name="event_date" class="input-field" placeholder="مثلاً ۱۴۰۵/۰۷/۲۰" required>
          </div>
          <div>
            <label for="ordTime">ساعت برگزاری مجلس *</label>
            <input type="time" id="ordTime" name="event_time" class="input-field" value="19:30" required>
          </div>
        </div>
        <fieldset class="order-options-box">
          <legend>گزینه‌های اضافی برای چاپ روی کارت (اختیاری)</legend>
          <label class="option-check-card" for="ordNoChildren">
            <input type="checkbox" id="ordNoChildren" name="no_children" value="1">
            <span>ورود کودکان ممنوع</span>
          </label>
          <div class="option-check-card">
            <label class="option-check-inline" for="ordRsvpNotice">
              <input type="checkbox" id="ordRsvpNotice" name="rsvp_notice" value="1">
              <span>میهمان در صورت امکان نداشتن حضور، تا ۳ روز قبل از مراسم اطلاع دهد</span>
            </label>
            <div id="rsvpPhoneWrap" class="rsvp-phone-wrap" hidden>
              <label for="ordRsvpPhone">شماره تلفنی که روی کارت چاپ شود *</label>
              <input type="tel" id="ordRsvpPhone" name="rsvp_phone" class="input-field" placeholder="مثلاً ۰۹۱۲۳۴۵۶۷۸۹ یا ۰۲۱۲۲۴۵۸۹۱۰">
            </div>
          </div>
        </fieldset>
        <div>
          <label for="ordNotes">توضیحات تکمیلی</label>
          <textarea id="ordNotes" name="notes" rows="3" class="input-field"></textarea>
        </div>
        <button type="submit" class="btn-gold full-width">ثبت نهایی سفارش</button>
      </form>
    </div>

    <aside class="summary-panel">
      <h3>خلاصه کارت انتخاب‌شده</h3>
      <?php if (!empty($images[0])): ?>
        <img src="<?= e($images[0]) ?>" alt="<?= e($product['name']) ?>" class="summary-thumb">
      <?php endif; ?>
      <p><strong><?= e($product['name']) ?></strong> (<?= e($product['code']) ?>)</p>
      <div class="summary-row"><span>قیمت واحد</span><span><?= e(formatToman((int)$product['price'])) ?></span></div>
      <div class="summary-row"><span>تعداد</span><span id="summaryQty"><?= e(toPersianDigits($product['min_order'])) ?> عدد</span></div>
      <div class="summary-row total"><span>مبلغ کل تخمینی</span><strong id="summaryTotal"><?= e(formatToman((int)$product['price'] * (int)$product['min_order'])) ?></strong></div>
    </aside>
  </div>
</section>
<?php require __DIR__ . '/includes/footer.php'; ?>
