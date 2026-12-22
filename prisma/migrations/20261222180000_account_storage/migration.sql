-- Nơi lưu gán theo tài khoản (user_id) thay vì theo email; link DB và Cloudinary đều không bắt buộc.
-- Khóa AI có thể thuộc riêng một tài khoản (owner_id), trống là khóa chung.
-- TiDB chỉ cho đổi một thứ trong mỗi lệnh ALTER, nên mỗi thay đổi là một lệnh.

-- AlterTable: thêm user_id, lấy từ email đang gán, bỏ những dòng gán cho email chưa có tài khoản
ALTER TABLE `user_stores` ADD COLUMN `user_id` INTEGER NULL;
UPDATE `user_stores` s JOIN `users` u ON u.`email` = s.`email` SET s.`user_id` = u.`id`;
DELETE FROM `user_stores` WHERE `user_id` IS NULL;
ALTER TABLE `user_stores` MODIFY `user_id` INTEGER NOT NULL;

-- DropIndex
DROP INDEX `user_stores_email_key` ON `user_stores`;

-- AlterTable
ALTER TABLE `user_stores` DROP COLUMN `email`;
ALTER TABLE `user_stores` MODIFY `db_url` TEXT NULL;
ALTER TABLE `user_stores` MODIFY `db_label` VARCHAR(255) NULL;
ALTER TABLE `ai_keys` ADD COLUMN `owner_id` INTEGER NULL;

-- CreateIndex
CREATE INDEX `ai_keys_owner_id_idx` ON `ai_keys`(`owner_id`);
CREATE UNIQUE INDEX `user_stores_user_id_key` ON `user_stores`(`user_id`);

-- AddForeignKey
ALTER TABLE `ai_keys` ADD CONSTRAINT `ai_keys_owner_id_fkey` FOREIGN KEY (`owner_id`) REFERENCES `users`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE `user_stores` ADD CONSTRAINT `user_stores_user_id_fkey` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
