---
description: Thiết kế và thêm background mới cho board TaskFlow từ ý tưởng
---

Dùng skill `board-background` — đọc `.agents/skills/board-background/SKILL.md`
và các file trong `references/` — để thiết kế và triển khai background mới cho
board detail của TaskFlow theo ý tưởng sau:

$ARGUMENTS

Hướng dẫn thực hiện:

- Nếu `$ARGUMENTS` trống: đề xuất 3 concept thật sự khác nhau (về ý tưởng,
  không chỉ khác màu), kèm loại background đề xuất, rồi hỏi tôi chọn.
- Nếu có ý tưởng: tự chọn loại phù hợp nhất (ảnh raster, SVG, hoặc Three.js),
  nói ngắn gọn lý do, rồi triển khai luôn. Nếu ý tưởng ghi rõ "ảnh", "svg"
  hoặc "threejs"/"3d" thì ưu tiên đúng loại đó.
- Nếu tôi đính kèm ảnh tham chiếu, dùng ảnh đó làm nguồn cảm hứng/màu sắc.
- Làm đủ quy trình trong skill: kiểm tra bộ background hiện có để không trùng →
  chốt concept/palette → thêm đúng file vào registry tự động → kiểm tra trực
  quan ở light/dark + desktop/mobile + dialog thumbnail → chạy lint, test,
  build.
- Không hỏi dồn; tự đưa giả định hợp lý nếu thiếu chi tiết.
- Kết thúc bằng báo cáo ngắn: concept + palette, loại background, file đã
  thêm/sửa, cách xem thử và kết quả kiểm tra.
