-- Khóa ghi sổ của một người trong lúc admin chuyển DB hoặc kho ảnh của họ. Rỗng hoặc đã qua là không khóa.
ALTER TABLE `users` ADD COLUMN `moving_until` DATETIME(3) NULL;

-- Giờ sửa cho danh mục và lần trả nợ. Dòng cũ lấy giờ tạo làm giờ sửa.
ALTER TABLE `categories` ADD COLUMN `updated_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3);
UPDATE `categories` SET `updated_at` = `created_at`;
ALTER TABLE `debt_payments` ADD COLUMN `updated_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3);
UPDATE `debt_payments` SET `updated_at` = `created_at`;
