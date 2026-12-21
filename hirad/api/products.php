<?php
declare(strict_types=1);

require_once __DIR__ . '/../includes/functions.php';
header('Content-Type: application/json; charset=utf-8');

$pdo = getPDO();
$id = (int)($_GET['id'] ?? 0);

if ($id > 0) {
    $stmt = $pdo->prepare("SELECT * FROM products WHERE id = ? AND is_active = 1 AND stock_status = 'in_stock' AND stock_count > 0 LIMIT 1");
    $stmt->execute([$id]);
    $product = $stmt->fetch();
    if (!$product) {
        http_response_code(404);
        echo json_encode(['error' => 'محصول یافت نشد.'], JSON_UNESCAPED_UNICODE);
        exit;
    }
    $product['images'] = getProductImages((int)$product['id']);
    $product['features'] = json_decode((string)($product['features_json'] ?? '[]'), true) ?: [];
    $product['price_formatted'] = formatToman((int)$product['price']);
    $product['stock_label'] = stockStatusLabel((string)$product['stock_status']);
    echo json_encode(['product' => $product], JSON_UNESCAPED_UNICODE);
    exit;
}

$stmt = $pdo->query("SELECT * FROM products WHERE is_active = 1 AND stock_status = 'in_stock' AND stock_count > 0 ORDER BY id DESC");
$rows = $stmt->fetchAll();
foreach ($rows as &$r) {
    $r['images'] = getProductImages((int)$r['id']);
}
echo json_encode(['products' => $rows], JSON_UNESCAPED_UNICODE);
