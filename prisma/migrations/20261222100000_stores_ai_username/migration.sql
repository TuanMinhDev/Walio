-- AlterTable
ALTER TABLE `users` ADD COLUMN `username` VARCHAR(40) NULL;
ALTER TABLE `users` MODIFY `email` VARCHAR(191) NULL;

-- CreateTable
CREATE TABLE `ai_keys` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `label` VARCHAR(60) NOT NULL,
    `secret` TEXT NOT NULL,
    `hint` VARCHAR(12) NOT NULL,
    `is_active` BOOLEAN NOT NULL DEFAULT true,
    `status` ENUM('ok', 'exhausted', 'invalid') NOT NULL DEFAULT 'ok',
    `cooldown_until` DATETIME(3) NULL,
    `last_error` VARCHAR(255) NULL,
    `last_used_at` DATETIME(3) NULL,
    `use_count` INTEGER NOT NULL DEFAULT 0,
    `created_by_id` INTEGER NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    INDEX `ai_keys_created_by_id_idx`(`created_by_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `user_stores` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `email` VARCHAR(191) NOT NULL,
    `db_url` TEXT NOT NULL,
    `db_label` VARCHAR(255) NOT NULL,
    `cloud_name` VARCHAR(100) NULL,
    `cloud_key` VARCHAR(100) NULL,
    `cloud_secret` TEXT NULL,
    `note` VARCHAR(255) NOT NULL DEFAULT '',
    `created_by_id` INTEGER NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    UNIQUE INDEX `user_stores_email_key`(`email`),
    INDEX `user_stores_created_by_id_idx`(`created_by_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateIndex
CREATE UNIQUE INDEX `users_username_key` ON `users`(`username`);

-- AddForeignKey
ALTER TABLE `ai_keys` ADD CONSTRAINT `ai_keys_created_by_id_fkey` FOREIGN KEY (`created_by_id`) REFERENCES `users`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `user_stores` ADD CONSTRAINT `user_stores_created_by_id_fkey` FOREIGN KEY (`created_by_id`) REFERENCES `users`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

