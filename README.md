# Sổ Thu Chi

App quản lý chi tiêu cá nhân. Giao diện và API nằm chung trong một dự án Next.js, dữ liệu ở một DB MySQL qua link, đang dùng TiDB Cloud Starter.

## Chạy lần đầu

Cần Node.js 20.19 trở lên và link kết nối của một DB MySQL.

1. Cài thư viện: `npm install`
2. Chép `.env.example` thành `.env`, rồi điền:
   - `DATABASE_URL`: link `mysql://...` của DB. Với TiDB Cloud: tạo một Starter ở chế độ MySQL, bấm **Connect**, bấm **Generate Password**, chép link. Tên database cuối link nên là `so_thu_chi`, đừng để `sys`.
   - `JWT_SECRET`: khóa ký đăng nhập, tạo bằng `openssl rand -base64 48`.
   - Không bắt buộc: bỏ dấu `#` ở hai dòng `SEED_DEMO_...` nếu muốn có tài khoản xem thử với 6 tháng dữ liệu mẫu.
3. Tạo database, bảng và dữ liệu ban đầu: `npm run db:setup`
4. Tạo tài khoản admin: `npm run admin`
5. Chạy app: `npm run dev`, rồi mở http://localhost:3000

Những lần sau chỉ cần `npm run dev`. Bước 3 chạy lại nhiều lần được, cái gì có rồi thì giữ nguyên. Sửa mật khẩu demo trong `.env` sau khi đã tạo tài khoản thì không có tác dụng, hãy đổi trong màn Cài đặt.

## Đăng nhập bằng JWT

- Đăng ký hoặc đăng nhập xong, máy chủ ký một JWT (HS256, khóa `JWT_SECRET`, hạn 30 ngày) và đặt vào cookie httpOnly `stc_token`. JS trên trang không đọc được cookie này.
- Mỗi lần gọi API, máy chủ kiểm chữ ký, hạn và nơi phát của JWT, rồi đọc tài khoản trong DB để quyền admin luôn mới.
- Đổi mật khẩu thì `token_version` của tài khoản tăng lên: JWT trên các máy khác hết hiệu lực, máy đang dùng nhận JWT mới.
- Đăng xuất xóa cookie trên máy đó. Muốn đăng xuất mọi máy thì đổi mật khẩu. Đổi `JWT_SECRET` thì mọi người phải đăng nhập lại.
- Admin chỉ nằm trong DB, không ghi ở `.env`. `npm run admin` tạo admin mới, hoặc biến tài khoản có sẵn thành admin và đặt mật khẩu mới. Quên mật khẩu admin thì cũng chạy lệnh này.

## Các lệnh

| Lệnh | Việc |
|---|---|
| `npm run dev` | Chạy khi phát triển |
| `npm run build`, `npm start` | Build và chạy bản thật |
| `npm run admin` | Tạo admin, hoặc đặt lại mật khẩu admin |
| `npm test` | Test nghiệp vụ, chạy trên database riêng `<tên database>_test` cùng máy chủ DB, không đụng sổ thật |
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
- Đặt `JWT_SECRET` riêng cho máy chủ thật, không dùng lại khóa lúc phát triển.
- Cập nhật bảng bằng `npx prisma migrate deploy`.
