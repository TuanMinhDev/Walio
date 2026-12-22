-- CreateTable
CREATE TABLE `pending_stores` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `account` VARCHAR(191) NOT NULL,
    `db_url` TEXT NULL,
    `db_label` VARCHAR(255) NULL,
    `cloud_name` VARCHAR(100) NULL,
    `cloud_key` VARCHAR(100) NULL,
    `cloud_secret` TEXT NULL,
    `note` VARCHAR(255) NOT NULL DEFAULT '',
    `created_by_id` INTEGER NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `pending_stores_account_key`(`account`),
    INDEX `pending_stores_created_by_id_idx`(`created_by_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `pending_stores` ADD CONSTRAINT `pending_stores_created_by_id_fkey` FOREIGN KEY (`created_by_id`) REFERENCES `users`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

