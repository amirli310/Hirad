<?php
declare(strict_types=1);
require_once __DIR__ . '/functions.php';
$siteName = getSetting('site_name', 'گالری کارت دعوت عروسی هیراد');
$logoText = getSetting('logo_text', 'هیراد');
$currentPage = basename($_SERVER['PHP_SELF'] ?? 'index.php');
?>
<!doctype html>
<html lang="fa" dir="rtl">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title><?= e($pageTitle ?? $siteName) ?></title>
  <meta name="description" content="<?= e($pageDescription ?? 'انتخابی خاص برای خاص‌ترین روز زندگی شما — گالری کارت دعوت عروسی هیراد') ?>">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Vazirmatn:wght@300;400;500;600;700;800&display=swap" rel="stylesheet">
  <link rel="stylesheet" href="assets/css/style.css">
</head>
<body>
<header class="site-header">
  <div class="container header-inner">
    <a href="index.php" class="brand-mark"><?= e($logoText) ?></a>
    <nav class="main-nav" aria-label="منوی اصلی">
      <a href="index.php" class="<?= $currentPage === 'index.php' ? 'active' : '' ?>">خانه</a>
      <a href="gallery.php" class="<?= $currentPage === 'gallery.php' ? 'active' : '' ?>">گالری کارت‌ها</a>
      <a href="categories.php" class="<?= $currentPage === 'categories.php' ? 'active' : '' ?>">دسته‌بندی‌ها</a>
      <a href="my-orders.php" class="<?= $currentPage === 'my-orders.php' ? 'active' : '' ?>">سفارش‌های من</a>
      <a href="contact.php" class="<?= $currentPage === 'contact.php' ? 'active' : '' ?>">تماس با ما</a>
    </nav>
    <div class="header-actions">
      <a href="tracking.php" class="btn-gold">پیگیری سفارش</a>
      <button type="button" id="mobileMenuBtn" class="mobile-menu-btn" aria-label="باز کردن منو">☰</button>
    </div>
  </div>
  <div id="mobileDrawer" class="mobile-drawer" hidden>
    <a href="index.php">خانه</a>
    <a href="gallery.php">گالری کارت‌ها</a>
    <a href="categories.php">دسته‌بندی‌ها</a>
    <a href="tracking.php">پیگیری سفارش</a>
    <a href="my-orders.php">سفارش‌های من</a>
    <a href="about.php">درباره ما</a>
    <a href="contact.php">تماس با ما</a>
  </div>
</header>
<main>
