-- دیتابیس گالری کارت دعوت عروسی هیراد
-- سازگار با MySQL 8.0 / MariaDB 10.4+ (DirectAdmin Shared Hosting)

SET NAMES utf8mb4;
SET FOREIGN_KEY_CHECKS = 0;

CREATE TABLE IF NOT EXISTS `categories` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `type` ENUM('shape','material') NOT NULL,
  `slug` VARCHAR(120) NOT NULL,
  `name` VARCHAR(120) NOT NULL,
  `description` TEXT NULL,
  `sort_order` INT NOT NULL DEFAULT 0,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uniq_type_name` (`type`, `name`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `products` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `name` VARCHAR(200) NOT NULL,
  `code` VARCHAR(60) NOT NULL,
  `price` BIGINT UNSIGNED NOT NULL,
  `shape_category_id` INT UNSIGNED NULL,
  `material_category_id` INT UNSIGNED NULL,
  `shape_name` VARCHAR(120) NOT NULL,
  `material_name` VARCHAR(120) NOT NULL,
  `short_description` TEXT NULL,
  `full_description` LONGTEXT NULL,
  `features_json` JSON NULL,
  `min_order` INT UNSIGNED NOT NULL DEFAULT 50,
  `stock_status` ENUM('in_stock','made_to_order','out_of_stock') NOT NULL DEFAULT 'in_stock',
  `stock_count` INT UNSIGNED NOT NULL DEFAULT 100,
  `is_active` TINYINT(1) NOT NULL DEFAULT 1,
  `is_featured` TINYINT(1) NOT NULL DEFAULT 0,
  `is_new` TINYINT(1) NOT NULL DEFAULT 1,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uniq_product_code` (`code`),
  KEY `idx_active_price` (`is_active`, `price`),
  CONSTRAINT `fk_prod_shape` FOREIGN KEY (`shape_category_id`) REFERENCES `categories`(`id`) ON DELETE SET NULL,
  CONSTRAINT `fk_prod_material` FOREIGN KEY (`material_category_id`) REFERENCES `categories`(`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `product_images` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `product_id` INT UNSIGNED NOT NULL,
  `image_path` VARCHAR(255) NOT NULL,
  `is_primary` TINYINT(1) NOT NULL DEFAULT 0,
  `sort_order` INT NOT NULL DEFAULT 0,
  PRIMARY KEY (`id`),
  KEY `idx_prod_img` (`product_id`),
  CONSTRAINT `fk_img_product` FOREIGN KEY (`product_id`) REFERENCES `products`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `customers` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `phone` VARCHAR(20) NOT NULL,
  `primary_name` VARCHAR(200) NOT NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uniq_customer_phone` (`phone`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `orders` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `tracking_code` VARCHAR(30) NOT NULL,
  `customer_id` INT UNSIGNED NOT NULL,
  `customer_phone` VARCHAR(20) NOT NULL,
  `groom_name` VARCHAR(150) NOT NULL,
  `bride_name` VARCHAR(150) NOT NULL,
  `venue` VARCHAR(255) NOT NULL,
  `event_date` VARCHAR(40) NOT NULL,
  `event_time` VARCHAR(20) NOT NULL,
  `notes` TEXT NULL,
  `no_children` TINYINT(1) NOT NULL DEFAULT 0,
  `rsvp_notice` TINYINT(1) NOT NULL DEFAULT 0,
  `rsvp_phone` VARCHAR(20) NULL,
  `total_estimated_amount` BIGINT UNSIGNED NOT NULL,
  `status` ENUM('pending','confirmed','preparing','ready','delivered','cancelled') NOT NULL DEFAULT 'pending',
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uniq_tracking_code` (`tracking_code`),
  KEY `idx_order_phone` (`customer_phone`),
  KEY `idx_order_status` (`status`),
  CONSTRAINT `fk_order_customer` FOREIGN KEY (`customer_id`) REFERENCES `customers`(`id`) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `order_items` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `order_id` INT UNSIGNED NOT NULL,
  `product_id` INT UNSIGNED NULL,
  `product_name` VARCHAR(200) NOT NULL,
  `product_code` VARCHAR(60) NOT NULL,
  `unit_price` BIGINT UNSIGNED NOT NULL,
  `quantity` INT UNSIGNED NOT NULL,
  `line_total` BIGINT UNSIGNED NOT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_item_order` (`order_id`),
  CONSTRAINT `fk_item_order` FOREIGN KEY (`order_id`) REFERENCES `orders`(`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_item_product` FOREIGN KEY (`product_id`) REFERENCES `products`(`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `admin_users` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `username` VARCHAR(80) NOT NULL,
  `password_hash` VARCHAR(255) NOT NULL,
  `display_name` VARCHAR(120) NOT NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uniq_admin_username` (`username`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `settings` (
  `setting_key` VARCHAR(100) NOT NULL,
  `setting_value` LONGTEXT NULL,
  PRIMARY KEY (`setting_key`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `notification_logs` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `order_id` INT UNSIGNED NULL,
  `tracking_code` VARCHAR(30) NULL,
  `channel` ENUM('email','sms') NOT NULL,
  `recipient` VARCHAR(180) NOT NULL,
  `status` ENUM('sent','failed','skipped') NOT NULL,
  `message` TEXT NOT NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_log_order` (`order_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `contact_messages` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `name` VARCHAR(150) NOT NULL,
  `phone` VARCHAR(20) NOT NULL,
  `subject` VARCHAR(200) NULL,
  `message` TEXT NOT NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- داده‌های اولیه دسته‌بندی‌ها
INSERT INTO `categories` (`id`, `type`, `slug`, `name`, `description`, `sort_order`) VALUES
(1, 'shape', 'square', 'مربعی', 'کارت‌های متقارن و کلاسیک با ابعاد مربعی و قاب‌بندی متوازن', 1),
(2, 'shape', 'horizontal', 'افقی', 'طراحی کشیده و چشم‌نواز مناسب متن‌های دو زبانه و تایپوگرافی مدرن', 2),
(3, 'shape', 'vertical', 'عمودی', 'فرم اصیل و تشریفاتی مناسب قاب‌های اسلیمی و مهر موم طلایی', 3),
(4, 'material', 'velvet', 'مخملی', 'روکش مخمل لطیف با بافت لوکس، حاشیه طلاکوب و حس لمس بی‌نظیر', 1),
(5, 'material', 'single-paper', 'کاغذی تک‌لایه', 'مقوای کتان یا صدفی ضخیم دست‌ساز با چاپ برجسته و لبه طبیعی', 2),
(6, 'material', 'multi-paper', 'کاغذی چندلایه', 'ساختار چندلایه همراه با کاغذ پوستی، پاکت جیبی و روبان ابریشمی', 3);

-- داده‌های اولیه محصولات
INSERT INTO `products` (`id`, `name`, `code`, `price`, `shape_category_id`, `material_category_id`, `shape_name`, `material_name`, `short_description`, `full_description`, `features_json`, `min_order`, `stock_status`, `stock_count`, `is_active`, `is_featured`, `is_new`) VALUES
(1, 'مجموعه مخملی آوا و مهر', 'HRD-101', 85000, 3, 4, 'عمودی', 'مخملی', 'کارت دعوت عمودی با روکش مخمل بژ، قاب هندسی طلاکوب و مهر موم مرواریدی', 'مدل آوا و مهر از محبوب‌ترین طراحی‌های اختصاصی گالری هیراد است که با ترکیب مخمل لطیف اروپایی و کاغذ کتان کرم روشن تولید می‌شود.', '["مقوای داخلی کتان ۳۵۰ گرم کرم روشن","روکش مخمل لطیف با رنگ‌بندی شامپاینی و بژ","طلاکوب برجسته حرارتی با فویل مات ایتالیایی","همراه با پاکت هم‌رنگ و مهر موم دست‌ساز"]', 50, 'in_stock', 450, 1, 1, 1),
(2, 'کارت کتان دست‌ساز زرین‌نقش', 'HRD-102', 68000, 1, 5, 'مربعی', 'کاغذی تک‌لایه', 'کاغذ کتان دست‌ساز لبه دکلد با نقوش طلایی ظریف و پاکت مهرموم‌دار', 'طراحی مربعی زرین‌نقش بر پایه کاغذ کتان ۱۰۰٪ پنبه با لبه‌های طبیعی دست‌ساز خلق شده است.', '["کاغذ کتان پنبه ۴۰۰ گرم با لبه دکلد طبیعی","چاپ گود و برجسته لترپرس بدون رنگ","حاشیه طلاکوب ظریف با جزئیات اسلیمی","پاکت مربع دست‌ساز با مهر موم برنجی"]', 50, 'in_stock', 600, 1, 1, 1),
(3, 'مدل چندلایه مهتاب و ابریشم', 'HRD-103', 92000, 2, 6, 'افقی', 'کاغذی چندلایه', 'ترکیب کاغذ شنی چندلایه، کاغذ پوستی شفاف و روبان ابریشمی طلایی مات', 'مدل مهتاب و ابریشم با ساختار سه لایه و فرم افقی مدرن طراحی شده است.', '["ساختار سه‌لایه با ضخامت مجموع ۷۰۰ گرم","جلد کاغذ پوستی مات با شفافیت لطیف","روبان ابریشمی طلایی مات دست‌دوز"]', 40, 'in_stock', 320, 1, 1, 0),
(4, 'کارت سلطنتی عاج و برگ طلا', 'HRD-104', 78000, 3, 5, 'عمودی', 'کاغذی تک‌لایه', 'کارت عمودی صدفی شیری با حاشیه برگ‌های طلاکوب و پاکت مهر برنجی', 'کارت عاج و برگ طلا با الهام از باغ‌های ایرانی، دارای کادر ظریف برگ و شاخه‌های طلاکوب است.', '["مقوای صدفی ممتاز ۳۲۰ گرم وارداتی","حاشیه کامل برگ و گل طلاکوب مات","مهر موم برنجی با طرح مونوگرام اختصاصی"]', 50, 'in_stock', 500, 1, 0, 1),
(5, 'ست پاکت‌دار تشریفاتی ارغوان', 'HRD-105', 115000, 3, 6, 'عمودی', 'کاغذی چندلایه', 'فولدر جیبی چندکارت با نشان مونوگرام طلاکوب، کارت اصلی و کارت یادبود', 'مجموعه تشریفاتی ارغوان یک بسته کامل چندکارت درون پاکت جیبی بژ گرم است.', '["شامل ۳ کارت مکمل درون فولدر جیبی بژ","کمربند اختصاصی با نشان مونوگرام عروس و داماد","امکان سفارشی‌سازی رنگ روبان و فویل"]', 30, 'made_to_order', 150, 1, 1, 0),
(6, 'مجموعه کلاسیک یاسمین', 'HRD-106', 98000, 2, 4, 'افقی', 'مخملی', 'کارت افقی کرم با نوار مخملی شامپاینی، مهر موم گیاهی و پاکت طلایی', 'مجموعه کلاسیک یاسمین با ترکیب نوار مخملی شامپاینی، کاغذ کتان دست‌ساز و پاکت طلایی طراحی شده است.', '["نوار مخمل پهن شامپاینی با مهر موم مرکزی","پاکت با آستر داخلی متالیک طلایی مات","کاغذ کتان ضخیم با چاپ برجسته طلایی"]', 50, 'in_stock', 280, 1, 0, 1);

INSERT INTO `product_images` (`product_id`, `image_path`, `is_primary`, `sort_order`) VALUES
(1, 'assets/images/card_velvet_gold_arch_1796808585589.jpg', 1, 1),
(1, 'assets/images/hero_hirad_wedding_suite_1796808585828.jpg', 0, 2),
(2, 'assets/images/card_square_cotton_foil_1796808585828.jpg', 1, 1),
(3, 'assets/images/card_horizontal_layered_vellum_1796808586229.jpg', 1, 1),
(4, 'assets/images/card_vertical_royal_ivory_1796808587501.jpg', 1, 1),
(5, 'assets/images/card_pocket_keepsake_beige_1796808587114.jpg', 1, 1),
(6, 'assets/images/hero_hirad_wedding_suite_1796808585828.jpg', 1, 1);

-- تنظیمات پیش‌فرض سایت
INSERT INTO `settings` (`setting_key`, `setting_value`) VALUES
('site_name', 'گالری کارت دعوت عروسی هیراد'),
('logo_text', 'هیراد'),
('logo_url', ''),
('gallery_phone', '۰۲۱-۲۲۴۵۸۹۱۰'),
('gallery_address', 'تهران، خیابان فرشته، مجتمع تجاری سام سنتر، طبقه دوم، واحد ۲۰۴'),
('working_hours', 'همه‌روزه از ساعت ۱۰:۰۰ تا ۲۰:۳۰'),
('hero_title', 'زیبایی آغاز یک زندگی مشترک'),
('hero_subtitle', 'انتخابی خاص برای خاص‌ترین روز زندگی شما'),
('hero_cta_text', 'مشاهده گالری کارت‌ها'),
('about_short', 'گالری کارت دعوت عروسی هیراد با الهام از هنر اصیل ایرانی، مجموعه‌ای کم‌نظیر از کارت‌های مخملی، کتان دست‌ساز و چندلایه را طراحی و تولید می‌کند.'),
('grid_columns_desktop', '3'),
('grid_columns_mobile', '2'),
('instagram_url', 'https://instagram.com/hirad.cards'),
('telegram_url', 'https://t.me/hirad_cards'),
('admin_notify_phone', ''),
('admin_notify_email', ''),
('smtp_host', 'smtp.gmail.com'),
('smtp_port', '587'),
('smtp_user', ''),
('smtp_pass', ''),
('sms_provider', 'kavenegar'),
('sms_api_key', ''),
('sms_sender_number', '');

CREATE TABLE IF NOT EXISTS `articles` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `title` VARCHAR(200) NOT NULL,
  `slug` VARCHAR(160) NOT NULL,
  `category` VARCHAR(100) NOT NULL DEFAULT 'راهنمای خرید',
  `meta_description` VARCHAR(260) NULL,
  `keywords` VARCHAR(260) NULL,
  `excerpt` TEXT NULL,
  `content` LONGTEXT NOT NULL,
  `cover_image` VARCHAR(255) NULL,
  `reading_minutes` INT UNSIGNED NOT NULL DEFAULT 4,
  `is_published` TINYINT(1) NOT NULL DEFAULT 1,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uniq_article_slug` (`slug`),
  KEY `idx_article_published` (`is_published`, `created_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT IGNORE INTO `settings` (`setting_key`, `setting_value`) VALUES
('rubika_url', ''),
('eitaa_url', ''),
('ai_base_url', 'https://api.openai.com/v1'),
('ai_model', 'gpt-4o-mini'),
('ai_api_key', '');

CREATE TABLE IF NOT EXISTS `customer_favorites` (
  `customer_id` INT UNSIGNED NOT NULL,
  `product_id` INT UNSIGNED NOT NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`customer_id`, `product_id`),
  KEY `idx_fav_product` (`product_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

SET FOREIGN_KEY_CHECKS = 1;
