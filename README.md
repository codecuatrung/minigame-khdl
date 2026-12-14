# 🎄 HUPH Winter Quest – Hệ Thống Web Minigame Giáng Sinh Full-Stack (v2.1)

**“VUI GIÁNG SINH – RINH QUÀ XINH CÙNG 6 NGÀNH HỌC”** – Trường Đại học Y tế Công cộng (HUPH).

## Kiến trúc hệ thống phân tầng (Production Core)

| Tầng / Thư mục | Trách nhiệm |
|---|---|
| `src/server/infrastructure/` | SQLite WAL + Versioned Migrations (`schema_migrations`), bảo mật **PBKDF2-SHA256 (310,000 vòng)**, **JWT HS256 + SHA-256 Refresh Token Rotation**, `LoginThrottle` chống brute-force, `SlidingWindowRateLimiter`, Log JSON có `requestId`, chuẩn lỗi **RFC 9457 (`ProblemDetails`)** |
| `src/server/application/` | Nghiệp vụ chấm điểm Quiz phía server (`quizService`), chống nhận quà trùng theo MSV/SĐT, phát quà transaction nguyên tử (`redemptionService`), phân quyền RBAC 3 vai trò (`authService`) & Nhật ký kiểm toán (`audit_logs`) |
| `src/app/api/` | REST API đầy đủ + Health Probes (`/api/health/live`, `/api/health/ready`), Metadata (`/api/v1/meta`), tài liệu **OpenAPI 3.1** (`/api/openapi`) & xuất Backup JSON (`/api/admin/backup`) |
| `src/middleware.ts` | Security Headers toàn cục (`X-Request-Id`, `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy`, `HSTS`) |
| `src/app/` & `src/components/` | Giao diện Cyber-Christmas (Khoa học dữ liệu) + 5 ngành học HUPH, tuyết rơi + hạt nhị phân `0`/`1`, thanh mở khóa 4 mốc quà, âm thanh Web Audio API, tải thiệp chia sẻ Story PNG & **BTC Control Center 5 tab** |
| `Dockerfile` & `compose.yaml` | Multi-stage Next.js standalone Docker image + Persistent Volume `/data` + Built-in `HEALTHCHECK` + Profile PostgreSQL tùy chọn |
| `tests/` & `.github/workflows/ci.yml` | Bộ kiểm thử tự động Security & Core Integration + CI GitHub Actions |

---

## Tài khoản & Phân quyền mặc định (RBAC 3 vai trò)

- **Admin (`admin` / `Admin@12345`)**: Toàn quyền phát quà QR, chỉnh tồn kho, sửa ngân hàng 60 câu hỏi, quản lý tài khoản RBAC, xem Audit Logs và tải Backup DB.
- **Staff (`staff` / `Staff@12345`)**: Quét/nhập mã QR xác nhận phát quà, cập nhật tồn kho, xem thống kê.
- **Viewer**: Chỉ xem báo cáo thống kê (tạo thêm trong tab *Phân quyền RBAC*).

> Có thể đổi mật khẩu mặc định và `AUTH_SECRET` qua file `.env` (tham khảo `.env.example`).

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

Nếu muốn chạy kèm PostgreSQL 16 (tự khởi tạo `supabase/schema.sql`):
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
