# 🎄 HUPH Winter Quest 2026 – Minigame Giáng Sinh & Gian Hàng Bánh HUPH

**“Vui Giáng Sinh – Rinh Quà Xinh Cùng 6 Ngành Học HUPH”** — Trường Đại học Y tế Công cộng (HUPH).
- Trang chủ Minigame: https://huphminigame.vercel.app
- Trang Gian hàng Bánh Noel: https://huphminigame.vercel.app/gian-hang
- Trang Quản trị BTC (Admin / Staff): https://huphminigame.vercel.app/admin
- Màn hình TV trực tiếp gian hàng: https://huphminigame.vercel.app/tv

## 1. Thể lệ Minigame & 3 Mốc Quà Bí Mật

Mỗi lượt chơi gồm **10 câu hỏi** (20 giây/câu): câu 1–4 mức Dễ, câu 5–7 mức Trung bình, câu 8–10 là tình huống Giáng sinh vận dụng theo ngành học. Hệ thống tự động đảo **480 câu hỏi** (80 câu/ngành) và đảo thứ tự đáp án A/B/C/D chống trùng lặp.

| Số câu đúng | Quà ở mốc cao nhất | Kho mặc định |
|---|---|---|
| 0–2 | Chưa đạt mốc quà | — |
| 3–5 | Mốc 1: Sticker | 60 suất |
| 6–8 | Mốc 2: Móc khoá | 30 suất |
| 9–10 | Mốc 3 Giới hạn: Bờm Giáng sinh | 10 suất |

- Quà chỉ bật mí khi chạm mốc (kèm hiệu ứng chạm mở hộp quà rung lắc).
- Mỗi mã sinh viên nhận **1 Mã QR** đổi **1 phần quà ở mốc cao nhất** tại gian hàng BTC.
- Sau khi hoàn thành, người chơi có thể **xem trước & tải ảnh Thiệp Giáng Sinh PNG** (khổ 4:5 Facebook hoặc 9:16 Story, tự động ẩn Mã QR & MSSV để bảo mật).

## 2. Gian Hàng Bánh Noel & Theo Dõi Đơn Hàng

- Trang `/gian-hang` trưng bày 2 dòng bánh chủ lực (**Bánh Quy Nứt Tuyết** & **Cookie Chocochip Mềm**) với 2 sắc vị **Xanh Matcha** – **Đỏ Red Velvet** (và Mix 2 vị) cùng các Combo tiết kiệm.
- Khách chọn vị, thêm vào giỏ hàng và tạo **Phiếu Đặt Bánh (`HUPH-BANH-XXX`)** ngay trên điện thoại.
- Dữ liệu đơn bánh, tồn kho bánh, người chơi, Bảng vàng và tồn kho quà được **đồng bộ đám mây qua Vercel Blob (riêng tư)** giúp mọi thiết bị (điện thoại khách, máy Staff, Admin, TV) luôn cập nhật chung một dữ liệu trực tiếp.

## 3. Phân Quyền Quản Trị BTC (3 Vai Trò)

- **Admin (`admin`)**: Toàn quyền phát quà QR, thêm/sửa/xóa người chơi, theo dõi đơn bánh & tồn kho gian hàng, chỉnh kho quà, sửa ngân hàng 480 câu hỏi, quản lý tài khoản, xem nhật ký hệ thống và sao lưu dữ liệu.
- **Staff (`staff`)**: Quét/nhập mã QR trao quà, thêm/sửa/xóa người chơi, theo dõi & xử lý đơn đặt bánh (xác nhận giao / hủy hoàn kho), chỉnh tồn kho bánh & kho quà.
- **Viewer (`viewer`)**: Chỉ xem thống kê báo cáo.

## 4. Cấu Trúc Dự Án

| Thư mục | Chức năng |
|---|---|
| `frontend/` | Giao diện Trang chủ, Minigame Quiz, Kết quả & Xuất Thiệp PNG, Gian hàng bánh, Trang BTC và Màn hình TV |
| `backend/` | Nghiệp vụ trò chơi, quản trị đơn bánh, phân quyền đăng nhập, trợ lý Noel AI và đồng bộ đám mây (`cloudSync.ts`) |
| `database/` | Cơ sở dữ liệu SQLite (di trú tự động tới phiên bản `v10`) và bộ dữ liệu 480 câu hỏi, 6 ngành học, 3 mốc quà |
| `src/app/` | Hệ thống trang và API Next.js 15 |
| `public/` | Hình ảnh 3D Giáng sinh, ảnh bánh gian hàng, con trỏ chuột Noel và ảnh bìa chia sẻ |
| `tests/` | Bộ kiểm thử tự động 20 kịch bản (bảo mật, chấm điểm, quản trị người chơi, đơn bánh & tồn kho) |

## 5. Hướng Dẫn Chạy & Kiểm Thử

```powershell
npm.cmd install
npm.cmd run dev
```

Chạy kiểm tra mã nguồn, kiểm thử tự động và đóng gói:

```powershell
npm.cmd run typecheck
npm.cmd test
npm.cmd run build
```
