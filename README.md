# Tây Du Ký Online — TikTok LIVE Interactive PK (100% Self-Hosted)

Ứng dụng Desktop tương tác **TikTok LIVE PK (Ngộ Không vs Phật Tổ)** chạy hoàn toàn trên máy cá nhân (self-hosted, không phụ thuộc server trung gian, không quảng cáo).

---

## Cách dùng NHANH NHẤT (0% Setup — Giải nén là chạy ngay)

Không cần cài Node.js, không cần cài Python, không cần cài `yt-dlp`:

1. Vào mục **[Releases](https://github.com/hanhdevsgu/tay-du-ky-tiktok-live/releases/latest)** và tải file **`TayDuKyOnline-Portable-Win64.zip`**.
2. Giải nén ra một thư mục bất kỳ (ví dụ `C:\TayDuKyOnline`).
3. Mở file **`TayDuKyOnline.exe`**.
4. Nhập **@username TikTok đang LIVE** ở Bảng Điều Khiển → bấm **Kết nối LIVE** → bấm **Bắt đầu trận PK ngay** trên cửa sổ 9:16 → đưa cửa sổ **`Tây Du Ký Online · LIVE 9:16`** vào **TikTok LIVE Studio / OBS** là xong!

---

## Tính năng nổi bật

- **Kết nối trực tiếp TikTok LIVE** (tự động nhận Comment, Tap Tim, Follow, Share, Quà tặng) bằng chế độ HTTP polling ổn định, không cần key bên thứ 3.
- **Sân khấu dọc 9:16 chuẩn điện thoại** cho TikTok LIVE Studio / OBS:
  - Khoảng trên cùng chừa sẵn cho Webcam.
  - Giữa là sân khấu PK 16:9 Ngộ Không vs Phật Tổ + HUD chỉ dẫn lệnh (`SỐ 1 = NGỘ KHÔNG (↑)`, `SỐ 2 = PHẬT TỔ (↓)`, `TIM / SHARE = NGỘ KHÔNG • FL = PHẬT TỔ`) + bảng quà dọc bên phải + huy hiệu `VUA BÁ KHÍ`.
  - Góc dưới phải hiển thị **TOP TAP TIM** và **TOP DONATE** kèm avatar thật theo thời gian thực (tự reset sạch mỗi lần mở phiên LIVE mới).
- **Nhạc nền YouTube sạch không quảng cáo**: Dán link YouTube trực tiếp trong Bảng Điều Khiển (đã nhúng sẵn `yt-dlp.exe` độc lập + lọc đoạn quảng cáo SponsorBlock).
- **Tự động giảm nhạc khi nói (Mic Auto-Ducking)**: Khi bật mic, nhạc nền tự hạ nhỏ `-82%` để giọng nói luôn rõ hơn nhạc, kèm thanh âm lượng logarit mượt.

---

## Chạy từ mã nguồn (dành cho Dev)

Yêu cầu: Windows 10/11, [Node.js 18+](https://nodejs.org/).

```bash
git clone https://github.com/hanhdevsgu/tay-du-ky-tiktok-live.git
cd tay-du-ky-tiktok-live
npm install
npm run desktop
```

Hoặc chỉ cần nhấp đúp **`START.bat`**.

### Build lại bản Portable `.exe`

```bash
npm run build:exe
```

File đầu ra nằm trong thư mục `dist/win-unpacked/TayDuKyOnline.exe`.
