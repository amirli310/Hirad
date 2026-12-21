<?php
declare(strict_types=1);

require_once __DIR__ . '/../includes/functions.php';
header('Content-Type: application/json; charset=utf-8');

$pdo = getPDO();
$q = normalizeDigits((string)($_GET['q'] ?? ''));
$shape = trim((string)($_GET['shape'] ?? ''));
$material = trim((string)($_GET['material'] ?? ''));
$minPrice = (int)normalizeDigits((string)($_GET['min_price'] ?? '0'));
$maxPrice = (int)normalizeDigits((string)($_GET['max_price'] ?? '0'));
$sort = (string)($_GET['sort'] ?? 'newest');

$where = ['p.is_active = 1', "p.stock_status = 'in_stock'", 'p.stock_count > 0'];
$params = [];

if ($q !== '') {
    $where[] = '(p.name LIKE ? OR p.code LIKE ? OR p.short_description LIKE ?)';
    $like = '%' . $q . '%';
    $params[] = $like;
    $params[] = $like;
    $params[] = $like;
}
if ($shape !== '' && $shape !== 'all') {
    $where[] = 'p.shape_name = ?';
    $params[] = $shape;
}
if ($material !== '' && $material !== 'all') {
    $where[] = 'p.material_name = ?';
    $params[] = $material;
}
if ($minPrice > 0) {
    $where[] = 'p.price >= ?';
    $params[] = $minPrice;
}
if ($maxPrice > 0) {
    $where[] = 'p.price <= ?';
    $params[] = $maxPrice;
}

switch ($sort) {
    case 'price_asc':
        $orderBy = 'p.price ASC, p.id DESC';
        break;
    case 'price_desc':
        $orderBy = 'p.price DESC, p.id DESC';
        break;
    case 'popular':
        $orderBy = 'p.is_featured DESC, p.id DESC';
        break;
    default:
        $orderBy = 'p.is_new DESC, p.id DESC';
        break;
}

$sql = 'SELECT p.* FROM products p WHERE ' . implode(' AND ', $where) . ' ORDER BY ' . $orderBy;
$stmt = $pdo->prepare($sql);
$stmt->execute($params);
$products = $stmt->fetchAll();

foreach ($products as &$p) {
    $p['images'] = getProductImages((int)$p['id']);
    $p['features'] = json_decode((string)($p['features_json'] ?? '[]'), true) ?: [];
    $p['price_formatted'] = formatToman((int)$p['price']);
    $p['stock_label'] = stockStatusLabel((string)$p['stock_status']);
}

echo json_encode([
    'total'    => count($products),
    'products' => $products,
], JSON_UNESCAPED_UNICODE);
