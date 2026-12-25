# Board backgrounds

Thư mục này là nơi chứa toàn bộ background của board detail. Mọi thứ được
đăng ký tự động bằng `import.meta.glob` + Vite, nên khi thêm background mới
không cần sửa dialog, storage hay component hiển thị.

> Khi dùng AI để thiết kế background mới, đọc skill
> `.agents/skills/board-background/SKILL.md` để có đầy đủ quy trình, tiêu
> chuẩn thẩm mỹ, prompt mẫu và checklist kiểm thử.
>
> Trong OpenCode có thể gọi nhanh bằng slash command:
>
> ```text
> /background thủy cung đêm, san hô phát sáng xanh ngọc
> /background 3d: núi giấy gấp lớp pastel có parallax theo chuột
> /background ảnh: rừng tre sương mờ ánh vàng dịu
> ```
>
> Command nằm ở `.opencode/commands/background.md`; phần sau `/background` là
> ý tưởng (`$ARGUMENTS`). Có thể đính kèm ảnh tham chiếu ngay trong composer.

```text
backgrounds/
  index.ts              # API công khai: registry, storage, upload ảnh local
  types.ts              # Kiểu dữ liệu + contract ThreeSceneHandle
  storage.ts            # Lưu/đọc localStorage theo user + board
  local-image.ts        # Resize + nén ảnh upload
  presets.ts            # Tự quét presets/* và metadata hiển thị
  presets/              # Ảnh TaskFlow (svg/png/jpg/jpeg/webp)
  three/
    registry.ts         # Tự quét three/*/meta.ts + three/*/scene.ts
    mount.ts            # Renderer, vòng lặp, resize, pointer, cleanup dùng chung
    aurora/
      meta.ts           # Tên + mô tả + preview CSS
      scene.ts          # Scene Three.js
    mesh/
      meta.ts
      scene.ts
  README.md
```

## Thêm ảnh TaskFlow

1. Copy ảnh vào `presets/`, ví dụ `aurora-dunes.webp` hoặc `neon-city.jpg`.
2. Xong. File tự xuất hiện trong tab **TaskFlow** của dialog background.

Quy ước:

- Tên file không dấu, viết thường, nối bằng `-`: `aurora-dunes.webp`
  → id `aurora-dunes`, tên hiển thị tạm là `Aurora Dunes` (hoặc tên đẹp hơn
  nếu thêm copy).
- Muốn đặt tên/mô tả đẹp hơn: thêm 1 entry vào `PRESET_COPY` trong
  `presets.ts`.
- Khuyến nghị: ảnh ngang tỉ lệ ~16:10, kích thước 1920×1200–2560×1600,
  WebP/JPG đã nén dưới ~400 KB. Ảnh SVG hiện tại chỉ ~2–3 KB mỗi file.
- Vite tự hash tên file khi build nên có thể cache lâu dài, không cần đặt
  trong `public/`.

## Thêm background Three.js

Tạo một folder mới trong `three/<id>/` gồm 2 file:

`three/aurora-dunes/meta.ts`

```ts
import type { TaskFlowThreeBackground } from '../../types'

const meta: TaskFlowThreeBackground = {
  id: 'aurora-dunes',
  name: 'Aurora dunes',
  description: 'Mô tả ngắn hiển thị trong dialog.',
  // Dùng cho preview card và fallback khi WebGL không khả dụng.
  preview:
    'radial-gradient(80% 70% at 20% 80%, #3bd9ff, transparent 70%), linear-gradient(160deg, #08142e, #1b1250)',
}

export default meta
```

`three/aurora-dunes/scene.ts`

```ts
import * as THREE from 'three'
import type { Theme } from '@/lib/theme'
import type { ThreeSceneHandle } from '../../types'

export function createScene(theme: Theme): ThreeSceneHandle {
  const scene = new THREE.Scene()
  const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 100)
  camera.position.z = 6

  // Tạo geometry/material/mesh của bạn ở đây.
  // `theme` là 'light' | 'dark' để chọn palette phù hợp.

  return {
    scene,
    camera,
    update(time, pointer) {
      // time: giây, pointer: { x, y } trong [-1, 1]
      // Không cần tự render — mount.ts lo renderer + vòng lặp.
    },
    resize(width, height) {
      // Cập nhật camera.aspect hoặc uniform resolution nếu cần.
    },
    dispose() {
      // Dispose geometry, material, texture bạn tạo.
    },
  }
}
```

Xong. Registry tự tìm thấy scene, dialog tự thêm card (preview lấy từ
`meta.preview`), và `scene.ts` chỉ được lazy-load khi người dùng chọn nó.

Những gì `three/mount.ts` đã lo sẵn cho mọi scene:

- `WebGLRenderer`, pixel ratio cap 1.75, tone mapping, transparent canvas.
- `requestAnimationFrame`, giới hạn delta, làm mượt pointer.
- `ResizeObserver` + fallback `window.resize`.
- Tự dừng khi tab ẩn (`visibilitychange`).
- Tôn trọng `prefers-reduced-motion`: chỉ render một frame tĩnh, không chạy loop.
- Gọi `dispose()`, `renderer.dispose()`, giải phóng WebGL context và xoá canvas
  khi đổi background hoặc rời trang.

Lưu ý khi viết scene mới:

- Chỉ thao tác trên `scene`, không append DOM hay tạo renderer riêng.
- Tránh tạo object/array mới trong `update()` mỗi frame để giảm GC.
- Dispose sạch mọi geometry/material/texture trong `dispose()`.
- Giữ scene nhẹ: ưu tiên shader/plane, số lượng mesh vừa phải, hạn chế
  post-processing nặng nếu không thật sự cần.
- Có thể dùng `theme` để đổi màu sáng/tối; xem `aurora/scene.ts` và
  `mesh/scene.ts` làm ví dụ.
