-- Laravel schema baseline for the production MySQL connection.
SET FOREIGN_KEY_CHECKS=0;
DROP TABLE IF EXISTS `activity_log`;
CREATE TABLE `activity_log` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT /* شرح: شناسه یکتای رکورد. */,
  `log_name` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL /* شرح: نام گزارش. مقدار NULL مجاز است. */,
  `description` text COLLATE utf8mb4_unicode_ci NOT NULL /* شرح: شرح رکورد. */,
  `subject_type` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL /* شرح: نوع موضوع پیام یا درخواست. مقدار NULL مجاز است. */,
  `subject_id` bigint unsigned DEFAULT NULL /* شرح: شناسهٔ موضوع پیام یا درخواست. مقدار NULL مجاز است. */,
  `causer_type` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL /* شرح: نوع مدلِ عامل انجام‌دهندهٔ عملیات. مقدار NULL مجاز است. */,
  `causer_id` bigint unsigned DEFAULT NULL /* شرح: شناسهٔ عامل انجام‌دهندهٔ عملیات. مقدار NULL مجاز است. */,
  `properties` json DEFAULT NULL /* شرح: ویژگی‌های تکمیلی رکورد. مقدار NULL مجاز است. */,
  `ip_address` varchar(45) COLLATE utf8mb4_unicode_ci DEFAULT NULL /* شرح: نشانی IP درخواست‌دهنده. مقدار NULL مجاز است. */,
  `event` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL /* شرح: نوع رویداد ثبت‌شده. مقدار NULL مجاز است. */,
  `batch_uuid` char(36) COLLATE utf8mb4_unicode_ci DEFAULT NULL /* شرح: شناسه یکتای گروه اجرای کار. مقدار NULL مجاز است. */,
  `created_at` timestamp NULL DEFAULT NULL /* شرح: زمان ایجاد رکورد. مقدار NULL مجاز است. */,
  `updated_at` timestamp NULL DEFAULT NULL /* شرح: زمان آخرین ویرایش رکورد. مقدار NULL مجاز است. */,
  PRIMARY KEY (`id`) /* شرح: کلید اصلی جدول «activity_log» برای شناسایی یکتای رکورد. */,
  KEY `subject` (`subject_type`,`subject_id`) /* شرح: ایندکس روی «subject_type», «subject_id» برای جست‌وجو و فیلتر سریع. */,
  KEY `causer` (`causer_type`,`causer_id`) /* شرح: ایندکس روی «causer_type», «causer_id» برای جست‌وجو و فیلتر سریع. */,
  KEY `activity_log_created_at_index` (`created_at`) /* شرح: ایندکس روی «created_at» برای جست‌وجو و فیلتر سریع. */,
  KEY `activity_log_log_name_index` (`log_name`) /* شرح: ایندکس روی «log_name» برای جست‌وجو و فیلتر سریع. */
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
DROP TABLE IF EXISTS `article_comments`;
CREATE TABLE `article_comments` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT /* شرح: شناسه یکتای رکورد. */,
  `article_id` bigint unsigned NOT NULL /* شرح: شناسهٔ مقاله. */,
  `parent_id` bigint unsigned DEFAULT NULL /* شرح: شناسه رکورد والد. مقدار NULL مجاز است. */,
  `reviewed_by` bigint unsigned DEFAULT NULL /* شرح: شناسهٔ کاربری که رکورد را بازبینی کرده است. مقدار NULL مجاز است. */,
  `author_name` varchar(120) COLLATE utf8mb4_unicode_ci NOT NULL /* شرح: نام نویسنده. */,
  `body` text COLLATE utf8mb4_unicode_ci NOT NULL /* شرح: متن اصلی محتوا. */,
  `status` varchar(20) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'pending' /* شرح: وضعیت فعلی رکورد. */,
  `reviewed_at` timestamp NULL DEFAULT NULL /* شرح: زمان بازبینی رکورد. مقدار NULL مجاز است. */,
  `created_at` timestamp NULL DEFAULT NULL /* شرح: زمان ایجاد رکورد. مقدار NULL مجاز است. */,
  `updated_at` timestamp NULL DEFAULT NULL /* شرح: زمان آخرین ویرایش رکورد. مقدار NULL مجاز است. */,
  `deleted_at` timestamp NULL DEFAULT NULL /* شرح: زمان حذف نرم؛ NULL یعنی حذف نشده است. مقدار NULL مجاز است. */,
  PRIMARY KEY (`id`) /* شرح: کلید اصلی جدول «article_comments» برای شناسایی یکتای رکورد. */,
  KEY `article_comments_parent_id_foreign` (`parent_id`) /* شرح: ایندکس روی «parent_id» برای جست‌وجو و فیلتر سریع. */,
  KEY `article_comments_reviewed_by_foreign` (`reviewed_by`) /* شرح: ایندکس روی «reviewed_by» برای جست‌وجو و فیلتر سریع. */,
  KEY `article_comments_article_id_status_created_at_index` (`article_id`,`status`,`created_at`) /* شرح: ایندکس روی «article_id», «status», «created_at» برای جست‌وجو و فیلتر سریع. */,
  KEY `article_comments_status_created_at_index` (`status`,`created_at`) /* شرح: ایندکس روی «status», «created_at» برای جست‌وجو و فیلتر سریع. */,
  CONSTRAINT `article_comments_article_id_foreign` FOREIGN KEY (`article_id`) REFERENCES `articles` (`id`) ON DELETE CASCADE /* شرح: رابطهٔ «article_id» با جدول «articles»؛ با حذف مقصد، رکورد وابسته نیز حذف می‌شود. */,
  CONSTRAINT `article_comments_parent_id_foreign` FOREIGN KEY (`parent_id`) REFERENCES `article_comments` (`id`) ON DELETE CASCADE /* شرح: رابطهٔ «parent_id» با جدول «article_comments»؛ با حذف مقصد، رکورد وابسته نیز حذف می‌شود. */,
  CONSTRAINT `article_comments_reviewed_by_foreign` FOREIGN KEY (`reviewed_by`) REFERENCES `users` (`id`) ON DELETE SET NULL /* شرح: رابطهٔ «reviewed_by» با جدول «users»؛ با حذف مقصد، شناسهٔ رابطه خالی (NULL) می‌شود. */
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
DROP TABLE IF EXISTS `articles`;
CREATE TABLE `articles` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT /* شرح: شناسه یکتای مقاله. */,
  `slug` varchar(160) COLLATE utf8mb4_unicode_ci NOT NULL /* شرح: نامک کوتاه صفحه در نشانی وب. */,
  `article_category_id` bigint unsigned DEFAULT NULL /* شرح: شناسه دسته‌بندی مقاله. مقدار NULL مجاز است. */,
  `title_fa` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL /* شرح: عنوان به فارسی. */,
  `title_en` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL /* شرح: عنوان به انگلیسی. */,
  `excerpt_fa` text COLLATE utf8mb4_unicode_ci NOT NULL /* شرح: چکیده به فارسی. */,
  `excerpt_en` text COLLATE utf8mb4_unicode_ci /* شرح: خلاصهٔ محتوا به انگلیسی. مقدار NULL مجاز است. */,
  `content_fa` longtext COLLATE utf8mb4_unicode_ci NOT NULL /* شرح: محتوا به فارسی. */,
  `content_en` longtext COLLATE utf8mb4_unicode_ci /* شرح: محتوا به انگلیسی. مقدار NULL مجاز است. */,
  `category_fa` varchar(80) COLLATE utf8mb4_unicode_ci NOT NULL /* شرح: دسته‌بندی به فارسی. */,
  `category_en` varchar(80) COLLATE utf8mb4_unicode_ci NOT NULL /* شرح: دسته‌بندی به انگلیسی. */,
  `cover_image` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL /* شرح: نشانی تصویر جلد. */,
  `image_fit` varchar(16) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'cover' /* شرح: روش جای‌گیری تصویر در قاب. */,
  `author_fa` varchar(120) COLLATE utf8mb4_unicode_ci NOT NULL /* شرح: نویسنده به فارسی. */,
  `author_en` varchar(120) COLLATE utf8mb4_unicode_ci DEFAULT NULL /* شرح: نام نویسنده به انگلیسی. مقدار NULL مجاز است. */,
  `published_at` varchar(30) COLLATE utf8mb4_unicode_ci DEFAULT NULL /* شرح: زمان انتشار محتوا. مقدار NULL مجاز است. */,
  `read_minutes` smallint unsigned NOT NULL DEFAULT '5' /* شرح: زمان تقریبی مطالعه بر حسب دقیقه. */,
  `created_at` timestamp NULL DEFAULT NULL /* شرح: زمان ایجاد رکورد. مقدار NULL مجاز است. */,
  `updated_at` timestamp NULL DEFAULT NULL /* شرح: زمان آخرین ویرایش رکورد. مقدار NULL مجاز است. */,
  `deleted_at` timestamp NULL DEFAULT NULL /* شرح: زمان حذف نرم؛ NULL یعنی حذف نشده است. مقدار NULL مجاز است. */,
  PRIMARY KEY (`id`) /* شرح: کلید اصلی جدول «articles» برای شناسایی یکتای رکورد. */,
  UNIQUE KEY `articles_slug_unique` (`slug`) /* شرح: قید یکتایی روی «slug» برای جلوگیری از تکرار. */,
  KEY `articles_category_fa_index` (`category_fa`) /* شرح: ایندکس روی «category_fa» برای جست‌وجو و فیلتر سریع. */,
  KEY `articles_published_at_index` (`published_at`) /* شرح: ایندکس روی «published_at» برای جست‌وجو و فیلتر سریع. */,
  KEY `articles_article_category_id_foreign` (`article_category_id`) /* شرح: ایندکس روی «article_category_id» برای جست‌وجو و فیلتر سریع. */,
  CONSTRAINT `articles_article_category_id_foreign` FOREIGN KEY (`article_category_id`) REFERENCES `categories` (`id`) ON DELETE SET NULL /* شرح: رابطهٔ «article_category_id» با جدول «categories»؛ با حذف مقصد، شناسهٔ رابطه خالی (NULL) می‌شود. */
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
DROP TABLE IF EXISTS `banners`;
CREATE TABLE `banners` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT /* شرح: شناسه یکتای رکورد. */,
  `title_fa` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL /* شرح: عنوان به فارسی. */,
  `title_en` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL /* شرح: عنوان به انگلیسی. */,
  `subtitle_fa` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL /* شرح: زیرعنوان به فارسی. مقدار NULL مجاز است. */,
  `subtitle_en` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL /* شرح: زیرعنوان به انگلیسی. مقدار NULL مجاز است. */,
  `cta_text_fa` varchar(120) COLLATE utf8mb4_unicode_ci DEFAULT NULL /* شرح: متن دکمهٔ فراخوان به فارسی. مقدار NULL مجاز است. */,
  `cta_text_en` varchar(120) COLLATE utf8mb4_unicode_ci DEFAULT NULL /* شرح: متن دکمهٔ فراخوان به انگلیسی. مقدار NULL مجاز است. */,
  `cta_link` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT '/rfq' /* شرح: نشانی مقصد دکمهٔ فراخوان. */,
  `image_url` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL /* شرح: نشانی تصویر. */,
  `placement` varchar(40) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'landing_mid' /* شرح: جایگاه نمایش محتوا در صفحه. */,
  `is_active` tinyint(1) NOT NULL DEFAULT '1' /* شرح: وضعیت فعال‌بودن رکورد. */,
  `created_at` timestamp NULL DEFAULT NULL /* شرح: زمان ایجاد رکورد. مقدار NULL مجاز است. */,
  `updated_at` timestamp NULL DEFAULT NULL /* شرح: زمان آخرین ویرایش رکورد. مقدار NULL مجاز است. */,
  `deleted_at` timestamp NULL DEFAULT NULL /* شرح: زمان حذف نرم؛ NULL یعنی حذف نشده است. مقدار NULL مجاز است. */,
  `height_preset` varchar(20) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'standard' /* شرح: قالب ازپیش‌تنظیم‌شدهٔ ارتفاع. */,
  `margin_top_preset` varchar(20) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'standard' /* شرح: قالب حاشیهٔ بالای محتوا. */,
  `margin_bottom_preset` varchar(20) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'standard' /* شرح: قالب حاشیهٔ پایین محتوا. */,
  PRIMARY KEY (`id`) /* شرح: کلید اصلی جدول «banners» برای شناسایی یکتای رکورد. */,
  KEY `banners_placement_index` (`placement`) /* شرح: ایندکس روی «placement» برای جست‌وجو و فیلتر سریع. */,
  KEY `banners_is_active_index` (`is_active`) /* شرح: ایندکس روی «is_active» برای جست‌وجو و فیلتر سریع. */
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
DROP TABLE IF EXISTS `cache`;
CREATE TABLE `cache` (
  `key` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL /* شرح: کلید دسترسی به داده یا تنظیم ذخیره‌شده. */,
  `value` mediumtext COLLATE utf8mb4_unicode_ci NOT NULL /* شرح: مقدار ذخیره‌شده. */,
  `expiration` bigint NOT NULL /* شرح: زمان انقضای دادهٔ ذخیره‌شده. */,
  PRIMARY KEY (`key`) /* شرح: کلید اصلی جدول «cache» برای شناسایی یکتای رکورد. */,
  KEY `cache_expiration_index` (`expiration`) /* شرح: ایندکس روی «expiration» برای جست‌وجو و فیلتر سریع. */
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
DROP TABLE IF EXISTS `cache_locks`;
CREATE TABLE `cache_locks` (
  `key` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL /* شرح: کلید دسترسی به داده یا تنظیم ذخیره‌شده. */,
  `owner` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL /* شرح: نام مالک رکورد یا دارایی. */,
  `expiration` bigint NOT NULL /* شرح: زمان انقضای دادهٔ ذخیره‌شده. */,
  PRIMARY KEY (`key`) /* شرح: کلید اصلی جدول «cache_locks» برای شناسایی یکتای رکورد. */,
  KEY `cache_locks_expiration_index` (`expiration`) /* شرح: ایندکس روی «expiration» برای جست‌وجو و فیلتر سریع. */
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
DROP TABLE IF EXISTS `categories`;
CREATE TABLE `categories` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT /* شرح: شناسه یکتای دسته‌بندی. */,
  `category_type` varchar(40) COLLATE utf8mb4_unicode_ci NOT NULL /* شرح: نوع محتوا برای جداسازی دسته‌بندی‌ها. */,
  `slug` varchar(120) COLLATE utf8mb4_unicode_ci NOT NULL /* شرح: نامک کوتاه صفحه در نشانی وب. */,
  `name_fa` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL /* شرح: نام به فارسی. */,
  `name_en` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL /* شرح: نام به انگلیسی. */,
  `icon` varchar(60) COLLATE utf8mb4_unicode_ci DEFAULT NULL /* شرح: نام یا مسیر نماد نمایشی. مقدار NULL مجاز است. */,
  `color` varchar(20) COLLATE utf8mb4_unicode_ci DEFAULT NULL /* شرح: رنگ نمایشی. مقدار NULL مجاز است. */,
  `description_fa` text COLLATE utf8mb4_unicode_ci /* شرح: شرح به فارسی. مقدار NULL مجاز است. */,
  `description_en` text COLLATE utf8mb4_unicode_ci /* شرح: شرح به انگلیسی. مقدار NULL مجاز است. */,
  `sort_order` int unsigned NOT NULL DEFAULT '0' /* شرح: ترتیب نمایش. */,
  `is_active` tinyint(1) NOT NULL DEFAULT '1' /* شرح: وضعیت فعال‌بودن رکورد. */,
  `created_at` timestamp NULL DEFAULT NULL /* شرح: زمان ایجاد رکورد. مقدار NULL مجاز است. */,
  `updated_at` timestamp NULL DEFAULT NULL /* شرح: زمان آخرین ویرایش رکورد. مقدار NULL مجاز است. */,
  `deleted_at` timestamp NULL DEFAULT NULL /* شرح: زمان حذف نرم؛ NULL یعنی حذف نشده است. مقدار NULL مجاز است. */,
  PRIMARY KEY (`id`) /* شرح: کلید اصلی جدول «categories» برای شناسایی یکتای رکورد. */,
  UNIQUE KEY `categories_type_slug_unique` (`category_type`,`slug`) /* شرح: قید یکتایی روی «category_type», «slug» برای جلوگیری از تکرار. */,
  KEY `categories_type_active_index` (`category_type`,`is_active`) /* شرح: ایندکس روی «category_type», «is_active» برای جست‌وجو و فیلتر سریع. */
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
DROP TABLE IF EXISTS `contact_messages`;
CREATE TABLE `contact_messages` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT /* شرح: شناسه یکتای پیام تماس. */,
  `name` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL /* شرح: نام رکورد. */,
  `email` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL /* شرح: نشانی ایمیل. */,
  `phone` varchar(30) COLLATE utf8mb4_unicode_ci NOT NULL /* شرح: شماره تلفن. */,
  `company` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL /* شرح: نام شرکت مرتبط. مقدار NULL مجاز است. */,
  `subject` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL /* شرح: موضوع پیام یا درخواست. */,
  `message` longtext COLLATE utf8mb4_unicode_ci NOT NULL /* شرح: متن پیام. */,
  `type` varchar(20) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'contact' /* شرح: نوع رکورد. */,
  `attachment_url` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL /* شرح: نشانی پیوست. مقدار NULL مجاز است. */,
  `status` varchar(20) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'new' /* شرح: وضعیت فعلی رکورد. */,
  `admin_note` text COLLATE utf8mb4_unicode_ci /* شرح: یادداشت پنل مدیریت. مقدار NULL مجاز است. */,
  `created_at` timestamp NULL DEFAULT NULL /* شرح: زمان ایجاد رکورد. مقدار NULL مجاز است. */,
  `updated_at` timestamp NULL DEFAULT NULL /* شرح: زمان آخرین ویرایش رکورد. مقدار NULL مجاز است. */,
  `deleted_at` timestamp NULL DEFAULT NULL /* شرح: زمان حذف نرم؛ NULL یعنی حذف نشده است. مقدار NULL مجاز است. */,
  `tracking_number` varchar(24) COLLATE utf8mb4_unicode_ci DEFAULT NULL /* شرح: شماره پیگیری یکتای درخواست. مقدار NULL مجاز است. */,
  `ticket_status` varchar(32) COLLATE utf8mb4_unicode_ci DEFAULT NULL /* شرح: وضعیت درخواست. مقدار NULL مجاز است. */,
  `priority` varchar(16) COLLATE utf8mb4_unicode_ci DEFAULT NULL /* شرح: اولویت رسیدگی یا نمایش. مقدار NULL مجاز است. */,
  `assignee_id` bigint unsigned DEFAULT NULL /* شرح: شناسه کاربر مسئول رسیدگی. مقدار NULL مجاز است. */,
  PRIMARY KEY (`id`) /* شرح: کلید اصلی جدول «contact_messages» برای شناسایی یکتای رکورد. */,
  UNIQUE KEY `contact_messages_tracking_number_unique` (`tracking_number`) /* شرح: قید یکتایی روی «tracking_number» برای جلوگیری از تکرار. */,
  KEY `contact_messages_created_at_index` (`created_at`) /* شرح: ایندکس روی «created_at» برای جست‌وجو و فیلتر سریع. */,
  KEY `contact_messages_type_index` (`type`) /* شرح: ایندکس روی «type» برای جست‌وجو و فیلتر سریع. */,
  KEY `contact_messages_status_index` (`status`) /* شرح: ایندکس روی «status» برای جست‌وجو و فیلتر سریع. */,
  KEY `contact_messages_assignee_id_foreign` (`assignee_id`) /* شرح: ایندکس روی «assignee_id» برای جست‌وجو و فیلتر سریع. */,
  KEY `contact_messages_ticket_status_index` (`ticket_status`) /* شرح: ایندکس روی «ticket_status» برای جست‌وجو و فیلتر سریع. */,
  KEY `contact_messages_priority_index` (`priority`) /* شرح: ایندکس روی «priority» برای جست‌وجو و فیلتر سریع. */,
  CONSTRAINT `contact_messages_assignee_id_foreign` FOREIGN KEY (`assignee_id`) REFERENCES `users` (`id`) ON DELETE SET NULL /* شرح: رابطهٔ «assignee_id» با جدول «users»؛ با حذف مقصد، شناسهٔ رابطه خالی (NULL) می‌شود. */
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
DROP TABLE IF EXISTS `contract_documents`;
CREATE TABLE `contract_documents` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT /* شرح: شناسه یکتای رکورد. */,
  `contract_id` bigint unsigned NOT NULL /* شرح: شناسهٔ قرارداد. */,
  `title_fa` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL /* شرح: عنوان به فارسی. */,
  `file_url` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL /* شرح: نشانی فایل. */,
  `document_type` varchar(40) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'contract_pdf' /* شرح: نوع سند. */,
  `requires_auth` tinyint(1) NOT NULL DEFAULT '1' /* شرح: نیاز یا عدم نیاز به احراز هویت برای دسترسی. */,
  `created_at` timestamp NULL DEFAULT NULL /* شرح: زمان ایجاد رکورد. مقدار NULL مجاز است. */,
  `updated_at` timestamp NULL DEFAULT NULL /* شرح: زمان آخرین ویرایش رکورد. مقدار NULL مجاز است. */,
  PRIMARY KEY (`id`) /* شرح: کلید اصلی جدول «contract_documents» برای شناسایی یکتای رکورد. */,
  KEY `contract_documents_contract_id_foreign` (`contract_id`) /* شرح: ایندکس روی «contract_id» برای جست‌وجو و فیلتر سریع. */,
  CONSTRAINT `contract_documents_contract_id_foreign` FOREIGN KEY (`contract_id`) REFERENCES `contracts` (`id`) ON DELETE CASCADE /* شرح: رابطهٔ «contract_id» با جدول «contracts»؛ با حذف مقصد، رکورد وابسته نیز حذف می‌شود. */
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
DROP TABLE IF EXISTS `contracts`;
CREATE TABLE `contracts` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT /* شرح: شناسه یکتای قرارداد. */,
  `contract_number` varchar(120) COLLATE utf8mb4_unicode_ci NOT NULL /* شرح: شماره قرارداد. */,
  `title_fa` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL /* شرح: عنوان به فارسی. */,
  `title_en` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL /* شرح: عنوان به انگلیسی. */,
  `client_fa` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL /* شرح: نام کارفرما به فارسی. */,
  `client_en` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL /* شرح: نام کارفرما به انگلیسی. */,
  `amount_billion_irr` decimal(12,2) NOT NULL DEFAULT '0.00' /* شرح: مبلغ قرارداد به میلیارد ریال. */,
  `start_year` smallint unsigned DEFAULT NULL /* شرح: سال آغاز پروژه یا همکاری. مقدار NULL مجاز است. */,
  `end_year` smallint unsigned DEFAULT NULL /* شرح: سال پایان. مقدار NULL مجاز است. */,
  `status` varchar(32) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'active' /* شرح: وضعیت فعلی رکورد. */,
  `scope_fa` text COLLATE utf8mb4_unicode_ci /* شرح: دامنه به فارسی. مقدار NULL مجاز است. */,
  `scope_en` text COLLATE utf8mb4_unicode_ci /* شرح: دامنه به انگلیسی. مقدار NULL مجاز است. */,
  `document_url` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL /* شرح: نشانی سند. مقدار NULL مجاز است. */,
  `requires_auth` tinyint(1) NOT NULL DEFAULT '0' /* شرح: نیاز یا عدم نیاز به احراز هویت برای دسترسی. */,
  `created_at` timestamp NULL DEFAULT NULL /* شرح: زمان ایجاد رکورد. مقدار NULL مجاز است. */,
  `updated_at` timestamp NULL DEFAULT NULL /* شرح: زمان آخرین ویرایش رکورد. مقدار NULL مجاز است. */,
  `deleted_at` timestamp NULL DEFAULT NULL /* شرح: زمان حذف نرم؛ NULL یعنی حذف نشده است. مقدار NULL مجاز است. */,
  PRIMARY KEY (`id`) /* شرح: کلید اصلی جدول «contracts» برای شناسایی یکتای رکورد. */,
  KEY `contracts_contract_number_index` (`contract_number`) /* شرح: ایندکس روی «contract_number» برای جست‌وجو و فیلتر سریع. */,
  KEY `contracts_client_fa_index` (`client_fa`) /* شرح: ایندکس روی «client_fa» برای جست‌وجو و فیلتر سریع. */,
  KEY `contracts_start_year_index` (`start_year`) /* شرح: ایندکس روی «start_year» برای جست‌وجو و فیلتر سریع. */,
  KEY `contracts_status_index` (`status`) /* شرح: ایندکس روی «status» برای جست‌وجو و فیلتر سریع. */
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
DROP TABLE IF EXISTS `custom_notification_histories`;
CREATE TABLE `custom_notification_histories` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT /* شرح: شناسه یکتای رکورد. */,
  `created_by` bigint unsigned DEFAULT NULL /* شرح: شناسهٔ کاربری که رکورد را ایجاد کرده است. مقدار NULL مجاز است. */,
  `channel` varchar(20) COLLATE utf8mb4_unicode_ci NOT NULL /* شرح: کانال ارسال یا دریافت پیام. */,
  `subject` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL /* شرح: موضوع پیام یا درخواست. مقدار NULL مجاز است. */,
  `body` text COLLATE utf8mb4_unicode_ci NOT NULL /* شرح: متن اصلی محتوا. */,
  `recipient_names` json NOT NULL /* شرح: نام گیرندگان پیام. */,
  `recipient_ids` json DEFAULT NULL /* شرح: شناسه گیرندگان پیام. مقدار NULL مجاز است. */,
  `recipient_count` smallint unsigned NOT NULL /* شرح: تعداد گیرنده. */,
  `status` varchar(30) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'queued' /* شرح: وضعیت فعلی رکورد. */,
  `is_sample` tinyint(1) NOT NULL DEFAULT '0' /* شرح: وضعیت نمونه. */,
  `created_at` timestamp NULL DEFAULT NULL /* شرح: زمان ایجاد رکورد. مقدار NULL مجاز است. */,
  `updated_at` timestamp NULL DEFAULT NULL /* شرح: زمان آخرین ویرایش رکورد. مقدار NULL مجاز است. */,
  PRIMARY KEY (`id`) /* شرح: کلید اصلی جدول «custom_notification_histories» برای شناسایی یکتای رکورد. */,
  KEY `custom_notification_histories_created_by_foreign` (`created_by`) /* شرح: ایندکس برای جست‌وجو و فیلتر سریع بر اساس «created_by». */,
  KEY `custom_notification_histories_channel_index` (`channel`) /* شرح: ایندکس روی «channel» برای جست‌وجو و فیلتر سریع. */,
  KEY `custom_notification_histories_status_index` (`status`) /* شرح: ایندکس روی «status» برای جست‌وجو و فیلتر سریع. */,
  KEY `custom_notification_histories_is_sample_index` (`is_sample`) /* شرح: ایندکس روی «is_sample» برای جست‌وجو و فیلتر سریع. */,
  KEY `custom_notification_histories_created_at_index` (`created_at`) /* شرح: ایندکس روی «created_at» برای جست‌وجو و فیلتر سریع. */,
  CONSTRAINT `custom_notification_histories_created_by_foreign` FOREIGN KEY (`created_by`) REFERENCES `users` (`id`) ON DELETE SET NULL /* شرح: رابطهٔ «created_by» با جدول «users»؛ با حذف مقصد، شناسهٔ رابطه خالی (NULL) می‌شود. */
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
DROP TABLE IF EXISTS `departments`;
CREATE TABLE `departments` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT /* شرح: شناسه یکتای واحد سازمانی. */,
  `parent_id` bigint unsigned DEFAULT NULL /* شرح: شناسه رکورد والد. مقدار NULL مجاز است. */,
  `chart_position` varchar(32) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'department' /* شرح: موقعیت نمایش عضو در نمودار سازمانی. */,
  `name_fa` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL /* شرح: نام به فارسی. */,
  `name_en` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL /* شرح: نام به انگلیسی. */,
  `head_name_fa` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL /* شرح: سرپرست نام به فارسی. */,
  `head_name_en` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL /* شرح: سرپرست نام به انگلیسی. */,
  `head_title_fa` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL /* شرح: سرپرست عنوان به فارسی. */,
  `head_title_en` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL /* شرح: سرپرست عنوان به انگلیسی. */,
  `color` varchar(20) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT '#B91C1C' /* شرح: رنگ نمایشی. */,
  `member_count` int unsigned NOT NULL DEFAULT '1' /* شرح: تعداد عضو. */,
  `sort_order` int unsigned NOT NULL DEFAULT '0' /* شرح: ترتیب نمایش. */,
  `created_at` timestamp NULL DEFAULT NULL /* شرح: زمان ایجاد رکورد. مقدار NULL مجاز است. */,
  `updated_at` timestamp NULL DEFAULT NULL /* شرح: زمان آخرین ویرایش رکورد. مقدار NULL مجاز است. */,
  `deleted_at` timestamp NULL DEFAULT NULL /* شرح: زمان حذف نرم؛ NULL یعنی حذف نشده است. مقدار NULL مجاز است. */,
  `source_key` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL /* شرح: کلید شناسایی منبع داده. مقدار NULL مجاز است. */,
  `head_member_id` bigint unsigned DEFAULT NULL /* شرح: شناسهٔ سرپرست عضو. مقدار NULL مجاز است. */,
  PRIMARY KEY (`id`) /* شرح: کلید اصلی جدول «departments» برای شناسایی یکتای رکورد. */,
  UNIQUE KEY `departments_source_key_unique` (`source_key`) /* شرح: قید یکتایی روی «source_key» برای جلوگیری از تکرار. */,
  KEY `departments_parent_sort_idx` (`parent_id`,`sort_order`) /* شرح: ایندکس روی «parent_id», «sort_order» برای جست‌وجو و فیلتر سریع. */,
  KEY `departments_head_member_id_foreign` (`head_member_id`) /* شرح: ایندکس روی «head_member_id» برای جست‌وجو و فیلتر سریع. */,
  CONSTRAINT `departments_head_member_id_foreign` FOREIGN KEY (`head_member_id`) REFERENCES `team_members` (`id`) ON DELETE SET NULL /* شرح: رابطهٔ «head_member_id» با جدول «team_members»؛ با حذف مقصد، شناسهٔ رابطه خالی (NULL) می‌شود. */,
  CONSTRAINT `departments_parent_id_foreign` FOREIGN KEY (`parent_id`) REFERENCES `departments` (`id`) ON DELETE SET NULL /* شرح: رابطهٔ «parent_id» با جدول «departments»؛ با حذف مقصد، شناسهٔ رابطه خالی (NULL) می‌شود. */
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
DROP TABLE IF EXISTS `email_settings`;
CREATE TABLE `email_settings` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT /* شرح: شناسه یکتای رکورد. */,
  `smtp_host` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL /* شرح: نشانی میزبان SMTP. */,
  `smtp_port` int unsigned NOT NULL DEFAULT '587' /* شرح: درگاه اتصال SMTP. */,
  `smtp_user` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL /* شرح: نام کاربری اتصال SMTP. مقدار NULL مجاز است. */,
  `smtp_password_encrypted` text COLLATE utf8mb4_unicode_ci /* شرح: گذرواژهٔ SMTP پس از رمزگذاری. مقدار NULL مجاز است. */,
  `from_address` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL /* شرح: نشانی فرستندهٔ ایمیل. */,
  `from_name` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL /* شرح: نام از. */,
  `created_at` timestamp NULL DEFAULT NULL /* شرح: زمان ایجاد رکورد. مقدار NULL مجاز است. */,
  `updated_at` timestamp NULL DEFAULT NULL /* شرح: زمان آخرین ویرایش رکورد. مقدار NULL مجاز است. */,
  PRIMARY KEY (`id`) /* شرح: کلید اصلی جدول «email_settings» برای شناسایی یکتای رکورد. */
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
DROP TABLE IF EXISTS `failed_jobs`;
CREATE TABLE `failed_jobs` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT /* شرح: شناسه یکتای کار ناموفق. */,
  `uuid` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL /* شرح: شناسهٔ عمومی یکتای رکورد. */,
  `connection` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL /* شرح: نام اتصال پایگاه‌داده. */,
  `queue` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL /* شرح: نام صف پردازش کار. */,
  `payload` longtext COLLATE utf8mb4_unicode_ci NOT NULL /* شرح: داده‌های ذخیره‌شده برای پردازش. */,
  `exception` longtext COLLATE utf8mb4_unicode_ci NOT NULL /* شرح: شرح خطای رخ‌داده. */,
  `failed_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP /* شرح: زمان ناموفق. */,
  PRIMARY KEY (`id`) /* شرح: کلید اصلی جدول «failed_jobs» برای شناسایی یکتای رکورد. */,
  UNIQUE KEY `failed_jobs_uuid_unique` (`uuid`) /* شرح: قید یکتایی روی «uuid» برای جلوگیری از تکرار. */,
  KEY `failed_jobs_connection_queue_failed_at_index` (`connection`,`queue`,`failed_at`) /* شرح: ایندکس روی «connection», «queue», «failed_at» برای جست‌وجو و فیلتر سریع. */
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
DROP TABLE IF EXISTS `faqs`;
CREATE TABLE `faqs` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT /* شرح: شناسه یکتای رکورد. */,
  `question_fa` varchar(500) COLLATE utf8mb4_unicode_ci NOT NULL /* شرح: متن پرسش به فارسی. */,
  `question_en` varchar(500) COLLATE utf8mb4_unicode_ci DEFAULT NULL /* شرح: متن پرسش به انگلیسی. مقدار NULL مجاز است. */,
  `answer_fa` text COLLATE utf8mb4_unicode_ci NOT NULL /* شرح: متن پاسخ به فارسی. */,
  `answer_en` text COLLATE utf8mb4_unicode_ci /* شرح: متن پاسخ به انگلیسی. مقدار NULL مجاز است. */,
  `color` varchar(20) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT '#B91C1C' /* شرح: رنگ نمایشی. */,
  `sort_order` int unsigned NOT NULL DEFAULT '0' /* شرح: ترتیب نمایش. */,
  `is_active` tinyint(1) NOT NULL DEFAULT '1' /* شرح: وضعیت فعال‌بودن رکورد. */,
  `show_in_live_chat` tinyint(1) NOT NULL DEFAULT '0' /* شرح: نمایش در گفتگوی زنده. */,
  `created_at` timestamp NULL DEFAULT NULL /* شرح: زمان ایجاد رکورد. مقدار NULL مجاز است. */,
  `updated_at` timestamp NULL DEFAULT NULL /* شرح: زمان آخرین ویرایش رکورد. مقدار NULL مجاز است. */,
  `deleted_at` timestamp NULL DEFAULT NULL /* شرح: زمان حذف نرم؛ NULL یعنی حذف نشده است. مقدار NULL مجاز است. */,
  PRIMARY KEY (`id`) /* شرح: کلید اصلی جدول «faqs» برای شناسایی یکتای رکورد. */,
  KEY `faqs_is_active_sort_order_index` (`is_active`,`sort_order`) /* شرح: ایندکس روی «is_active», «sort_order» برای جست‌وجو و فیلتر سریع. */,
  KEY `faqs_live_chat_active_sort_index` (`show_in_live_chat`,`is_active`,`sort_order`) /* شرح: ایندکس روی «show_in_live_chat», «is_active», «sort_order» برای جست‌وجو و فیلتر سریع. */
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
DROP TABLE IF EXISTS `jobs`;
CREATE TABLE `jobs` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT /* شرح: شناسه یکتای کار پس‌زمینه. */,
  `queue` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL /* شرح: نام صف پردازش کار. */,
  `payload` longtext COLLATE utf8mb4_unicode_ci NOT NULL /* شرح: داده‌های ذخیره‌شده برای پردازش. */,
  `attempts` smallint unsigned NOT NULL /* شرح: تعداد تلاش‌های انجام‌شده. */,
  `reserved_at` int unsigned DEFAULT NULL /* شرح: زمان رزرو کار برای اجرا. مقدار NULL مجاز است. */,
  `available_at` int unsigned NOT NULL /* شرح: زمان در دسترس شدن کار. */,
  `created_at` int unsigned NOT NULL /* شرح: زمان ایجاد رکورد. */,
  PRIMARY KEY (`id`) /* شرح: کلید اصلی جدول «jobs» برای شناسایی یکتای رکورد. */,
  KEY `jobs_queue_index` (`queue`) /* شرح: ایندکس روی «queue» برای جست‌وجو و فیلتر سریع. */
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
DROP TABLE IF EXISTS `kpis`;
CREATE TABLE `kpis` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT /* شرح: شناسه یکتای رکورد. */,
  `key` varchar(60) COLLATE utf8mb4_unicode_ci NOT NULL /* شرح: کلید دسترسی به داده یا تنظیم ذخیره‌شده. */,
  `label_fa` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL /* شرح: برچسب به فارسی. */,
  `label_en` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL /* شرح: برچسب به انگلیسی. */,
  `value` int unsigned NOT NULL DEFAULT '0' /* شرح: مقدار ذخیره‌شده. */,
  `suffix_fa` varchar(30) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT '+' /* شرح: پسوند به فارسی. */,
  `suffix_en` varchar(30) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT '+' /* شرح: پسوند به انگلیسی. */,
  `icon` varchar(60) COLLATE utf8mb4_unicode_ci DEFAULT NULL /* شرح: نام یا مسیر نماد نمایشی. مقدار NULL مجاز است. */,
  `background_color` varchar(20) COLLATE utf8mb4_unicode_ci DEFAULT NULL /* شرح: رنگ پس‌زمینه. مقدار NULL مجاز است. */,
  `sort_order` int unsigned NOT NULL DEFAULT '0' /* شرح: ترتیب نمایش. */,
  `created_at` timestamp NULL DEFAULT NULL /* شرح: زمان ایجاد رکورد. مقدار NULL مجاز است. */,
  `updated_at` timestamp NULL DEFAULT NULL /* شرح: زمان آخرین ویرایش رکورد. مقدار NULL مجاز است. */,
  `deleted_at` timestamp NULL DEFAULT NULL /* شرح: زمان حذف نرم؛ NULL یعنی حذف نشده است. مقدار NULL مجاز است. */,
  PRIMARY KEY (`id`) /* شرح: کلید اصلی جدول «kpis» برای شناسایی یکتای رکورد. */,
  UNIQUE KEY `kpis_key_unique` (`key`) /* شرح: قید یکتایی روی «key» برای جلوگیری از تکرار. */,
  KEY `kpis_sort_order_index` (`sort_order`) /* شرح: ایندکس روی «sort_order» برای جست‌وجو و فیلتر سریع. */
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
DROP TABLE IF EXISTS `license_attachments`;
CREATE TABLE `license_attachments` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT /* شرح: شناسه یکتای رکورد. */,
  `license_id` bigint unsigned NOT NULL /* شرح: شناسهٔ گواهینامه. */,
  `title_fa` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL /* شرح: عنوان به فارسی. */,
  `file_url` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL /* شرح: نشانی فایل. */,
  `requires_auth` tinyint(1) NOT NULL DEFAULT '0' /* شرح: نیاز یا عدم نیاز به احراز هویت برای دسترسی. */,
  `created_at` timestamp NULL DEFAULT NULL /* شرح: زمان ایجاد رکورد. مقدار NULL مجاز است. */,
  `updated_at` timestamp NULL DEFAULT NULL /* شرح: زمان آخرین ویرایش رکورد. مقدار NULL مجاز است. */,
  PRIMARY KEY (`id`) /* شرح: کلید اصلی جدول «license_attachments» برای شناسایی یکتای رکورد. */,
  KEY `license_attachments_license_id_foreign` (`license_id`) /* شرح: ایندکس روی «license_id» برای جست‌وجو و فیلتر سریع. */,
  CONSTRAINT `license_attachments_license_id_foreign` FOREIGN KEY (`license_id`) REFERENCES `licenses` (`id`) ON DELETE CASCADE /* شرح: رابطهٔ «license_id» با جدول «licenses»؛ با حذف مقصد، رکورد وابسته نیز حذف می‌شود. */
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
DROP TABLE IF EXISTS `licenses`;
CREATE TABLE `licenses` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT /* شرح: شناسه یکتای گواهینامه. */,
  `code` varchar(80) COLLATE utf8mb4_unicode_ci NOT NULL /* شرح: کد شناسایی رکورد. */,
  `title_fa` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL /* شرح: عنوان به فارسی. */,
  `title_en` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL /* شرح: عنوان به انگلیسی. */,
  `issuer_fa` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL /* شرح: صادرکننده به فارسی. */,
  `issuer_en` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL /* شرح: صادرکننده به انگلیسی. */,
  `issue_date` varchar(30) COLLATE utf8mb4_unicode_ci DEFAULT NULL /* شرح: تاریخ صدور. مقدار NULL مجاز است. */,
  `expiry_date` varchar(30) COLLATE utf8mb4_unicode_ci DEFAULT NULL /* شرح: تاریخ انقضای گواهی یا مجوز. مقدار NULL مجاز است. */,
  `category` varchar(40) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'iso' /* شرح: دسته‌بندی رکورد. */,
  `image_url` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL /* شرح: نشانی تصویر. */,
  `document_url` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL /* شرح: نشانی سند. مقدار NULL مجاز است. */,
  `requires_auth` tinyint(1) NOT NULL DEFAULT '0' /* شرح: نیاز یا عدم نیاز به احراز هویت برای دسترسی. */,
  `created_at` timestamp NULL DEFAULT NULL /* شرح: زمان ایجاد رکورد. مقدار NULL مجاز است. */,
  `updated_at` timestamp NULL DEFAULT NULL /* شرح: زمان آخرین ویرایش رکورد. مقدار NULL مجاز است. */,
  `deleted_at` timestamp NULL DEFAULT NULL /* شرح: زمان حذف نرم؛ NULL یعنی حذف نشده است. مقدار NULL مجاز است. */,
  PRIMARY KEY (`id`) /* شرح: کلید اصلی جدول «licenses» برای شناسایی یکتای رکورد. */,
  KEY `licenses_code_index` (`code`) /* شرح: ایندکس روی «code» برای جست‌وجو و فیلتر سریع. */,
  KEY `licenses_category_index` (`category`) /* شرح: ایندکس روی «category» برای جست‌وجو و فیلتر سریع. */
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
DROP TABLE IF EXISTS `live_chat_conversations`;
CREATE TABLE `live_chat_conversations` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT /* شرح: شناسه یکتای رکورد. */,
  `visitor_token_hash` varchar(64) COLLATE utf8mb4_unicode_ci NOT NULL /* شرح: هش توکن شناسایی بازدیدکننده. */,
  `customer_name` varchar(120) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'مهمان' /* شرح: نام مشتری. */,
  `customer_email` varchar(254) COLLATE utf8mb4_unicode_ci DEFAULT NULL /* شرح: نشانی ایمیل مشتری. مقدار NULL مجاز است. */,
  `customer_phone` varchar(32) COLLATE utf8mb4_unicode_ci DEFAULT NULL /* شرح: شماره تلفن مشتری. مقدار NULL مجاز است. */,
  `status` varchar(20) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'open' /* شرح: وضعیت فعلی رکورد. */,
  `unread_by_admin` int unsigned NOT NULL DEFAULT '0' /* شرح: تعداد پیام‌های خوانده‌نشده برای مدیر. */,
  `unread_by_customer` int unsigned NOT NULL DEFAULT '0' /* شرح: تعداد پیام‌های خوانده‌نشده برای مشتری. */,
  `last_message_at` timestamp NULL DEFAULT NULL /* شرح: زمان آخرین پیام گفتگو. مقدار NULL مجاز است. */,
  `closed_at` timestamp NULL DEFAULT NULL /* شرح: زمان بسته‌شدن گفتگو یا درخواست. مقدار NULL مجاز است. */,
  `created_at` timestamp NULL DEFAULT NULL /* شرح: زمان ایجاد رکورد. مقدار NULL مجاز است. */,
  `updated_at` timestamp NULL DEFAULT NULL /* شرح: زمان آخرین ویرایش رکورد. مقدار NULL مجاز است. */,
  PRIMARY KEY (`id`) /* شرح: کلید اصلی جدول «live_chat_conversations» برای شناسایی یکتای رکورد. */,
  UNIQUE KEY `live_chat_conversations_visitor_token_hash_unique` (`visitor_token_hash`) /* شرح: قید یکتایی روی «visitor_token_hash» برای جلوگیری از تکرار. */,
  KEY `live_chat_conversations_status_last_message_at_index` (`status`,`last_message_at`) /* شرح: ایندکس روی «status», «last_message_at» برای جست‌وجو و فیلتر سریع. */
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
DROP TABLE IF EXISTS `live_chat_messages`;
CREATE TABLE `live_chat_messages` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT /* شرح: شناسه یکتای رکورد. */,
  `conversation_id` bigint unsigned NOT NULL /* شرح: شناسهٔ گفتگوی مرتبط. */,
  `sender_id` bigint unsigned DEFAULT NULL /* شرح: شناسهٔ فرستنده. مقدار NULL مجاز است. */,
  `sender_type` varchar(20) COLLATE utf8mb4_unicode_ci NOT NULL /* شرح: نوع فرستنده. */,
  `body` text COLLATE utf8mb4_unicode_ci NOT NULL /* شرح: متن اصلی محتوا. */,
  `created_at` timestamp NULL DEFAULT NULL /* شرح: زمان ایجاد رکورد. مقدار NULL مجاز است. */,
  `updated_at` timestamp NULL DEFAULT NULL /* شرح: زمان آخرین ویرایش رکورد. مقدار NULL مجاز است. */,
  PRIMARY KEY (`id`) /* شرح: کلید اصلی جدول «live_chat_messages» برای شناسایی یکتای رکورد. */,
  KEY `live_chat_messages_sender_id_foreign` (`sender_id`) /* شرح: ایندکس روی «sender_id» برای جست‌وجو و فیلتر سریع. */,
  KEY `live_chat_messages_conversation_id_created_at_index` (`conversation_id`,`created_at`) /* شرح: ایندکس روی «conversation_id», «created_at» برای جست‌وجو و فیلتر سریع. */,
  CONSTRAINT `live_chat_messages_conversation_id_foreign` FOREIGN KEY (`conversation_id`) REFERENCES `live_chat_conversations` (`id`) ON DELETE CASCADE /* شرح: رابطهٔ «conversation_id» با جدول «live_chat_conversations»؛ با حذف مقصد، رکورد وابسته نیز حذف می‌شود. */,
  CONSTRAINT `live_chat_messages_sender_id_foreign` FOREIGN KEY (`sender_id`) REFERENCES `users` (`id`) ON DELETE SET NULL /* شرح: رابطهٔ «sender_id» با جدول «users»؛ با حذف مقصد، شناسهٔ رابطه خالی (NULL) می‌شود. */
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
DROP TABLE IF EXISTS `machinery_assets`;
CREATE TABLE `machinery_assets` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT /* شرح: شناسه یکتای ماشین‌آلات. */,
  `source_key` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL /* شرح: کلید شناسایی منبع داده. مقدار NULL مجاز است. */,
  `name_fa` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL /* شرح: نام به فارسی. مقدار NULL مجاز است. */,
  `name_en` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL /* شرح: نام به انگلیسی. مقدار NULL مجاز است. */,
  `image_url` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL /* شرح: نشانی تصویر. مقدار NULL مجاز است. */,
  `asset_code` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL /* شرح: کد شناسایی یکتای دارایی. مقدار NULL مجاز است. */,
  `model` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL /* شرح: مدل محصول یا تجهیز. مقدار NULL مجاز است. */,
  `year` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL /* شرح: سال مرتبط با رکورد. مقدار NULL مجاز است. */,
  `location_fa` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL /* شرح: موقعیت مکانی به فارسی. مقدار NULL مجاز است. */,
  `location_en` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL /* شرح: موقعیت مکانی به انگلیسی. مقدار NULL مجاز است. */,
  `manufacturer_fa` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL /* شرح: سازنده به فارسی. مقدار NULL مجاز است. */,
  `manufacturer_en` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL /* شرح: سازنده به انگلیسی. مقدار NULL مجاز است. */,
  `serial_number` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL /* شرح: شماره سریال دستگاه یا مدرک. مقدار NULL مجاز است. */,
  `notes_fa` text COLLATE utf8mb4_unicode_ci /* شرح: یادداشت‌ها به فارسی. مقدار NULL مجاز است. */,
  `notes_en` text COLLATE utf8mb4_unicode_ci /* شرح: یادداشت‌ها به انگلیسی. مقدار NULL مجاز است. */,
  `created_at` timestamp NULL DEFAULT NULL /* شرح: زمان ایجاد رکورد. مقدار NULL مجاز است. */,
  `updated_at` timestamp NULL DEFAULT NULL /* شرح: زمان آخرین ویرایش رکورد. مقدار NULL مجاز است. */,
  `deleted_at` timestamp NULL DEFAULT NULL /* شرح: زمان حذف نرم؛ NULL یعنی حذف نشده است. مقدار NULL مجاز است. */,
  `category_id` bigint unsigned DEFAULT NULL /* شرح: شناسه دسته‌بندی مرتبط. مقدار NULL مجاز است. */,
  PRIMARY KEY (`id`) /* شرح: کلید اصلی جدول «machinery_assets» برای شناسایی یکتای رکورد. */,
  UNIQUE KEY `machinery_assets_source_key_unique` (`source_key`) /* شرح: قید یکتایی روی «source_key» برای جلوگیری از تکرار. */,
  KEY `machinery_assets_category_id_foreign` (`category_id`) /* شرح: ایندکس روی «category_id» برای جست‌وجو و فیلتر سریع. */,
  CONSTRAINT `machinery_assets_category_id_foreign` FOREIGN KEY (`category_id`) REFERENCES `categories` (`id`) ON DELETE SET NULL /* شرح: رابطهٔ «category_id» با جدول «categories»؛ با حذف مقصد، شناسهٔ رابطه خالی (NULL) می‌شود. */
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
DROP TABLE IF EXISTS `media_categories`;
CREATE TABLE `media_categories` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT /* شرح: شناسه یکتای رکورد. */,
  `name_fa` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL /* شرح: نام به فارسی. */,
  `name_en` varchar(100) COLLATE utf8mb4_unicode_ci DEFAULT NULL /* شرح: نام به انگلیسی. مقدار NULL مجاز است. */,
  `sort_order` smallint unsigned NOT NULL DEFAULT '0' /* شرح: ترتیب نمایش. */,
  `created_at` timestamp NULL DEFAULT NULL /* شرح: زمان ایجاد رکورد. مقدار NULL مجاز است. */,
  `updated_at` timestamp NULL DEFAULT NULL /* شرح: زمان آخرین ویرایش رکورد. مقدار NULL مجاز است. */,
  PRIMARY KEY (`id`) /* شرح: کلید اصلی جدول «media_categories» برای شناسایی یکتای رکورد. */,
  UNIQUE KEY `media_categories_name_fa_unique` (`name_fa`) /* شرح: قید یکتایی روی «name_fa» برای جلوگیری از تکرار. */
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
DROP TABLE IF EXISTS `media_files`;
CREATE TABLE `media_files` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT /* شرح: شناسه یکتای رکورد. */,
  `name` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL /* شرح: نام رکورد. */,
  `url` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL /* شرح: نشانی وب. */,
  `storage_path` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL /* شرح: مسیر فایل در فضای ذخیره‌سازی. مقدار NULL مجاز است. */,
  `source_media_id` bigint unsigned DEFAULT NULL /* شرح: شناسهٔ منبع رسانه. مقدار NULL مجاز است. */,
  `variant` varchar(32) COLLATE utf8mb4_unicode_ci DEFAULT NULL /* شرح: گونه یا نسخهٔ محصول. مقدار NULL مجاز است. */,
  `mime_type` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL /* شرح: نوع MIME فایل. */,
  `extension` varchar(20) COLLATE utf8mb4_unicode_ci NOT NULL /* شرح: پسوند فایل. */,
  `size_bytes` bigint unsigned NOT NULL DEFAULT '0' /* شرح: اندازه فایل بر حسب بایت. */,
  `folder` varchar(80) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'uploads' /* شرح: نام پوشهٔ ذخیره‌سازی. */,
  `category_id` bigint unsigned DEFAULT NULL /* شرح: شناسه دسته‌بندی مرتبط. مقدار NULL مجاز است. */,
  `requires_auth` tinyint(1) NOT NULL DEFAULT '0' /* شرح: نیاز یا عدم نیاز به احراز هویت برای دسترسی. */,
  `alt_text` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL /* شرح: متن جایگزین تصویر برای دسترس‌پذیری. مقدار NULL مجاز است. */,
  `alt_text_en` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL /* شرح: متن جایگزین تصویر به انگلیسی. مقدار NULL مجاز است. */,
  `description` text COLLATE utf8mb4_unicode_ci /* شرح: شرح رکورد. مقدار NULL مجاز است. */,
  `remove_white_background` tinyint(1) NOT NULL DEFAULT '0' /* شرح: وضعیت حذف پس‌زمینهٔ سفید تصویر. */,
  `created_at` timestamp NULL DEFAULT NULL /* شرح: زمان ایجاد رکورد. مقدار NULL مجاز است. */,
  `updated_at` timestamp NULL DEFAULT NULL /* شرح: زمان آخرین ویرایش رکورد. مقدار NULL مجاز است. */,
  `deleted_at` timestamp NULL DEFAULT NULL /* شرح: زمان حذف نرم؛ NULL یعنی حذف نشده است. مقدار NULL مجاز است. */,
  PRIMARY KEY (`id`) /* شرح: کلید اصلی جدول «media_files» برای شناسایی یکتای رکورد. */,
  UNIQUE KEY `media_files_source_variant_unique` (`source_media_id`,`variant`) /* شرح: قید یکتایی روی «source_media_id», «variant» برای جلوگیری از تکرار. */,
  KEY `media_files_created_at_index` (`created_at`) /* شرح: ایندکس روی «created_at» برای جست‌وجو و فیلتر سریع. */,
  KEY `media_files_extension_index` (`extension`) /* شرح: ایندکس روی «extension» برای جست‌وجو و فیلتر سریع. */,
  KEY `media_files_folder_index` (`folder`) /* شرح: ایندکس روی «folder» برای جست‌وجو و فیلتر سریع. */,
  KEY `media_files_category_id_foreign` (`category_id`) /* شرح: ایندکس روی «category_id» برای جست‌وجو و فیلتر سریع. */,
  CONSTRAINT `media_files_category_id_foreign` FOREIGN KEY (`category_id`) REFERENCES `media_categories` (`id`) ON DELETE SET NULL /* شرح: رابطهٔ «category_id» با جدول «media_categories»؛ با حذف مقصد، شناسهٔ رابطه خالی (NULL) می‌شود. */,
  CONSTRAINT `media_files_source_media_id_foreign` FOREIGN KEY (`source_media_id`) REFERENCES `media_files` (`id`) ON DELETE SET NULL /* شرح: رابطهٔ «source_media_id» با جدول «media_files»؛ با حذف مقصد، شناسهٔ رابطه خالی (NULL) می‌شود. */
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
DROP TABLE IF EXISTS `menu_items`;
CREATE TABLE `menu_items` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT /* شرح: شناسه یکتای رکورد. */,
  `menu_id` bigint unsigned NOT NULL /* شرح: شناسهٔ منو. */,
  `parent_id` bigint unsigned DEFAULT NULL /* شرح: شناسه رکورد والد. مقدار NULL مجاز است. */,
  `title_fa` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL /* شرح: عنوان به فارسی. */,
  `title_en` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL /* شرح: عنوان به انگلیسی. */,
  `url` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL /* شرح: نشانی وب. */,
  `icon` varchar(60) COLLATE utf8mb4_unicode_ci DEFAULT NULL /* شرح: نام یا مسیر نماد نمایشی. مقدار NULL مجاز است. */,
  `image` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL /* شرح: مسیر یا نام فایل تصویر. مقدار NULL مجاز است. */,
  `description_fa` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL /* شرح: شرح به فارسی. مقدار NULL مجاز است. */,
  `description_en` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL /* شرح: شرح به انگلیسی. مقدار NULL مجاز است. */,
  `sort_order` int unsigned NOT NULL DEFAULT '0' /* شرح: ترتیب نمایش. */,
  `is_active` tinyint(1) NOT NULL DEFAULT '1' /* شرح: وضعیت فعال‌بودن رکورد. */,
  `created_at` timestamp NULL DEFAULT NULL /* شرح: زمان ایجاد رکورد. مقدار NULL مجاز است. */,
  `updated_at` timestamp NULL DEFAULT NULL /* شرح: زمان آخرین ویرایش رکورد. مقدار NULL مجاز است. */,
  PRIMARY KEY (`id`) /* شرح: کلید اصلی جدول «menu_items» برای شناسایی یکتای رکورد. */,
  KEY `menu_items_menu_id_foreign` (`menu_id`) /* شرح: ایندکس روی «menu_id» برای جست‌وجو و فیلتر سریع. */,
  KEY `menu_items_parent_id_foreign` (`parent_id`) /* شرح: ایندکس روی «parent_id» برای جست‌وجو و فیلتر سریع. */,
  KEY `menu_items_sort_order_index` (`sort_order`) /* شرح: ایندکس روی «sort_order» برای جست‌وجو و فیلتر سریع. */,
  KEY `menu_items_is_active_index` (`is_active`) /* شرح: ایندکس روی «is_active» برای جست‌وجو و فیلتر سریع. */,
  CONSTRAINT `menu_items_menu_id_foreign` FOREIGN KEY (`menu_id`) REFERENCES `menus` (`id`) ON DELETE CASCADE /* شرح: رابطهٔ «menu_id» با جدول «menus»؛ با حذف مقصد، رکورد وابسته نیز حذف می‌شود. */,
  CONSTRAINT `menu_items_parent_id_foreign` FOREIGN KEY (`parent_id`) REFERENCES `menu_items` (`id`) ON DELETE CASCADE /* شرح: رابطهٔ «parent_id» با جدول «menu_items»؛ با حذف مقصد، رکورد وابسته نیز حذف می‌شود. */
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
DROP TABLE IF EXISTS `menus`;
CREATE TABLE `menus` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT /* شرح: شناسه یکتای منو. */,
  `key` varchar(40) COLLATE utf8mb4_unicode_ci NOT NULL /* شرح: کلید دسترسی به داده یا تنظیم ذخیره‌شده. */,
  `title_fa` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL /* شرح: عنوان به فارسی. */,
  `created_at` timestamp NULL DEFAULT NULL /* شرح: زمان ایجاد رکورد. مقدار NULL مجاز است. */,
  `updated_at` timestamp NULL DEFAULT NULL /* شرح: زمان آخرین ویرایش رکورد. مقدار NULL مجاز است. */,
  PRIMARY KEY (`id`) /* شرح: کلید اصلی جدول «menus» برای شناسایی یکتای رکورد. */,
  UNIQUE KEY `menus_key_unique` (`key`) /* شرح: قید یکتایی روی «key» برای جلوگیری از تکرار. */
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
DROP TABLE IF EXISTS `migrations`;
CREATE TABLE `migrations` (
  `id` int unsigned NOT NULL AUTO_INCREMENT /* شرح: شناسه یکتای سابقه اجرای مایگریشن. */,
  `migration` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL /* شرح: نام مایگریشن اجراشده. */,
  `batch` int NOT NULL /* شرح: شماره گروه اجرای مایگریشن. */,
  PRIMARY KEY (`id`) /* شرح: کلید اصلی جدول «migrations» برای شناسایی یکتای رکورد. */
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
DROP TABLE IF EXISTS `model_has_permissions`;
CREATE TABLE `model_has_permissions` (
  `permission_id` bigint unsigned NOT NULL /* شرح: شناسهٔ مجوز. */,
  `model_type` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL /* شرح: نوع مدل. */,
  `model_id` bigint unsigned NOT NULL /* شرح: شناسهٔ مدل. */,
  PRIMARY KEY (`permission_id`,`model_id`,`model_type`) /* شرح: کلید اصلی جدول «model_has_permissions» برای شناسایی یکتای رکورد. */,
  KEY `model_has_permissions_model_id_model_type_index` (`model_id`,`model_type`) /* شرح: ایندکس روی «model_id», «model_type» برای جست‌وجو و فیلتر سریع. */,
  CONSTRAINT `model_has_permissions_permission_id_foreign` FOREIGN KEY (`permission_id`) REFERENCES `permissions` (`id`) ON DELETE CASCADE /* شرح: رابطهٔ «permission_id» با جدول «permissions»؛ با حذف مقصد، رکورد وابسته نیز حذف می‌شود. */
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
DROP TABLE IF EXISTS `model_has_roles`;
CREATE TABLE `model_has_roles` (
  `role_id` bigint unsigned NOT NULL /* شرح: شناسهٔ نقش. */,
  `model_type` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL /* شرح: نوع مدل. */,
  `model_id` bigint unsigned NOT NULL /* شرح: شناسهٔ مدل. */,
  PRIMARY KEY (`role_id`,`model_id`,`model_type`) /* شرح: کلید اصلی جدول «model_has_roles» برای شناسایی یکتای رکورد. */,
  KEY `model_has_roles_model_id_model_type_index` (`model_id`,`model_type`) /* شرح: ایندکس روی «model_id», «model_type» برای جست‌وجو و فیلتر سریع. */,
  CONSTRAINT `model_has_roles_role_id_foreign` FOREIGN KEY (`role_id`) REFERENCES `roles` (`id`) ON DELETE CASCADE /* شرح: رابطهٔ «role_id» با جدول «roles»؛ با حذف مقصد، رکورد وابسته نیز حذف می‌شود. */
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
DROP TABLE IF EXISTS `notification_dismissals`;
CREATE TABLE `notification_dismissals` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT /* شرح: شناسه یکتای رکورد. */,
  `user_id` bigint unsigned NOT NULL /* شرح: شناسه کاربر مرتبط. */,
  `notification_id` bigint unsigned NOT NULL /* شرح: شناسهٔ اعلان. */,
  `created_at` timestamp NULL DEFAULT NULL /* شرح: زمان ایجاد رکورد. مقدار NULL مجاز است. */,
  `updated_at` timestamp NULL DEFAULT NULL /* شرح: زمان آخرین ویرایش رکورد. مقدار NULL مجاز است. */,
  PRIMARY KEY (`id`) /* شرح: کلید اصلی جدول «notification_dismissals» برای شناسایی یکتای رکورد. */,
  UNIQUE KEY `notification_dismissals_user_id_notification_id_unique` (`user_id`,`notification_id`) /* شرح: قید یکتایی روی «user_id», «notification_id» برای جلوگیری از تکرار. */,
  KEY `notification_dismissals_notification_id_index` (`notification_id`) /* شرح: ایندکس روی «notification_id» برای جست‌وجو و فیلتر سریع. */,
  CONSTRAINT `notification_dismissals_user_id_foreign` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE /* شرح: رابطهٔ «user_id» با جدول «users»؛ با حذف مقصد، رکورد وابسته نیز حذف می‌شود. */,
  CONSTRAINT `notification_dismissals_notification_id_foreign` FOREIGN KEY (`notification_id`) REFERENCES `notifications` (`id`) ON DELETE CASCADE /* شرح: رابطهٔ «notification_id» با جدول «notifications»؛ با حذف مقصد، رکورد وابسته نیز حذف می‌شود. */
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
DROP TABLE IF EXISTS `notification_event_rules`;
CREATE TABLE `notification_event_rules` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT /* شرح: شناسه یکتای رکورد. */,
  `event_key` varchar(80) COLLATE utf8mb4_unicode_ci NOT NULL /* شرح: کلید شناسایی رویداد. */,
  `email_enabled` tinyint(1) NOT NULL DEFAULT '0' /* شرح: وضعیت فعال‌بودن ارسال ایمیل. */,
  `sms_enabled` tinyint(1) NOT NULL DEFAULT '0' /* شرح: وضعیت فعال‌بودن ارسال پیامک. */,
  `email_subject` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL /* شرح: موضوع ایمیل. مقدار NULL مجاز است. */,
  `email_body` longtext COLLATE utf8mb4_unicode_ci /* شرح: متن پیام ایمیل. مقدار NULL مجاز است. */,
  `sms_body` text COLLATE utf8mb4_unicode_ci /* شرح: متن پیامک. مقدار NULL مجاز است. */,
  `recipient_ids` json DEFAULT NULL /* شرح: شناسه گیرندگان پیام. مقدار NULL مجاز است. */,
  `created_at` timestamp NULL DEFAULT NULL /* شرح: زمان ایجاد رکورد. مقدار NULL مجاز است. */,
  `updated_at` timestamp NULL DEFAULT NULL /* شرح: زمان آخرین ویرایش رکورد. مقدار NULL مجاز است. */,
  PRIMARY KEY (`id`) /* شرح: کلید اصلی جدول «notification_event_rules» برای شناسایی یکتای رکورد. */,
  UNIQUE KEY `notification_event_rules_event_key_unique` (`event_key`) /* شرح: قید یکتایی روی «event_key» برای جلوگیری از تکرار. */
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
DROP TABLE IF EXISTS `notification_recipient_groups`;
CREATE TABLE `notification_recipient_groups` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT /* شرح: شناسه یکتای رکورد. */,
  `slug` varchar(120) COLLATE utf8mb4_unicode_ci NOT NULL /* شرح: نامک کوتاه صفحه در نشانی وب. */,
  `name_fa` varchar(120) COLLATE utf8mb4_unicode_ci NOT NULL /* شرح: نام به فارسی. */,
  `name_en` varchar(120) COLLATE utf8mb4_unicode_ci DEFAULT NULL /* شرح: نام به انگلیسی. مقدار NULL مجاز است. */,
  `sort_order` smallint unsigned NOT NULL DEFAULT '0' /* شرح: ترتیب نمایش. */,
  `is_active` tinyint(1) NOT NULL DEFAULT '1' /* شرح: وضعیت فعال‌بودن رکورد. */,
  `created_at` timestamp NULL DEFAULT NULL /* شرح: زمان ایجاد رکورد. مقدار NULL مجاز است. */,
  `updated_at` timestamp NULL DEFAULT NULL /* شرح: زمان آخرین ویرایش رکورد. مقدار NULL مجاز است. */,
  PRIMARY KEY (`id`) /* شرح: کلید اصلی جدول «notification_recipient_groups» برای شناسایی یکتای رکورد. */,
  UNIQUE KEY `notification_recipient_groups_slug_unique` (`slug`) /* شرح: قید یکتایی روی «slug» برای جلوگیری از تکرار. */,
  UNIQUE KEY `notification_recipient_groups_name_fa_unique` (`name_fa`) /* شرح: قید یکتایی روی «name_fa» برای جلوگیری از تکرار. */,
  KEY `notification_recipient_groups_is_active_index` (`is_active`) /* شرح: ایندکس روی «is_active» برای جست‌وجو و فیلتر سریع. */
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
DROP TABLE IF EXISTS `notification_recipients`;
CREATE TABLE `notification_recipients` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT /* شرح: شناسه یکتای رکورد. */,
  `name` varchar(120) COLLATE utf8mb4_unicode_ci NOT NULL /* شرح: نام رکورد. */,
  `email` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL /* شرح: نشانی ایمیل. مقدار NULL مجاز است. */,
  `phone` varchar(30) COLLATE utf8mb4_unicode_ci DEFAULT NULL /* شرح: شماره تلفن. مقدار NULL مجاز است. */,
  `group_name` varchar(120) COLLATE utf8mb4_unicode_ci DEFAULT NULL /* شرح: نام گروه تنظیم یا مجوز. مقدار NULL مجاز است. */,
  `group_id` bigint unsigned DEFAULT NULL /* شرح: شناسهٔ گروه تنظیم یا دسته‌بندی. مقدار NULL مجاز است. */,
  `is_active` tinyint(1) NOT NULL DEFAULT '1' /* شرح: وضعیت فعال‌بودن رکورد. */,
  `created_at` timestamp NULL DEFAULT NULL /* شرح: زمان ایجاد رکورد. مقدار NULL مجاز است. */,
  `updated_at` timestamp NULL DEFAULT NULL /* شرح: زمان آخرین ویرایش رکورد. مقدار NULL مجاز است. */,
  `deleted_at` timestamp NULL DEFAULT NULL /* شرح: زمان حذف نرم؛ NULL یعنی حذف نشده است. مقدار NULL مجاز است. */,
  PRIMARY KEY (`id`) /* شرح: کلید اصلی جدول «notification_recipients» برای شناسایی یکتای رکورد. */,
  KEY `notification_recipients_email_index` (`email`) /* شرح: ایندکس روی «email» برای جست‌وجو و فیلتر سریع. */,
  KEY `notification_recipients_phone_index` (`phone`) /* شرح: ایندکس روی «phone» برای جست‌وجو و فیلتر سریع. */,
  KEY `notification_recipients_group_name_index` (`group_name`) /* شرح: ایندکس روی «group_name» برای جست‌وجو و فیلتر سریع. */,
  KEY `notification_recipients_is_active_index` (`is_active`) /* شرح: ایندکس روی «is_active» برای جست‌وجو و فیلتر سریع. */,
  KEY `notification_recipients_group_id_foreign` (`group_id`) /* شرح: ایندکس روی «group_id» برای جست‌وجو و فیلتر سریع. */,
  CONSTRAINT `notification_recipients_group_id_foreign` FOREIGN KEY (`group_id`) REFERENCES `notification_recipient_groups` (`id`) ON DELETE SET NULL /* شرح: رابطهٔ «group_id» با جدول «notification_recipient_groups»؛ با حذف مقصد، شناسهٔ رابطه خالی (NULL) می‌شود. */
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
DROP TABLE IF EXISTS `notification_templates`;
CREATE TABLE `notification_templates` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT /* شرح: شناسه یکتای رکورد. */,
  `event_key` varchar(80) COLLATE utf8mb4_unicode_ci NOT NULL /* شرح: کلید شناسایی رویداد. */,
  `name_fa` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL /* شرح: نام به فارسی. */,
  `channel` varchar(20) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'email' /* شرح: کانال ارسال یا دریافت پیام. */,
  `subject_fa` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL /* شرح: موضوع پیام یا درخواست به فارسی. */,
  `body_html` longtext COLLATE utf8mb4_unicode_ci /* شرح: متن اصلی با قالب HTML. مقدار NULL مجاز است. */,
  `sms_text` text COLLATE utf8mb4_unicode_ci /* شرح: متن پیامک. مقدار NULL مجاز است. */,
  `is_active` tinyint(1) NOT NULL DEFAULT '1' /* شرح: وضعیت فعال‌بودن رکورد. */,
  `created_at` timestamp NULL DEFAULT NULL /* شرح: زمان ایجاد رکورد. مقدار NULL مجاز است. */,
  `updated_at` timestamp NULL DEFAULT NULL /* شرح: زمان آخرین ویرایش رکورد. مقدار NULL مجاز است. */,
  `deleted_at` timestamp NULL DEFAULT NULL /* شرح: زمان حذف نرم؛ NULL یعنی حذف نشده است. مقدار NULL مجاز است. */,
  PRIMARY KEY (`id`) /* شرح: کلید اصلی جدول «notification_templates» برای شناسایی یکتای رکورد. */,
  UNIQUE KEY `notification_templates_event_key_unique` (`event_key`) /* شرح: قید یکتایی روی «event_key» برای جلوگیری از تکرار. */
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
DROP TABLE IF EXISTS `notifications`;
CREATE TABLE `notifications` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT /* شرح: شناسه یکتای اعلان. */,
  `user_id` bigint unsigned DEFAULT NULL /* شرح: شناسه کاربر مرتبط. مقدار NULL مجاز است. */,
  `title_fa` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL /* شرح: عنوان به فارسی. */,
  `title_en` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL /* شرح: عنوان به انگلیسی. */,
  `body_fa` text COLLATE utf8mb4_unicode_ci NOT NULL /* شرح: متن اصلی به فارسی. */,
  `body_en` text COLLATE utf8mb4_unicode_ci NOT NULL /* شرح: متن اصلی به انگلیسی. */,
  `channel` varchar(20) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'in_app' /* شرح: کانال ارسال یا دریافت پیام. */,
  `is_read` tinyint(1) NOT NULL DEFAULT '0' /* شرح: وضعیت خوانده‌شدن پیام یا اعلان. */,
  `created_at` timestamp NULL DEFAULT NULL /* شرح: زمان ایجاد رکورد. مقدار NULL مجاز است. */,
  `updated_at` timestamp NULL DEFAULT NULL /* شرح: زمان آخرین ویرایش رکورد. مقدار NULL مجاز است. */,
  PRIMARY KEY (`id`) /* شرح: کلید اصلی جدول «notifications» برای شناسایی یکتای رکورد. */,
  KEY `notifications_created_at_index` (`created_at`) /* شرح: ایندکس روی «created_at» برای جست‌وجو و فیلتر سریع. */,
  KEY `notifications_user_created_at_index` (`user_id`,`created_at`) /* شرح: ایندکس روی «user_id», «created_at» برای جست‌وجو و فیلتر سریع. */,
  KEY `notifications_channel_index` (`channel`) /* شرح: ایندکس روی «channel» برای جست‌وجو و فیلتر سریع. */,
  KEY `notifications_is_read_index` (`is_read`) /* شرح: ایندکس روی «is_read» برای جست‌وجو و فیلتر سریع. */,
  CONSTRAINT `notifications_user_id_foreign` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE /* شرح: رابطهٔ «user_id» با جدول «users»؛ با حذف مقصد، رکورد وابسته نیز حذف می‌شود. */
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
DROP TABLE IF EXISTS `pages`;
CREATE TABLE `pages` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT /* شرح: شناسه یکتای صفحه. */,
  `slug` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL /* شرح: نامک کوتاه صفحه در نشانی وب. */,
  `title_fa` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL /* شرح: عنوان به فارسی. */,
  `title_en` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL /* شرح: عنوان به انگلیسی. */,
  `subtitle_fa` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL /* شرح: زیرعنوان به فارسی. مقدار NULL مجاز است. */,
  `subtitle_en` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL /* شرح: زیرعنوان به انگلیسی. مقدار NULL مجاز است. */,
  `content_fa` longtext COLLATE utf8mb4_unicode_ci NOT NULL /* شرح: محتوا به فارسی. */,
  `content_en` longtext COLLATE utf8mb4_unicode_ci /* شرح: محتوا به انگلیسی. مقدار NULL مجاز است. */,
  `meta_title` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL /* شرح: عنوان متا برای موتورهای جست‌وجو. مقدار NULL مجاز است. */,
  `meta_description` text COLLATE utf8mb4_unicode_ci /* شرح: توضیحات متا برای موتورهای جست‌وجو. مقدار NULL مجاز است. */,
  `metadata` json DEFAULT NULL /* شرح: فرادادهٔ تکمیلی رکورد. مقدار NULL مجاز است. */,
  `meta_title_en` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL /* شرح: عنوان متای انگلیسی برای موتورهای جست‌وجو. مقدار NULL مجاز است. */,
  `meta_description_en` text COLLATE utf8mb4_unicode_ci /* شرح: توضیحات متای انگلیسی برای موتورهای جست‌وجو. مقدار NULL مجاز است. */,
  `meta_image` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL /* شرح: تصویر شاخص برای اشتراک‌گذاری و نتایج جست‌وجو. مقدار NULL مجاز است. */,
  `canonical_url` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL /* شرح: نشانی اصلی و مرجع صفحه. مقدار NULL مجاز است. */,
  `created_at` timestamp NULL DEFAULT NULL /* شرح: زمان ایجاد رکورد. مقدار NULL مجاز است. */,
  `updated_at` timestamp NULL DEFAULT NULL /* شرح: زمان آخرین ویرایش رکورد. مقدار NULL مجاز است. */,
  `deleted_at` timestamp NULL DEFAULT NULL /* شرح: زمان حذف نرم؛ NULL یعنی حذف نشده است. مقدار NULL مجاز است. */,
  PRIMARY KEY (`id`) /* شرح: کلید اصلی جدول «pages» برای شناسایی یکتای رکورد. */,
  UNIQUE KEY `pages_slug_unique` (`slug`) /* شرح: قید یکتایی روی «slug» برای جلوگیری از تکرار. */
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
DROP TABLE IF EXISTS `partners`;
CREATE TABLE `partners` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT /* شرح: شناسه یکتای رکورد. */,
  `name_fa` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL /* شرح: نام به فارسی. */,
  `name_en` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL /* شرح: نام به انگلیسی. */,
  `logo_url` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL /* شرح: نشانی نشان. */,
  `sector_fa` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL /* شرح: حوزه به فارسی. مقدار NULL مجاز است. */,
  `sector_en` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL /* شرح: حوزه به انگلیسی. مقدار NULL مجاز است. */,
  `website` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL /* شرح: نشانی وب‌سایت. مقدار NULL مجاز است. */,
  `is_active` tinyint(1) NOT NULL DEFAULT '1' /* شرح: وضعیت فعال‌بودن رکورد. */,
  `created_at` timestamp NULL DEFAULT NULL /* شرح: زمان ایجاد رکورد. مقدار NULL مجاز است. */,
  `updated_at` timestamp NULL DEFAULT NULL /* شرح: زمان آخرین ویرایش رکورد. مقدار NULL مجاز است. */,
  `deleted_at` timestamp NULL DEFAULT NULL /* شرح: زمان حذف نرم؛ NULL یعنی حذف نشده است. مقدار NULL مجاز است. */,
  PRIMARY KEY (`id`) /* شرح: کلید اصلی جدول «partners» برای شناسایی یکتای رکورد. */,
  KEY `partners_is_active_index` (`is_active`) /* شرح: ایندکس روی «is_active» برای جست‌وجو و فیلتر سریع. */
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
DROP TABLE IF EXISTS `password_reset_tokens`;
CREATE TABLE `password_reset_tokens` (
  `email` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL /* شرح: نشانی ایمیل. */,
  `token` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL /* شرح: توکن دسترسی یا تأیید. */,
  `created_at` timestamp NULL DEFAULT NULL /* شرح: زمان ایجاد رکورد. مقدار NULL مجاز است. */,
  PRIMARY KEY (`email`) /* شرح: کلید اصلی جدول «password_reset_tokens» برای شناسایی یکتای رکورد. */
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
DROP TABLE IF EXISTS `permissions`;
CREATE TABLE `permissions` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT /* شرح: شناسه یکتای مجوز. */,
  `name` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL /* شرح: نام رکورد. */,
  `guard_name` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL /* شرح: نام محافظ. */,
  `created_at` timestamp NULL DEFAULT NULL /* شرح: زمان ایجاد رکورد. مقدار NULL مجاز است. */,
  `updated_at` timestamp NULL DEFAULT NULL /* شرح: زمان آخرین ویرایش رکورد. مقدار NULL مجاز است. */,
  PRIMARY KEY (`id`) /* شرح: کلید اصلی جدول «permissions» برای شناسایی یکتای رکورد. */,
  UNIQUE KEY `permissions_name_guard_name_unique` (`name`,`guard_name`) /* شرح: قید یکتایی روی «name», «guard_name» برای جلوگیری از تکرار. */
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
DROP TABLE IF EXISTS `personal_access_tokens`;
CREATE TABLE `personal_access_tokens` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT /* شرح: شناسه یکتای رکورد. */,
  `tokenable_type` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL /* شرح: نوع مدل دارنده توکن. */,
  `tokenable_id` bigint unsigned NOT NULL /* شرح: شناسه مدل دارنده توکن. */,
  `name` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL /* شرح: نام رکورد. */,
  `token` varchar(64) COLLATE utf8mb4_unicode_ci NOT NULL /* شرح: توکن دسترسی یا تأیید. */,
  `abilities` text COLLATE utf8mb4_unicode_ci /* شرح: فهرست مجوزهای دسترسی توکن. مقدار NULL مجاز است. */,
  `last_used_at` timestamp NULL DEFAULT NULL /* شرح: زمان آخرین استفاده. مقدار NULL مجاز است. */,
  `expires_at` timestamp NULL DEFAULT NULL /* شرح: زمان انقضای رکورد. مقدار NULL مجاز است. */,
  `created_at` timestamp NULL DEFAULT NULL /* شرح: زمان ایجاد رکورد. مقدار NULL مجاز است. */,
  `updated_at` timestamp NULL DEFAULT NULL /* شرح: زمان آخرین ویرایش رکورد. مقدار NULL مجاز است. */,
  PRIMARY KEY (`id`) /* شرح: کلید اصلی جدول «personal_access_tokens» برای شناسایی یکتای رکورد. */,
  UNIQUE KEY `personal_access_tokens_token_unique` (`token`) /* شرح: قید یکتایی روی «token» برای جلوگیری از تکرار. */,
  KEY `personal_access_tokens_tokenable_type_tokenable_id_index` (`tokenable_type`,`tokenable_id`) /* شرح: ایندکس روی «tokenable_type», «tokenable_id» برای جست‌وجو و فیلتر سریع. */
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
DROP TABLE IF EXISTS `photo_album_media`;
CREATE TABLE `photo_album_media` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT /* شرح: شناسه یکتای رکورد. */,
  `album_id` bigint unsigned NOT NULL /* شرح: شناسهٔ آلبوم. */,
  `media_id` bigint unsigned NOT NULL /* شرح: شناسهٔ رسانه. */,
  `sort_order` int unsigned NOT NULL DEFAULT '0' /* شرح: ترتیب نمایش. */,
  `created_at` timestamp NULL DEFAULT NULL /* شرح: زمان ایجاد رکورد. مقدار NULL مجاز است. */,
  `updated_at` timestamp NULL DEFAULT NULL /* شرح: زمان آخرین ویرایش رکورد. مقدار NULL مجاز است. */,
  PRIMARY KEY (`id`) /* شرح: کلید اصلی جدول «photo_album_media» برای شناسایی یکتای رکورد. */,
  UNIQUE KEY `photo_album_media_album_id_media_id_unique` (`album_id`,`media_id`) /* شرح: قید یکتایی روی «album_id», «media_id» برای جلوگیری از تکرار. */,
  KEY `photo_album_media_media_id_foreign` (`media_id`) /* شرح: ایندکس روی «media_id» برای جست‌وجو و فیلتر سریع. */,
  KEY `photo_album_media_album_id_sort_order_index` (`album_id`,`sort_order`) /* شرح: ایندکس روی «album_id», «sort_order» برای جست‌وجو و فیلتر سریع. */,
  CONSTRAINT `photo_album_media_album_id_foreign` FOREIGN KEY (`album_id`) REFERENCES `photo_albums` (`id`) ON DELETE CASCADE /* شرح: رابطهٔ «album_id» با جدول «photo_albums»؛ با حذف مقصد، رکورد وابسته نیز حذف می‌شود. */,
  CONSTRAINT `photo_album_media_media_id_foreign` FOREIGN KEY (`media_id`) REFERENCES `media_files` (`id`) ON DELETE CASCADE /* شرح: رابطهٔ «media_id» با جدول «media_files»؛ با حذف مقصد، رکورد وابسته نیز حذف می‌شود. */
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
DROP TABLE IF EXISTS `photo_albums`;
CREATE TABLE `photo_albums` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT /* شرح: شناسه یکتای آلبوم تصاویر. */,
  `title_fa` varchar(160) COLLATE utf8mb4_unicode_ci NOT NULL /* شرح: عنوان به فارسی. */,
  `title_en` varchar(160) COLLATE utf8mb4_unicode_ci NOT NULL /* شرح: عنوان به انگلیسی. */,
  `slug` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL /* شرح: نامک کوتاه صفحه در نشانی وب. */,
  `description_fa` text COLLATE utf8mb4_unicode_ci /* شرح: شرح به فارسی. مقدار NULL مجاز است. */,
  `description_en` text COLLATE utf8mb4_unicode_ci /* شرح: شرح به انگلیسی. مقدار NULL مجاز است. */,
  `cover_media_id` bigint unsigned DEFAULT NULL /* شرح: شناسهٔ رسانهٔ جلد مرتبط. مقدار NULL مجاز است. */,
  `layout` varchar(20) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'grid' /* شرح: چیدمان نمایشی محتوا. */,
  `gallery3d_settings` json DEFAULT NULL /* شرح: تنظیمات نمایش گالری سه‌بعدی. مقدار NULL مجاز است. */,
  `columns` tinyint unsigned NOT NULL DEFAULT '3' /* شرح: فهرست ستون‌های نمایشی جدول. */,
  `rows` tinyint unsigned NOT NULL DEFAULT '2' /* شرح: تعداد ردیف‌های نمایشی جدول. */,
  `transition` varchar(20) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'fade' /* شرح: نوع گذار میان اسلایدها. */,
  `interval_ms` smallint unsigned NOT NULL DEFAULT '5000' /* شرح: فاصله زمانی بر حسب میلی‌ثانیه. */,
  `image_effect` varchar(20) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'zoom' /* شرح: جلوهٔ نمایشی تصویر. */,
  `card_effect` varchar(20) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'lift' /* شرح: جلوهٔ نمایشی کارت. */,
  `sort_order` int unsigned NOT NULL DEFAULT '0' /* شرح: ترتیب نمایش. */,
  `is_active` tinyint(1) NOT NULL DEFAULT '1' /* شرح: وضعیت فعال‌بودن رکورد. */,
  `created_at` timestamp NULL DEFAULT NULL /* شرح: زمان ایجاد رکورد. مقدار NULL مجاز است. */,
  `updated_at` timestamp NULL DEFAULT NULL /* شرح: زمان آخرین ویرایش رکورد. مقدار NULL مجاز است. */,
  PRIMARY KEY (`id`) /* شرح: کلید اصلی جدول «photo_albums» برای شناسایی یکتای رکورد. */,
  UNIQUE KEY `photo_albums_slug_unique` (`slug`) /* شرح: قید یکتایی روی «slug» برای جلوگیری از تکرار. */,
  KEY `photo_albums_cover_media_id_foreign` (`cover_media_id`) /* شرح: ایندکس روی «cover_media_id» برای جست‌وجو و فیلتر سریع. */,
  KEY `photo_albums_is_active_sort_order_index` (`is_active`,`sort_order`) /* شرح: ایندکس روی «is_active», «sort_order» برای جست‌وجو و فیلتر سریع. */,
  KEY `photo_albums_is_active_index` (`is_active`) /* شرح: ایندکس روی «is_active» برای جست‌وجو و فیلتر سریع. */,
  CONSTRAINT `photo_albums_cover_media_id_foreign` FOREIGN KEY (`cover_media_id`) REFERENCES `media_files` (`id`) ON DELETE SET NULL /* شرح: رابطهٔ «cover_media_id» با جدول «media_files»؛ با حذف مقصد، شناسهٔ رابطه خالی (NULL) می‌شود. */
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
DROP TABLE IF EXISTS `product_documents`;
CREATE TABLE `product_documents` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT /* شرح: شناسه یکتای رکورد. */,
  `product_id` bigint unsigned NOT NULL /* شرح: شناسه محصول مرتبط. */,
  `title_fa` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL /* شرح: عنوان به فارسی. */,
  `title_en` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL /* شرح: عنوان به انگلیسی. */,
  `file_url` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL /* شرح: نشانی فایل. */,
  `file_type` varchar(20) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'pdf' /* شرح: نوع فایل. */,
  `requires_auth` tinyint(1) NOT NULL DEFAULT '0' /* شرح: نیاز یا عدم نیاز به احراز هویت برای دسترسی. */,
  `sort_order` int unsigned NOT NULL DEFAULT '0' /* شرح: ترتیب نمایش. */,
  `created_at` timestamp NULL DEFAULT NULL /* شرح: زمان ایجاد رکورد. مقدار NULL مجاز است. */,
  `updated_at` timestamp NULL DEFAULT NULL /* شرح: زمان آخرین ویرایش رکورد. مقدار NULL مجاز است. */,
  PRIMARY KEY (`id`) /* شرح: کلید اصلی جدول «product_documents» برای شناسایی یکتای رکورد. */,
  KEY `product_documents_product_id_foreign` (`product_id`) /* شرح: ایندکس روی «product_id» برای جست‌وجو و فیلتر سریع. */,
  CONSTRAINT `product_documents_product_id_foreign` FOREIGN KEY (`product_id`) REFERENCES `products` (`id`) ON DELETE CASCADE /* شرح: رابطهٔ «product_id» با جدول «products»؛ با حذف مقصد، رکورد وابسته نیز حذف می‌شود. */
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
DROP TABLE IF EXISTS `product_images`;
CREATE TABLE `product_images` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT /* شرح: شناسه یکتای رکورد. */,
  `product_id` bigint unsigned NOT NULL /* شرح: شناسه محصول مرتبط. */,
  `image_url` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL /* شرح: نشانی تصویر. */,
  `sort_order` int unsigned NOT NULL DEFAULT '0' /* شرح: ترتیب نمایش. */,
  `created_at` timestamp NULL DEFAULT NULL /* شرح: زمان ایجاد رکورد. مقدار NULL مجاز است. */,
  `updated_at` timestamp NULL DEFAULT NULL /* شرح: زمان آخرین ویرایش رکورد. مقدار NULL مجاز است. */,
  PRIMARY KEY (`id`) /* شرح: کلید اصلی جدول «product_images» برای شناسایی یکتای رکورد. */,
  KEY `product_images_product_id_foreign` (`product_id`) /* شرح: ایندکس روی «product_id» برای جست‌وجو و فیلتر سریع. */,
  CONSTRAINT `product_images_product_id_foreign` FOREIGN KEY (`product_id`) REFERENCES `products` (`id`) ON DELETE CASCADE /* شرح: رابطهٔ «product_id» با جدول «products»؛ با حذف مقصد، رکورد وابسته نیز حذف می‌شود. */
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
DROP TABLE IF EXISTS `product_videos`;
CREATE TABLE `product_videos` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT /* شرح: شناسه یکتای رکورد. */,
  `product_id` bigint unsigned NOT NULL /* شرح: شناسه محصول مرتبط. */,
  `video_url` varchar(500) COLLATE utf8mb4_unicode_ci NOT NULL /* شرح: نشانی ویدئو. */,
  `sort_order` int unsigned NOT NULL DEFAULT '0' /* شرح: ترتیب نمایش. */,
  `created_at` timestamp NULL DEFAULT NULL /* شرح: زمان ایجاد رکورد. مقدار NULL مجاز است. */,
  `updated_at` timestamp NULL DEFAULT NULL /* شرح: زمان آخرین ویرایش رکورد. مقدار NULL مجاز است. */,
  PRIMARY KEY (`id`) /* شرح: کلید اصلی جدول «product_videos» برای شناسایی یکتای رکورد. */,
  KEY `product_videos_product_id_foreign` (`product_id`) /* شرح: ایندکس روی «product_id» برای جست‌وجو و فیلتر سریع. */,
  CONSTRAINT `product_videos_product_id_foreign` FOREIGN KEY (`product_id`) REFERENCES `products` (`id`) ON DELETE CASCADE /* شرح: رابطهٔ «product_id» با جدول «products»؛ با حذف مقصد، رکورد وابسته نیز حذف می‌شود. */
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
DROP TABLE IF EXISTS `products`;
CREATE TABLE `products` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT /* شرح: شناسه یکتای محصول. */,
  `slug` varchar(120) COLLATE utf8mb4_unicode_ci NOT NULL /* شرح: نامک کوتاه صفحه در نشانی وب. */,
  `name_fa` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL /* شرح: نام به فارسی. */,
  `name_en` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL /* شرح: نام به انگلیسی. */,
  `category_fa` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL /* شرح: دسته‌بندی به فارسی. */,
  `category_en` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL /* شرح: دسته‌بندی به انگلیسی. */,
  `model_code` varchar(80) COLLATE utf8mb4_unicode_ci NOT NULL /* شرح: کد مدل محصول یا دستگاه. */,
  `pressure_rating` varchar(60) COLLATE utf8mb4_unicode_ci DEFAULT NULL /* شرح: رده فشار قابل‌تحمل. مقدار NULL مجاز است. */,
  `standard` varchar(120) COLLATE utf8mb4_unicode_ci NOT NULL /* شرح: استاندارد مرتبط با محصول یا تجهیز. */,
  `summary_fa` text COLLATE utf8mb4_unicode_ci NOT NULL /* شرح: خلاصه به فارسی. */,
  `summary_en` text COLLATE utf8mb4_unicode_ci /* شرح: خلاصه به انگلیسی. مقدار NULL مجاز است. */,
  `specs` json DEFAULT NULL /* شرح: مشخصات فنی محصول یا تجهیز. مقدار NULL مجاز است. */,
  `specs_en` json DEFAULT NULL /* شرح: مشخصات فنی به انگلیسی. مقدار NULL مجاز است. */,
  `image_url` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL /* شرح: نشانی تصویر. */,
  `catalog_url` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL /* شرح: نشانی فهرست محصولات. مقدار NULL مجاز است. */,
  `created_at` timestamp NULL DEFAULT NULL /* شرح: زمان ایجاد رکورد. مقدار NULL مجاز است. */,
  `updated_at` timestamp NULL DEFAULT NULL /* شرح: زمان آخرین ویرایش رکورد. مقدار NULL مجاز است. */,
  `deleted_at` timestamp NULL DEFAULT NULL /* شرح: زمان حذف نرم؛ NULL یعنی حذف نشده است. مقدار NULL مجاز است. */,
  `category_id` bigint unsigned DEFAULT NULL /* شرح: شناسه دسته‌بندی مرتبط. مقدار NULL مجاز است. */,
  PRIMARY KEY (`id`) /* شرح: کلید اصلی جدول «products» برای شناسایی یکتای رکورد. */,
  UNIQUE KEY `products_slug_unique` (`slug`) /* شرح: قید یکتایی روی «slug» برای جلوگیری از تکرار. */,
  KEY `products_category_fa_index` (`category_fa`) /* شرح: ایندکس روی «category_fa» برای جست‌وجو و فیلتر سریع. */,
  KEY `products_model_code_index` (`model_code`) /* شرح: ایندکس روی «model_code» برای جست‌وجو و فیلتر سریع. */,
  KEY `products_category_id_foreign` (`category_id`) /* شرح: ایندکس روی «category_id» برای جست‌وجو و فیلتر سریع. */,
  CONSTRAINT `products_category_id_foreign` FOREIGN KEY (`category_id`) REFERENCES `categories` (`id`) ON DELETE SET NULL /* شرح: رابطهٔ «category_id» با جدول «categories»؛ با حذف مقصد، شناسهٔ رابطه خالی (NULL) می‌شود. */
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
DROP TABLE IF EXISTS `project_documents`;
CREATE TABLE `project_documents` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT /* شرح: شناسه یکتای رکورد. */,
  `project_id` bigint unsigned NOT NULL /* شرح: شناسه پروژه مرتبط. */,
  `title_fa` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL /* شرح: عنوان به فارسی. */,
  `title_en` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL /* شرح: عنوان به انگلیسی. */,
  `file_url` varchar(500) COLLATE utf8mb4_unicode_ci NOT NULL /* شرح: نشانی فایل. */,
  `file_type` varchar(20) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'pdf' /* شرح: نوع فایل. */,
  `requires_auth` tinyint(1) NOT NULL DEFAULT '0' /* شرح: نیاز یا عدم نیاز به احراز هویت برای دسترسی. */,
  `created_at` timestamp NULL DEFAULT NULL /* شرح: زمان ایجاد رکورد. مقدار NULL مجاز است. */,
  `updated_at` timestamp NULL DEFAULT NULL /* شرح: زمان آخرین ویرایش رکورد. مقدار NULL مجاز است. */,
  PRIMARY KEY (`id`) /* شرح: کلید اصلی جدول «project_documents» برای شناسایی یکتای رکورد. */,
  KEY `project_documents_project_id_foreign` (`project_id`) /* شرح: ایندکس روی «project_id» برای جست‌وجو و فیلتر سریع. */,
  CONSTRAINT `project_documents_project_id_foreign` FOREIGN KEY (`project_id`) REFERENCES `projects` (`id`) ON DELETE CASCADE /* شرح: رابطهٔ «project_id» با جدول «projects»؛ با حذف مقصد، رکورد وابسته نیز حذف می‌شود. */
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
DROP TABLE IF EXISTS `project_images`;
CREATE TABLE `project_images` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT /* شرح: شناسه یکتای رکورد. */,
  `project_id` bigint unsigned NOT NULL /* شرح: شناسه پروژه مرتبط. */,
  `image_url` varchar(500) COLLATE utf8mb4_unicode_ci NOT NULL /* شرح: نشانی تصویر. */,
  `sort_order` int unsigned NOT NULL DEFAULT '0' /* شرح: ترتیب نمایش. */,
  `created_at` timestamp NULL DEFAULT NULL /* شرح: زمان ایجاد رکورد. مقدار NULL مجاز است. */,
  `updated_at` timestamp NULL DEFAULT NULL /* شرح: زمان آخرین ویرایش رکورد. مقدار NULL مجاز است. */,
  PRIMARY KEY (`id`) /* شرح: کلید اصلی جدول «project_images» برای شناسایی یکتای رکورد. */,
  KEY `project_images_project_id_foreign` (`project_id`) /* شرح: ایندکس روی «project_id» برای جست‌وجو و فیلتر سریع. */,
  CONSTRAINT `project_images_project_id_foreign` FOREIGN KEY (`project_id`) REFERENCES `projects` (`id`) ON DELETE CASCADE /* شرح: رابطهٔ «project_id» با جدول «projects»؛ با حذف مقصد، رکورد وابسته نیز حذف می‌شود. */
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
DROP TABLE IF EXISTS `project_videos`;
CREATE TABLE `project_videos` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT /* شرح: شناسه یکتای رکورد. */,
  `project_id` bigint unsigned NOT NULL /* شرح: شناسه پروژه مرتبط. */,
  `video_url` varchar(500) COLLATE utf8mb4_unicode_ci NOT NULL /* شرح: نشانی ویدئو. */,
  `sort_order` int unsigned NOT NULL DEFAULT '0' /* شرح: ترتیب نمایش. */,
  `created_at` timestamp NULL DEFAULT NULL /* شرح: زمان ایجاد رکورد. مقدار NULL مجاز است. */,
  `updated_at` timestamp NULL DEFAULT NULL /* شرح: زمان آخرین ویرایش رکورد. مقدار NULL مجاز است. */,
  PRIMARY KEY (`id`) /* شرح: کلید اصلی جدول «project_videos» برای شناسایی یکتای رکورد. */,
  KEY `project_videos_project_id_foreign` (`project_id`) /* شرح: ایندکس روی «project_id» برای جست‌وجو و فیلتر سریع. */,
  CONSTRAINT `project_videos_project_id_foreign` FOREIGN KEY (`project_id`) REFERENCES `projects` (`id`) ON DELETE CASCADE /* شرح: رابطهٔ «project_id» با جدول «projects»؛ با حذف مقصد، رکورد وابسته نیز حذف می‌شود. */
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
DROP TABLE IF EXISTS `projects`;
CREATE TABLE `projects` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT /* شرح: شناسه یکتای پروژه. */,
  `slug` varchar(160) COLLATE utf8mb4_unicode_ci NOT NULL /* شرح: نامک کوتاه صفحه در نشانی وب. */,
  `title_fa` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL /* شرح: عنوان به فارسی. */,
  `title_en` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL /* شرح: عنوان به انگلیسی. */,
  `category_id` bigint unsigned NOT NULL /* شرح: شناسه دسته‌بندی مرتبط. */,
  `client_name_fa` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL /* شرح: نام کارفرما به فارسی. */,
  `client_name_en` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL /* شرح: نام کارفرما به انگلیسی. */,
  `contract_number` varchar(120) COLLATE utf8mb4_unicode_ci NOT NULL /* شرح: شماره قرارداد. */,
  `contract_type_fa` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL /* شرح: نوع قرارداد به فارسی. مقدار NULL مجاز است. */,
  `contract_type_en` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL /* شرح: نوع قرارداد به انگلیسی. مقدار NULL مجاز است. */,
  `location_fa` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL /* شرح: موقعیت مکانی به فارسی. مقدار NULL مجاز است. */,
  `location_en` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL /* شرح: موقعیت مکانی به انگلیسی. مقدار NULL مجاز است. */,
  `year` smallint unsigned NOT NULL /* شرح: سال مرتبط با رکورد. */,
  `status` varchar(32) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'completed' /* شرح: وضعیت فعلی رکورد. */,
  `summary_fa` text COLLATE utf8mb4_unicode_ci NOT NULL /* شرح: خلاصه به فارسی. */,
  `summary_en` text COLLATE utf8mb4_unicode_ci /* شرح: خلاصه به انگلیسی. مقدار NULL مجاز است. */,
  `description_fa` longtext COLLATE utf8mb4_unicode_ci /* شرح: شرح به فارسی. مقدار NULL مجاز است. */,
  `description_en` longtext COLLATE utf8mb4_unicode_ci /* شرح: شرح به انگلیسی. مقدار NULL مجاز است. */,
  `standards` json DEFAULT NULL /* شرح: فهرست استانداردهای مرتبط با محصول یا تجهیز. مقدار NULL مجاز است. */,
  `cover_image` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL /* شرح: نشانی تصویر جلد. */,
  `is_featured` tinyint(1) NOT NULL DEFAULT '0' /* شرح: وضعیت ویژه‌بودن محتوا. */,
  `created_at` timestamp NULL DEFAULT NULL /* شرح: زمان ایجاد رکورد. مقدار NULL مجاز است. */,
  `updated_at` timestamp NULL DEFAULT NULL /* شرح: زمان آخرین ویرایش رکورد. مقدار NULL مجاز است. */,
  `deleted_at` timestamp NULL DEFAULT NULL /* شرح: زمان حذف نرم؛ NULL یعنی حذف نشده است. مقدار NULL مجاز است. */,
  PRIMARY KEY (`id`) /* شرح: کلید اصلی جدول «projects» برای شناسایی یکتای رکورد. */,
  UNIQUE KEY `projects_slug_unique` (`slug`) /* شرح: قید یکتایی روی «slug» برای جلوگیری از تکرار. */,
  KEY `projects_category_year_index` (`category_id`,`year`) /* شرح: ایندکس روی «category_id», «year» برای جست‌وجو و فیلتر سریع. */,
  KEY `projects_status_year_index` (`status`,`year`) /* شرح: ایندکس روی «status», «year» برای جست‌وجو و فیلتر سریع. */,
  KEY `projects_location_fa_index` (`location_fa`) /* شرح: ایندکس روی «location_fa» برای جست‌وجو و فیلتر سریع. */,
  KEY `projects_location_en_index` (`location_en`) /* شرح: ایندکس روی «location_en» برای جست‌وجو و فیلتر سریع. */,
  KEY `projects_contract_type_fa_index` (`contract_type_fa`) /* شرح: ایندکس روی «contract_type_fa» برای جست‌وجو و فیلتر سریع. */,
  KEY `projects_contract_type_en_index` (`contract_type_en`) /* شرح: ایندکس روی «contract_type_en» برای جست‌وجو و فیلتر سریع. */,
  KEY `projects_client_name_fa_index` (`client_name_fa`) /* شرح: ایندکس روی «client_name_fa» برای جست‌وجو و فیلتر سریع. */,
  KEY `projects_contract_number_index` (`contract_number`) /* شرح: ایندکس روی «contract_number» برای جست‌وجو و فیلتر سریع. */,
  KEY `projects_year_index` (`year`) /* شرح: ایندکس روی «year» برای جست‌وجو و فیلتر سریع. */,
  KEY `projects_status_index` (`status`) /* شرح: ایندکس روی «status» برای جست‌وجو و فیلتر سریع. */,
  KEY `projects_is_featured_index` (`is_featured`) /* شرح: ایندکس روی «is_featured» برای جست‌وجو و فیلتر سریع. */,
  CONSTRAINT `projects_category_id_foreign` FOREIGN KEY (`category_id`) REFERENCES `categories` (`id`) ON DELETE RESTRICT /* شرح: رابطهٔ «category_id» با جدول «categories»؛ حذف مقصد تا زمان وجود این وابستگی محدود است. */
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
DROP TABLE IF EXISTS `role_has_permissions`;
CREATE TABLE `role_has_permissions` (
  `permission_id` bigint unsigned NOT NULL /* شرح: شناسهٔ مجوز. */,
  `role_id` bigint unsigned NOT NULL /* شرح: شناسهٔ نقش. */,
  PRIMARY KEY (`permission_id`,`role_id`) /* شرح: کلید اصلی جدول «role_has_permissions» برای شناسایی یکتای رکورد. */,
  KEY `role_has_permissions_role_id_foreign` (`role_id`) /* شرح: ایندکس روی «role_id» برای جست‌وجو و فیلتر سریع. */,
  CONSTRAINT `role_has_permissions_permission_id_foreign` FOREIGN KEY (`permission_id`) REFERENCES `permissions` (`id`) ON DELETE CASCADE /* شرح: رابطهٔ «permission_id» با جدول «permissions»؛ با حذف مقصد، رکورد وابسته نیز حذف می‌شود. */,
  CONSTRAINT `role_has_permissions_role_id_foreign` FOREIGN KEY (`role_id`) REFERENCES `roles` (`id`) ON DELETE CASCADE /* شرح: رابطهٔ «role_id» با جدول «roles»؛ با حذف مقصد، رکورد وابسته نیز حذف می‌شود. */
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
DROP TABLE IF EXISTS `roles`;
CREATE TABLE `roles` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT /* شرح: شناسه یکتای نقش. */,
  `name` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL /* شرح: نام رکورد. */,
  `label_fa` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL /* شرح: برچسب به فارسی. مقدار NULL مجاز است. */,
  `label_en` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL /* شرح: برچسب به انگلیسی. مقدار NULL مجاز است. */,
  `guard_name` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL /* شرح: نام محافظ. */,
  `created_at` timestamp NULL DEFAULT NULL /* شرح: زمان ایجاد رکورد. مقدار NULL مجاز است. */,
  `updated_at` timestamp NULL DEFAULT NULL /* شرح: زمان آخرین ویرایش رکورد. مقدار NULL مجاز است. */,
  PRIMARY KEY (`id`) /* شرح: کلید اصلی جدول «roles» برای شناسایی یکتای رکورد. */,
  UNIQUE KEY `roles_name_guard_name_unique` (`name`,`guard_name`) /* شرح: قید یکتایی روی «name», «guard_name» برای جلوگیری از تکرار. */
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
DROP TABLE IF EXISTS `services`;
CREATE TABLE `services` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT /* شرح: شناسه یکتای رکورد. */,
  `slug` varchar(120) COLLATE utf8mb4_unicode_ci NOT NULL /* شرح: نامک کوتاه صفحه در نشانی وب. */,
  `title_fa` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL /* شرح: عنوان به فارسی. */,
  `title_en` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL /* شرح: عنوان به انگلیسی. */,
  `summary_fa` text COLLATE utf8mb4_unicode_ci NOT NULL /* شرح: خلاصه به فارسی. */,
  `summary_en` text COLLATE utf8mb4_unicode_ci /* شرح: خلاصه به انگلیسی. مقدار NULL مجاز است. */,
  `description_fa` longtext COLLATE utf8mb4_unicode_ci /* شرح: شرح به فارسی. مقدار NULL مجاز است. */,
  `description_en` longtext COLLATE utf8mb4_unicode_ci /* شرح: شرح به انگلیسی. مقدار NULL مجاز است. */,
  `icon` varchar(60) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'Settings' /* شرح: نام یا مسیر نماد نمایشی. */,
  `image_url` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL /* شرح: نشانی تصویر. */,
  `sort_order` int unsigned NOT NULL DEFAULT '0' /* شرح: ترتیب نمایش. */,
  `created_at` timestamp NULL DEFAULT NULL /* شرح: زمان ایجاد رکورد. مقدار NULL مجاز است. */,
  `updated_at` timestamp NULL DEFAULT NULL /* شرح: زمان آخرین ویرایش رکورد. مقدار NULL مجاز است. */,
  `deleted_at` timestamp NULL DEFAULT NULL /* شرح: زمان حذف نرم؛ NULL یعنی حذف نشده است. مقدار NULL مجاز است. */,
  PRIMARY KEY (`id`) /* شرح: کلید اصلی جدول «services» برای شناسایی یکتای رکورد. */,
  UNIQUE KEY `services_slug_unique` (`slug`) /* شرح: قید یکتایی روی «slug» برای جلوگیری از تکرار. */,
  KEY `services_sort_order_index` (`sort_order`) /* شرح: ایندکس روی «sort_order» برای جست‌وجو و فیلتر سریع. */
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
DROP TABLE IF EXISTS `sessions`;
CREATE TABLE `sessions` (
  `id` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL /* شرح: شناسه یکتای نشست. */,
  `user_id` bigint unsigned DEFAULT NULL /* شرح: شناسه کاربر مرتبط. مقدار NULL مجاز است. */,
  `ip_address` varchar(45) COLLATE utf8mb4_unicode_ci DEFAULT NULL /* شرح: نشانی IP درخواست‌دهنده. مقدار NULL مجاز است. */,
  `user_agent` text COLLATE utf8mb4_unicode_ci /* شرح: مشخصات مرورگر و دستگاه درخواست‌دهنده. مقدار NULL مجاز است. */,
  `payload` longtext COLLATE utf8mb4_unicode_ci NOT NULL /* شرح: داده‌های ذخیره‌شده برای پردازش. */,
  `last_activity` int NOT NULL /* شرح: زمان یا شرح آخرین فعالیت. */,
  PRIMARY KEY (`id`) /* شرح: کلید اصلی جدول «sessions» برای شناسایی یکتای رکورد. */,
  KEY `sessions_user_id_index` (`user_id`) /* شرح: ایندکس روی «user_id» برای جست‌وجو و فیلتر سریع. */,
  KEY `sessions_last_activity_index` (`last_activity`) /* شرح: ایندکس روی «last_activity» برای جست‌وجو و فیلتر سریع. */
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
DROP TABLE IF EXISTS `settings`;
CREATE TABLE `settings` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT /* شرح: شناسه یکتای تنظیم. */,
  `group` varchar(64) COLLATE utf8mb4_unicode_ci NOT NULL /* شرح: گروه تنظیم یا دسته‌بندی. */,
  `key` varchar(120) COLLATE utf8mb4_unicode_ci NOT NULL /* شرح: کلید دسترسی به داده یا تنظیم ذخیره‌شده. */,
  `value` text COLLATE utf8mb4_unicode_ci /* شرح: مقدار ذخیره‌شده. مقدار NULL مجاز است. */,
  `is_encrypted` tinyint(1) NOT NULL DEFAULT '0' /* شرح: وضعیت رمزگذاری مقدار ذخیره‌شده. */,
  `created_at` timestamp NULL DEFAULT NULL /* شرح: زمان ایجاد رکورد. مقدار NULL مجاز است. */,
  `updated_at` timestamp NULL DEFAULT NULL /* شرح: زمان آخرین ویرایش رکورد. مقدار NULL مجاز است. */,
  PRIMARY KEY (`id`) /* شرح: کلید اصلی جدول «settings» برای شناسایی یکتای رکورد. */,
  UNIQUE KEY `settings_key_unique` (`key`) /* شرح: قید یکتایی روی «key» برای جلوگیری از تکرار. */,
  KEY `settings_group_index` (`group`) /* شرح: ایندکس روی «group» برای جست‌وجو و فیلتر سریع. */
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
DROP TABLE IF EXISTS `site_daily_page_views`;
CREATE TABLE `site_daily_page_views` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT /* شرح: شناسه یکتای رکورد. */,
  `view_date` date NOT NULL /* شرح: تاریخ بازدید. */,
  `path` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL /* شرح: مسیر URL صفحهٔ بازدیدشده. */,
  `views` bigint unsigned NOT NULL DEFAULT '0' /* شرح: تعداد بازدیدهای محتوا. */,
  `created_at` timestamp NULL DEFAULT NULL /* شرح: زمان ایجاد رکورد. مقدار NULL مجاز است. */,
  `updated_at` timestamp NULL DEFAULT NULL /* شرح: زمان آخرین ویرایش رکورد. مقدار NULL مجاز است. */,
  PRIMARY KEY (`id`) /* شرح: کلید اصلی جدول «site_daily_page_views» برای شناسایی یکتای رکورد. */,
  UNIQUE KEY `site_daily_page_views_view_date_path_unique` (`view_date`,`path`) /* شرح: قید یکتایی روی «view_date», «path» برای جلوگیری از تکرار. */,
  KEY `site_daily_page_views_view_date_index` (`view_date`) /* شرح: ایندکس روی «view_date» برای جست‌وجو و فیلتر سریع. */
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
DROP TABLE IF EXISTS `sliders`;
CREATE TABLE `sliders` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT /* شرح: شناسه یکتای رکورد. */,
  `key` varchar(60) COLLATE utf8mb4_unicode_ci NOT NULL /* شرح: کلید دسترسی به داده یا تنظیم ذخیره‌شده. */,
  `title_fa` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL /* شرح: عنوان به فارسی. */,
  `title_en` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL /* شرح: عنوان به انگلیسی. */,
  `page_slug` varchar(80) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'home' /* شرح: نامک صفحه در نشانی وب. */,
  `is_active` tinyint(1) NOT NULL DEFAULT '1' /* شرح: وضعیت فعال‌بودن رکورد. */,
  `created_at` timestamp NULL DEFAULT NULL /* شرح: زمان ایجاد رکورد. مقدار NULL مجاز است. */,
  `updated_at` timestamp NULL DEFAULT NULL /* شرح: زمان آخرین ویرایش رکورد. مقدار NULL مجاز است. */,
  `pause_on_hover` tinyint(1) NOT NULL DEFAULT '1' /* شرح: توقف پخش هنگام اشاره روی اسلایدر. */,
  PRIMARY KEY (`id`) /* شرح: کلید اصلی جدول «sliders» برای شناسایی یکتای رکورد. */,
  UNIQUE KEY `sliders_key_unique` (`key`) /* شرح: قید یکتایی روی «key» برای جلوگیری از تکرار. */
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
DROP TABLE IF EXISTS `slides`;
CREATE TABLE `slides` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT /* شرح: شناسه یکتای اسلاید. */,
  `slider_id` bigint unsigned NOT NULL /* شرح: شناسهٔ اسلایدر. */,
  `title_fa` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL /* شرح: عنوان به فارسی. */,
  `title_en` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL /* شرح: عنوان به انگلیسی. */,
  `subtitle_fa` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL /* شرح: زیرعنوان به فارسی. مقدار NULL مجاز است. */,
  `subtitle_en` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL /* شرح: زیرعنوان به انگلیسی. مقدار NULL مجاز است. */,
  `cta_text_fa` varchar(120) COLLATE utf8mb4_unicode_ci DEFAULT NULL /* شرح: متن دکمهٔ فراخوان به فارسی. مقدار NULL مجاز است. */,
  `cta_text_en` varchar(120) COLLATE utf8mb4_unicode_ci DEFAULT NULL /* شرح: متن دکمهٔ فراخوان به انگلیسی. مقدار NULL مجاز است. */,
  `cta_link` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT '/projects' /* شرح: نشانی مقصد دکمهٔ فراخوان. */,
  `media_type` varchar(16) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'image' /* شرح: نوع رسانه. */,
  `desktop_media` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL /* شرح: رسانهٔ مورد استفاده در نمایشگر دسکتاپ. */,
  `mobile_media` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL /* شرح: رسانهٔ مورد استفاده در نمایشگر موبایل. مقدار NULL مجاز است. */,
  `text_position` varchar(16) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'right' /* شرح: موقعیت متن. */,
  `text_color` varchar(20) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT '#FFFFFF' /* شرح: رنگ متن. */,
  `button_color` varchar(20) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT '#B91C1C' /* شرح: رنگ دکمه. */,
  `overlay_gradient` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL /* شرح: گرادیان لایهٔ پوشاننده تصویر. مقدار NULL مجاز است. */,
  `duration_ms` int unsigned NOT NULL DEFAULT '6000' /* شرح: مدت زمان بر حسب میلی‌ثانیه. */,
  `effect` varchar(32) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'ken-burns' /* شرح: جلوهٔ نمایشی مورد استفاده. */,
  `text_animation` varchar(32) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'fade-up' /* شرح: نوع انیمیشن متن. */,
  `particles_enabled` tinyint(1) NOT NULL DEFAULT '1' /* شرح: وضعیت فعال‌بودن ذرات. */,
  `sort_order` int unsigned NOT NULL DEFAULT '0' /* شرح: ترتیب نمایش. */,
  `is_active` tinyint(1) NOT NULL DEFAULT '1' /* شرح: وضعیت فعال‌بودن رکورد. */,
  `created_at` timestamp NULL DEFAULT NULL /* شرح: زمان ایجاد رکورد. مقدار NULL مجاز است. */,
  `updated_at` timestamp NULL DEFAULT NULL /* شرح: زمان آخرین ویرایش رکورد. مقدار NULL مجاز است. */,
  `deleted_at` timestamp NULL DEFAULT NULL /* شرح: زمان حذف نرم؛ NULL یعنی حذف نشده است. مقدار NULL مجاز است. */,
  `transition_duration_ms` int unsigned NOT NULL DEFAULT '1800' /* شرح: مدت گذار میان اسلایدها بر حسب میلی‌ثانیه. */,
  `media_fit` varchar(16) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'cover' /* شرح: روش جای‌گیری رسانه در قاب. */,
  `media_position` varchar(16) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'center' /* شرح: موقعیت رسانه. */,
  `mobile_media_type` varchar(16) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'image' /* شرح: نوع موبایل رسانه. */,
  `mobile_media_fit` varchar(16) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'cover' /* شرح: روش جای‌گیری رسانه در نمایشگر موبایل. */,
  `mobile_media_position` varchar(16) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'center' /* شرح: موقعیت موبایل رسانه. */,
  `particles_position` varchar(8) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'over' /* شرح: موقعیت ذرات. */,
  `subtitle_color` varchar(20) COLLATE utf8mb4_unicode_ci DEFAULT NULL /* شرح: رنگ زیرعنوان. مقدار NULL مجاز است. */,
  `text_border_enabled` tinyint(1) NOT NULL DEFAULT '0' /* شرح: وضعیت نمایش حاشیه دور متن. */,
  `text_border_color` varchar(20) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT '#FFFFFF' /* شرح: رنگ حاشیهٔ متن. */,
  `text_border_width` tinyint unsigned NOT NULL DEFAULT '1' /* شرح: ضخامت حاشیهٔ متن بر حسب پیکسل. */,
  `button_text_color` varchar(20) COLLATE utf8mb4_unicode_ci DEFAULT NULL /* شرح: رنگ متن دکمه. مقدار NULL مجاز است. */,
  `media_loop` tinyint(1) NOT NULL DEFAULT '1' /* شرح: تکرار خودکار پخش رسانه. */,
  PRIMARY KEY (`id`) /* شرح: کلید اصلی جدول «slides» برای شناسایی یکتای رکورد. */,
  KEY `slides_slider_id_foreign` (`slider_id`) /* شرح: ایندکس روی «slider_id» برای جست‌وجو و فیلتر سریع. */,
  KEY `slides_sort_order_index` (`sort_order`) /* شرح: ایندکس روی «sort_order» برای جست‌وجو و فیلتر سریع. */,
  KEY `slides_is_active_index` (`is_active`) /* شرح: ایندکس روی «is_active» برای جست‌وجو و فیلتر سریع. */,
  CONSTRAINT `slides_slider_id_foreign` FOREIGN KEY (`slider_id`) REFERENCES `sliders` (`id`) ON DELETE CASCADE /* شرح: رابطهٔ «slider_id» با جدول «sliders»؛ با حذف مقصد، رکورد وابسته نیز حذف می‌شود. */
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
DROP TABLE IF EXISTS `sms_provider_settings`;
CREATE TABLE `sms_provider_settings` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT /* شرح: شناسه یکتای رکورد. */,
  `provider` varchar(40) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'kavenegar' /* شرح: نام سرویس‌دهنده یا ارائه‌دهنده. */,
  `api_key_encrypted` text COLLATE utf8mb4_unicode_ci /* شرح: کلید API پس از رمزگذاری. مقدار NULL مجاز است. */,
  `sender_line` varchar(40) COLLATE utf8mb4_unicode_ci DEFAULT NULL /* شرح: شماره یا خط فرستنده. مقدار NULL مجاز است. */,
  `enabled` tinyint(1) NOT NULL DEFAULT '0' /* شرح: وضعیت فعال‌بودن قابلیت. */,
  `created_at` timestamp NULL DEFAULT NULL /* شرح: زمان ایجاد رکورد. مقدار NULL مجاز است. */,
  `updated_at` timestamp NULL DEFAULT NULL /* شرح: زمان آخرین ویرایش رکورد. مقدار NULL مجاز است. */,
  PRIMARY KEY (`id`) /* شرح: کلید اصلی جدول «sms_provider_settings» برای شناسایی یکتای رکورد. */
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
DROP TABLE IF EXISTS `team_members`;
CREATE TABLE `team_members` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT /* شرح: شناسه یکتای عضو تیم. */,
  `department_id` bigint unsigned DEFAULT NULL /* شرح: شناسه واحد سازمانی مرتبط. مقدار NULL مجاز است. */,
  `name_fa` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL /* شرح: نام به فارسی. */,
  `name_en` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL /* شرح: نام به انگلیسی. */,
  `role_fa` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL /* شرح: نقش به فارسی. */,
  `role_en` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL /* شرح: نقش به انگلیسی. */,
  `experience_years` smallint unsigned NOT NULL DEFAULT '5' /* شرح: سابقهٔ کاری بر حسب سال. */,
  `email` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL /* شرح: نشانی ایمیل. مقدار NULL مجاز است. */,
  `phone` varchar(30) COLLATE utf8mb4_unicode_ci DEFAULT NULL /* شرح: شماره تلفن. مقدار NULL مجاز است. */,
  `avatar_url` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL /* شرح: نشانی تصویر پروفایل. مقدار NULL مجاز است. */,
  `sort_order` int unsigned NOT NULL DEFAULT '0' /* شرح: ترتیب نمایش. */,
  `created_at` timestamp NULL DEFAULT NULL /* شرح: زمان ایجاد رکورد. مقدار NULL مجاز است. */,
  `updated_at` timestamp NULL DEFAULT NULL /* شرح: زمان آخرین ویرایش رکورد. مقدار NULL مجاز است. */,
  `deleted_at` timestamp NULL DEFAULT NULL /* شرح: زمان حذف نرم؛ NULL یعنی حذف نشده است. مقدار NULL مجاز است. */,
  `source_key` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL /* شرح: کلید شناسایی منبع داده. مقدار NULL مجاز است. */,
  PRIMARY KEY (`id`) /* شرح: کلید اصلی جدول «team_members» برای شناسایی یکتای رکورد. */,
  UNIQUE KEY `team_members_source_key_unique` (`source_key`) /* شرح: قید یکتایی روی «source_key» برای جلوگیری از تکرار. */,
  KEY `team_members_dept_sort_idx` (`department_id`,`sort_order`) /* شرح: ایندکس روی «department_id», «sort_order» برای جست‌وجو و فیلتر سریع. */,
  CONSTRAINT `team_members_department_id_foreign` FOREIGN KEY (`department_id`) REFERENCES `departments` (`id`) ON DELETE SET NULL /* شرح: رابطهٔ «department_id» با جدول «departments»؛ با حذف مقصد، شناسهٔ رابطه خالی (NULL) می‌شود. */
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
DROP TABLE IF EXISTS `theme_presets`;
CREATE TABLE `theme_presets` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT /* شرح: شناسه یکتای رکورد. */,
  `slug` varchar(80) COLLATE utf8mb4_unicode_ci NOT NULL /* شرح: نامک کوتاه صفحه در نشانی وب. */,
  `name_fa` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL /* شرح: نام به فارسی. */,
  `name_en` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL /* شرح: نام به انگلیسی. */,
  `is_default` tinyint(1) NOT NULL DEFAULT '0' /* شرح: وضعیت پیش‌فرض. */,
  `design_style` varchar(20) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'modern' /* شرح: سبک طراحی رابط. */,
  `button_shape` varchar(20) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'rounded' /* شرح: شکل دکمه. */,
  `button_effect` varchar(20) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'shimmer' /* شرح: جلوهٔ نمایشی دکمه. */,
  `palette` json NOT NULL /* شرح: پالت رنگ تنظیم‌شده. */,
  `created_at` timestamp NULL DEFAULT NULL /* شرح: زمان ایجاد رکورد. مقدار NULL مجاز است. */,
  `updated_at` timestamp NULL DEFAULT NULL /* شرح: زمان آخرین ویرایش رکورد. مقدار NULL مجاز است. */,
  PRIMARY KEY (`id`) /* شرح: کلید اصلی جدول «theme_presets» برای شناسایی یکتای رکورد. */,
  UNIQUE KEY `theme_presets_slug_unique` (`slug`) /* شرح: قید یکتایی روی «slug» برای جلوگیری از تکرار. */
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
DROP TABLE IF EXISTS `theme_settings`;
CREATE TABLE `theme_settings` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT /* شرح: شناسه یکتای رکورد. */,
  `active_preset_slug` varchar(80) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'industrial-crimson' /* شرح: نامک قالب ظاهری فعال. */,
  `default_mode` varchar(10) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'light' /* شرح: حالت رنگ‌بندی پیش‌فرض رابط. */,
  `design_style` varchar(20) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'modern' /* شرح: سبک طراحی رابط. */,
  `button_shape` varchar(20) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'rounded' /* شرح: شکل دکمه. */,
  `button_effect` varchar(20) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'shimmer' /* شرح: جلوهٔ نمایشی دکمه. */,
  `active_palette` json NOT NULL /* شرح: پالت رنگ فعال برنامه. */,
  `landing_theme_enabled` tinyint(1) NOT NULL DEFAULT '1' /* شرح: وضعیت فعال‌بودن صفحه فرود تم. */,
  `landing_palette` json NOT NULL /* شرح: پالت رنگ صفحه فرود. */,
  `landing_design_style` varchar(20) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'modern' /* شرح: سبک طراحی صفحه فرود. */,
  `landing_button_shape` varchar(20) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'rounded' /* شرح: شکل دکمهٔ صفحه فرود. */,
  `landing_button_effect` varchar(20) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'liquid' /* شرح: جلوهٔ دکمهٔ صفحهٔ فرود. */,
  `admin_palette` json DEFAULT NULL /* شرح: پالت رنگ پنل مدیریت. مقدار NULL مجاز است. */,
  `admin_design_style` varchar(20) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'modern' /* شرح: سبک طراحی پنل مدیریت. */,
  `admin_button_shape` varchar(20) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'rounded' /* شرح: شکل دکمه‌های پنل مدیریت. */,
  `admin_button_effect` varchar(20) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'glow' /* شرح: جلوهٔ دکمه‌های پنل مدیریت. */,
  `landing_header_settings` json DEFAULT NULL /* شرح: تنظیمات سربرگ صفحه فرود. مقدار NULL مجاز است. */,
  `public_page_title_settings` json DEFAULT NULL /* شرح: تنظیمات عنوان صفحات عمومی. مقدار NULL مجاز است. */,
  `created_at` timestamp NULL DEFAULT NULL /* شرح: زمان ایجاد رکورد. مقدار NULL مجاز است. */,
  `updated_at` timestamp NULL DEFAULT NULL /* شرح: زمان آخرین ویرایش رکورد. مقدار NULL مجاز است. */,
  PRIMARY KEY (`id`) /* شرح: کلید اصلی جدول «theme_settings» برای شناسایی یکتای رکورد. */
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
DROP TABLE IF EXISTS `ticket_histories`;
CREATE TABLE `ticket_histories` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT /* شرح: شناسه یکتای رکورد. */,
  `contact_message_id` bigint unsigned NOT NULL /* شرح: شناسه پیام تماس مرتبط. */,
  `user_id` bigint unsigned DEFAULT NULL /* شرح: شناسه کاربر مرتبط. مقدار NULL مجاز است. */,
  `action` varchar(40) COLLATE utf8mb4_unicode_ci NOT NULL /* شرح: نوع عملیات ثبت‌شده. */,
  `old_value` json DEFAULT NULL /* شرح: مقدار پیشین پیش از تغییر. مقدار NULL مجاز است. */,
  `new_value` json DEFAULT NULL /* شرح: مقدار جدید پس از تغییر. مقدار NULL مجاز است. */,
  `created_at` timestamp NULL DEFAULT NULL /* شرح: زمان ایجاد رکورد. مقدار NULL مجاز است. */,
  `updated_at` timestamp NULL DEFAULT NULL /* شرح: زمان آخرین ویرایش رکورد. مقدار NULL مجاز است. */,
  PRIMARY KEY (`id`) /* شرح: کلید اصلی جدول «ticket_histories» برای شناسایی یکتای رکورد. */,
  KEY `ticket_histories_contact_message_id_foreign` (`contact_message_id`) /* شرح: ایندکس روی «contact_message_id» برای جست‌وجو و فیلتر سریع. */,
  KEY `ticket_histories_user_id_foreign` (`user_id`) /* شرح: ایندکس روی «user_id» برای جست‌وجو و فیلتر سریع. */,
  CONSTRAINT `ticket_histories_contact_message_id_foreign` FOREIGN KEY (`contact_message_id`) REFERENCES `contact_messages` (`id`) ON DELETE CASCADE /* شرح: رابطهٔ «contact_message_id» با جدول «contact_messages»؛ با حذف مقصد، رکورد وابسته نیز حذف می‌شود. */,
  CONSTRAINT `ticket_histories_user_id_foreign` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE SET NULL /* شرح: رابطهٔ «user_id» با جدول «users»؛ با حذف مقصد، شناسهٔ رابطه خالی (NULL) می‌شود. */
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
DROP TABLE IF EXISTS `ticket_messages`;
CREATE TABLE `ticket_messages` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT /* شرح: شناسه یکتای رکورد. */,
  `contact_message_id` bigint unsigned NOT NULL /* شرح: شناسه پیام تماس مرتبط. */,
  `user_id` bigint unsigned DEFAULT NULL /* شرح: شناسه کاربر مرتبط. مقدار NULL مجاز است. */,
  `author_name` varchar(120) COLLATE utf8mb4_unicode_ci NOT NULL /* شرح: نام نویسنده. */,
  `author_type` varchar(16) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'customer' /* شرح: نوع نویسنده. */,
  `body` longtext COLLATE utf8mb4_unicode_ci NOT NULL /* شرح: متن اصلی محتوا. */,
  `is_internal` tinyint(1) NOT NULL DEFAULT '0' /* شرح: نشان می‌دهد رکورد داخلی است یا عمومی. */,
  `created_at` timestamp NULL DEFAULT NULL /* شرح: زمان ایجاد رکورد. مقدار NULL مجاز است. */,
  `updated_at` timestamp NULL DEFAULT NULL /* شرح: زمان آخرین ویرایش رکورد. مقدار NULL مجاز است. */,
  PRIMARY KEY (`id`) /* شرح: کلید اصلی جدول «ticket_messages» برای شناسایی یکتای رکورد. */,
  KEY `ticket_messages_user_id_foreign` (`user_id`) /* شرح: ایندکس روی «user_id» برای جست‌وجو و فیلتر سریع. */,
  KEY `ticket_messages_contact_message_id_created_at_index` (`contact_message_id`,`created_at`) /* شرح: ایندکس روی «contact_message_id», «created_at» برای جست‌وجو و فیلتر سریع. */,
  CONSTRAINT `ticket_messages_contact_message_id_foreign` FOREIGN KEY (`contact_message_id`) REFERENCES `contact_messages` (`id`) ON DELETE CASCADE /* شرح: رابطهٔ «contact_message_id» با جدول «contact_messages»؛ با حذف مقصد، رکورد وابسته نیز حذف می‌شود. */,
  CONSTRAINT `ticket_messages_user_id_foreign` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE SET NULL /* شرح: رابطهٔ «user_id» با جدول «users»؛ با حذف مقصد، شناسهٔ رابطه خالی (NULL) می‌شود. */
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
DROP TABLE IF EXISTS `users`;
CREATE TABLE `users` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT /* شرح: شناسه یکتای کاربر. */,
  `name` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL /* شرح: نام رکورد. */,
  `email` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL /* شرح: نشانی ایمیل. */,
  `phone` varchar(30) COLLATE utf8mb4_unicode_ci DEFAULT NULL /* شرح: شماره تلفن. مقدار NULL مجاز است. */,
  `avatar` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL /* شرح: تصویر پروفایل کاربر. مقدار NULL مجاز است. */,
  `password` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL /* شرح: گذرواژهٔ هش‌شده. */,
  `two_factor_secret` text COLLATE utf8mb4_unicode_ci /* شرح: کلید محرمانه احراز هویت دومرحله‌ای. مقدار NULL مجاز است. */,
  `two_factor_enabled` tinyint(1) NOT NULL DEFAULT '0' /* شرح: وضعیت فعال‌بودن احراز هویت دومرحله‌ای. */,
  `is_active` tinyint(1) NOT NULL DEFAULT '1' /* شرح: وضعیت فعال‌بودن رکورد. */,
  `email_verified_at` timestamp NULL DEFAULT NULL /* شرح: زمان تأیید نشانی ایمیل. مقدار NULL مجاز است. */,
  `remember_token` varchar(100) COLLATE utf8mb4_unicode_ci DEFAULT NULL /* شرح: توکن ماندگاری نشست کاربر. مقدار NULL مجاز است. */,
  `deleted_at` timestamp NULL DEFAULT NULL /* شرح: زمان حذف نرم؛ NULL یعنی حذف نشده است. مقدار NULL مجاز است. */,
  `created_at` timestamp NULL DEFAULT NULL /* شرح: زمان ایجاد رکورد. مقدار NULL مجاز است. */,
  `updated_at` timestamp NULL DEFAULT NULL /* شرح: زمان آخرین ویرایش رکورد. مقدار NULL مجاز است. */,
  PRIMARY KEY (`id`) /* شرح: کلید اصلی جدول «users» برای شناسایی یکتای رکورد. */,
  UNIQUE KEY `users_email_unique` (`email`) /* شرح: قید یکتایی روی «email» برای جلوگیری از تکرار. */,
  KEY `users_phone_index` (`phone`) /* شرح: ایندکس روی «phone» برای جست‌وجو و فیلتر سریع. */,
  KEY `users_is_active_index` (`is_active`) /* شرح: ایندکس روی «is_active» برای جست‌وجو و فیلتر سریع. */
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
SET FOREIGN_KEY_CHECKS=1;
INSERT INTO `migrations` (`migration`, `batch`) VALUES ('2026_01_01_000001_create_users_and_rbac_tables', 1);
INSERT INTO `migrations` (`migration`, `batch`) VALUES ('2026_01_01_000002_create_theme_and_settings_tables', 1);
INSERT INTO `migrations` (`migration`, `batch`) VALUES ('2026_01_01_000003_create_cms_sliders_and_menus_tables', 1);
INSERT INTO `migrations` (`migration`, `batch`) VALUES ('2026_01_01_000004_create_projects_and_catalog_tables', 1);
INSERT INTO `migrations` (`migration`, `batch`) VALUES ('2026_01_01_000005_create_contracts_and_licenses_tables', 1);
INSERT INTO `migrations` (`migration`, `batch`) VALUES ('2026_01_01_000006_create_organization_and_articles_tables', 1);
INSERT INTO `migrations` (`migration`, `batch`) VALUES ('2026_01_01_000007_create_communications_media_and_logs_tables', 1);
INSERT INTO `migrations` (`migration`, `batch`) VALUES ('2026_11_16_190551_create_cache_table', 1);
INSERT INTO `migrations` (`migration`, `batch`) VALUES ('2026_11_16_190552_create_sessions_table', 1);
INSERT INTO `migrations` (`migration`, `batch`) VALUES ('2026_11_16_190553_create_jobs_table', 1);
INSERT INTO `migrations` (`migration`, `batch`) VALUES ('2026_11_16_190554_create_failed_jobs_table', 1);
INSERT INTO `migrations` (`migration`, `batch`) VALUES ('2026_11_16_190555_create_article_comments_table', 1);
INSERT INTO `migrations` (`migration`, `batch`) VALUES ('2026_11_16_190556_create_site_daily_page_views_table', 1);
INSERT INTO `migrations` (`migration`, `batch`) VALUES ('2026_11_16_214300_create_faqs_table', 1);
INSERT INTO `migrations` (`migration`, `batch`) VALUES ('2026_11_17_000003_create_ticket_threads', 1);
INSERT INTO `migrations` (`migration`, `batch`) VALUES ('2026_11_18_000001_create_live_chat_tables', 1);
INSERT INTO `migrations` (`migration`, `batch`) VALUES ('2026_11_23_000002_copy_legacy_cms_page_overrides_to_page_records', 1);
INSERT INTO `migrations` (`migration`, `batch`) VALUES ('2026_11_23_000002_create_photo_albums', 1);
INSERT INTO `migrations` (`migration`, `batch`) VALUES ('2026_11_23_000004_ensure_photo_albums_page', 1);
INSERT INTO `migrations` (`migration`, `batch`) VALUES ('2026_12_01_000001_add_source_keys_to_organization_records', 15);
INSERT INTO `migrations` (`migration`, `batch`) VALUES ('2026_12_01_000001_create_product_categories_table', 10);
INSERT INTO `migrations` (`migration`, `batch`) VALUES ('2026_12_01_000002_unify_content_categories', 11);
INSERT INTO `migrations` (`migration`, `batch`) VALUES ('2026_12_01_000003_add_product_category_relation', 12);
INSERT INTO `migrations` (`migration`, `batch`) VALUES ('2026_12_01_010000_remove_unverified_about_factory_image', 2);
INSERT INTO `migrations` (`migration`, `batch`) VALUES ('2026_12_01_020000_move_machinery_ownership_note', 3);
INSERT INTO `migrations` (`migration`, `batch`) VALUES ('2026_12_01_030000_split_public_contracts_and_licenses', 4);
INSERT INTO `migrations` (`migration`, `batch`) VALUES ('2026_12_01_040000_create_product_media_tables', 5);
INSERT INTO `migrations` (`migration`, `batch`) VALUES ('2026_12_01_050000_add_image_url_to_machinery_assets', 6);
INSERT INTO `migrations` (`migration`, `batch`) VALUES ('2026_12_01_060000_add_transition_duration_to_slides', 7);
INSERT INTO `migrations` (`migration`, `batch`) VALUES ('2026_12_01_070000_add_gallery3d_settings_to_photo_albums', 8);
INSERT INTO `migrations` (`migration`, `batch`) VALUES ('2026_12_01_080000_set_photo_albums_default_layout_to_gallery3d', 9);
INSERT INTO `migrations` (`migration`, `batch`) VALUES ('2026_12_01_090000_add_color_to_faqs', 13);
INSERT INTO `migrations` (`migration`, `batch`) VALUES ('2026_12_01_140000_allow_unknown_license_issue_dates', 14);
INSERT INTO `migrations` (`migration`, `batch`) VALUES ('2026_12_02_060000_add_media_display_settings_to_slides', 16);
INSERT INTO `migrations` (`migration`, `batch`) VALUES ('2026_12_02_070000_add_responsive_media_settings_to_slides', 17);
INSERT INTO `migrations` (`migration`, `batch`) VALUES ('2026_12_02_080000_repair_deleted_public_slide_media_urls', 18);
INSERT INTO `migrations` (`migration`, `batch`) VALUES ('2026_12_02_090000_add_particles_position_to_slides', 19);
INSERT INTO `migrations` (`migration`, `batch`) VALUES ('2026_12_02_100000_add_pause_on_hover_to_sliders', 19);
INSERT INTO `migrations` (`migration`, `batch`) VALUES ('2026_12_02_110000_create_notification_event_tables', 20);
INSERT INTO `migrations` (`migration`, `batch`) VALUES ('2026_12_02_120000_create_notification_recipient_groups_table', 21);
INSERT INTO `migrations` (`migration`, `batch`) VALUES ('2026_12_02_150000_add_organization_sort_indexes', 22);
INSERT INTO `migrations` (`migration`, `batch`) VALUES ('2026_12_04_000001_add_contact_fields_to_live_chat_conversations', 24);
INSERT INTO `migrations` (`migration`, `batch`) VALUES ('2026_12_04_000001_disable_public_registration_by_default', 23);
INSERT INTO `migrations` (`migration`, `batch`) VALUES ('2026_12_04_000002_add_live_chat_visibility_to_faqs', 23);
INSERT INTO `migrations` (`migration`, `batch`) VALUES ('2026_12_04_000003_create_media_categories', 23);
INSERT INTO `migrations` (`migration`, `batch`) VALUES ('2026_12_04_000004_add_slide_text_and_button_controls', 24);
INSERT INTO `migrations` (`migration`, `batch`) VALUES ('2026_12_05_000001_add_responsive_layout_settings_to_banners_table', 25);
INSERT INTO `migrations` (`migration`, `batch`) VALUES ('2026_12_05_000002_add_department_head_member_relation', 26);
INSERT INTO `migrations` (`migration`, `batch`) VALUES ('2026_12_05_000003_preserve_team_members_when_department_is_deleted', 27);
INSERT INTO `migrations` (`migration`, `batch`) VALUES ('2026_12_05_000004_add_chart_position_to_departments', 28);
INSERT INTO `migrations` (`migration`, `batch`) VALUES ('2026_12_13_000001_create_notification_dismissals_table', 29);
INSERT INTO `migrations` (`migration`, `batch`) VALUES ('2026_12_13_000002_create_custom_notification_histories_table', 29);
