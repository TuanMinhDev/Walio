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

## Hướng dẫn dùng app

Nút **?** cạnh chuông ở Tổng quan mở lớp hướng dẫn: màn tối lại, chừa sáng từng chỗ một (tổng tiền, Nói, Chụp hóa đơn, Nhập tay, các ví, chuông, thanh dưới hoặc menu trái, trợ lý AI, nút ?), robot trợ lý cầm thẻ giải thích. Có Tiếp, Quay lại, Bỏ qua; máy tính dùng phím mũi tên và Esc. Chỗ nào không có trên màn thì bỏ bước đó.

- Đăng ký xong, Tổng quan tự mở lời chào gọi tên kèm hướng dẫn một lần trên máy đó. Dấu "vừa đăng ký" nằm ở `localStorage`, không lưu trong DB, nên đăng nhập ở máy khác thì không tự hiện; vẫn bấm nút ? được.
- Đang hướng dẫn thì lời mời bật Face ID và bong bóng của trợ lý chờ tới khi xong.

## Nói và chụp hóa đơn

Hai nút đầu màn Tổng quan. **Nói để ghi** nghe câu nói ngay trên trang, ví dụ "cà phê 30 nghìn, đổ xăng 50 nghìn". **Chụp hóa đơn** đọc tổng tiền, ngày và nơi mua. Cả hai đều hiện bản nháp để người dùng sửa trước khi lưu, không tự lưu.

- **Nói để điều khiển**: ngoài khoản thu chi, câu nói còn tạo được ví, chuyển hay nạp tiền giữa ví, tạo mục tiêu tiết kiệm, góp hoặc rút mục tiêu, ghi khoản nợ, lần trả nợ và sửa khoản đã ghi. Câu nghe được hiện ra để sửa, bấm **Chốt** thì AI đưa ra từng việc thành thẻ, bấm **Làm N việc** mới thật sự làm. Một bước lỗi thì hoàn lại các bước đã làm. Không xóa gì bằng giọng nói.
- **AI hỏi lại**: AI chưa rõ (thường là muốn sửa mà chưa biết khoản nào) thì hỏi trong khung trò chuyện, có câu trả lời gợi ý để bấm, gõ hoặc nói câu trả lời. Hiểu rồi mới đưa ra việc.
- **Hỏi ví, báo thiếu tiền**: câu nói hay hóa đơn không nhắc ví thì hỏi ví (chỉ có một ví thì lấy luôn). Ví không đủ tiền thì báo trên thẻ và hỏi lại trước khi lưu, ở cả nhập tay, chuyển ví, góp mục tiêu, cho vay, trả nợ.
- **Chia tiền hóa đơn**: đọc xong hỏi bạn trả hết hay chia với người khác. Chia đều (làm tròn tới 1.000đ, phần lẻ tính vào bạn), theo món hoặc tự nhập. Phần của bạn là khoản chi, phần người khác thành khoản họ nợ bạn ở mục Khoản nợ, ghi chú là nơi mua và các món của người đó. Tất cả trả từ cùng một ví nên số dư trừ đủ cả hóa đơn.
- **Lưu xong**: hiện lại các khoản, việc vừa làm và số dư ví trước, sau. Sửa hoặc xóa từng khoản ngay đó, hoặc hoàn tác cả lần.

- **Gemini** hiểu câu nói và đọc ảnh. Admin nhập nhóm khóa chung ở **Quản trị → Khóa AI và ảnh**, và nếu muốn thì nhập nhóm khóa riêng cho từng tài khoản (xem phần Quản trị hệ thống). Lấy khóa miễn phí tại https://aistudio.google.com/apikey. Nhập nhiều khóa, mỗi khóa từ một tài khoản Google khác nhau, thì có thêm lượt dùng.
- App dùng khóa trong nhóm theo thứ tự từ trên xuống. Khóa hết lượt thì tự nghỉ và chuyển sang khóa kế tiếp. Hết lượt trong ngày thì nghỉ tới khi Google làm mới, khoảng 14 đến 15 giờ chiều giờ Việt Nam. Hết lượt theo phút thì nghỉ theo thời gian Google báo. Khóa sai thì bị tắt, admin bấm thử lại sau khi sửa.
- Mỗi người được gọi AI 30 lần trong 10 phút.
- Trình duyệt nghe được tiếng Việt (Chrome, Edge, Safari) thì chữ hiện ngay khi nói. Trình duyệt khác thì ghi âm rồi gửi cho Gemini.
- **Cloudinary** lưu ảnh hóa đơn, đã thu nhỏ còn cạnh dài 1600 px. Admin nhập Cloudinary chung ở cùng màn. Chưa có Cloudinary thì vẫn ghi giao dịch được, chỉ không kèm ảnh. Xóa giao dịch thì app xóa luôn ảnh.
- Khóa Gemini, API secret của Cloudinary và link DB được mã hóa AES-256-GCM bằng khóa suy ra từ `JWT_SECRET` trước khi lưu.

## Gói

App bán **gói thành viên theo tính năng**, không có gói miễn phí, không có dùng thử. Mỗi gói bán theo tháng (30 ngày) hoặc theo năm (365 ngày). Giá dưới đây là giá lúc viết; giá thật là các gói đang bán do admin đặt ở **Quản trị → Gói**:

| Gói | Có gì | Giá tháng / năm | Lượt AI mỗi tháng | Ảnh mỗi ngày |
|---|---|---|---|---|
| Plus | Ghi sổ đủ (ví, ngân sách, mục tiêu, khoản nợ, báo cáo), lưu ảnh, Nói để ghi thu chi | 79.000đ / 840.000đ | 100 | 5 |
| Pro | Như Plus, thêm Chụp hóa đơn bằng AI, chia tiền, Nói để điều khiển (tạo ví, chuyển tiền, góp mục tiêu, sửa khoản đã ghi), Trợ lý | 129.000đ / 1.548.000đ | 250 | 10 |
| Max | Như Pro | 249.000đ / 2.988.000đ | 450 | 20 |

- **Trang Bảng giá** công khai **/bang-gia** (không cần đăng nhập) đọc giá tháng, giá năm và lượt AI thẳng từ các gói đang bán, nên admin sửa giá hay ẩn một gói là trang đổi theo. Chữ và bảng tính năng nằm ở `src/features/pricing/pricing-data.ts`. Ở **Quản trị → Gói**, công tắc **Trang Bảng giá** ẩn hoặc hiện phần gói Plus, Pro, Max (lưu ở `app_settings`, khóa `pricing_show_tiers`, chưa đặt là hiện); ẩn thì trang chỉ còn cách Mua dài hạn, người dùng vẫn mua gói trong app như thường.
- **Người mới** đăng ký xong chưa có gói: xem được app nhưng chưa ghi được, mua gói rồi mới ghi. Hạng gói quyết định tính năng và số ảnh mỗi ngày (luật nằm ở `src/lib/plans.ts`); giá, số ngày và lượt AI admin sửa ở **Quản trị → Gói**.
- **Ảnh mỗi ngày**: đếm ảnh hóa đơn và ảnh kèm khoản chi lưu trong ngày (theo múi giờ người dùng); một ảnh hóa đơn gắn vào nhiều khoản vẫn là một ảnh. Đủ số thì máy chủ chặn trước khi tải ảnh lên.
- **Hết hạn** thì sổ chỉ xem và xuất được: máy chủ chặn mọi lệnh ghi của người đó (trừ mua gói), trên cùng app có thanh nhắc. Còn từ 3 ngày trở xuống thì thanh nhắc gia hạn.
- **Gia hạn** cùng gói thì nối tiếp hạn cũ. **Nâng cấp** giữa chừng lên hạng cao hơn: chỉ trả phần chênh lệch giá một ngày (theo gói tháng mỗi hạng) nhân số ngày còn lại, làm tròn lên nghìn đồng; admin xác nhận thì đổi hạng và lượt AI, hạn giữ nguyên. Đơn nâng cấp là đơn có hạng và `days = 0`. **Mua gói khác hạng** (tháng hoặc năm) khi gói đã trả tiền còn hạn thì ngày còn lại quy theo giá một ngày của gói tháng mỗi hạng, rồi cộng số ngày vừa mua. Đã hết hạn (hay tài khoản cũ đang dùng thử) thì tính từ lúc admin xác nhận.
- **Lượt AI**: mỗi lần AI làm được việc tính một lượt (một lần Nói, kể cả câu trả lời khi AI hỏi lại; một lần đọc hóa đơn; một câu hỏi Trợ lý). AI lỗi hay ảnh không phải hóa đơn thì không trừ. Lượt của gói làm mới ngày 1 hằng tháng theo múi giờ của người dùng, kể cả gói năm, không cộng dồn. Admin đặt riêng cho từng người ở **Người dùng → tab Gói**: theo gói, một số riêng, hoặc không giới hạn.
- Gói Plus nói câu có lệnh điều khiển thì app chỉ giữ phần ghi thu chi và báo; câu chỉ có lệnh điều khiển thì báo nâng gói và không trừ lượt.
- **Mua bằng chuyển khoản**: người dùng chọn gói thì app tạo đơn có nội dung riêng dạng `AI 3KMP` và mã QR VietQR. Họ chuyển xong bấm **Tôi đã chuyển khoản**. Admin thấy tiền vào đúng nội dung thì bấm xác nhận, gói bật ngay và chuông của người đó báo. App không tự đối soát với ngân hàng.
- Tài khoản nhận tiền admin nhập ở **Quản trị → Gói**. Chưa nhập thì người dùng chưa mua được gói.
- **Admin tặng**: ở tab Gói của một người, tặng một gói (hạng và số ngày, bật ngay như khi mua) hoặc lượt AI lẻ dùng trong số ngày chọn.

## Thông báo trên điện thoại

Thông báo đẩy theo chuẩn Web Push của trình duyệt, không cần Firebase hay đưa app lên chợ ứng dụng. Bật ở **Cài đặt → Thông báo**.

- Android (Chrome) và máy tính nhận được cả khi đã tắt app.
- iPhone chỉ nhận khi đã thêm app vào Màn hình chính (iOS 16.4 trở lên) rồi bật từ trong app đó. Mở bằng Safari thì mục Thông báo hiện hướng dẫn thêm vào Màn hình chính; mở trong Zalo, Facebook thì nhắc mở bằng trình duyệt.
- Loại thông báo: nhắc ghi sổ lúc khoảng 20 giờ nếu hôm đó chưa ghi khoản nào, ngân sách chạm 80% và khi vượt (báo ngay lúc lưu), khoản nợ đến hạn ngày mai và hôm nay, đơn mua gói được duyệt hay bị từ chối, được admin tặng gói hoặc lượt AI, gói còn 3 ngày và còn 1 ngày. Gói đã hết hạn thì không nhắc ghi sổ. Admin nhận báo khi có đơn mới chờ xác nhận. Mỗi người tự tắt từng loại.
- Mỗi việc chỉ báo một lần (bảng `push_sent`). Thông báo hiện trên màn hình khóa nên không ghi số dư hay số tiền trong sổ.
- Khóa VAPID app tự tạo lần đầu và cất trong `app_settings` (khóa riêng được mã hóa), không cần thêm vào `.env`.
- Lịch tối chạy bằng Vercel Cron (`vercel.json`, 13:00 giờ UTC là 20 giờ Việt Nam; gói Vercel miễn phí có thể lệch trong vòng một giờ). Nhắc ghi sổ, nợ, gói sắp hết hạn đều đi qua lịch này.
- Máy đã gỡ app hoặc hủy quyền thì nhà mạng trả lỗi và app tự bỏ máy đó. Đăng xuất thì máy đó thôi nhận thông báo của tài khoản.

## Ảnh theo ngày

Trang **Ảnh** (`/anh`) là lịch tháng: ô ngày có ảnh thì hiện ảnh mới nhất của ngày đó, nhiều ảnh thì có số ở góc. Bấm một ngày để xem ảnh lớn, vuốt trái phải (hoặc phím ← →) để qua ảnh khác. Hết ảnh của ngày thì sang ngày kế. Ở Tổng quan có dải **Ảnh gần đây**.

- **Chụp món**: chụp món vừa mua hay vừa ăn, gõ số tiền, lưu thành một khoản chi kèm ảnh. Số tiền do người dùng gõ, không dùng AI.
- Ảnh hóa đơn đã lưu kèm giao dịch cũng hiện trên lịch, có nhãn Hóa đơn.
- Ảnh gắn với giao dịch qua cột `attachment_url` có sẵn, không thêm bảng. Bỏ ảnh thì giao dịch vẫn giữ; xóa giao dịch thì ảnh cũng bị xóa.
- Ảnh lưu ở Cloudinary của kho người đó, thư mục `so-thu-chi/anh/u<id>`. Ảnh nhỏ trên lịch do Cloudinary cắt khi có người xem lần đầu, không tốn thêm chỗ lưu. Chưa có Cloudinary thì không chụp món được.
- Chỉ chủ tài khoản xem được ảnh của mình.

## Quản trị hệ thống

Admin chỉ quản lý hệ thống, không có sổ thu chi. Đăng nhập bằng tài khoản admin thì vào thẳng **Quản trị → Tài khoản**. Các trang sổ đưa admin về đó, API sổ trả 403. Admin vẫn đổi tên, mật khẩu và đăng xuất ở **Quản trị → Cài đặt**.

Màn **Tài khoản** liệt kê mọi người dùng, cả người đăng ký bằng email lẫn bằng tên đăng nhập, kèm chỗ đang lưu sổ, ảnh và khóa AI. Mở một tài khoản thì có ba phần riêng:

- **Kho dữ liệu**: ví, giao dịch, ngân sách, danh mục riêng, khoản nợ. Người mới đăng ký nằm ở DB trong `.env` tới khi admin nhập link DB riêng. Link DB riêng tạo như link trong `.env`, thường là một TiDB Cloud Starter. App tự tạo database, bảng và danh mục mặc định.
- **Kho ảnh**: Cloudinary riêng của tài khoản. Chưa có thì dùng Cloudinary chung.
- **Khóa AI riêng**: nhóm khóa Gemini của tài khoản, dùng cho Nói, Chụp hóa đơn và Trợ lý AI. Chưa có khóa riêng thì dùng nhóm khóa chung. Có khóa riêng thì chỉ dùng nhóm đó: khóa hết lượt thì sang khóa kế tiếp, hết cả nhóm thì AI của tài khoản đó tạm dừng, không dùng sang khóa chung hay khóa của người khác.

**Gán trước cho người chưa đăng ký**: cuối màn Tài khoản, admin nhập email hoặc tên đăng nhập người đó sẽ dùng, kèm link DB riêng, Cloudinary riêng, hoặc cả hai. App vào thử DB, dựng bảng sẵn và kiểm Cloudinary rồi mới lưu. Khi có người đăng ký đúng email hoặc tên đăng nhập đó, sổ và ảnh của họ vào thẳng chỗ riêng, không qua DB chung. Ai không được gán trước thì dùng DB trong `.env` và Cloudinary chung. Khóa AI riêng không gán trước được, admin thêm sau khi người đó đăng ký. App không xác minh email, nên ai đăng ký đúng tên đã gán trước thì nhận chỗ lưu đó.

Đổi chỗ lưu là chuyển dữ liệu:

- **Đổi DB** (chung sang riêng, riêng sang riêng khác, riêng về chung): app chép sổ sang chỗ mới, đếm lại cho khớp, lưu link mới rồi mới xóa ở chỗ cũ. Lỗi ở bất kỳ bước nào thì sổ vẫn ở chỗ cũ. Chỗ mới phải chưa có sổ của người đó. Có ô "không chép dữ liệu" để bắt đầu sổ mới khi chỗ cũ đã hỏng.
- **Đổi Cloudinary**: app chép từng ảnh sang Cloudinary mới (giữ thư mục), sửa link trong sổ, rồi xóa ảnh ở chỗ cũ. Một ảnh chép lỗi thì hủy cả lượt và xóa các bản đã chép. Ảnh cũ nào không xóa được (vì không còn khóa của Cloudinary cũ) thì app báo số lượng để admin tự xóa.
- Nên chuyển lúc người đó không đang ghi sổ. Một lần chuyển có thể mất vài phút.
- DB trong `.env` luôn giữ tài khoản, mật khẩu, khóa AI, cài đặt và bảng gán kho.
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
- Migration `20261222180000_account_storage` đổi bảng gán kho từ theo email sang theo tài khoản. Kho đã gán cho email chưa đăng ký sẽ bị bỏ; kho của email đã có tài khoản được giữ.
- Migration `20261222200000_pending_stores` thêm bảng `pending_stores` cho việc gán trước. Kho gán cho email chưa đăng ký đã bị bỏ ở migration trước thì admin nhập lại ở khối gán trước.
- Migration `20261226120000_ai_plans` thêm hai cột lượt AI vào `users` và ba bảng `ai_plans`, `ai_orders`, `ai_usage`. Sau khi chạy, admin vào **Quản trị → Gói** nhập tài khoản nhận tiền và tạo gói.
- Migration `20261228160000_member_plans` thêm gói thành viên: cột `plan_tier`, `plan_until`, `plan_ai_monthly`, `plan_trial` trong `users`, cột `tier` trong `ai_plans` và `ai_orders`. Người dùng đang có được tặng 30 ngày gói Pro (500 lượt AI mỗi tháng); gói lượt AI cũ bị tắt bán, lượt đã mua hay được tặng vẫn dùng tới hết hạn.
- Migration `20261228180000_push_notifications` thêm cột `push_off` vào `users` và hai bảng `push_devices`, `push_sent` cho thông báo đẩy.
- Địa chỉ `/api/cron/daily` không cần đăng nhập để Vercel Cron gọi được. Chưa đặt `CRON_SECRET` thì nó chỉ chạy buổi tối (19–23 giờ Việt Nam) và mỗi ngày một lần, ai gọi thử cũng không gửi lặp. Muốn chặn hẳn thì thêm biến `CRON_SECRET` trong cài đặt dự án trên Vercel (Vercel tự gửi kèm khi gọi lịch).
