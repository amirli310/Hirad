<?php
declare(strict_types=1);
require_once __DIR__ . '/../includes/auth.php';
requireAdminAuth();

$pdo = getPDO();
$totalProducts = (int)$pdo->query('SELECT COUNT(*) FROM products')->fetchColumn();
$activeProducts = (int)$pdo->query('SELECT COUNT(*) FROM products WHERE is_active = 1')->fetchColumn();
$newOrders = (int)$pdo->query("SELECT COUNT(*) FROM orders WHERE status = 'pending'")->fetchColumn();
$pendingOrders = (int)$pdo->query("SELECT COUNT(*) FROM orders WHERE status IN ('pending','confirmed','preparing')")->fetchColumn();
$totalCustomers = (int)$pdo->query('SELECT COUNT(*) FROM customers')->fetchColumn();
$completedOrders = (int)$pdo->query("SELECT COUNT(*) FROM orders WHERE status = 'delivered'")->fetchColumn();
$totalRevenue = (int)$pdo->query("SELECT COALESCE(SUM(total_estimated_amount),0) FROM orders WHERE status <> 'cancelled'")->fetchColumn();

$recentOrders = $pdo->query(
    'SELECT o.*, oi.product_name, oi.quantity FROM orders o LEFT JOIN order_items oi ON oi.order_id = o.id ORDER BY o.id DESC LIMIT 8'
)->fetchAll();
$recentLogs = $pdo->query('SELECT * FROM notification_logs ORDER BY id DESC LIMIT 10')->fetchAll();
?>
<!doctype html>
<html lang="fa" dir="rtl">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>داشبورد مدیریت | گالری هیراد</title>
  <link href="https://fonts.googleapis.com/css2?family=Vazirmatn:wght@400;600;700&display=swap" rel="stylesheet">
  <link rel="stylesheet" href="../assets/css/style.css">
</head>
<body class="admin-body">
  <header class="admin-header">
    <div class="container admin-nav-wrap">
      <strong>پنل مدیریت گالری هیراد</strong>
      <nav class="admin-nav">
        <a href="dashboard.php" class="active">داشبورد</a>
        <a href="products.php">محصولات</a>
        <a href="articles.php">مقالات</a>
        <a href="orders.php">سفارش‌ها</a>
        <a href="customers.php">مشتریان</a>
        <a href="settings.php">تنظیمات</a>
        <a href="../index.php" target="_blank">مشاهده سایت</a>
        <a href="logout.php">خروج</a>
      </nav>
    </div>
  </header>

  <main class="container section-block">
    <div class="kpi-grid">
      <div class="kpi-card"><span>کل محصولات</span><strong><?= e(toPersianDigits($totalProducts)) ?></strong></div>
      <div class="kpi-card"><span>محصولات فعال</span><strong><?= e(toPersianDigits($activeProducts)) ?></strong></div>
      <div class="kpi-card"><span>سفارش‌های جدید</span><strong><?= e(toPersianDigits($newOrders)) ?></strong></div>
      <div class="kpi-card"><span>در انتظار/آماده‌سازی</span><strong><?= e(toPersianDigits($pendingOrders)) ?></strong></div>
      <div class="kpi-card"><span>مشتریان</span><strong><?= e(toPersianDigits($totalCustomers)) ?></strong></div>
      <div class="kpi-card"><span>سفارش تکمیل‌شده</span><strong><?= e(toPersianDigits($completedOrders)) ?></strong></div>
      <div class="kpi-card"><span>مجموع مبلغ تخمینی</span><strong><?= e(formatToman($totalRevenue)) ?></strong></div>
    </div>

    <div class="admin-two-col">
      <div class="form-panel">
        <h2>آخرین سفارش‌ها</h2>
        <table class="data-table">
          <thead>
            <tr><th>کد پیگیری</th><th>مشتری</th><th>کارت</th><th>تعداد</th><th>مبلغ</th><th>وضعیت</th></tr>
          </thead>
          <tbody>
            <?php foreach ($recentOrders as $o): ?>
              <tr>
                <td><?= e($o['tracking_code']) ?></td>
                <td><?= e($o['groom_name'] . ' و ' . $o['bride_name']) ?></td>
                <td><?= e($o['product_name']) ?></td>
                <td><?= e(toPersianDigits((int)$o['quantity'])) ?></td>
                <td><?= e(formatToman((int)$o['total_estimated_amount'])) ?></td>
                <td><?= e(orderStatusLabel($o['status'])) ?></td>
              </tr>
            <?php endforeach; ?>
          </tbody>
        </table>
      </div>

      <div class="form-panel">
        <h2>گزارش ایمیل و پیامک</h2>
        <?php foreach ($recentLogs as $log): ?>
          <div class="log-item">
            <strong><?= $log['channel'] === 'email' ? 'ایمیل' : 'پیامک' ?> · <?= e($log['tracking_code']) ?></strong>
            <p><?= e($log['message']) ?></p>
          </div>
        <?php endforeach; ?>
      </div>
    </div>
  </main>
</body>
</html>
