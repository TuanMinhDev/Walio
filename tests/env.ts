import "../scripts/load-env";

/**
 * Test luôn chạy trên MySQL ở máy, database riêng có đuôi _test, không đụng dữ liệu thật.
 * Để chuỗi rỗng chứ không xóa: script con đọc lại .env sẽ không ghi đè biến đã có.
 */
process.env.DATABASE_URL = "";
const name = process.env.DB_NAME || "so_thu_chi";
if (!name.endsWith("_test")) process.env.DB_NAME = `${name}_test`;
