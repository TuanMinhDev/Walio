-- Kho DB trống admin bỏ sẵn, cấp tự động làm DB riêng cho người mới đăng ký.
CREATE TABLE `storage_pool` (
  `id` INTEGER NOT NULL AUTO_INCREMENT,
  `db_url` TEXT NOT NULL,
  `db_label` VARCHAR(255) NOT NULL,
  `assigned_user_id` INTEGER NULL,
  `note` VARCHAR(255) NOT NULL DEFAULT '',
  `created_by_id` INTEGER NULL,
  `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `assigned_at` DATETIME(3) NULL,
  INDEX `storage_pool_assigned_user_id_idx`(`assigned_user_id`),
  PRIMARY KEY (`id`)
);
