<div align="center">

# Ai Là Triệu Phú – Việt Nam 2026

**Trải nghiệm ghế nóng truyền hình tương tác hai chiều bằng giọng nói cùng MC AI, giọng đọc Gemini TTS và bộ âm thanh chương trình nguyên bản.**

[![Node.js](https://img.shields.io/badge/Node.js-%3E%3D20.0.0-339933)](https://nodejs.org/)
[![Dependencies](https://img.shields.io/badge/Dependencies-0%20packages-0A66C2)](./package.json)
[![Gemini AI](https://img.shields.io/badge/AI-Gemini%20Chat%20%2B%20TTS%20%2B%20STT-8E75B2)](https://ai.google.dev/)
[![Tests](https://img.shields.io/badge/Tests-8%2F8%20Passing-2EA44F)](./tests/game.test.js)

</div>

---

## Điểm nổi bật

- **Đúng chuẩn luật & thang tiền 2026**: 15 câu hỏi trắc nghiệm từ dễ đến rất khó với giải thưởng tối đa **500.000.000 đồng** (mô phỏng), 2 mốc an toàn tại **Câu 5 (5.000.000 đ)** và **Câu 10 (22.000.000 đ)**.
- **Tiết tấu truyền hình 2 chặng**:
  - **Câu 1 – Câu 5**: Tiết tấu khởi động nhanh gọn, giữ mạch nhạc nền liên tục, trả lời đúng tự động chuyển thẳng sang câu tiếp theo (dừng chúc mừng ở mốc Câu 5 & mở khóa quyền thứ 4).
  - **Câu 6 – Câu 15**: Nhịp chậm rãi, hỏi chuyện giao tiếp sâu cùng MC, nhạc chốt đáp án hồi hộp và giải thích kiến thức sau mỗi câu.
- **Điều khiển hoàn toàn bằng giọng nói tiếng Việt**:
  - Hỗ trợ **Nghe liên tục rảnh tay** (tự động bật lại sau mỗi lượt MC nói) và **Thu âm AI Gemini** (tự phát hiện dứt câu VAD).
  - Nói trực tiếp để chọn đáp án (*"Chọn B"*, *"Phương án bê"*, *"Mình nghĩ là Hà Nội"*), đổi ý (*"Không, đổi sang C"*), xác nhận chốt (*"Chắc chắn rồi"*, *"Chốt luôn"*), xin quyền trợ giúp hoặc dừng cuộc chơi.
- **4 Quyền trợ giúp tương tác sống động**:
  1. **50:50** — Máy tính loại bỏ ngẫu nhiên 2 phương án sai.
  2. **Gọi điện thoại cho người thân (30 giây)** — Đồng hồ 30s chỉ chạy sau khi kết nối xong; hỗ trợ nhờ MC đọc nhanh câu hỏi.
  3. **Hỏi ý kiến bạn đồng hành** — Trao đổi trực tiếp trên sân khấu (tối đa 3 lượt hỏi đáp).
  4. **Hỏi ý kiến hai nhà thông thái (30 giây)** — Mở khóa sau khi vượt qua **Câu 5**, gồm 2 chuyên gia có giọng đọc riêng thảo luận/phản biện trực tiếp.
- **Sân khấu & Âm thanh trường quay chuẩn 16:9**:
  - Sân khấu dựng bằng HTML5 Canvas 2D phản ứng ánh sáng theo trạng thái (khởi động, hồi hộp, đúng/sai, chiến thắng), tối ưu hiệu năng khi chuyển tab.
  - Bộ điều phối âm thanh 4 kênh độc lập (`music`, `suspense`, `sfx`, `clock`) kèm tự động giảm âm lượng nền (ducking) khi MC nói.
- **Không cần cài gói ngoài (`0 dependencies`) & Hoạt động cả khi Offline**: Chạy trực tiếp trên Node.js >= 20, tự động chuyển sang chế độ MC hội thoại tiếng Việt dự phòng nếu chưa cấu hình Gemini API Key.

---

## Thang tiền thưởng 2026

| Câu hỏi | Mức thưởng (VNĐ) | Ghi chú |
| :---: | :---: | :--- |
| **15** | **500.000.000** | Giải thưởng cao nhất |
| 14 | 250.000.000 | Chặng 3 — Kịch tính cao |
| 13 | 120.000.000 | Chặng 3 — Kịch tính cao |
| 12 | 60.000.000 | Chặng 3 — Kịch tính cao |
| 11 | 30.000.000 | Chặng 3 — Kịch tính cao |
| **10** | **22.000.000** | **Mốc an toàn thứ hai** |
| 9 | 14.000.000 | Chặng 2 — Giao tiếp & suy luận |
| 8 | 10.000.000 | Chặng 2 — Giao tiếp & suy luận |
| 7 | 8.000.000 | Chặng 2 — Giao tiếp & suy luận |
| 6 | 6.000.000 | Chặng 2 — Quyền **Hai nhà thông thái** sẵn sàng |
| **5** | **5.000.000** | **Mốc an toàn đầu tiên** · Mở khóa quyền thứ 4 |
| 4 | 4.000.000 | Chặng 1 — Khởi động tiết tấu nhanh |
| 3 | 3.000.000 | Chặng 1 — Khởi động tiết tấu nhanh |
| 2 | 2.000.000 | Chặng 1 — Khởi động tiết tấu nhanh |
| 1 | 1.000.000 | Chặng 1 — Khởi động tiết tấu nhanh |

---

## Cài đặt & Chạy nhanh

### Yêu cầu
- [Node.js](https://nodejs.org/) phiên bản **>= 20.0.0**
- Trình duyệt hiện đại (Chrome / Edge khuyến nghị để hỗ trợ tốt nhất Web Speech API & MediaRecorder)

### Cách 1: Chạy 1 chạm trên Windows
1. Clone dự án về máy:
   ```bash
   git clone https://github.com/calendardk/Ai_la_trieu_phu_game.git
   cd Ai_la_trieu_phu_game
   ```
2. *(Tùy chọn)* Tạo file `.env` từ mẫu `.env.example` và điền `GEMINI_API_KEY` của bạn (hoặc nhập trực tiếp trong mục **Âm thanh & AI** trên giao diện web).
3. Nháy đúp tệp **`CHAY_ALTP_2026.bat`** — máy chủ tự khởi động và mở trình duyệt tại `http://localhost:3026`.

### Cách 2: Chạy qua dòng lệnh (Windows / macOS / Linux)
```bash
cp .env.example .env   # Tùy chọn: điền GEMINI_API_KEY
npm start
```
Mở trình duyệt tại **`http://localhost:3026`**.

---

## Biến môi trường (`.env`)

| Biến | Mặc định | Mô tả |
| :--- | :--- | :--- |
| `GEMINI_API_KEY` | *(trống)* | Khóa API Gemini (chỉ giữ ở backend, truyền qua header `x-goog-api-key`). Nếu để trống, app vẫn chạy đầy đủ bằng chế độ dự phòng. |
| `GEMINI_CHAT_MODEL` | `gemini-3-flash-preview` | Model hội thoại MC & nhân vật trợ giúp (tự động dự phòng đa model kèm cooldown). |
| `GEMINI_TTS_MODEL` | `gemini-3.8-flash-tts` | Model đọc giọng nói Gemini TTS (tự động chuyển dự phòng khi quá tải/hết quota). |
| `GEMINI_HOST_VOICE` | `Algenib` | Giọng MC mặc định: `Algenib`, `Charon`, `Algieba`, hoặc `Orus`. |
| `PORT` | `3026` | Cổng máy chủ HTTP cục bộ. |

---

## Lệnh giọng nói & Phím tắt

| Thao tác | Cách dùng bằng giọng nói | Phím tắt |
| :--- | :--- | :---: |
| Bật / dừng Thu âm AI | Nói trực tiếp khi bật **Nghe liên tục**, hoặc bấm **Thu âm AI** | `Space` |
| Chọn phương án | *"Chọn B"*, *"Phương án C"*, hoặc đọc tên đáp án | `A` `B` `C` `D` |
| Đổi đáp án trước khi chốt | *"Không, đổi sang D"*, *"Chưa chốt"* | `A` `B` `C` `D` |
| Xác nhận chốt đáp án | *"Chắc chắn rồi"*, *"Đúng rồi"*, *"Chốt luôn"* | — |
| Dùng quyền trợ giúp | *"50:50"*, *"Gọi người thân"*, *"Hỏi bạn đồng hành"*, *"Hai nhà thông thái"* | — |
| Dừng cuộc chơi | *"Tôi muốn dừng cuộc chơi"* → xác nhận *"Chắc chắn dừng"* | — |
| Đóng hộp thoại / nhật ký | — | `Esc` |

---

## Cấu trúc dự án

```text
├── server/
│   ├── index.js              # HTTP server thuần Node.js, REST API & phục vụ tệp tĩnh an toàn
│   ├── gameEngine.js         # Máy trạng thái trò chơi, luật 2026, lưu/khôi phục phiên chơi
│   ├── hostConversation.js   # MC AI Gemini, phân tích ý định tiếng Việt & fallback offline
│   ├── speechService.js      # Gemini TTS (đóng gói WAV PCM 24kHz) & Gemini STT đa model
│   └── questions.js          # Ngân hàng 85 câu hỏi kiểm chứng chia 15 cấp độ
├── public/
│   ├── index.html            # Giao diện phát sóng 16:9, bảng thang tiền & các hộp thoại
│   ├── css/broadcast.css     # Hệ thống giao diện truyền hình & responsive
│   └── js/
│       ├── app.js            # Điều phối luồng chơi, giao diện, phím tắt & Toast thông báo
│       ├── audioDirector.js  # Bộ trộn âm thanh 4 kênh độc lập & auto-ducking
│       ├── speechController.js # Nghe liên tục Web Speech + Thu âm AI VAD + prefetch TTS
│       └── stageDirector.js  # Sân khấu Canvas 2D phản ứng ánh sáng & pháo giấy
├── audio/                    # Bộ tệp âm thanh gốc của chương trình (.ogg, .mp3.mpeg)
├── tests/
│   └── game.test.js          # Bộ kiểm thử tự động tích hợp & đơn vị (Node test runner)
├── CHAY_ALTP_2026.bat        # Script khởi chạy nhanh trên Windows
├── .env.example              # Mẫu cấu hình môi trường
└── package.json              # Cấu hình dự án ESM (0 dependencies)
```

---

## Kiến trúc bảo mật & Tính toàn vẹn

- **Không bao giờ rò rỉ đáp án**: `correctIndex` và `explanation` chỉ nằm ở phía server trong `GameEngine`, tuyệt đối không gửi xuống frontend hay đưa vào ngữ cảnh LLM/nhân vật trợ giúp trước khi người chơi chốt đáp án.
- **Chống chốt trùng & lệch trạng thái**: Sử dụng `phaseVersion` và cơ chế `resolveReveal` idempotent để chỉ tính thưởng đúng một lần.
- **An toàn frontend & backend**: Không dùng `innerHTML` cho nội dung hội thoại (chống XSS), chặn path traversal & xử lý chuẩn HTTP `206`/`416` cho âm thanh, truyền API key qua header `x-goog-api-key`.

---

## Kiểm thử tự động

Chạy toàn bộ bộ kiểm thử bằng Node.js tích hợp sẵn:

```bash
npm test
```

Bộ test bao phủ:
1. Toàn vẹn thang tiền thưởng 2026 & ngân hàng 15 bậc câu hỏi.
2. Toàn trình 15 câu từ Intro đến chiến thắng 500 triệu + mở khóa Hai nhà thông thái + chống rò rỉ đáp án + tiết tấu tự động sang câu 1–4.
3. Tính thưởng đúng luật tại các mốc sai (`5, 6, 10, 11, 15`), dừng cuộc chơi và khôi phục phiên sau khi tải lại từ đĩa.
4. Ánh xạ & phục vụ MIME âm thanh (`.ogg`, `.mp3.mpeg`), đóng gói WAV cho TTS.
5. Toàn vẹn DOM ID giữa `index.html` và `app.js`.
6. Bộ phân tích tiếng Việt (chống nhận nhầm `"à/ạ"` thành đáp án `A`, giới hạn lượt bạn đồng hành, dừng sau khi vừa thắng câu).
7. Bảo mật path traversal (`403`), HTTP `416` Range không hợp lệ và cơ chế cooldown của `SpeechService`.
8. Chọn đáp án, đổi đáp án & xác nhận *"chắc chắn / chốt"* bằng giọng nói (kể cả phiên âm `bê/xê/đê` và cứu intent LLM).

---

## Lưu ý

- Mọi giải thưởng tiền mặt trong ứng dụng đều là **tiền thưởng mô phỏng phục vụ giải trí & học tập**.
- Dự án độc lập, không đại diện hay liên kết chính thức với bất kỳ đơn vị phát sóng truyền hình nào.
