-- Phiên admin mượn để "xem app như người dùng": lưu id admin. Phiên đăng nhập thường để NULL.
ALTER TABLE `sessions` ADD COLUMN `impersonated_by_id` INTEGER NULL;
