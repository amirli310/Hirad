<?php
declare(strict_types=1);
require_once __DIR__ . '/../includes/auth.php';
requireAdminAuth();

$pdo = getPDO();
$message = '';

if ($_SERVER['REQUEST_METHOD'] === 'POST' && verifyCsrfToken($_POST['csrf_token'] ?? '')) {
    $action = (string)($_POST['action'] ?? '');
    $orderId = (int)($_POST['order_id'] ?? 0);
    if ($action === 'update_status') {
        $status = (string)($_POST['status'] ?? '');
        if (in_array($status, ['pending', 'confirmed', 'preparing', 'ready', 'delivered', 'cancelled'], true)) {
            $st = $pdo->prepare('UPDATE orders SET status = ? WHERE id = ?');
            $st->execute([$status, $orderId]);
            $message = 'وضعیت سفارش تغییر یافت.';
        }
    } elseif ($action === 'delete_order') {
        $st = $pdo->prepare('DELETE FROM orders WHERE id = ?');
        $st->execute([$orderId]);
        $message = 'سفارش حذف شد.';
    }
}

$q = normalizeDigits(trim((string)($_GET['q'] ?? '')));
$statusFilter = trim((string)($_GET['status'] ?? 'all'));
$where = ['1=1'];
$params = [];

if ($q !== '') {
    $where[] = '(o.tracking_code LIKE ? OR o.customer_phone LIKE ? OR o.groom_name LIKE ? OR o.bride_name LIKE ?)';
    $like = '%' . $q . '%';
    array_push($params, $like, $like, $like, $like);
}
if ($statusFilter !== '' && $statusFilter !== 'all') {
    $where[] = 'o.status = ?';
    $params[] = $statusFilter;
}

$sql = 'SELECT o.*, oi.product_name, oi.product_code, oi.quantity FROM orders o LEFT JOIN order_items oi ON oi.order_id = o.id WHERE ' . implode(' AND ', $where) . ' ORDER BY o.id DESC';
$stmt = $pdo->prepare($sql);
$stmt->execute($params);
$orders = $stmt->fetchAll();
?>
<!doctype html>
<html lang="fa" dir="rtl">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>مدیریت سفارش‌ها | گالری هیراد</title>
  <link href="https://fonts.googleapis.com/css2?family=Vazirmatn:wght@400;600;700&display=swap" rel="stylesheet">
  <link rel="stylesheet" href="../assets/css/style.css?v=6">
</head>
<body class="admin-body">
  <header class="admin-header no-print">
    <div class="container admin-nav-wrap">
      <strong>پنل مدیریت گالری هیراد</strong>
      <nav class="admin-nav">
        <a href="dashboard.php">داشبورد</a>
        <a href="products.php">محصولات</a>
        <a href="articles.php">مقالات</a>
        <a href="orders.php" class="active">سفارش‌ها</a>
        <a href="customers.php">مشتریان</a>
        <a href="settings.php">تنظیمات</a>
        <a href="logout.php">خروج</a>
      </nav>
    </div>
  </header>

  <main class="container section-block">
    <?php if ($message): ?><div class="alert-box success"><?= e($message) ?></div><?php endif; ?>

    <div class="form-panel no-print" style="margin-bottom:1.5rem;">
      <form method="get" class="inline-form-grid">
        <input type="text" name="q" class="input-field" value="<?= e($q) ?>" placeholder="جستجو کد پیگیری، تلفن یا نام">
        <select name="status" class="input-field">
          <option value="all">همه وضعیت‌ها</option>
          <?php foreach (['pending','confirmed','preparing','ready','delivered','cancelled'] as $st): ?>
            <option value="<?= $st ?>" <?= $statusFilter === $st ? 'selected' : '' ?>><?= e(orderStatusLabel($st)) ?></option>
          <?php endforeach; ?>
        </select>
        <button type="submit" class="btn-gold">فیلتر</button>
        <a href="export-orders.php" class="btn-outline">خروجی اکسل (CSV)</a>
      </form>
    </div>

    <div class="form-panel">
      <h2>فهرست سفارش‌ها</h2>
      <table class="data-table">
        <thead><tr><th>کد پیگیری</th><th>عروس و داماد</th><th>تلفن</th><th>کارت و تعداد</th><th>مبلغ تخمینی</th><th>تغییر وضعیت</th><th>عملیات</th></tr></thead>
        <tbody>
          <?php foreach ($orders as $o): ?>
            <tr>
              <td><?= e($o['tracking_code']) ?></td>
              <td><?= e($o['groom_name'] . ' و ' . $o['bride_name']) ?></td>
              <td><?= e($o['customer_phone']) ?></td>
              <td>
                <?= e($o['product_name']) ?> (<?= e(toPersianDigits((int)$o['quantity'])) ?>)
                <?php if (!empty($o['no_children']) || !empty($o['rsvp_notice'])): ?>
                  <div class="order-extra-tags">
                    <?php if (!empty($o['no_children'])): ?>
                      <span class="order-extra-tag">ورود کودکان ممنوع</span>
                    <?php endif; ?>
                    <?php if (!empty($o['rsvp_notice'])): ?>
                      <span class="order-extra-tag">
                        عدم حضور تا ۳ روز قبل<?= !empty($o['rsvp_phone']) ? ' (' . e((string)$o['rsvp_phone']) . ')' : '' ?>
                      </span>
                    <?php endif; ?>
                  </div>
                <?php endif; ?>
              </td>
              <td><?= e(formatToman((int)$o['total_estimated_amount'])) ?></td>
              <td>
                <form method="post" style="display:flex;gap:4px;">
                  <input type="hidden" name="csrf_token" value="<?= e(csrfToken()) ?>">
                  <input type="hidden" name="action" value="update_status">
                  <input type="hidden" name="order_id" value="<?= (int)$o['id'] ?>">
                  <select name="status" class="input-field" onchange="this.form.submit()">
                    <?php foreach (['pending','confirmed','preparing','ready','delivered','cancelled'] as $st): ?>
                      <option value="<?= $st ?>" <?= $o['status'] === $st ? 'selected' : '' ?>><?= e(orderStatusLabel($st)) ?></option>
                    <?php endforeach; ?>
                  </select>
                </form>
              </td>
              <td>
                <button type="button" class="text-link" onclick="window.print()">چاپ</button>
                <form method="post" style="display:inline;" onsubmit="return confirm('سفارش حذف شود؟');">
                  <input type="hidden" name="csrf_token" value="<?= e(csrfToken()) ?>">
                  <input type="hidden" name="action" value="delete_order">
                  <input type="hidden" name="order_id" value="<?= (int)$o['id'] ?>">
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
