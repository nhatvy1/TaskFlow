---
name: board-background
description: Thiết kế, tạo mới hoặc cải tiến background cho board detail của TaskFlow — ảnh TaskFlow (SVG/PNG/WebP/JPG), background Three.js tương tác, hoặc đánh giá ảnh AI tạo có phù hợp làm background board hay không. Dùng khi người dùng nói "làm background cho board", "thêm wallpaper", "tạo background Three.js", "thiết kế nền board TaskFlow", "tạo thêm nhiều background đẹp", hoặc đưa ảnh AI cần biến thành board background.
---

# TaskFlow Board Background

Thiết kế background cho trang `/boards/:boardId` của TaskFlow. Background phủ kín
toàn bộ vùng bên phải (header + board content), nằm sau header kính mờ và các
cột kanban kính mờ. Đây là không gian làm việc chứ không phải poster: nền phải
đẹp nhưng không tranh mắt với task card.

Có thể kết hợp skill `frontend-design` cho tư duy thẩm mỹ, nhưng skill này là
nguồn chuẩn về kiến trúc, ràng buộc hiển thị, hiệu năng và quy trình kiểm thử
cho background của TaskFlow.

## 1. Kiến trúc hiện tại (đọc trước khi sửa)

```text
ui-react/src/features/board/backgrounds/
├── index.ts          # API công khai: registry, storage, upload ảnh local
├── types.ts          # BoardBackgroundValue, TaskFlowThreeBackground, ThreeSceneHandle
├── storage.ts        # localStorage theo user + board; validate id qua registry
├── local-image.ts    # Resize 1920px + nén WebP q=0.82 cho ảnh upload
├── presets.ts        # Auto-import presets/*, copy hiển thị (PRESET_COPY)
├── presets/          # Ảnh TaskFlow (svg/png/jpg/jpeg/webp)
├── three/
│   ├── registry.ts   # Auto-discover three/*/meta.ts + lazy-load three/*/scene.ts
│   ├── mount.ts      # Renderer, RAF, resize, pointer, pause, reduced-motion, dispose
│   ├── aurora/       # meta.ts + scene.ts — full-screen aurora shader
│   └── mesh/         # meta.ts + scene.ts — wave grid 3D
└── README.md         # Hướng dẫn ngắn + template
```

Component hiển thị: `ui-react/src/components/board/BoardBackground.tsx`,
`BoardThreeBackground.tsx`, `background-dialog.tsx`, `BoardScreen.tsx`.
CSS fallback/glass column: `ui-react/src/index.css` (`.board-has-background`,
`.board-three-fallback-*`).

**Không sửa** dialog / storage / BoardScreen khi thêm background mới. Chỉ thêm
file đúng vị trí để registry tự nhận.

## 2. Chọn loại background

| Nhu cầu | Chọn | Đường dẫn |
| --- | --- | --- |
| Abstract sạch, nhẹ, sắc nét mọi kích thước | SVG preset | `presets/<slug>.svg` |
| Ảnh AI/photographic, nhiều chiều sâu | Raster preset | `presets/<slug>.webp` |
| Tương tác, chuyển động, chiều sâu 3D | Three.js scene | `three/<slug>/meta.ts` + `scene.ts` |
| Người dùng tự tải ảnh | Không cần code | Đã có sẵn |

Không tạo background trùng concept với bộ hiện tại:
`blue-hour` (biển xanh sâu), `glacier` (băng sáng), `signal-grid` (blueprint
ban đêm), `sunset-dunes` (sa mạc hoàng hôn), `evergreen` (teal topographic),
`violet-drift` (mây tím), `aurora` (dải sáng chuyển động), `mesh` (lưới sóng 3D).

## 3. Tiêu chuẩn thiết kế bắt buộc

- **Bố cục UI đè lên nền:** sidebar 260px bên trái; trên nền bên phải, header cao
  ~70–90px nằm trên cùng; các cột kanban bắt đầu từ góc trên-trái và cao
  ~300–600px. Điểm nhấn đẹp nhất nên nằm **nửa phải / nửa dưới**; giữ vùng
  trên-trái thoáng, tương phản trung bình, ít chi tiết tần số cao.
- **Dễ đọc:** chữ trong header là `text-text` (đen/trắng theo theme) trên nền
  kính `surface/60` + blur. Tránh nền quá sáng chói hoặc quá tối ở vùng header;
  tránh chi tiết sắc nét/đốm sáng mạnh ngay sau chữ.
- **Cột kính mờ:** khi bật background, cột dùng `surface-sunken/84` + blur 18px.
  Nền vẫn phải đủ màu/chiều sâu để lộ qua các khe và vùng trống; tránh nền quá
  tối đơn điệu hoặc quá nhiều màu làm cột mất tách biệt. Thêm overlay tối nhẹ
  ở mép trên/dưới nếu ảnh quá sáng.
- **Light + dark:** kiểm tra cả hai theme. Three.js phải đọc `theme` để đổi
  palette (nền sáng: pastel/air, nền tối: deep + glow). Ảnh tĩnh cần đủ linh
  hoạt cho cả hai; overlay hiện có giúp ích nhưng không cứu được ảnh cháy sáng.
- **Không chữ, không logo, không watermark, không người/mặt, không UI giả**
  (tránh AI vẽ chữ lỗi hoặc card giả gây nhầm với board thật).
- **Thumbnail:** trong dialog card preview ~16:9 nhỏ (~220×124px). Nếu nhìn thu
  nhỏ thành một đám nhiễu thì loại; cần khối màu/depth rõ, tối giản.
- **Tỉ lệ:** ngang 16:10 hoặc 16:9. Bố cục chính nằm trong vùng trung tâm an
  toàn để crop mobile/desktop vẫn đẹp.
- **Không theo mặc định AI xấu:** tránh tím-xanh neon sáo rỗng, gradient cầu
  vồng ngẫu nhiên, "SaaS blob" vô hồn; mỗi background nên có một ý tưởng vật
  liệu/ánh sáng/không gian rõ ràng (ví dụ: thủy tinh lạnh, địa hình giấy cắt,
  sương núi, thủy cung đêm, sa mạc đá, mực loang...).

## 4. Quy trình làm việc

1. **Khảo sát:** đọc danh sách preset/scene hiện có và `README.md`; xác định
   concept mới không trùng. Hỏi tối thiểu — nếu thiếu hướng, tự chọn 1 concept
   mạnh và nói rõ giả định, không hỏi dồn.
2. **Chốt concept ngắn:** 1 câu mô tả không gian/ánh sáng/vật liệu + palette
   4–6 màu hex + vùng focal + loại background (SVG/ảnh/Three.js). Nếu người
   dùng yêu cầu nhiều phương án, đưa 2–3 concept khác nhau thật sự về ý tưởng.
3. **Dựng:**
   - Ảnh AI tạo: xem `references/image-preset-checklist.md` để viết prompt,
     chọn ảnh, kiểm tra lỗi AI và chuyển sang WebP.
   - SVG: viết tay `viewBox="0 0 1600 1000"` với gradient/mask/filter nhẹ; ưu
     tiên hình học sạch, file ~2–6 KB.
   - Three.js: copy `references/three-scene-template.ts`, tạo `meta.ts` +
     `scene.ts` theo mục 6.
4. **Kiểm thử trực quan:** chạy app, xem ở 1440×900 light + dark, 390px mobile,
    5 cột kanban (nhiều card), mở dialog xem thumbnail, chọn background rồi
     F5 kiểm tra persist. Với Three.js kiểm tra cả khi chuyển sang scene khác
     2–3 lần (dispose sạch, không leak canvas/context), tab ẩn rồi quay lại.
5. **Kiểm thử code:** `npx prettier --check ...`, `npm run lint`, `npm test`,
   `npm run build`. Xác nhận scene mới tách chunk riêng (không nhét Three.js
   vào main bundle) và không có lỗi console.
6. **Báo cáo:** liệt kê file đã thêm/sửa, concept + palette, cách kiểm tra,
   lưu ý hiệu năng (nếu có) và số liệu file/chunk.

## 5. Thêm ảnh TaskFlow

1. Tạo file trong `ui-react/src/features/board/backgrounds/presets/`:
   - slug không dấu, lowercase, nối `-`: `neon-reef.webp`, `paper-canyon.jpg`,
     `glass-tide.svg`.
   - Raster: 1920×1200–2560×1600, WebP/JPG, mục tiêu < 400 KB (tối đa cứng
     nên < 1 MB), không viền/watermark.
   - SVG: `viewBox="0 0 1600 1000"`, `preserveAspectRatio="xMidYMid slice"`,
     thêm `<title>`/`role="img"` như các file mẫu.
2. (Khuyến nghị) thêm entry vào `PRESET_COPY` trong `presets.ts` để có tên +
   mô tả tiếng Anh ngắn gọn, sentence case:
   ```ts
   'neon-reef': {
     name: 'Neon reef',
     description: 'Teal coral glow drifting under deep water.',
   },
   ```
   Không thêm entry vẫn tự hiện với tên suy ra từ file.
3. Không sửa dialog/registry/storage. Nếu file ảnh quá nặng, nén lại bằng
   `cwebp`/`sharp`/ImageMagick trước khi thêm.
4. Nếu ảnh là **raster AI**, bắt buộc kiểm tra ảnh ở kích thước thumbnail
   dialog + sau khi đè cột kính; loại nếu có chữ lỗi, méo vật thể, noise rối.

## 6. Thêm background Three.js

Tạo `ui-react/src/features/board/backgrounds/three/<slug>/`:

**meta.ts** — thuần metadata, không import `three`:

```ts
import type { TaskFlowThreeBackground } from '../../types'

const meta: TaskFlowThreeBackground = {
  id: '<slug>',
  name: 'Tên hiển thị',
  description: 'Một câu mô tả ngắn, cụ thể.',
  preview:
    'radial-gradient(80% 70% at 20% 80%, #3bd9ff, transparent 70%), linear-gradient(160deg, #08142e, #1b1250)',
}

export default meta
```

`preview` là CSS background dùng cho card trong dialog và fallback khi WebGL
không khả dụng — phải gợi đúng màu/mood của scene.

**scene.ts** — export `createScene(theme: Theme): ThreeSceneHandle`. Dùng
template trong `references/three-scene-template.ts` để đúng contract.

Quy tắc bắt buộc:

- Không tự tạo `WebGLRenderer`/canvas/RAF/ResizeObserver — `three/mount.ts` lo
  hết (pixel ratio cap 1.75, transparent canvas, ACES tone mapping, pause khi
  ẩn tab, reduced-motion render 1 frame, pointer smoothing, dispose + force
  context loss).
- `meta.ts` không import `three` (giữ metadata nhỏ, không kéo Three vào main).
- `scene.ts` chỉ được lazy-load khi chọn scene; không import scene vào file
  eager khác.
- Palette phải theo `theme` (`light` | `dark`); nếu dùng ShaderMaterial cần
  uniform màu riêng cho hai theme.
- Dispose geometry/material/texture/canvas textures bạn tạo trong `dispose()`.
- Không allocate object/array/vector mới trong `update()` mỗi frame; tái sử
  dụng biến tạm.
- Ngân sách nhẹ: ưu tiên 1 plane full-screen shader hoặc vài mesh low-poly
  (< ~50k tam giác), texture ≤ 1024px, tránh postprocessing nặng; loop chạy
  liên tục nên phải tiết kiệm GPU/pin.
- Nếu cần texture ảnh, import asset trong `three/<slug>/` hoặc sinh procedural
  bằng canvas; ảnh lớn phải nén WebP.
- Không đụng `three/mount.ts`/`registry.ts` trừ khi thêm khả năng dùng chung
  thật sự cần thiết (khi đó cập nhật README + skill này).

## 7. Kiểm tra & lệnh

```bash
cd ui-react
npx prettier --write src/features/board/backgrounds
npm run lint
npm test
npm run build
```

- Kiểm tra build output: mỗi scene Three.js phải ra chunk `scene-*.js` riêng;
  preset ảnh không được làm phình main chunk quá mức.
- Chạy app (`npm run dev` ở `ui-react`, API `npm run start:dev` ở `api`), đăng
  nhập `alice / password123`, mở Demo Board, thử background ở cả light/dark,
  desktop/mobile, và reload để chắc chắn background được lưu đúng theo
  user + board.
- Với Three.js: đo/tắt WebGL để xem fallback `preview` vẫn đẹp; thử đổi qua
  lại 2 scene để chắc chắn không leak canvas (`canvas` count luôn ≤ 1).

## 8. Những điều không được làm

- Không thêm background bằng cách hard-code vào `BoardBackground.tsx` hay
  `BackgroundDialog.tsx`.
- Không đưa ảnh background vào `public/` (mất auto-discovery + hash của Vite).
- Không lưu data ảnh preset vào localStorage (chỉ ảnh upload local mới cần
  data URL; preset/chỉ lưu `kind + id`).
- Không dùng ảnh/âm thanh có bản quyền nếu người dùng không cung cấp quyền.
- Không phá vỡ contract `BoardBackgroundValue` / `ThreeSceneHandle` khi chưa
  cập nhật storage validation và tests.
