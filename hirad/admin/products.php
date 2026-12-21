<?php
declare(strict_types=1);
require_once __DIR__ . '/../includes/auth.php';
requireAdminAuth();

$pdo = getPDO();
$message = '';
$error = '';

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    if (!verifyCsrfToken($_POST['csrf_token'] ?? '')) {
        $error = 'توکن امنیتی نامعتبر است.';
    } else {
        $action = (string)($_POST['action'] ?? '');
        if ($action === 'save_product') {
            $id = (int)($_POST['product_id'] ?? 0);
            $name = trim((string)($_POST['name'] ?? ''));
            $code = strtoupper(trim((string)($_POST['code'] ?? '')));
            $price = (int)normalizeDigits((string)($_POST['price'] ?? '0'));
            $shapeName = trim((string)($_POST['shape_name'] ?? 'عمودی'));
            $materialName = trim((string)($_POST['material_name'] ?? 'مخملی'));
            $shortDesc = trim((string)($_POST['short_description'] ?? ''));
            $fullDesc = trim((string)($_POST['full_description'] ?? ''));
            $featuresLines = array_values(array_filter(array_map('trim', explode("\n", (string)($_POST['features_text'] ?? '')))));
            $featuresJson = json_encode($featuresLines, JSON_UNESCAPED_UNICODE);
            $minOrder = max(1, (int)($_POST['min_order'] ?? 50));
            $stockStatus = in_array($_POST['stock_status'] ?? '', ['in_stock', 'made_to_order', 'out_of_stock'], true)
                ? $_POST['stock_status'] : 'in_stock';
            $stockCount = max(0, (int)($_POST['stock_count'] ?? 0));
            $isActive = isset($_POST['is_active']) ? 1 : 0;
            $isFeatured = isset($_POST['is_featured']) ? 1 : 0;
            $isNew = isset($_POST['is_new']) ? 1 : 0;

            if ($id > 0) {
                $stmt = $pdo->prepare('UPDATE products SET name=?, code=?, price=?, shape_name=?, material_name=?, short_description=?, full_description=?, features_json=?, min_order=?, stock_status=?, stock_count=?, is_active=?, is_featured=?, is_new=? WHERE id=?');
                $stmt->execute([$name, $code, $price, $shapeName, $materialName, $shortDesc, $fullDesc, $featuresJson, $minOrder, $stockStatus, $stockCount, $isActive, $isFeatured, $isNew, $id]);
                $productId = $id;
                $message = 'محصول با موفقیت ویرایش شد.';
            } else {
                $stmt = $pdo->prepare('INSERT INTO products (name, code, price, shape_name, material_name, short_description, full_description, features_json, min_order, stock_status, stock_count, is_active, is_featured, is_new) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?)');
                $stmt->execute([$name, $code, $price, $shapeName, $materialName, $shortDesc, $fullDesc, $featuresJson, $minOrder, $stockStatus, $stockCount, $isActive, $isFeatured, $isNew]);
                $productId = (int)$pdo->lastInsertId();
                $message = 'محصول جدید با موفقیت اضافه شد.';
            }

            // آپلود امن تصاویر متعدد
            if (!empty($_FILES['images']['name'][0])) {
                $uploadDir = realpath(__DIR__ . '/../uploads') ?: (__DIR__ . '/../uploads');
                $finfo = new finfo(FILEINFO_MIME_TYPE);
                $allowedMimes = ['image/jpeg' => 'jpg', 'image/png' => 'png', 'image/webp' => 'webp'];
                foreach ($_FILES['images']['tmp_name'] as $idx => $tmpName) {
                    if (!is_uploaded_file($tmpName)) continue;
                    if (($_FILES['images']['size'][$idx] ?? 0) > 5 * 1024 * 1024) continue;
                    $mime = $finfo->file($tmpName);
                    if (!isset($allowedMimes[$mime]) || @getimagesize($tmpName) === false) continue;
                    $ext = $allowedMimes[$mime];
                    $safeName = 'card_' . time() . '_' . bin2hex(random_bytes(6)) . '.' . $ext;
                    if (move_uploaded_file($tmpName, $uploadDir . DIRECTORY_SEPARATOR . $safeName)) {
                        $insImg = $pdo->prepare('INSERT INTO product_images (product_id, image_path, is_primary, sort_order) VALUES (?, ?, ?, ?)');
                        $insImg->execute([$productId, 'uploads/' . $safeName, $idx === 0 ? 1 : 0, $idx + 1]);
                    }
                }
            }
        } elseif ($action === 'delete_product') {
            $id = (int)($_POST['product_id'] ?? 0);
            $stmt = $pdo->prepare('DELETE FROM products WHERE id = ?');
            $stmt->execute([$id]);
            $message = 'محصول حذف شد.';
        } elseif ($action === 'add_category') {
            $type = ($_POST['cat_type'] ?? '') === 'shape' ? 'shape' : 'material';
            $name = trim((string)($_POST['cat_name'] ?? ''));
            if (mb_strlen($name) >= 2) {
                $stmt = $pdo->prepare('INSERT IGNORE INTO categories (type, slug, name, description) VALUES (?, ?, ?, ?)');
                $stmt->execute([$type, $name, $name, 'مجموعه کارت‌های ' . $name]);
                $message = 'دسته‌بندی جدید اضافه شد.';
            }
        } elseif ($action === 'batch_upload_by_code') {
            $replacePrimary = !empty($_POST['replace_primary']);
            $uploadDir = realpath(__DIR__ . '/../uploads') ?: (__DIR__ . '/../uploads');
            $finfo = new finfo(FILEINFO_MIME_TYPE);
            $allowedMimes = ['image/jpeg' => 'jpg', 'image/png' => 'png', 'image/webp' => 'webp'];
            $matched = [];
            $unmatched = [];

            if (!empty($_FILES['batch_images']['name'][0])) {
                foreach ($_FILES['batch_images']['tmp_name'] as $idx => $tmpName) {
                    $origName = (string)($_FILES['batch_images']['name'][$idx] ?? '');
                    if (!is_uploaded_file($tmpName)) continue;
                    if (($_FILES['batch_images']['size'][$idx] ?? 0) > 5 * 1024 * 1024) {
                        $unmatched[] = $origName . ' (حجم بیش از ۵ مگابایت)';
                        continue;
                    }
                    $mime = $finfo->file($tmpName);
                    if (!isset($allowedMimes[$mime]) || @getimagesize($tmpName) === false) {
                        $unmatched[] = $origName . ' (فرمت نامعتبر)';
                        continue;
                    }
                    $rawStem = strtoupper(trim(normalizeDigits((string)preg_replace('/\.(jpe?g|png|webp)$/i', '', basename($origName)))));
                    $extracted = extractCardCodeFromFilename($origName);

                    $find = $pdo->prepare('SELECT id, code FROM products WHERE UPPER(code) = ? OR UPPER(code) = ? LIMIT 1');
                    $find->execute([$rawStem, $extracted]);
                    $prod = $find->fetch();
                    if (!$prod) {
                        $unmatched[] = $origName;
                        continue;
                    }

                    $ext = $allowedMimes[$mime];
                    $safeCode = (string)preg_replace('/[^A-Za-z0-9_-]/', '', (string)$prod['code']);
                    $safeName = 'card_' . $safeCode . '_' . time() . '_' . bin2hex(random_bytes(3)) . '.' . $ext;
                    if (move_uploaded_file($tmpName, $uploadDir . DIRECTORY_SEPARATOR . $safeName)) {
                        $pid = (int)$prod['id'];
                        if ($replacePrimary) {
                            $pdo->prepare('UPDATE product_images SET is_primary = 0 WHERE product_id = ?')->execute([$pid]);
                        }
                        $insImg = $pdo->prepare('INSERT INTO product_images (product_id, image_path, is_primary, sort_order) VALUES (?, ?, ?, ?)');
                        $insImg->execute([$pid, 'uploads/' . $safeName, $replacePrimary ? 1 : 0, $replacePrimary ? 0 : 10]);
                        $matched[] = $origName . ' ← کد ' . $prod['code'];
                    }
                }
            }
            if (!empty($matched)) {
                $message = count($matched) . ' عکس با موفقیت متصل شد: ' . implode('، ', $matched);
            }
            if (!empty($unmatched)) {
                $error = count($unmatched) . ' فایل تطابق نداشت یا آپلود نشد: ' . implode('، ', $unmatched);
            }
        }
    }
}

$products = $pdo->query('SELECT * FROM products ORDER BY id DESC')->fetchAll();
$shapes = $pdo->query("SELECT * FROM categories WHERE type='shape' ORDER BY sort_order ASC")->fetchAll();
$materials = $pdo->query("SELECT * FROM categories WHERE type='material' ORDER BY sort_order ASC")->fetchAll();
$editProduct = null;
if (!empty($_GET['edit'])) {
    $st = $pdo->prepare('SELECT * FROM products WHERE id = ? LIMIT 1');
    $st->execute([(int)$_GET['edit']]);
    $editProduct = $st->fetch();
}
?>
<!doctype html>
<html lang="fa" dir="rtl">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>مدیریت محصولات | گالری هیراد</title>
  <link href="https://fonts.googleapis.com/css2?family=Vazirmatn:wght@400;600;700&display=swap" rel="stylesheet">
  <link rel="stylesheet" href="../assets/css/style.css?v=7">
</head>
<body class="admin-body">
  <header class="admin-header">
    <div class="container admin-nav-wrap">
      <strong>پنل مدیریت گالری هیراد</strong>
      <nav class="admin-nav">
        <a href="dashboard.php">داشبورد</a>
        <a href="products.php" class="active">محصولات</a>
        <a href="articles.php">مقالات</a>
        <a href="orders.php">سفارش‌ها</a>
        <a href="customers.php">مشتریان</a>
        <a href="settings.php">تنظیمات</a>
        <a href="logout.php">خروج</a>
      </nav>
    </div>
  </header>

  <main class="container section-block">
    <?php if ($message): ?><div class="alert-box success"><?= e($message) ?></div><?php endif; ?>
    <?php if ($error): ?><div class="alert-box error"><?= e($error) ?></div><?php endif; ?>

    <div class="form-panel" style="margin-bottom:2rem;">
      <h2><?= $editProduct ? 'ویرایش محصول' : 'افزودن کارت جدید' ?></h2>
      <form method="post" enctype="multipart/form-data">
        <input type="hidden" name="csrf_token" value="<?= e(csrfToken()) ?>">
        <input type="hidden" name="action" value="save_product">
        <input type="hidden" name="product_id" value="<?= (int)($editProduct['id'] ?? 0) ?>">
        <div class="form-grid-2">
          <div><label>نام کارت *</label><input type="text" name="name" class="input-field" value="<?= e($editProduct['name'] ?? '') ?>" required></div>
          <div><label>کد محصول *</label><input type="text" name="code" class="input-field" value="<?= e($editProduct['code'] ?? '') ?>" required></div>
          <div><label>قیمت (تومان) *</label><input type="number" name="price" class="input-field" value="<?= e((string)($editProduct['price'] ?? '')) ?>" required></div>
          <div><label>حداقل سفارش</label><input type="number" name="min_order" class="input-field" value="<?= e((string)($editProduct['min_order'] ?? 50)) ?>"></div>
          <div>
            <label>شکل کارت</label>
            <select name="shape_name" class="input-field">
              <?php foreach ($shapes as $s): ?>
                <option value="<?= e($s['name']) ?>" <?= ($editProduct['shape_name'] ?? '') === $s['name'] ? 'selected' : '' ?>><?= e($s['name']) ?></option>
              <?php endforeach; ?>
            </select>
          </div>
          <div>
            <label>جنس کارت</label>
            <select name="material_name" class="input-field">
              <?php foreach ($materials as $m): ?>
                <option value="<?= e($m['name']) ?>" <?= ($editProduct['material_name'] ?? '') === $m['name'] ? 'selected' : '' ?>><?= e($m['name']) ?></option>
              <?php endforeach; ?>
            </select>
          </div>
          <div>
            <label>وضعیت موجودی</label>
            <select name="stock_status" class="input-field">
              <option value="in_stock" <?= ($editProduct['stock_status'] ?? 'in_stock') === 'in_stock' ? 'selected' : '' ?>>موجود</option>
              <option value="made_to_order" <?= ($editProduct['stock_status'] ?? '') === 'made_to_order' ? 'selected' : '' ?>>تولید سفارشی</option>
              <option value="out_of_stock" <?= ($editProduct['stock_status'] ?? '') === 'out_of_stock' ? 'selected' : '' ?>>ناموجود</option>
            </select>
          </div>
          <div><label>تعداد موجودی</label><input type="number" name="stock_count" class="input-field" value="<?= e((string)($editProduct['stock_count'] ?? 100)) ?>"></div>
        </div>
        <div><label>توضیحات کوتاه</label><textarea name="short_description" rows="2" class="input-field"><?= e($editProduct['short_description'] ?? '') ?></textarea></div>
        <div><label>توضیحات کامل</label><textarea name="full_description" rows="3" class="input-field"><?= e($editProduct['full_description'] ?? '') ?></textarea></div>
        <div><label>ویژگی‌ها (هر خط یک مورد)</label><textarea name="features_text" rows="2" class="input-field"><?= e(implode("\n", json_decode((string)($editProduct['features_json'] ?? '[]'), true) ?: [])) ?></textarea></div>
        <div><label>آپلود تصاویر محصول (JPG / PNG / WEBP)</label><input type="file" name="images[]" multiple accept="image/jpeg,image/png,image/webp" class="input-field"></div>
        <div class="checkbox-row">
          <label><input type="checkbox" name="is_active" <?= !isset($editProduct) || $editProduct['is_active'] ? 'checked' : '' ?>> فعال</label>
          <label><input type="checkbox" name="is_featured" <?= !empty($editProduct['is_featured']) ? 'checked' : '' ?>> ویژه / محبوب</label>
          <label><input type="checkbox" name="is_new" <?= !isset($editProduct) || $editProduct['is_new'] ? 'checked' : '' ?>> جدید</label>
        </div>
        <button type="submit" class="btn-gold">ذخیره محصول</button>
      </form>
    </div>

    <div class="form-panel" style="margin-bottom:2rem;">
      <h3>افزودن دسته‌بندی جدید</h3>
      <form method="post" class="inline-form-grid">
        <input type="hidden" name="csrf_token" value="<?= e(csrfToken()) ?>">
        <input type="hidden" name="action" value="add_category">
        <select name="cat_type" class="input-field"><option value="material">جنس کارت</option><option value="shape">شکل کارت</option></select>
        <input type="text" name="cat_name" class="input-field" placeholder="عنوان دسته‌بندی" required>
        <button type="submit" class="btn-gold">افزودن</button>
      </form>
    </div>

    <div class="form-panel">
      <h2>آپلود دسته‌ای عکس بر اساس کد کارت</h2>
      <p class="muted-text" style="margin-bottom:12px;">نام هر عکس را برابر کد کارت بگذارید (مثلاً <code>1101.jpg</code> یا برای عکس دوم <code>1101-2.webp</code>). پس از انتخاب و آپلود، سیستم هر عکس را به‌صورت خودکار به کارت هم‌کد متصل می‌کند.</p>
      <form method="post" enctype="multipart/form-data">
        <input type="hidden" name="csrf_token" value="<?= e(csrfToken()) ?>">
        <input type="hidden" name="action" value="batch_upload_by_code">
        <input type="file" name="batch_images[]" multiple accept="image/jpeg,image/png,image/webp" class="input-field" required>
        <div class="checkbox-row">
          <label><input type="checkbox" name="replace_primary" value="1" checked> به‌عنوان عکس اصلی ثبت شود</label>
        </div>
        <button type="submit" class="btn-gold">آپلود و اتصال خودکار</button>
      </form>
    </div>

    <div class="form-panel">
      <h2>فهرست محصولات</h2>
      <table class="data-table">
        <thead><tr><th>کد</th><th>نام کارت</th><th>شکل / جنس</th><th>قیمت</th><th>وضعیت</th><th>عملیات</th></tr></thead>
        <tbody>
          <?php foreach ($products as $p): ?>
            <tr>
              <td><?= e($p['code']) ?></td>
              <td><?= e($p['name']) ?></td>
              <td><?= e($p['shape_name'] . ' · ' . $p['material_name']) ?></td>
              <td><?= e(formatToman((int)$p['price'])) ?></td>
              <td>
                <?= $p['is_active'] ? 'فعال' : 'غیرفعال' ?>
                <?php if ($p['stock_status'] === 'out_of_stock' || (int)$p['stock_count'] <= 0): ?>
                  · ناموجود (مخفی)
                <?php elseif ($p['stock_status'] === 'made_to_order'): ?>
                  · تولید سفارشی (مخفی)
                <?php else: ?>
                  · موجود
                <?php endif; ?>
              </td>
              <td>
                <a href="products.php?edit=<?= (int)$p['id'] ?>" class="text-link">ویرایش</a>
                <form method="post" style="display:inline;" onsubmit="return confirm('آیا از حذف این محصول مطمئن هستید؟');">
                  <input type="hidden" name="csrf_token" value="<?= e(csrfToken()) ?>">
                  <input type="hidden" name="action" value="delete_product">
                  <input type="hidden" name="product_id" value="<?= (int)$p['id'] ?>">
                  <button type="submit" class="btn-danger-link">حذف</button>
                </form>
              </td>
            </tr>
          <?php endforeach; ?>
        </tbody>
      </table>
    </div>
  </main>
</body>
</html>
