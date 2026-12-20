# 🎄 HUPH Winter Quest – Hệ Thống Web Minigame Giáng Sinh Full-Stack (v2.1)

**“VUI GIÁNG SINH – RINH QUÀ XINH CÙNG 6 NGÀNH HỌC”** – Trường Đại học Y tế Công cộng (HUPH).

## Thể lệ và kho quà

Mỗi lượt chơi có 10 câu, mỗi câu 20 giây. Câu 1–4 dễ, câu 5–7 trung bình và câu 8–10 là tình huống Giáng sinh để vận dụng kiến thức theo ngành. Mỗi ngành có 24 câu vận dụng. Mỗi câu đúng được 1 điểm. Hệ thống đảo câu trong từng nhóm độ khó và đảo thứ tự đáp án.

| Số câu đúng | Quà ở mốc cao nhất | Kho mặc định |
|---|---|---|
| 0–2 | Chưa có quà | — |
| 3–5 | Sticker | 60 |
| 6–8 | Móc khoá | 30 |
| 9–10 | Bờm Giáng sinh phiên bản giới hạn | 10 |

Tên quà chỉ hiện khi người chơi đạt mốc. Mỗi mã được đổi một lần cho phần quà ở mốc cao nhất. Số lượng giảm khi BTC xác nhận đổi mã tại gian hàng. Mã QR không giữ chỗ. Khi hết kho, hệ thống từ chối phát quà và giữ trạng thái chưa đổi. BTC có thể chỉnh tổng số và số còn lại tại trang quản trị.

Lần khởi động đầu tiên sau khi cập nhật, SQLite tự chuyển sang 3 mốc và lưu bảng quà trước đó trong `rewards_before_v3`. Mã R4 cũ chuyển sang R3. Những lượt đã đổi quà vẫn giữ trạng thái đã đổi.

## Kiến trúc thư mục chuẩn (Frontend · Backend · Database)

| Thư mục | Trách nhiệm |
|---|---|
| `frontend/` | Toàn bộ giao diện người dùng: `views/` (Trang chủ, Quiz, Kết quả QR, BTC Admin), `components/` (Logo HUPH, Tuyết rơi, Thẻ câu hỏi, Chatbot AI, Thanh mốc quà, Popup quà) và `lib/` (âm thanh Web Audio API) |
| `backend/` | Lõi nghiệp vụ & hạ tầng server: `application/` (`quizService` đảo 10/80 câu & đảo A/B/C/D, `authService` RBAC 3 vai trò, `redemptionService` phát quà nguyên tử, `aiAssistantService`) và `infrastructure/` (PBKDF2-SHA256, JWT HS256, Rate Limiter, LoginThrottle, RFC 9457, JSON Logger) |
| `database/` | Tầng dữ liệu tách biệt: `sqlite.ts` (SQLite WAL + Versioned Migrations), `seeds/` (ngân hàng **480 câu hỏi** `questions.json` — 80 câu/ngành, `majors.ts`, `rewards.ts`) và `postgres/schema.sql` (schema PostgreSQL 16) |
| `src/app/` & `src/middleware.ts` | Tầng định tuyến Next.js 15 App Router (trang wrapper gọi `@frontend/views/*`, 20 REST API routes `/api/*` gọi `@backend/*` và Security Headers toàn cục) |
| `public/` | Tài nguyên tĩnh (Logo chính thức Trường ĐH Y tế Công cộng `images/huph-logo.webp`) |
| `Dockerfile` & `compose.yaml` | Multi-stage Next.js standalone Docker image + Persistent Volume `/data` + `HEALTHCHECK` + Profile PostgreSQL 16 |
| `tests/` & `.github/workflows/ci.yml` | Bộ kiểm thử tự động Security, Core Integration & AI Chatbot + CI GitHub Actions |

---

## Phân quyền Quản trị BTC (RBAC 3 vai trò)

- **Admin (`admin`)**: Toàn quyền phát quà QR, chỉnh tồn kho, sửa ngân hàng 480 câu hỏi, quản lý tài khoản RBAC, xem Audit Logs và tải Backup DB.
- **Staff (`staff`)**: Quét/nhập mã QR xác nhận phát quà, cập nhật tồn kho, xem thống kê.
- **Viewer**: Chỉ xem báo cáo thống kê (tạo thêm trong tab *Phân quyền RBAC*).

> Có thể cấu hình mật khẩu BTC và `AUTH_SECRET` qua biến môi trường hoặc file `.env` (tham khảo `.env.example`).

---

## 1. Chạy bằng Docker (Khuyến nghị Production)

```powershell
docker compose up --build -d
```
- Web người chơi: `http://127.0.0.1:3000`
- Trang quản trị BTC: `http://127.0.0.1:3000/admin`
- Health checks: `http://127.0.0.1:3000/api/health/live` và `/api/health/ready`
- Tài liệu API OpenAPI 3.1: `http://127.0.0.1:3000/api/openapi`
- Dữ liệu SQLite được lưu bền vững trong Docker volume `huph_data` (`/data/huph-christmas.db`).

Nếu muốn chạy kèm PostgreSQL 16 (tự khởi tạo `database/postgres/schema.sql`):
```powershell
docker compose --profile postgres up --build -d
```

## 2. Chạy trực tiếp trên Windows

Nhấp đúp vào **`run_all.bat`** hoặc chạy lệnh:
```powershell
npm.cmd install
npm.cmd run dev
```

## 3. Chạy kiểm thử tự động & Kiểm tra kiểu (CI)

```powershell
npm.cmd run typecheck
npm.cmd test
npm.cmd run build
```
