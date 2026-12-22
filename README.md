# Quản Lý Chi Tiêu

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
- Đăng nhập bằng email hoặc tên đăng nhập trong cùng một ô: có `@` là email. Người không có email bấm **Chưa có email? Đăng ký bằng tên đăng nhập** ở màn đăng ký. Tên đăng nhập gồm 3 đến 40 ký tự: chữ không dấu, số, dấu chấm, gạch dưới.
- Admin chỉ nằm trong DB, không ghi ở `.env`. `npm run admin` nhận email hoặc tên đăng nhập, tạo admin mới hoặc biến tài khoản có sẵn thành admin và đặt mật khẩu mới. Quên mật khẩu admin thì cũng chạy lệnh này.

## Nói và chụp hóa đơn

Hai nút đầu màn Tổng quan. **Nói để ghi** nghe câu nói ngay trên trang, ví dụ "cà phê 30 nghìn, đổ xăng 50 nghìn". **Chụp hóa đơn** đọc tổng tiền, ngày và nơi mua. Cả hai đều hiện bản nháp để người dùng sửa trước khi lưu, không tự lưu.

- **Gemini** hiểu câu nói và đọc ảnh. Admin nhập khóa ở **Quản trị → Khóa AI và ảnh**. Lấy khóa miễn phí tại https://aistudio.google.com/apikey. Nhập nhiều khóa, mỗi khóa từ một tài khoản Google khác nhau, thì có thêm lượt dùng.
- App dùng khóa theo thứ tự từ trên xuống. Khóa hết lượt thì tự nghỉ và chuyển sang khóa kế tiếp. Hết lượt trong ngày thì nghỉ tới khi Google làm mới, khoảng 14 đến 15 giờ chiều giờ Việt Nam. Hết lượt theo phút thì nghỉ theo thời gian Google báo. Khóa sai thì bị tắt, admin bấm thử lại sau khi sửa.
- Mỗi người được gọi AI 30 lần trong 10 phút.
- Trình duyệt nghe được tiếng Việt (Chrome, Edge, Safari) thì chữ hiện ngay khi nói. Trình duyệt khác thì ghi âm rồi gửi cho Gemini.
- **Cloudinary** lưu ảnh hóa đơn, đã thu nhỏ còn cạnh dài 1600 px. Admin nhập Cloudinary chung ở cùng màn. Chưa có Cloudinary thì vẫn ghi giao dịch được, chỉ không kèm ảnh. Xóa giao dịch thì app xóa luôn ảnh.
- Khóa Gemini, API secret của Cloudinary và link DB được mã hóa AES-256-GCM bằng khóa suy ra từ `JWT_SECRET` trước khi lưu.

## Kho riêng theo email

Admin gán một DB MySQL và, nếu muốn, một Cloudinary riêng cho một email ở **Quản trị → Kho dữ liệu**. Người dùng email đó đăng nhập thì ví, giao dịch, ngân sách và ảnh hóa đơn của họ nằm ở kho riêng.

- DB trong `.env` luôn giữ tài khoản (email, tên đăng nhập, mật khẩu), khóa AI, cài đặt, và dữ liệu của những ai không được gán kho: admin, người đăng ký bằng tên đăng nhập.
- Link DB của kho riêng tạo như link trong `.env`, thường là một TiDB Cloud Starter tạo bằng Gmail của người đó. App tự tạo database, bảng và danh mục mặc định ở kho đó.
- Gán kho cho người đã có dữ liệu thì app chuyển dữ liệu sang kho mới, đếm lại cho khớp rồi mới xóa ở kho chung. Gỡ kho thì chọn chuyển dữ liệu về kho chung hoặc để lại ở kho riêng. Nên gán hoặc gỡ lúc người đó không đang ghi sổ.
- Gán trước khi người đó đăng ký cũng được.
- Kho riêng không vào được thì người đó thấy báo lỗi, app không ghi tạm sang kho chung.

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
src/server/        BE: auth, http (kiểm dữ liệu, quyền, lỗi), ledger (chọn kho của người đang gọi), modules (mỗi nghiệp vụ một thư mục)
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
- Ví, giao dịch, ngân sách, danh mục riêng đọc ghi qua `ledger()`, không qua `db`, để tới đúng kho của người đó. `db` chỉ dùng cho tài khoản, khóa AI, cài đặt và bảng kho.
- Cảnh báo ngân sách: từ 80% là sắp hết, trên 100% là vượt.
- Ngày tính theo múi giờ của người dùng. Không ghi giao dịch cho ngày chưa tới.

## Thêm một bảng màu

Thêm một khối trong `src/styles/themes.css` và một dòng trong `src/lib/themes.ts`. Màn quản trị tự hiện thêm lựa chọn.

## Khi đưa lên máy chủ thật

- Chạy qua HTTPS, vì cookie đăng nhập chỉ gửi qua kết nối an toàn. Chỉ đặt `COOKIE_SECURE=false` khi chạy thử trong mạng nội bộ.
- Giới hạn số lần đăng nhập sai đang nhớ trong bộ nhớ của tiến trình. Chạy nhiều tiến trình thì chuyển phần này sang MySQL hoặc Redis.
- Đặt `JWT_SECRET` riêng cho máy chủ thật, không dùng lại khóa lúc phát triển. Đổi `JWT_SECRET` thì khóa Gemini, Cloudinary và link kho riêng đã lưu không đọc được nữa: admin phải nhập lại.
- Giới hạn lượt gọi AI cũng nhớ trong bộ nhớ của tiến trình, như giới hạn đăng nhập sai.
- Với khóa Gemini miễn phí, Google có thể dùng câu nói và ảnh gửi lên để cải thiện sản phẩm. Muốn tránh thì dùng khóa của dự án đã bật thanh toán.
- Ảnh trên Cloudinary có link công khai nhưng khó đoán. Ai có link thì xem được.
- Cập nhật bảng bằng `npx prisma migrate deploy`. Kho riêng tự cập nhật bảng khi có người dùng nó lần đầu sau mỗi lần khởi động.
