-- CreateTable
CREATE TABLE `image_stores` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `cloud_name` VARCHAR(100) NOT NULL,
    `cloud_key` VARCHAR(100) NOT NULL,
    `cloud_secret` TEXT NOT NULL,
    `note` VARCHAR(255) NOT NULL DEFAULT '',
    `created_by_id` INTEGER NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `image_stores_cloud_name_key`(`cloud_name`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

