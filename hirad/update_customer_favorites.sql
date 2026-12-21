-- به‌روزرسانی غیرتخریبی برای افزودن جدول علاقه‌مندی‌ها (پسندیده‌های مشتریان)
-- این فایل را در phpMyAdmin هاست DirectAdmin روی دیتابیس فعلی Import کنید.

CREATE TABLE IF NOT EXISTS `customer_favorites` (
  `customer_id` INT UNSIGNED NOT NULL,
  `product_id` INT UNSIGNED NOT NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`customer_id`, `product_id`),
  KEY `idx_fav_product` (`product_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
