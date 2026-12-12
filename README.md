# ŚOLE Coffee House & Bar

Website cho ŚOLE (St Clair, Adelaide), tổ chức theo cùng kiến trúc với `lumi-lane-version2` và `lebon-kumo`:

```text
sole-coffee/
├── website/  Next.js static export (code trong website/src/) → Cloudflare Pages
├── backend/  Django API + admin → Render (free), database Supabase Postgres, email Brevo
└── scripts/  lệnh phát triển và vận hành (make help)
```

Bản gốc (chỉ có front end) nằm ở `D:\Data\projects\sole-site` và được giữ nguyên; repo này là bản đã đóng gói lại và có backend.

## Chạy local

Yêu cầu: Node.js 22+ và Python 3.12.

```powershell
# Backend (terminal 1)
cd backend
py -3.12 -m venv .venv
.venv\Scripts\Activate.ps1
pip install -r requirements.txt
Copy-Item .env.example .env       # (đã có sẵn .env cho máy này)
python manage.py migrate          # tạo db.sqlite3 và nạp menu từ menu.json
python manage.py bootstrap        # vai trò "Café staff"
python manage.py createsuperuser  # tạo tài khoản admin (nhập tay)
python manage.py runserver        # http://127.0.0.1:8000/admin/

# Website (terminal 2)
cd website
npm ci
npm run dev                        # http://localhost:3220, gọi API local (website/.env.development)
```

Với GNU Make, từ thư mục gốc: `make help`, `make install`, `make migrate`, `make run`, `make website`, `make gate`.

## Hai chế độ của website

- **Live**: có `NEXT_PUBLIC_API_BASE_URL` lúc build. Tài khoản, đặt bàn, yêu cầu báo giá function/catering, danh sách chờ khai trương (khi quán ở trạng thái `opening-soon`), đơn pickup và thẻ The ŚOLE Society đều lưu trên backend. Giá và tình trạng "Sold out" lấy từ admin mỗi lần mở trang. `website/.env.production` (được commit, không có bí mật) đã trỏ sẵn tới `https://sole-coffee.onrender.com`, nên `npm run build` ra bản live; `npm run dev` đọc `website/.env.development` (API local `http://127.0.0.1:8000`). Đừng tạo `website/.env.local` trừ khi muốn ghi đè cả hai.
- **Demo**: không có biến đó (hoặc `npm run build:demo`): mọi thứ chỉ lưu trong trình duyệt như bản gốc, có nút "Demo tools" trên thẻ Society. Test e2e chạy ở chế độ này, nên `npm run gate` luôn build demo.

Giỏ hàng luôn nằm trong trình duyệt; khi đặt đơn (phải đăng nhập), server tự tính giá từ database, không tin giá từ trình duyệt. Đơn pickup trả tiền tại quầy.

## API (backend)

| Method | Đường dẫn | Việc |
| --- | --- | --- |
| GET | `/health/` | Kiểm tra server + database (Render health check, và để ping giữ server thức) |
| GET | `/api/menu/` | Giá và tình trạng còn/hết của từng món (id giống website: `<tab>--<slug>`) |
| GET | `/api/content/` | Chữ và ảnh đã sửa trong admin, cho lần build của website (ảnh: `/api/content/photos/<mã>/`) |
| POST | `/api/account/register/` | Tạo tài khoản → token + 1 stamp chào mừng |
| POST | `/api/account/login/`, `/api/account/logout/` | Đăng nhập / đăng xuất (Bearer token) |
| GET/PATCH | `/api/account/me/` | Xem / sửa hồ sơ (tên, email, điện thoại, sinh nhật) |
| GET | `/api/account/dashboard/` | Hồ sơ + thẻ Society + booking + báo giá + đơn của member |
| POST | `/api/bookings/` | Đặt bàn 1–8 khách, 7:00am–4:00pm (khách vãng lai cũng được) |
| POST | `/api/enquiries/` | Yêu cầu báo giá function (9–40 khách) / catering (10–200 người) |
| POST | `/api/opening-list/` | Ghi tên + email vào danh sách chờ khai trương |
| POST | `/api/orders/` | Đơn pickup (cần đăng nhập), trả tiền tại quầy, +1 stamp |
| GET | `/api/society/` | Thẻ Society hiện tại (stamp, số lần ghé, hạng) |
| POST | `/api/society/redeem/` | Đổi 8 stamp lấy 1 ly cà phê miễn phí |

Quy tắc The ŚOLE Society giống website (`website/src/lib/society.ts`): 1 đơn = 1 stamp, thẻ đầy thì không cộng thêm, đổi thưởng xong về 0. Tổng số lần ghé (mọi stamp từng nhận, không bao giờ reset) quyết định hạng: Member (0–15), Gold (16–39), Noir (40+). Đơn bị nhân viên chuyển sang **Cancelled** thì stamp của đơn đó bị thu lại (nếu thẻ chưa đổi).

## Quản trị (Django Admin)

`/admin/` dùng giao diện `admin_ui` lấy từ lumi-lane-version2 / lebon-kumo, đổi sang thương hiệu ŚOLE: màu burgundy, giấy ivory, chữ vàng, viền đôi mảnh màu vàng và dấu ◆ trên đường kẻ (ngôn ngữ "bản in" của website), vòm đèn LED ấm sau banner, font Cormorant Garamond và Jost, logo chữ ŚOLE thật, ảnh quầy fluted ở trang đăng nhập, có chế độ tối.

- **Overview**: đơn đang mở, doanh thu đơn hôm nay, bàn hôm nay, yêu cầu báo giá, member mới, ai sắp đủ 8 stamp, lối tắt (đặt bàn qua điện thoại, sửa giá, cho stamp, danh sách chờ khai trương).
- Thanh bên có số đếm việc đang chờ. Các trang danh sách có nút đổi trạng thái hàng loạt.
- **Bookings**: Table requests và Functions & catering (New → Contacted → Confirmed / Cancelled), Opening list (đánh dấu đã báo tin khai trương).
- **Orders**: Pickup orders (Received → Preparing → Ready for pickup → Picked up).
- **Menu**: sửa giá, bỏ tick **Available** để báo hết món (website hiện "Sold out" ngay lần mở trang sau). Tab **On the menu** của mỗi món: tên, mô tả, mô tả tiếng Tây Ban Nha và ảnh (lên website sau khi Publish).
- **Website content**: sửa chữ và hình của website, xem phần dưới.
- **Members**: thẻ Society (8 ô), hạng, số đơn; Society stamps (cho stamp khi mua tại quầy) và Free coffees.

Menu in của quán nằm ở `website/src/data/real-menu.json`; sửa xong chạy `npm run menu` (trong `website/`) để tạo lại `menu.json` cho website và backend. Cập nhật menu trong database từ `website/src/data/menu.json`: `make sync_menu` (thêm `--keep-prices` để giữ giá, `--keep-text` để giữ tên và mô tả đã sửa trong admin).

## Sửa nội dung website (Website content)

**Admin → Website → Website content** (`/admin/content/contenttext/`). Mỗi tab là một trang của website: giờ mở cửa, điện thoại, email, địa chỉ, trạng thái khai trương, chữ và hình.

1. Sửa rồi bấm **Save**: nội dung được giữ trong admin, website chưa đổi.
2. Bấm **Publish** (hoặc **Save and publish**): Cloudflare build lại website với nội dung mới, mất vài phút. Dòng trạng thái đầu trang cho biết website đã hiện đủ chưa.

- Để trống một ô là quay về câu gốc. Ô thứ hai là bản tiếng Tây Ban Nha; để trống thì khách xem tiếng Tây Ban Nha vẫn thấy câu tiếng Anh.
- Ảnh: JPG, PNG hoặc WebP, tối đa 15 MB (ảnh HEIC của iPhone phải lưu thành JPG trước). Server xoay đúng chiều, xoá thông tin GPS và thu nhỏ; lúc build website tự cắt và nén ra AVIF. Bốn món trên trang Home cần ảnh nền trong suốt.
- Nội dung đã Save cũng lên website khi có người push code lên `main`, vì lần build đó đọc cùng nội dung.
- Chỉ superuser vào được. Muốn cho nhân viên sửa: Team → Roles, thêm quyền **Can change website line**.
- Chưa sửa được ở đây: thêm hoặc bớt món trên website (vẫn ở `menu.json`), khung giờ đặt bàn 7:00am–4:00pm, chấm vị trí trên bản đồ vẽ.

**Cài nút Publish (một lần):** Cloudflare → project Pages → **Settings → Builds → Deploy hooks** → tạo hook cho nhánh `main` → chép URL vào biến `WEBSITE_DEPLOY_HOOK_URL` của service trên Render. URL này là bí mật, đừng commit. Nếu website dùng domain khác, đặt thêm `WEBSITE_URL`.

**Trên máy:** lưu trong admin local rồi chạy lại `npm run dev` để thấy thay đổi.

**Bên trong:** app `backend/content` chỉ lưu những gì khác bản gốc (ảnh nằm trong database vì ổ đĩa Render free bị xoá mỗi lần deploy) và trả ra ở `/api/content/`. `website/scripts/pull-content.mjs` tải về trước mỗi lần build; `website/src/lib/cms.ts` đè lên các file JSON. Backend không trả lời thì build dừng, website đang chạy giữ nguyên. Danh sách ô được sửa nằm ở `website/cms/fields.json`; sửa file này (hoặc câu gốc của một ô) thì chạy `npm run content:schema`.

## In phiếu bếp (Kitchen screen)

**Admin → Orders → Kitchen screen** (`/admin/orders/order/kitchen/`) là trang toàn màn hình để mở trên máy tính đặt cạnh máy in bếp. Cứ 8 giây trang hỏi server một lần. Có đơn pickup mới thì trang kêu "ting" và, nếu bật **Print tickets on this device**, tự in phiếu bếp khổ 80 mm: mã đơn, ASAP, tên + số điện thoại khách, món và số lượng, ghi chú của khách, giờ đặt và số tiền trả tại quầy. Mỗi thẻ đơn có nút **Print / Print again** và nút chuyển bước (Start preparing → Ready for pickup → Picked up).

Mỗi phiếu chỉ **tự in một lần**, kể cả khi mở nhiều màn hình (trường `Order.kitchen_printed_at` ghi lại). Nút **Print kitchen ticket** trên trang chi tiết đơn, hoặc *Print again* trên thẻ, luôn in; từ lần thứ hai phiếu có chữ COPY. Code nằm ở `backend/orders/kitchen.py`, template ở `backend/orders/templates/orders/`.

Cài máy tính in phiếu (Windows):

1. Cắm máy in nhiệt 80 mm (USB hoặc LAN, cài driver Windows), đặt làm **máy in mặc định**, in thử một trang test của Windows.
2. Tạo shortcut Chrome in thẳng không hiện hộp thoại, dùng profile riêng để cờ luôn có tác dụng:
   `"C:\Program Files\Google\Chrome\Application\chrome.exe" --kiosk-printing --user-data-dir="C:\KitchenChrome" https://<backend>/admin/orders/order/kitchen/`
3. Mở shortcut, đăng nhập bằng tài khoản nhân viên có quyền xem đơn, bấm **Start** (để trang được phát tiếng) rồi bật **Print tickets on this device**. Chỉ bật trên đúng máy này; các màn hình khác chỉ để xem.
4. Nếu phiếu đầu tiên có header/footer hoặc lề sai: mở profile đó một lần **không** có `--kiosk-printing`, mở một phiếu bất kỳ, Ctrl+P, chọn máy in, Margins *None*, bỏ tick *Headers and footers*, in. Chrome sẽ nhớ cài đặt.
5. Trong Power settings của Windows, tắt chế độ ngủ trong giờ mở cửa.

Nếu màn hình báo "signed out" hoặc "cannot reach the server" thì đơn mới không hiện và không in cho tới khi kết nối lại; đơn bị lỡ sẽ tự in khi có lại. Đơn chưa in được có nhãn đỏ **Ticket not printed** trên thẻ.

## Deploy

### 1. Key: `backend/.env.prod`

File này không lên git và đã điền đủ: `DJANGO_SECRET_KEY` (sinh sẵn), `DATABASE_URL` (Supabase, session pooler, mật khẩu đã mã hoá `@` thành `%40`), `BREVO_API_KEY`, `DEFAULT_FROM_EMAIL`, `BOOKING_NOTIFICATION_EMAIL` (lấy từ `note.txt`, file này cũng nằm ngoài git). Đổi key sau này thì sửa đúng các dòng đó:

| Biến | Lấy ở đâu |
| --- | --- |
| `DATABASE_URL` | Supabase → Project Settings → Database → Connection string → **Session pooler** (port 5432); ký tự `@ : / # ?` trong mật khẩu phải mã hoá (`@` → `%40`) |
| `BREVO_API_KEY` | Brevo → SMTP & API → API keys (bắt đầu bằng `xkeysib-`) |
| `DEFAULT_FROM_EMAIL` | Một sender đã xác minh trong Brevo |
| `BOOKING_NOTIFICATION_EMAIL` | Hộp thư của quán nhận email booking / báo giá / đơn (nhiều địa chỉ thì cách nhau dấu phẩy) |

Bảng của ŚOLE nằm trong schema riêng `sole` (`DB_SCHEMA=sole`), nên dùng chung một project Supabase với dự án khác cũng không đụng bảng.

### 2. Backend: Render (free)

Database Supabase đã được khởi tạo ngày 29/11/2026 (schema `sole`): 20 bảng, 30 món trong 6 nhóm menu, vai trò **Café staff** và tài khoản admin `admin` (superuser). Mỗi lần deploy, Render chạy lại `migrate` và `bootstrap`, nhưng không đụng vào dữ liệu đã có.

1. Đẩy repo lên GitHub. Render → New → **Blueprint** → chọn repo (Render đọc `backend/render.yaml`, `rootDir: backend`, service `sole-coffee`).
2. Vào service `sole-coffee` → **Environment** → **Add from .env** → dán toàn bộ nội dung `backend/.env.prod` → **Save**.
3. Nếu Render đặt tên khác `sole-coffee.onrender.com`, sửa `PUBLIC_BACKEND_URL`, `DJANGO_ALLOWED_HOSTS`, `CSRF_TRUSTED_ORIGINS` trong `.env.prod` và `NEXT_PUBLIC_API_BASE_URL` trong `website/.env.production`.

Build command tự chạy `collectstatic`, `migrate` (tạo bảng + nạp menu) và `bootstrap` (vai trò **Café staff**). Không có tài khoản nào được tạo từ biến môi trường: tạo admin bằng tay, một lần, từ máy mình (chạy trên database thật):

```powershell
make superuser env=prod
make changepassword user=admin env=prod
```

Không có `make`: `cd backend; $env:DJANGO_ENV_FILE=".env.prod"; .venv\Scripts\python.exe manage.py createsuperuser`.

Nhân viên: Staff accounts → Add, tick "Staff status", chọn vai trò **Café staff** (xem và cập nhật booking, báo giá, danh sách chờ, đơn, giá món, cho stamp; không sửa được tài khoản nhân viên).

**Giữ server thức:** Render free ngủ sau ~15 phút không có request. Ping `https://sole-coffee.onrender.com/health/` mỗi 5 phút (đã có); `/health/` có truy vấn database nên Supabase cũng không bị tạm dừng.

**Email (Brevo):** mỗi booking, yêu cầu báo giá và đơn pickup mới gửi một email HTML (bố cục của lumi-lane, màu ŚOLE; template ở `backend/config/templates/emails/`) tới `BOOKING_NOTIFICATION_EMAIL`. Tài khoản Brevo hiện đang bật **Authorised IPs** (kiểm tra ngày 29/11/2026 bị trả 401), nên phải tắt nó ở https://app.brevo.com/security/authorised_ips (Render free không có IP cố định), nếu không email sẽ không gửi được. Email lỗi không làm mất booking hay đơn, chỉ ghi log.

**Lỗi:** `/api/...` luôn trả JSON `{"error": "..."}` (kể cả 404, 405, 500) để website hiện được câu báo lỗi; các trang khác (admin) có trang 400/403/404/500 riêng theo giao diện admin.

### 3. Website: Cloudflare Pages

Cloudflare → Workers & Pages → Create → Pages → kết nối repo GitHub:

| Thiết lập | Giá trị |
| --- | --- |
| Project name | `sole-coffee` → https://sole-coffee.pages.dev |
| Production branch | `main` |
| Framework preset | Next.js (Static HTML Export) |
| Root directory | `website` |
| Build command | `npm run build` |
| Build output directory | `out` |
| Biến môi trường | `NODE_VERSION=22` (các biến `NEXT_PUBLIC_*` đã nằm trong `website/.env.production`) |

Không nối GitHub được? Build trên máy rồi upload thẳng:

```powershell
cd website
npm run build
npx wrangler pages deploy out --project-name sole-coffee
```

`website/public/_headers` đặt cache dài hạn cho ảnh và file `_next`. `CORS_ALLOWED_ORIGINS=*` trong `.env.prod` nên domain nào của Pages cũng gọi được API. (`website/vercel.json` vẫn giữ nếu muốn deploy lên Vercel như trước.)

## Cấu trúc website

```text
website/
├── src/
│   ├── app/         các trang (App Router), CSS và font
│   ├── components/  component React (LiveSync nạp menu + dữ liệu member khi live, LivePrice)
│   ├── lib/         logic: api.ts (gọi backend), store.ts (demo/live), auth.ts, cart, society, booking…
│   └── data/        nội dung: business.json, menu.json, site.json, functions.json, images.json…
├── public/          ảnh đã tối ưu và file tĩnh (~10 MB)
├── scripts/         script dựng ảnh/font, prune-webp, build-demo, postbuild, QA
└── tests/           unit (Vitest) và e2e (Playwright, chạy trên bản demo)
```

Ảnh: mỗi ảnh có bản AVIF ở mọi kích thước (trình duyệt chọn theo màn hình) và đúng một bản WebP lớn nhất làm dự phòng cho trình duyệt không đọc được AVIF (`scripts/prune-webp.mjs`, chạy cuối `npm run images`). `public/img` từ 15 MB xuống 9,8 MB.

## Kiểm tra

- `make test-backend` (hoặc `python manage.py test config admin_ui content` trong `backend/`): test API, trang admin và Website content.
- `npm run gate` trong `website/`: typecheck, lint, unit, build demo, e2e. `make gate` chạy cả hai.
- `npm run check:content`: liệt kê những nội dung còn là placeholder (`"demo": true`: giá, giờ mở cửa, địa chỉ, ảnh món…), phải thay trước khi ra mắt.

Không commit `.env`, `.env.local`, `.env.prod`, `db.sqlite3`, `.venv`, `node_modules`, `.next`, `out`, `qa/`, `_reference/`.
