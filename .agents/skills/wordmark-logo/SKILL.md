---
name: wordmark-logo
description: Thiết kế logo chữ (wordmark) SVG có cá tính từ tên thương hiệu, với một chữ cái điểm nhấn được vẽ riêng. Dùng skill này khi người dùng muốn logo từ tên app, công ty, khóa học, kênh..., kể cả khi chỉ nói "làm logo cho TaskFlow" hoặc "viết tên này cho đẹp, phá cách".
---

# Logo chữ

Công thức: táo bạo trước, tiết chế sau. Mặc định cho phong cách phá cách: chữ nghiêng, 1–2 chữ cái điểm nhấn vẽ tay phóng to vượt khỏi dòng chữ, nét thanh đậm tương phản, một dải lượn nối cả tên, màu rực trên nền tương phản. Chỉ làm tối giản khi người dùng yêu cầu. Không chấp nhận bản chỉ là font có sẵn đổi màu một chữ.

## 1. Đầu vào
Cần tên thương hiệu (giữ đúng chính tả, hoa thường, dấu). Lĩnh vực và màu là tùy chọn: nếu thiếu thì tự chọn và nói rõ giả định, không hỏi dồn.

## 2. Chọn chữ điểm nhấn và ý tưởng
Ưu tiên chữ đầu tên hoặc đầu từ thứ hai. Ý tưởng phải bắt nguồn từ nghĩa của tên:
- chuyển động, luồng (Flow): nét ngang uốn sóng, đuôi kéo dài
- công việc, hoàn thành (Task): nét chữ thành dấu tick
- tăng trưởng: nét vút lên; kết nối: hai chữ chung một nét

Đề xuất 3 phương án khác nhau về ý tưởng, không chỉ khác màu. Không sao chép logo của thương hiệu khác; ví dụ người dùng đưa ra chỉ để hiểu mức độ cách điệu.

## 3. Dựng SVG
- Chữ thường: chuyển outline của font thành `<path>` bằng script dưới, để logo hiển thị giống nhau ở mọi máy. Font nên đậm, hình học (Poppins, Montserrat, Sora), giấy phép mở.
- Chữ điểm nhấn: tự vẽ bằng `<path>`, dùng đường cong Bézier. Độ dày nét, chiều cao và đường chân chữ phải khớp các chữ còn lại.
- Gradient 2–3 màu, dùng chung cho các phần điểm nhấn.

```python
from fontTools.ttLib import TTFont
from fontTools.pens.svgPathPen import SVGPathPen

def glyphs(font_path, text, x=0, tracking=0):
    """Trả về (markup, x kết thúc). Đường chân chữ ở y=0, đơn vị theo font."""
    f = TTFont(font_path)
    gs, cmap, out = f.getGlyphSet(), f.getBestCmap(), []
    for ch in text:
        name = cmap[ord(ch)]  # KeyError = font thiếu ký tự, hãy đổi font
        pen = SVGPathPen(gs)
        gs[name].draw(pen)
        out.append(f'<path transform="translate({x} 0) scale(1 -1)" d="{pen.getCommands()}"/>')
        x += gs[name].width + tracking
    return "".join(out), x
```

## 4. Kiểm tra trước khi giao
Render ra PNG (`cairosvg`) và tự nhìn:
- Đọc đúng tên ngay lần đầu, chữ cách điệu không bị nhầm thành chữ khác.
- Khoảng cách chữ đều bằng mắt.
- Còn rõ khi cao 32px và khi chỉ có một màu.

## 5. Giao file
File SVG nền trong, có `<title>`; thêm bản một màu nếu người dùng cần. Giải thích ý tưởng trong một câu.
