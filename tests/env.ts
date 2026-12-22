import "../scripts/load-env";

/**
 * Test chạy trên DB trong DATABASE_URL nhưng ở database riêng có đuôi _test, không đụng sổ thật.
 * Ghi lại vào process.env: script con đọc .env sẽ không ghi đè biến đã có.
 */
const link = process.env.DATABASE_URL?.trim();
if (!link) throw new Error("Thiếu DATABASE_URL trong .env, test không biết chạy ở đâu.");
const url = new URL(link);
const name = decodeURIComponent(url.pathname.slice(1)) || "so_thu_chi";
if (!name.endsWith("_test")) url.pathname = `/${name}_test`;
process.env.DATABASE_URL = url.toString();
process.env.JWT_SECRET ||= "khoa-chi-dung-cho-test-khong-dung-that-0123456789";
