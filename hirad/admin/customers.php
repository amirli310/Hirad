<?php
declare(strict_types=1);
require_once __DIR__ . '/../includes/auth.php';
requireAdminAuth();

$pdo = getPDO();
$q = normalizeDigits(trim((string)($_GET['q'] ?? '')));
if ($q !== '') {
    $stmt = $pdo->prepare('SELECT c.*, COUNT(o.id) AS order_count FROM customers c LEFT JOIN orders o ON o.customer_id = c.id WHERE c.phone LIKE ? OR c.primary_name LIKE ? GROUP BY c.id ORDER BY c.id DESC');
    $like = '%' . $q . '%';
    $stmt->execute([$like, $like]);
} else {
    $stmt = $pdo->query('SELECT c.*, COUNT(o.id) AS order_count FROM customers c LEFT JOIN orders o ON o.customer_id = c.id GROUP BY c.id ORDER BY c.id DESC');
}
$customers = $stmt->fetchAll();
?>
<!doctype html>
<html lang="fa" dir="rtl">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>مدیریت مشتریان | گالری هیراد</title>
  <link href="https://fonts.googleapis.com/css2?family=Vazirmatn:wght@400;600;700&display=swap" rel="stylesheet">
  <link rel="stylesheet" href="../assets/css/style.css">
</head>
<body class="admin-body">
  <header class="admin-header">
    <div class="container admin-nav-wrap">
      <strong>پنل مدیریت گالری هیراد</strong>
      <nav class="admin-nav">
        <a href="dashboard.php">داشبورد</a>
        <a href="products.php">محصولات</a>
        <a href="articles.php">مقالات</a>
        <a href="orders.php">سفارش‌ها</a>
        <a href="customers.php" class="active">مشتریان</a>
        <a href="settings.php">تنظیمات</a>
        <a href="logout.php">خروج</a>
      </nav>
    </div>
  </header>

  <main class="container section-block">
    <div class="form-panel" style="margin-bottom:1.5rem;">
      <form method="get" class="inline-form-grid">
        <input type="text" name="q" class="input-field" value="<?= e($q) ?>" placeholder="جستجو شماره تلفن یا نام مشتری">
        <button type="submit" class="btn-gold">جستجو</button>
      </form>
    </div>
    <div class="form-panel">
      <h2>فهرست مشتریان</h2>
      <table class="data-table">
        <thead><tr><th>شماره همراه</th><th>نام ثبت‌شده</th><th>تعداد سفارش</th><th>تاریخ عضویت</th></tr></thead>
        <tbody>
          <?php foreach ($customers as $c): ?>
            <tr>
              <td><?= e($c['phone']) ?></td>
              <td><?= e($c['primary_name']) ?></td>
              <td><?= e(toPersianDigits((int)$c['order_count'])) ?> سفارش</td>
              <td><?= e((string)$c['created_at']) ?></td>
            </tr>
          <?php endforeach; ?>
        </tbody>
      </table>
    </div>
  </main>
</body>
</html>
