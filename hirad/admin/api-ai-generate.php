<?php
declare(strict_types=1);
require_once __DIR__ . '/../includes/auth.php';
requireAdminAuth();

header('Content-Type: application/json; charset=utf-8');

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    echo json_encode(['error' => 'متد نامعتبر است.'], JSON_UNESCAPED_UNICODE);
    exit;
}

$input = json_decode((string)file_get_contents('php://input'), true);
if (!is_array($input)) {
    http_response_code(400);
    echo json_encode(['error' => 'درخواست نامعتبر است.'], JSON_UNESCAPED_UNICODE);
    exit;
}

if (!verifyCsrfToken((string)($input['csrf_token'] ?? ''))) {
    http_response_code(403);
    echo json_encode(['error' => 'توکن امنیتی نامعتبر است.'], JSON_UNESCAPED_UNICODE);
    exit;
}

$topic = trim((string)($input['topic'] ?? ''));
$tone = (string)($input['tone'] ?? 'guide');
$length = (string)($input['length'] ?? 'medium');

if (mb_strlen($topic) < 3) {
    http_response_code(400);
    echo json_encode(['error' => 'لطفاً موضوع یا کلیدواژه مقاله را وارد کنید.'], JSON_UNESCAPED_UNICODE);
    exit;
}

$apiKey = trim(getSetting('ai_api_key', ''));
$baseUrl = trim(getSetting('ai_base_url', ''));
$model = trim(getSetting('ai_model', 'gpt-4o-mini'));
if ($model === '') {
    $model = 'gpt-4o-mini';
}

if ($apiKey === '' || $baseUrl === '') {
    http_response_code(400);
    echo json_encode(['error' => 'لطفاً ابتدا Base URL و API Key هوش مصنوعی را در بخش تنظیمات سایت ذخیره کنید.'], JSON_UNESCAPED_UNICODE);
    exit;
}

function hiradIsPrivateIp(string $ip): bool
{
    return filter_var($ip, FILTER_VALIDATE_IP, FILTER_FLAG_NO_PRIV_RANGE | FILTER_FLAG_NO_RES_RANGE) === false;
}

$parts = parse_url($baseUrl);
if (!is_array($parts) || strtolower((string)($parts['scheme'] ?? '')) !== 'https') {
    http_response_code(400);
    echo json_encode(['error' => 'برای امنیت بیشتر، Base URL باید با https:// شروع شود.'], JSON_UNESCAPED_UNICODE);
    exit;
}
if (!empty($parts['user']) || !empty($parts['pass'])) {
    http_response_code(400);
    echo json_encode(['error' => 'Base URL نباید شامل نام کاربری یا رمز عبور باشد.'], JSON_UNESCAPED_UNICODE);
    exit;
}
$host = strtolower((string)($parts['host'] ?? ''));
if ($host === '' || $host === 'localhost' || substr($host, -10) === '.localhost' || substr($host, -6) === '.local') {
    http_response_code(400);
    echo json_encode(['error' => 'آدرس Base URL مجاز نیست.'], JSON_UNESCAPED_UNICODE);
    exit;
}
if (filter_var($host, FILTER_VALIDATE_IP)) {
    if (hiradIsPrivateIp($host)) {
        http_response_code(400);
        echo json_encode(['error' => 'اتصال به آدرس‌های داخلی یا خصوصی مجاز نیست.'], JSON_UNESCAPED_UNICODE);
        exit;
    }
} else {
    $ips = @gethostbynamel($host);
    if (!is_array($ips) || empty($ips)) {
        http_response_code(400);
        echo json_encode(['error' => 'نام دامنه Base URL قابل شناسایی نیست.'], JSON_UNESCAPED_UNICODE);
        exit;
    }
    foreach ($ips as $resolvedIp) {
        if (hiradIsPrivateIp($resolvedIp)) {
            http_response_code(400);
            echo json_encode(['error' => 'آدرس سرور هوش مصنوعی به یک شبکه غیرمجاز اشاره می‌کند.'], JSON_UNESCAPED_UNICODE);
            exit;
        }
    }
}

$cleanBase = rtrim($baseUrl, '/');
$endpoint = (substr($cleanBase, -17) === '/chat/completions') ? $cleanBase : ($cleanBase . '/chat/completions');

$toneDesc = $tone === 'formal' ? 'رسمی و تخصصی' : ($tone === 'friendly' ? 'صمیمی و روان' : 'راهنمای خرید کاربردی');
$lenDesc = $length === 'short' ? 'حدود ۴۰۰ کلمه' : ($length === 'long' ? 'حدود ۹۰۰ تا ۱۲۰۰ کلمه' : 'حدود ۶۵۰ کلمه');

$systemPrompt = 'تو یک نویسنده حرفه‌ای سئو برای فروشگاه ایرانی «گالری کارت دعوت عروسی هیراد» هستی. فقط یک آبجکت JSON معتبر بدون متن اضافه برگردان با کلیدهای: title, slug (فقط حروف انگلیسی کوچک و خط تیره), category, metaDescription (۱۲۰ تا ۱۶۰ کاراکتر فارسی), keywords (فارسی با ویرگول), excerpt (۲ جمله فارسی), readingMinutes (عدد صحیح), content (متن کامل مقاله به فارسی؛ از ## برای تیتر، ### برای زیرتیتر و - برای بولت استفاده کن و هیچ تگ HTML ننویس).';
$userPrompt = 'یک مقاله سئو شده با موضوع «' . $topic . '» با لحن ' . $toneDesc . ' و طول ' . $lenDesc . ' بنویس.';

$payload = json_encode([
    'model' => $model,
    'messages' => [
        ['role' => 'system', 'content' => $systemPrompt],
        ['role' => 'user', 'content' => $userPrompt],
    ],
    'temperature' => 0.7,
], JSON_UNESCAPED_UNICODE);

$ch = curl_init($endpoint);
curl_setopt_array($ch, [
    CURLOPT_POST => true,
    CURLOPT_RETURNTRANSFER => true,
    CURLOPT_FOLLOWLOCATION => false,
    CURLOPT_TIMEOUT => 45,
    CURLOPT_CONNECTTIMEOUT => 10,
    CURLOPT_HTTPHEADER => [
        'Content-Type: application/json',
        'Authorization: Bearer ' . $apiKey,
    ],
    CURLOPT_POSTFIELDS => $payload,
]);
$responseBody = curl_exec($ch);
$httpCode = (int)curl_getinfo($ch, CURLINFO_HTTP_CODE);
curl_close($ch);

if ($responseBody === false || $httpCode < 200 || $httpCode >= 300) {
    http_response_code(502);
    echo json_encode(['error' => 'سرویس هوش مصنوعی پاسخ معتبر نداد (کد ' . $httpCode . '). Base URL، کلید API و نام مدل را بررسی کنید.'], JSON_UNESCAPED_UNICODE);
    exit;
}

$decoded = json_decode((string)$responseBody, true);
$rawContent = trim((string)($decoded['choices'][0]['message']['content'] ?? ''));
if ($rawContent === '') {
    http_response_code(502);
    echo json_encode(['error' => 'پاسخ خالی از سرویس هوش مصنوعی دریافت شد.'], JSON_UNESCAPED_UNICODE);
    exit;
}

$cleaned = preg_replace('/^```(?:json)?\s*/i', '', $rawContent);
$cleaned = trim((string)preg_replace('/\s*```$/', '', (string)$cleaned));
$parsed = json_decode($cleaned, true);
if (!is_array($parsed)) {
    http_response_code(502);
    echo json_encode(['error' => 'خروجی هوش مصنوعی قابل تبدیل به ساختار مقاله نبود. لطفاً دوباره تلاش کنید.'], JSON_UNESCAPED_UNICODE);
    exit;
}

echo json_encode([
    'article' => [
        'title' => (string)($parsed['title'] ?? $topic),
        'slug' => sanitizeSlug((string)($parsed['slug'] ?? ''), 'hirad-article'),
        'category' => (string)($parsed['category'] ?? 'راهنمای خرید'),
        'meta_description' => (string)($parsed['metaDescription'] ?? ''),
        'keywords' => (string)($parsed['keywords'] ?? ''),
        'excerpt' => (string)($parsed['excerpt'] ?? ''),
        'content' => (string)($parsed['content'] ?? $rawContent),
        'reading_minutes' => max(1, min(30, (int)($parsed['readingMinutes'] ?? 4))),
    ],
], JSON_UNESCAPED_UNICODE);
