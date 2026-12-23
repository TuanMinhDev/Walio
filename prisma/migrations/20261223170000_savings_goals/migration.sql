-- CreateTable
CREATE TABLE `savings_goals` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `user_id` INTEGER NOT NULL,
    `name` VARCHAR(60) NOT NULL,
    `icon` VARCHAR(40) NOT NULL DEFAULT 'piggy',
    `target_amount` BIGINT NOT NULL,
    `start_amount` BIGINT NOT NULL DEFAULT 0,
    `deadline` DATE NULL,
    `wallet_id` INTEGER NULL,
    `note` VARCHAR(255) NOT NULL DEFAULT '',
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    INDEX `savings_goals_user_id_idx`(`user_id`),
    INDEX `savings_goals_wallet_id_idx`(`wallet_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AlterTable
ALTER TABLE `transactions` ADD COLUMN `goal_id` INTEGER NULL;

-- CreateIndex
CREATE INDEX `transactions_goal_id_idx` ON `transactions`(`goal_id`);

-- AddForeignKey
ALTER TABLE `savings_goals` ADD CONSTRAINT `savings_goals_user_id_fkey` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `savings_goals` ADD CONSTRAINT `savings_goals_wallet_id_fkey` FOREIGN KEY (`wallet_id`) REFERENCES `wallets`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `transactions` ADD CONSTRAINT `transactions_goal_id_fkey` FOREIGN KEY (`goal_id`) REFERENCES `savings_goals`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;
