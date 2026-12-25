# Image preset checklist (TaskFlow board backgrounds)

Dùng cho ảnh tĩnh (thường sinh bằng AI) đưa vào
`ui-react/src/features/board/backgrounds/presets/`.

## 1. Prompt template cho model tạo ảnh

```text
Wide 16:10 desktop wallpaper for a modern kanban workspace background,
[CONCEPT: 1 câu không gian/vật liệu/ánh sáng cụ thể],
[MOOD: 2–3 tính từ],
[PALETTE: 3–5 mã hex hoặc tên màu],
[MATERIAL/LIGHT: ví dụ frosted glass, volumetric mist, matte paper, soft caustics],
[COMPOSITION: focal point ở nửa phải/nửa dưới, nửa trên-trái thoáng, ít chi tiết rối],
soft depth of field, atmospheric depth, cinematic lighting,
clean negative space for UI overlay, no text, no letters, no logos, no watermark,
no people, no faces, no fake UI cards, no windows, no busy repetitive pattern,
high quality, 2560x1600, 16:10 landscape.
```

Negative prompt (nếu model hỗ trợ):

```text
text, typography, letters, watermark, logo, signature, UI mockup, kanban cards,
people, faces, hands, busy high-frequency noise, harsh pure white or pure black
full-bleed, cluttered center, distorted geometry, low resolution, jpeg artifacts
```

Gợi ý concept khác bộ hiện có (blue-hour, glacier, signal-grid, sunset-dunes,
evergreen, violet-drift):

- đá bazan tối với nước biển phát sáng nhẹ ở góc phải
- rừng tre xanh sương mờ, ánh sáng vàng dịu
- thủy cung abstract với caustics xanh ngọc
- núi giấy cắt nhiều lớp pastel lạnh
- sa mạc đá mặt trăng với dải ngân hà mờ
- thác nước/nhiệt đới ẩm, mảng xanh sâu
- thủy tinh lỏng obsidian ánh kim

Tránh lặp lại "tím-xanh neon vũ trụ" chung chung nếu không có ý tưởng riêng.

## 2. Chọn ảnh & kiểm tra

- [ ] Không có chữ/logo/watermark lỗi AI; không có người/mặt/tay biến dạng.
- [ ] Không giống UI board giả (card, cột, icon) gây nhầm lẫn.
- [ ] Crop 16:10 vẫn đẹp; điểm nhấn không bị cắt mất khi mobile.
- [ ] Thu nhỏ còn ~220×124px (thumbnail dialog) vẫn nhận ra mood, không thành
      một đám nhiễu.
- [ ] Khi đặt sau header kính + cột kanban kính vẫn đọc rõ chữ; nửa trên-trái
      không quá tương phản.
- [ ] Kiểm tra trên **cả light và dark theme** (overlay tối nhẹ ở mép có sẵn
      nhưng không che được ảnh cháy sáng).
- [ ] Có chiều sâu/điểm nhấn rõ, không phải gradient trơn vô hồn.

## 3. Chuẩn hoá file

- Kích thước: 1920×1200 hoặc 2560×1600 (16:10). Không upscale ảnh nhỏ.
- Format: WebP (ưu tiên) hoặc JPG. SVG cho hình vector tự vẽ.
- Dung lượng mục tiêu: **< 400 KB** mỗi ảnh raster (tối đa < 1 MB).
- Tên file: slug không dấu, lowercase, nối `-`: `neon-reef.webp`.
- Thêm vào `presets/`, thêm copy vào `PRESET_COPY` trong `presets.ts`:

```ts
'neon-reef': {
  name: 'Neon reef',
  description: 'Teal coral glow drifting under deep water.',
},
```

## 4. Lệnh nén tham khảo

```bash
# cwebp (WebP CLI)
cwebp -q 82 -resize 2560 0 input.png -o ui-react/src/features/board/backgrounds/presets/neon-reef.webp

# ImageMagick
magick input.png -resize '2560x1600^' -gravity center -extent 2560x1600 -quality 84 \
  ui-react/src/features/board/backgrounds/presets/neon-reef.webp
```

Sau khi thêm: chạy `npm run lint`, `npm test`, `npm run build` trong `ui-react/`,
và xem thực tế trong dialog Background + trên board ở light/dark + mobile.
