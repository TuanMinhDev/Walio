# Sổ Thu Chi

App quản lý chi tiêu cá nhân. Giao diện và API nằm chung trong một dự án Next.js, dữ liệu ở MySQL.

## Chạy lần đầu

Cần Node.js 20.19 trở lên và MySQL 8 trở lên.

1. Cài thư viện: `npm install`
2. Chép `.env.example` thành `.env`, rồi điền `DB_PASSWORD` và hai mật khẩu `SEED_...`. Bỏ qua bước này nếu đã có `.env`.
3. Bật MySQL riêng của dự án: `npm run mysql:start`
4. Tạo database, bảng và dữ liệu ban đầu: `npm run db:setup`
5. Chạy app: `npm run dev`, rồi mở http://localhost:3000

Những lần sau chỉ cần `npm run dev`. Khởi động lại máy thì chạy `npm run mysql:start` trước.

MySQL riêng chạy ở cổng 3307 và chỉ máy này vào được. Dữ liệu nằm trong thư mục `.mysql/`: xóa thư mục này là mất sổ. Muốn dùng MySQL có sẵn thì sửa các dòng `DB_...` trong `.env` rồi bỏ qua bước 3.

Bước 4 chạy lại nhiều lần được, cái gì có rồi thì giữ nguyên. Email và mật khẩu của hai tài khoản có sẵn nằm trong `.env`:

| Tài khoản | Dùng để |
|---|---|
| `SEED_ADMIN_EMAIL` | Quản trị, đổi màu giao diện cho mọi người |
| `SEED_DEMO_EMAIL` | Xem thử với 6 tháng dữ liệu mẫu |

Sửa mật khẩu trong `.env` sau khi đã tạo tài khoản thì không có tác dụng. Hãy đổi trong màn Cài đặt.

## Dùng DB online (TiDB Cloud Starter)

1. Đăng ký ở tidbcloud.com, tạo một Starter, bấm **Connect**, chọn kết nối với **Prisma**, bấm **Generate Password**, rồi chép link `mysql://...`. Mật khẩu chỉ hiện một lần.
2. Dán link vào dòng `DATABASE_URL=` trong `.env`.
3. Tạo bảng và dữ liệu ban đầu trên DB online: `npm run db:setup`
4. Chạy app như cũ: `npm run dev`. Không cần `npm run mysql:start` nữa.

Muốn quay về MySQL trên máy thì để trống `DATABASE_URL`. Hai nơi là hai sổ riêng, dữ liệu không tự chuyển qua lại. `npm test` luôn chạy trên MySQL ở máy, nên vẫn cần `npm run mysql:start` trước khi chạy test.

## Các lệnh

| Lệnh | Việc |
|---|---|
| `npm run dev` | Chạy khi phát triển |
| `npm run build`, `npm start` | Build và chạy bản thật |
| `npm run mysql:start`, `npm run mysql:stop` | Bật, tắt MySQL riêng của dự án |
| `npm test` | Test nghiệp vụ, chạy trên database riêng `<DB_NAME>_test` |
| `npm run typecheck`, `npm run lint` | Kiểm tra kiểu và quy tắc code |
| `npm run db:migrate` | Tạo migration sau khi sửa `prisma/schema.prisma` |

## Cấu trúc

```text
prisma/            bảng, migration, dữ liệu ban đầu
src/app/           đường dẫn: (auth) đăng nhập, (app) các màn chính, (admin) quản trị, api/
src/server/        BE: auth, http (kiểm dữ liệu, quyền, lỗi), modules (mỗi nghiệp vụ một thư mục)
src/features/      FE: mỗi màn một thư mục
src/components/    thành phần dùng chung: nút, ô nhập, thẻ ví, biểu đồ, khung trang
src/lib/           định dạng tiền và ngày, gọi API, kiểu dữ liệu chung
src/styles/        bốn bảng màu
tests/             test nghiệp vụ
```

Trong mỗi module BE: `schema.ts` kiểm dữ liệu gửi lên, `service.ts` chứa luật nghiệp vụ, `repo.ts` đọc ghi MySQL.

## Các luật cần nhớ khi sửa

- Tiền là số nguyên đồng, không dùng số lẻ.
- Số dư ví luôn tính từ số dư đầu và giao dịch, không lưu sẵn trong bảng.
- Chuyển ví là một giao dịch có ví đi và ví đến, không tính vào thu hoặc chi.
- Mọi câu truy vấn dữ liệu cá nhân đều phải kèm `userId` của người đang đăng nhập.
- Cảnh báo ngân sách: từ 80% là sắp hết, trên 100% là vượt.
- Ngày tính theo múi giờ của người dùng. Không ghi giao dịch cho ngày chưa tới.

## Thêm một bảng màu

Thêm một khối trong `src/styles/themes.css` và một dòng trong `src/lib/themes.ts`. Màn quản trị tự hiện thêm lựa chọn.

## Khi đưa lên máy chủ thật

- Chạy qua HTTPS, vì cookie đăng nhập chỉ gửi qua kết nối an toàn. Chỉ đặt `COOKIE_SECURE=false` khi chạy thử trong mạng nội bộ.
- Giới hạn số lần đăng nhập sai đang nhớ trong bộ nhớ của tiến trình. Chạy nhiều tiến trình thì chuyển phần này sang MySQL hoặc Redis.
- Cập nhật bảng bằng `npx prisma migrate deploy`.
