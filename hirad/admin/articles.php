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
        if ($action === 'save_article') {
            $id = (int)($_POST['article_id'] ?? 0);
            $title = trim((string)($_POST['title'] ?? ''));
            $slugRaw = trim((string)($_POST['slug'] ?? ''));
            $category = trim((string)($_POST['category'] ?? 'راهنمای خرید')) ?: 'راهنمای خرید';
            $metaDesc = trim((string)($_POST['meta_description'] ?? ''));
            $keywords = trim((string)($_POST['keywords'] ?? ''));
            $excerpt = trim((string)($_POST['excerpt'] ?? ''));
            $content = trim((string)($_POST['content'] ?? ''));
            $readingMinutes = max(1, min(60, (int)($_POST['reading_minutes'] ?? 4)));
            $isPublished = isset($_POST['is_published']) ? 1 : 0;
            $coverImage = trim((string)($_POST['existing_cover'] ?? ''));

            if (!empty($_FILES['cover_image']['tmp_name']) && is_uploaded_file($_FILES['cover_image']['tmp_name'])) {
                if (($_FILES['cover_image']['size'] ?? 0) <= 5 * 1024 * 1024) {
                    $finfo = new finfo(FILEINFO_MIME_TYPE);
                    $allowedMimes = ['image/jpeg' => 'jpg', 'image/png' => 'png', 'image/webp' => 'webp'];
                    $mime = $finfo->file($_FILES['cover_image']['tmp_name']);
                    if (isset($allowedMimes[$mime]) && @getimagesize($_FILES['cover_image']['tmp_name']) !== false) {
                        $uploadDir = realpath(__DIR__ . '/../uploads') ?: (__DIR__ . '/../uploads');
                        $safeName = 'blog_' . time() . '_' . bin2hex(random_bytes(5)) . '.' . $allowedMimes[$mime];
                        if (move_uploaded_file($_FILES['cover_image']['tmp_name'], $uploadDir . DIRECTORY_SEPARATOR . $safeName)) {
                            $coverImage = 'uploads/' . $safeName;
                        }
                    }
                }
            }

            if (mb_strlen($title) < 3 || mb_strlen($content) < 10) {
                $error = 'عنوان و متن مقاله الزامی است.';
            } else {
                $slug = sanitizeSlug($slugRaw !== '' ? $slugRaw : $title, 'article-' . time());
                if ($id > 0) {
                    $check = $pdo->prepare('SELECT id FROM articles WHERE slug = ? AND id != ? LIMIT 1');
                    $check->execute([$slug, $id]);
                    if ($check->fetch()) {
                        $slug .= '-' . $id;
                    }
                    $stmt = $pdo->prepare('UPDATE articles SET title=?, slug=?, category=?, meta_description=?, keywords=?, excerpt=?, content=?, cover_image=?, reading_minutes=?, is_published=? WHERE id=?');
                    $stmt->execute([$title, $slug, $category, $metaDesc, $keywords, $excerpt, $content, $coverImage, $readingMinutes, $isPublished, $id]);
                    $message = 'مقاله با موفقیت ویرایش شد.';
                } else {
                    $check = $pdo->prepare('SELECT id FROM articles WHERE slug = ? LIMIT 1');
                    $check->execute([$slug]);
                    if ($check->fetch()) {
                        $slug .= '-' . rand(100, 999);
                    }
                    $stmt = $pdo->prepare('INSERT INTO articles (title, slug, category, meta_description, keywords, excerpt, content, cover_image, reading_minutes, is_published) VALUES (?,?,?,?,?,?,?,?,?,?)');
                    $stmt->execute([$title, $slug, $category, $metaDesc, $keywords, $excerpt, $content, $coverImage, $readingMinutes, $isPublished]);
                    $message = 'مقاله جدید با موفقیت ثبت شد.';
                }
            }
        } elseif ($action === 'delete_article') {
            $id = (int)($_POST['article_id'] ?? 0);
            $stmt = $pdo->prepare('DELETE FROM articles WHERE id = ?');
            $stmt->execute([$id]);
            $message = 'مقاله حذف شد.';
        }
    }
}

$articles = [];
$tableMissing = false;
try {
    $articles = $pdo->query('SELECT * FROM articles ORDER BY created_at DESC, id DESC')->fetchAll();
} catch (Throwable $err) {
    $tableMissing = true;
}

$editArticle = null;
if (!$tableMissing && !empty($_GET['edit'])) {
    $st = $pdo->prepare('SELECT * FROM articles WHERE id = ? LIMIT 1');
    $st->execute([(int)$_GET['edit']]);
    $editArticle = $st->fetch();
}

$hasAiKey = trim(getSetting('ai_api_key', '')) !== '';
$csrf = csrfToken();
?>
<!doctype html>
<html lang="fa" dir="rtl">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>مدیریت مقالات و سئو | گالری هیراد</title>
  <link href="https://fonts.googleapis.com/css2?family=Vazirmatn:wght@400;600;700&display=swap" rel="stylesheet">
  <link rel="stylesheet" href="../assets/css/style.css?v=7">
</head>
<body class="admin-body">
  <header class="admin-header">
    <div class="container admin-nav-wrap">
      <strong>پنل مدیریت گالری هیراد</strong>
      <nav class="admin-nav">
        <a href="dashboard.php">داشبورد</a>
        <a href="products.php">محصولات</a>
        <a href="articles.php" class="active">مقالات</a>
        <a href="orders.php">سفارش‌ها</a>
        <a href="customers.php">مشتریان</a>
        <a href="settings.php">تنظیمات</a>
        <a href="logout.php">خروج</a>
      </nav>
    </div>
  </header>

  <main class="container section-block">
    <?php if ($tableMissing): ?>
      <div class="alert-box error">جدول مقالات هنوز در دیتابیس ایجاد نشده است. لطفاً فایل <code>update_seo_blog.sql</code> را در phpMyAdmin اجرا (Import) کنید.</div>
    <?php endif; ?>
    <?php if ($message): ?><div class="alert-box success"><?= e($message) ?></div><?php endif; ?>
    <?php if ($error): ?><div class="alert-box error"><?= e($error) ?></div><?php endif; ?>

    <div class="form-panel">
      <h1><?= $editArticle ? 'ویرایش مقاله' : 'افزودن مقاله جدید' ?></h1>

      <div class="ai-box">
        <div class="ai-box-head">
          <strong>تولید پیش‌نویس مقاله با هوش مصنوعی</strong>
          <?php if (!$hasAiKey): ?>
            <a href="settings.php" class="text-link">تنظیم API Key و Base URL در تنظیمات ←</a>
          <?php endif; ?>
        </div>
        <div class="ai-grid">
          <input type="text" id="aiTopic" class="input-field" placeholder="موضوع مقاله: مثلاً راهنمای انتخاب کارت عروسی مخملی و طلقی">
          <select id="aiTone" class="input-field">
            <option value="guide">راهنمای خرید</option>
            <option value="friendly">صمیمی</option>
            <option value="formal">رسمی و تخصصی</option>
          </select>
          <select id="aiLength" class="input-field">
            <option value="short">کوتاه</option>
            <option value="medium" selected>متوسط</option>
            <option value="long">جامع</option>
          </select>
          <button type="button" id="aiGenerateBtn" class="btn-outline" <?= !$hasAiKey ? 'disabled' : '' ?>>تولید متن</button>
        </div>
        <p id="aiStatus" class="muted-text" style="margin-top:8px;"></p>
      </div>

      <form method="post" enctype="multipart/form-data" style="margin-top:16px;">
        <input type="hidden" name="csrf_token" value="<?= e($csrf) ?>">
        <input type="hidden" name="action" value="save_article">
        <input type="hidden" name="article_id" value="<?= (int)($editArticle['id'] ?? 0) ?>">
        <input type="hidden" name="existing_cover" value="<?= e((string)($editArticle['cover_image'] ?? '')) ?>">
        <div class="form-grid-2">
          <div><label>عنوان مقاله (H1)</label><input type="text" id="artTitle" name="title" class="input-field" required value="<?= e((string)($editArticle['title'] ?? '')) ?>"></div>
          <div><label>نامک سئو (Slug)</label><input type="text" id="artSlug" name="slug" class="input-field" dir="ltr" value="<?= e((string)($editArticle['slug'] ?? '')) ?>" placeholder="velvet-wedding-card-guide"></div>
          <div><label>دسته‌بندی</label><input type="text" id="artCategory" name="category" class="input-field" value="<?= e((string)($editArticle['category'] ?? 'راهنمای خرید')) ?>"></div>
          <div><label>مدت مطالعه (دقیقه)</label><input type="number" id="artMinutes" name="reading_minutes" class="input-field" min="1" max="60" value="<?= e((string)($editArticle['reading_minutes'] ?? 4)) ?>"></div>
          <div><label>توضیحات متا سئو (۱۲۰ تا ۱۶۰ کاراکتر)</label><input type="text" id="artMeta" name="meta_description" class="input-field" value="<?= e((string)($editArticle['meta_description'] ?? '')) ?>"></div>
          <div><label>کلیدواژه‌ها (با ویرگول)</label><input type="text" id="artKeywords" name="keywords" class="input-field" value="<?= e((string)($editArticle['keywords'] ?? '')) ?>"></div>
        </div>
        <div><label>تصویر کاور (JPG / PNG / WEBP)</label><input type="file" name="cover_image" accept="image/jpeg,image/png,image/webp" class="input-field"></div>
        <div><label>خلاصه کوتاه</label><textarea id="artExcerpt" name="excerpt" rows="2" class="input-field"><?= e((string)($editArticle['excerpt'] ?? '')) ?></textarea></div>
        <div><label>متن مقاله (از <code>## </code> برای تیتر، <code>### </code> برای زیرتیتر و <code>- </code> برای بولت استفاده کنید)</label><textarea id="artContent" name="content" rows="10" class="input-field" required><?= e((string)($editArticle['content'] ?? '')) ?></textarea></div>
        <div class="checkbox-row">
          <label><input type="checkbox" name="is_published" <?= !isset($editArticle) || !empty($editArticle['is_published']) ? 'checked' : '' ?>> منتشر شود (نمایش در سایت و sitemap.xml)</label>
        </div>
        <button type="submit" class="btn-gold">ذخیره مقاله</button>
      </form>
    </div>

    <div class="form-panel">
      <h2>فهرست مقالات</h2>
      <table class="data-table">
        <thead><tr><th>عنوان</th><th>دسته‌بندی</th><th>مطالعه</th><th>وضعیت</th><th>عملیات</th></tr></thead>
        <tbody>
          <?php foreach ($articles as $a): ?>
            <tr>
              <td><?= e((string)$a['title']) ?></td>
              <td><?= e((string)$a['category']) ?></td>
              <td><?= e(toPersianDigits($a['reading_minutes'])) ?> دقیقه</td>
              <td><?= !empty($a['is_published']) ? 'منتشر شده' : 'پیش‌نویس' ?></td>
              <td>
                <a href="../article.php?slug=<?= e(rawurlencode((string)$a['slug'])) ?>" target="_blank" class="text-link">مشاهده</a> ·
                <a href="articles.php?edit=<?= (int)$a['id'] ?>" class="text-link">ویرایش</a>
                <form method="post" style="display:inline;" onsubmit="return confirm('آیا از حذف این مقاله مطمئن هستید؟');">
                  <input type="hidden" name="csrf_token" value="<?= e($csrf) ?>">
                  <input type="hidden" name="action" value="delete_article">
                  <input type="hidden" name="article_id" value="<?= (int)$a['id'] ?>">
                  <button type="submit" class="btn-danger-link">حذف</button>
                </form>
              </td>
            </tr>
          <?php endforeach; ?>
        </tbody>
      </table>
    </div>
  </main>

  <script>
    (function () {
      var btn = document.getElementById('aiGenerateBtn');
      if (!btn) return;
      btn.addEventListener('click', function () {
        var topic = document.getElementById('aiTopic').value.trim();
        var status = document.getElementById('aiStatus');
        if (topic.length < 3) {
          status.textContent = 'لطفاً موضوع مقاله را وارد کنید.';
          return;
        }
        btn.disabled = true;
        status.textContent = 'در حال نگارش پیش‌نویس با هوش مصنوعی...';
        fetch('api-ai-generate.php', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            csrf_token: <?= json_encode($csrf) ?>,
            topic: topic,
            tone: document.getElementById('aiTone').value,
            length: document.getElementById('aiLength').value
          })
        })
          .then(function (r) { return r.json(); })
          .then(function (data) {
            if (data.error) {
              status.textContent = data.error;
              return;
            }
            var a = data.article || {};
            if (a.title) document.getElementById('artTitle').value = a.title;
            if (a.slug) document.getElementById('artSlug').value = a.slug;
            if (a.category) document.getElementById('artCategory').value = a.category;
            if (a.meta_description) document.getElementById('artMeta').value = a.meta_description;
            if (a.keywords) document.getElementById('artKeywords').value = a.keywords;
            if (a.excerpt) document.getElementById('artExcerpt').value = a.excerpt;
            if (a.content) document.getElementById('artContent').value = a.content;
            if (a.reading_minutes) document.getElementById('artMinutes').value = a.reading_minutes;
            status.textContent = 'پیش‌نویس آماده شد؛ لطفاً قبل از انتشار بازبینی کنید.';
          })
          .catch(function () {
            status.textContent = 'خطا در ارتباط با سرور.';
          })
          .finally(function () {
            btn.disabled = false;
          });
      });
    })();
  </script>
</body>
</html>
