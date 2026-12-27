-- Gói AI: lượt miễn phí riêng từng người, các gói admin bán, đơn mua hoặc tặng lượt, lượt đã dùng mỗi tháng.
-- AlterTable
ALTER TABLE `users` ADD COLUMN `ai_free_monthly` INTEGER NULL,
    ADD COLUMN `ai_unlimited` BOOLEAN NOT NULL DEFAULT false;

-- CreateTable
CREATE TABLE `ai_plans` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `name` VARCHAR(60) NOT NULL,
    `credits` INTEGER NOT NULL,
    `price` INTEGER NOT NULL,
    `days` INTEGER NOT NULL,
    `is_active` BOOLEAN NOT NULL DEFAULT true,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `ai_orders` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `user_id` INTEGER NOT NULL,
    `plan_id` INTEGER NULL,
    `gift` BOOLEAN NOT NULL DEFAULT false,
    `name` VARCHAR(60) NOT NULL,
    `credits` INTEGER NOT NULL,
    `price` INTEGER NOT NULL DEFAULT 0,
    `days` INTEGER NOT NULL,
    `code` VARCHAR(12) NULL,
    `status` ENUM('open', 'pending', 'paid', 'rejected', 'cancelled') NOT NULL DEFAULT 'open',
    `remaining` INTEGER NOT NULL DEFAULT 0,
    `expires_at` DATETIME(3) NULL,
    `note` VARCHAR(255) NOT NULL DEFAULT '',
    `sent_at` DATETIME(3) NULL,
    `decided_by_id` INTEGER NULL,
    `decided_at` DATETIME(3) NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    UNIQUE INDEX `ai_orders_code_key`(`code`),
    INDEX `ai_orders_user_id_status_idx`(`user_id`, `status`),
    INDEX `ai_orders_status_idx`(`status`),
    INDEX `ai_orders_plan_id_idx`(`plan_id`),
    INDEX `ai_orders_decided_by_id_idx`(`decided_by_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `ai_usage` (
    `user_id` INTEGER NOT NULL,
    `month` CHAR(7) NOT NULL,
    `free_used` INTEGER NOT NULL DEFAULT 0,
    `paid_used` INTEGER NOT NULL DEFAULT 0,
    `voice` INTEGER NOT NULL DEFAULT 0,
    `receipt` INTEGER NOT NULL DEFAULT 0,
    `assistant` INTEGER NOT NULL DEFAULT 0,
    `updated_at` DATETIME(3) NOT NULL,

    INDEX `ai_usage_month_idx`(`month`),
    PRIMARY KEY (`user_id`, `month`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `ai_orders` ADD CONSTRAINT `ai_orders_user_id_fkey` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `ai_orders` ADD CONSTRAINT `ai_orders_plan_id_fkey` FOREIGN KEY (`plan_id`) REFERENCES `ai_plans`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `ai_orders` ADD CONSTRAINT `ai_orders_decided_by_id_fkey` FOREIGN KEY (`decided_by_id`) REFERENCES `users`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `ai_usage` ADD CONSTRAINT `ai_usage_user_id_fkey` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

