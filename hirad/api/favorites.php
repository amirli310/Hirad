<?php
declare(strict_types=1);

require_once __DIR__ . '/../includes/functions.php';
header('Content-Type: application/json; charset=utf-8');

$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';
$sessionCust = getCustomerSession();

if ($method === 'GET') {
    if (!$sessionCust) {
        echo json_encode([
            'authenticated' => false,
            'favorite_ids'  => [],
        ], JSON_UNESCAPED_UNICODE);
        exit;
    }
    echo json_encode([
        'authenticated' => true,
        'favorite_ids'  => getCustomerFavorites($sessionCust['id']),
    ], JSON_UNESCAPED_UNICODE);
    exit;
}

if ($method !== 'POST') {
    http_response_code(405);
    echo json_encode(['error' => 'متد درخواست مجاز نیست.'], JSON_UNESCAPED_UNICODE);
    exit;
}

if (!isSameOriginRequest()) {
    http_response_code(403);
    echo json_encode(['error' => 'درخواست نامعتبر است.'], JSON_UNESCAPED_UNICODE);
    exit;
}

if (!$sessionCust) {
    http_response_code(401);
    echo json_encode(['error' => 'برای ذخیره در حساب کاربری، ابتدا یک سفارش ثبت یا وارد شوید.'], JSON_UNESCAPED_UNICODE);
    exit;
}

$input = json_decode((string)file_get_contents('php://input'), true);
if (!is_array($input)) {
    $input = [];
}

$action = (string)($input['action'] ?? 'toggle');
if ($action === 'sync') {
    $ids = isset($input['product_ids']) && is_array($input['product_ids']) ? $input['product_ids'] : [];
    $merged = mergeCustomerFavorites($sessionCust['id'], $ids);
    echo json_encode(['favorite_ids' => $merged], JSON_UNESCAPED_UNICODE);
    exit;
}

$productId = (int)($input['product_id'] ?? 0);
if ($productId <= 0) {
    http_response_code(400);
    echo json_encode(['error' => 'شناسه محصول نامعتبر است.'], JSON_UNESCAPED_UNICODE);
    exit;
}

$result = toggleCustomerFavorite($sessionCust['id'], $productId);
if (!empty($result['error'])) {
    http_response_code(400);
    echo json_encode(['error' => $result['error']], JSON_UNESCAPED_UNICODE);
    exit;
}

echo json_encode($result, JSON_UNESCAPED_UNICODE);
