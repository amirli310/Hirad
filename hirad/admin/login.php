<?php
declare(strict_types=1);
require_once __DIR__ . '/../includes/auth.php';
startSecureSession();

if (isAdminLoggedIn()) {
    header('Location: dashboard.php');
    exit;
}

$isSetup = !hasAnyAdminUser();
$error = '';

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    if (!verifyCsrfToken($_POST['csrf_token'] ?? '')) {
        $error = 'توکن امنیتی نامعتبر است.';
    } else {
        $pdo = getPDO();
        $username = trim((string)($_POST['username'] ?? 'admin'));
        $password = (string)($_POST['password'] ?? '');

        if ($isSetup) {
            $confirm = (string)($_POST['password_confirm'] ?? '');
            if (mb_strlen($username) < 3 || mb_strlen($password) < 6) {
                $error = 'نام کاربری حداقل ۳ حرف و رمز عبور حداقل ۶ کاراکتر باشد.';
            } elseif ($password !== $confirm) {
                $error = 'رمز عبور و تکرار آن یکسان نیستند.';
            } else {
                $hash = password_hash($password, PASSWORD_DEFAULT);
                $stmt = $pdo->prepare('INSERT INTO admin_users (username, password_hash, display_name) VALUES (?, ?, ?)');
                $stmt->execute([$username, $hash, 'مدیر گالری هیراد']);
                session_regenerate_id(true);
                $_SESSION['hirad_admin_id'] = (int)$pdo->lastInsertId();
                $_SESSION['hirad_admin_name'] = 'مدیر گالری هیراد';
                header('Location: dashboard.php');
                exit;
            }
        } else {
            $stmt = $pdo->prepare('SELECT * FROM admin_users WHERE username = ? LIMIT 1');
            $stmt->execute([$username]);
            $user = $stmt->fetch();
            if ($user && password_verify($password, $user['password_hash'])) {
                session_regenerate_id(true);
                $_SESSION['hirad_admin_id'] = (int)$user['id'];
                $_SESSION['hirad_admin_name'] = $user['display_name'];
                header('Location: dashboard.php');
                exit;
            }
            $error = 'نام کاربری یا رمز عبور اشتباه است.';
        }
    }
}
?>
<!doctype html>
<html lang="fa" dir="rtl">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title><?= $isSetup ? 'ایجاد حساب مدیر' : 'ورود مدیر' ?> | گالری هیراد</title>
  <link href="https://fonts.googleapis.com/css2?family=Vazirmatn:wght@400;600;700&display=swap" rel="stylesheet">
  <link rel="stylesheet" href="../assets/css/style.css">
</head>
<body class="admin-body">
  <div class="auth-box">
    <h1><?= $isSetup ? 'راه‌اندازی اولیه حساب مدیر' : 'ورود به پنل مدیریت هیراد' ?></h1>
    <?php if ($error): ?><div class="alert-box error"><?= e($error) ?></div><?php endif; ?>
    <form method="post">
      <input type="hidden" name="csrf_token" value="<?= e(csrfToken()) ?>">
      <div><label>نام کاربری</label><input type="text" name="username" class="input-field" value="admin" required></div>
      <div><label>رمز عبور</label><input type="password" name="password" class="input-field" required></div>
      <?php if ($isSetup): ?>
        <div><label>تکرار رمز عبور</label><input type="password" name="password_confirm" class="input-field" required></div>
      <?php endif; ?>
      <button type="submit" class="btn-gold full-width"><?= $isSetup ? 'ثبت مدیر و ورود' : 'ورود به پنل' ?></button>
    </form>
  </div>
</body>
</html>
