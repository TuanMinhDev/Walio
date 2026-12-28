-- Gói thành viên Plus, Pro, Max thay cho bán lượt AI: gói và hạn dùng của từng tài khoản, loại gói của gói bán và của đơn mua.
-- AlterTable
ALTER TABLE `ai_orders` ADD COLUMN `tier` ENUM('plus', 'pro', 'max') NULL;

-- AlterTable
ALTER TABLE `ai_plans` ADD COLUMN `tier` ENUM('plus', 'pro', 'max') NULL;

-- AlterTable
ALTER TABLE `users` ADD COLUMN `plan_ai_monthly` INTEGER NOT NULL DEFAULT 0,
    ADD COLUMN `plan_tier` ENUM('plus', 'pro', 'max') NULL,
    ADD COLUMN `plan_trial` BOOLEAN NOT NULL DEFAULT false,
    ADD COLUMN `plan_until` DATETIME(3) NULL;

-- Người đang dùng được tặng 30 ngày gói Pro (500 lượt AI mỗi tháng) trước khi phải mua gói.
UPDATE `users` SET `plan_tier` = 'pro', `plan_until` = DATE_ADD(NOW(3), INTERVAL 30 DAY), `plan_ai_monthly` = 500 WHERE `role` = 'user';

-- Gói lượt AI cũ không bán nữa. Lượt đã mua hoặc được tặng vẫn dùng tới hết hạn.
UPDATE `ai_plans` SET `is_active` = false WHERE `tier` IS NULL;
