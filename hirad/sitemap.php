<?php
declare(strict_types=1);
require_once __DIR__ . '/includes/functions.php';

header('Content-Type: application/xml; charset=utf-8');

$scheme = (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off') ? 'https' : 'http';
$host = $_SERVER['HTTP_HOST'] ?? 'localhost';
$base = $scheme . '://' . $host . rtrim(dirname($_SERVER['SCRIPT_NAME'] ?? ''), '/\\');
$today = date('Y-m-d');

$urls = [
    ['loc' => $base . '/', 'lastmod' => $today, 'priority' => '1.0'],
    ['loc' => $base . '/gallery.php', 'lastmod' => $today, 'priority' => '0.9'],
    ['loc' => $base . '/categories.php', 'lastmod' => $today, 'priority' => '0.8'],
    ['loc' => $base . '/articles.php', 'lastmod' => $today, 'priority' => '0.8'],
    ['loc' => $base . '/terms.php', 'lastmod' => $today, 'priority' => '0.5'],
    ['loc' => $base . '/about.php', 'lastmod' => $today, 'priority' => '0.5'],
    ['loc' => $base . '/contact.php', 'lastmod' => $today, 'priority' => '0.6'],
];

$pdo = getPDO();

$products = $pdo->query("SELECT id, updated_at FROM products WHERE is_active = 1 AND stock_status = 'in_stock' AND stock_count > 0 ORDER BY id DESC")->fetchAll();
foreach ($products as $p) {
    $mod = !empty($p['updated_at']) ? substr((string)$p['updated_at'], 0, 10) : $today;
    $urls[] = [
        'loc' => $base . '/product.php?id=' . (int)$p['id'],
        'lastmod' => $mod,
        'priority' => '0.7',
    ];
}

try {
    $articles = $pdo->query('SELECT slug, updated_at FROM articles WHERE is_published = 1 ORDER BY id DESC')->fetchAll();
    foreach ($articles as $a) {
        $mod = !empty($a['updated_at']) ? substr((string)$a['updated_at'], 0, 10) : $today;
        $urls[] = [
            'loc' => $base . '/article.php?slug=' . rawurlencode((string)$a['slug']),
            'lastmod' => $mod,
            'priority' => '0.8',
        ];
    }
} catch (Throwable $err) {
    // اگر جدول articles هنوز ایجاد نشده بود، سایت‌مپ بدون خطا ادامه می‌دهد
}

echo '<?xml version="1.0" encoding="UTF-8"?>' . "\n";
echo '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' . "\n";
foreach ($urls as $u) {
    echo '  <url><loc>' . htmlspecialchars($u['loc'], ENT_XML1 | ENT_QUOTES, 'UTF-8') . '</loc><lastmod>' . htmlspecialchars($u['lastmod'], ENT_XML1 | ENT_QUOTES, 'UTF-8') . '</lastmod><priority>' . $u['priority'] . '</priority></url>' . "\n";
}
echo '</urlset>';
