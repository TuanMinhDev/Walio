-- Hồ sơ: số điện thoại, ngày sinh, giới tính, ảnh đại diện. TiDB chỉ nhận một thay đổi trong mỗi câu ALTER.
ALTER TABLE `users` ADD COLUMN `phone` VARCHAR(15) NULL;
ALTER TABLE `users` ADD UNIQUE INDEX `users_phone_key`(`phone`);
ALTER TABLE `users` ADD COLUMN `birthday` DATE NULL;
ALTER TABLE `users` ADD COLUMN `gender` ENUM('male', 'female') NULL;
ALTER TABLE `users` ADD COLUMN `avatar` VARCHAR(40) NULL;

-- Tài khoản cũ đăng ký bằng số điện thoại làm tên đăng nhập: chép sang cột phone.
UPDATE `users` SET `phone` = `username` WHERE `username` REGEXP '^0[0-9]{9}$' AND `phone` IS NULL;

-- CreateTable
CREATE TABLE `user_avatars` (
    `user_id` INTEGER NOT NULL,
    `mime` VARCHAR(20) NOT NULL,
    `data` MEDIUMBLOB NOT NULL,
    `updated_at` DATETIME(3) NOT NULL,

    PRIMARY KEY (`user_id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `sessions` (
    `id` VARCHAR(32) NOT NULL,
    `user_id` INTEGER NOT NULL,
    `token_hash` CHAR(64) NOT NULL,
    `prev_hash` CHAR(64) NULL,
    `rotated_at` DATETIME(3) NULL,
    `expires_at` DATETIME(3) NOT NULL,
    `revoked_at` DATETIME(3) NULL,
    `user_agent` VARCHAR(255) NOT NULL DEFAULT '',
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `sessions_user_id_idx`(`user_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `user_avatars` ADD CONSTRAINT `user_avatars_user_id_fkey` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `sessions` ADD CONSTRAINT `sessions_user_id_fkey` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
