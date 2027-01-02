# KẾ HOẠCH TỐI ƯU HÓA QUẢ CẦU 3D & BẢN ĐỒ VIỆT NAM 2D

**Dự án:** Portfolio Kỹ sư Phần mềm Lý Văn Mỹ (`LVSTANTS`)  
**Nhánh & Commit đối chiếu:** `origin/main` · `1da37ee` (`feat(portfolio): update LinkedIn URL to lvstants and deduplicate atlas, orbital deck, and solar system copy`)  
**Phạm vi đợt này:** Tài liệu thiết kế & kế hoạch kỹ thuật chi tiết (chưa chỉnh sửa mã nguồn ứng dụng)  
**Hệ thống Thiết kế áp dụng:** Architectural Editorial Dark (`docs/DESIGN_SYSTEM.md`) — Warm Obsidian (`#0A0A0B`) × Champagne Gold (`#E5B85C`)  
**Ràng buộc cốt lõi:** 100% dữ liệu vector tĩnh (`TopoJSON` / `GeoJSON`) đóng gói cục bộ trong repository — **không** gọi API, CDN hay tile server bản đồ bên ngoài lúc runtime.

---

## MỤC LỤC

1. [Chương 1: Tổng quan & Hiện trạng Mã nguồn (`origin/main` `1da37ee`)](#chương-1-tổng-quan--hiện-trạng-mã-nguồn-originmain-1da37ee)
2. [Chương 2: Kiến trúc Nâng cấp Quả cầu 3D (R2 + R4)](#chương-2-kiến-trúc-nâng-cấp-quả-cầu-3d-r2--r4)
3. [Chương 3: Kiến trúc Nâng cấp & Hoàn thiện Bản đồ Việt Nam 2D (R3 + R4)](#chương-3-kiến-trúc-nâng-cấp--hoàn-thiện-bản-đồ-việt-nam-2d-r3--r4)
4. [Chương 4: Ràng buộc Dữ liệu Cục bộ 100% & Quy trình Pipeline Tĩnh (R4)](#chương-4-ràng-buộc-dữ-liệu-cục-bộ-100--quy-trình-pipeline-tĩnh-r4)
5. [Chương 5: Lộ trình Triển khai, Phạm vi Tệp, Ngưỡng Mục tiêu & Phương án Kiểm chứng (R5)](#chương-5-lộ-trình-triển-khai-phạm-vi-tệp-ngưỡng-mục-tiêu--phương-án-kiểm-chứng-r5)

---

## Chương 1: Tổng quan & Hiện trạng Mã nguồn (`origin/main` `1da37ee`)

### 1.1. Đối chiếu Tech Stack thực tế (`package.json`)

Khi rà soát mã nguồn thực tế trên `origin/main` (`1da37ee`), phiên bản framework thực thi đang cao hơn mô tả tổng quát trong yêu cầu ban đầu (`Next.js 15`). Đội ngũ kỹ thuật cần bám sát các phiên bản thực tế dưới đây để đảm bảo tương thích khi triển khai tối ưu:

| Thành phần | Phiên bản thực tế (`package.json`) | Cấu hình & Ghi chú kỹ thuật liên quan |
|---|---|---|
| **Framework** | `next: ^16.2.4` | App Router, `next dev --turbopack`, `reactStrictMode: true`, `compress: true` (`next.config.ts`). |
| **UI Runtime** | `react: ^19.2.5`, `react-dom: ^19.2.5` | Nạp `EarthVietnamAtlas` phía client qua `next/dynamic(..., { ssr: false })`. |
| **Ngôn ngữ** | `typescript: ^5` | Strict type-checking qua `npx tsc --noEmit`. |
| **3D Graphics** | `three: ^0.188.0`, `@types/three: ^0.188.0` | Dựng trực tiếp qua `THREE.WebGLRenderer`, `CanvasTexture`, `SphereGeometry`, `ShaderMaterial`. |
| **Animation & Icons** | `framer-motion: ^12.23.12`, `lucide-react: ^0.501.0` | Chuyển cảnh `AnimatePresence` giữa `"earth"` và `"vietnam"`, các icon điều khiển HUD. |
| **Styling** | `tailwindcss: ^4`, `@tailwindcss/postcss: ^4` | Typography `Be Vietnam Pro` (`--font-sans`) và `IBM Plex Mono` (`--font-mono`). |
| **Đa ngôn ngữ** | `i18next: ^26.0.8`, `react-i18next: ^17.0.6` | Cần lưu ý đồng bộ kiểm tra `i18n.language?.startsWith("vi")` thay vì so sánh cứng `=== "vi"`. |

**Lưu ý chênh lệch copy & hydration hiện hữu:**
1. Tại `src/view/AboutSection.tsx` (dòng 42), chuỗi mô tả stack vẫn đang ghi `"Next.js 15 · Node.js · FastAPI · PostgreSQL · MSSQL"`, trong khi `docs/ARCHITECTURE.md` và `package.json` đã nâng lên **Next.js 16**. Cần đồng bộ lại chuỗi này ở phase kiểm thử cuối nếu được phép chạm copy, hoặc tách bạch rõ trong tài liệu triển khai.
2. Tại `src/view/AboutSection.tsx` (dòng 22) và `src/components/EarthVietnamAtlas.tsx` (dòng 1482), biến `isVi` đang dùng `i18n.language === "vi"`. Nếu trình duyệt trả mã vùng `"vi-VN"`, điều kiện sẽ sai lệch sang tiếng Anh; cần chuẩn hóa thành `Boolean(i18n.language?.startsWith("vi"))` ở tất cả các component liên quan.
3. Tại `src/view/AboutSection.tsx` (dòng 14), placeholder `loading` của `next/dynamic` đặt chiều cao cứng `h-[560px]`, trong khi chiều cao thực tế của `EarthVietnamAtlas` trên desktop là phần Command Bar (`~61px`) cộng viewport (`sm:h-[610px]`), tổng `~671px`, gây nhảy bố cục (CLS) `~111px` khi component mount xong.

### 1.2. Kiến trúc luồng dữ liệu & render hiện tại

```mermaid
flowchart LR
    subgraph DataLayer ["Tầng Dữ liệu Tĩnh Cục bộ (src/data)"]
        WorldData["world-globe-outlines.ts\n213 rings · 1,845 đỉnh\nVN: 1 ring · 38 đỉnh"]
        VnData["vietnam-map-paths.ts\n63 tỉnh · 3,432 đỉnh\nviewBox 640x760"]
        AtlasData["earth-vietnam-atlas.ts\n6 trạm VN · 4 trạm US\nHoàng Sa (9) · Trường Sa (10)\n7 đảo lớn · Phép chiếu cầu"]
    end

    subgraph ViewWrapper ["src/view/AboutSection.tsx"]
        DynamicLoad["next/dynamic ssr: false\nloading: h-[560px]"]
    end

    subgraph ComponentLayer ["src/components/EarthVietnamAtlas.tsx (1,887 dòng)"]
        AtlasRoot["EarthVietnamAtlas\nviewMode: earth | vietnam\nfilter · selectedId · isFullscreen"]
        Globe3D["EarthGlobeCanvas\nbuildEarthProceduralTexture() 2048x1024\nSphereGeometry(1.85, 64, 48)\nMarkers + Pulse Rings + Bezier Arcs"]
        Map2D["VietnamDetailedSvg\nSVG 640x760 + REGION_PRESETS\nPointer Pan/Zoom + Hover Tooltip"]
    end

    DynamicLoad --> AtlasRoot
    AtlasRoot -->|"viewMode === earth"| Globe3D
    AtlasRoot -->|"viewMode === vietnam"| Map2D
    WorldData --> Globe3D
    AtlasData --> Globe3D
    VnData --> Map2D
    AtlasData --> Map2D
```

### 1.3. Bảng thống kê Baseline định lượng (`origin/main` `1da37ee`)

| Hạng mục / Tệp mã nguồn | Thông số đo thực tế hiện tại | Tác động đến chất lượng hiển thị & hiệu năng |
|---|---|---|
| `src/data/world-globe-outlines.ts` | **24,373 bytes** (~24.37 KB); `WORLD_CONTINENT_RINGS`: **213 rings**, **1,845 đỉnh** `[lon, lat]`, lượng tử hóa `0.1°` (~11.1 km tại xích đạo). | Đường bờ biển Đông Nam Á, Indonesia, Philippines, Úc bị gấp khúc thành các đoạn thẳng dài. |
| `VIETNAM_GLOBE_RINGS` (trong `world-globe-outlines.ts`) | **1 ring**, chỉ **38 đỉnh**; không có polygon đảo Phú Quốc, Côn Đảo độc lập. | Mất độ cong chữ S, mũi Cà Mau và vịnh Bắc Bộ bị gãy góc khi nhìn ở quả cầu 3D. |
| `EarthGlobeCanvas` (`src/components/EarthVietnamAtlas.tsx`) | `CanvasTexture` kích thước cố định `2048×1024` (~`19.5 km/px` tại xích đạo); `SphereGeometry(1.85, 64, 48)`; `anisotropy: 4`; `pixelRatio <= 1.5`. | Vùng Biển Đông & Việt Nam (`14°×16°`) chỉ chiếm `~80×91 px` trên texture, bị mờ nhòe khi camera zoom tới `z = 2.75`. |
| Markers & Pulse trên Quả cầu 3D | `markerGeo` bán kính `0.036` (`vn-hcm` và `vn-dong-thap` scale `1.3×` = `0.0468`); `pulseGeo` (`0.052–0.068`, scale `1.25–1.35×` và wave tối đa `2.3×`). | Các chấm và vòng sáng quá lớn so với diện tích đất liền Việt Nam trên cầu `r = 1.85`, che lấp gần hết hình hài lãnh thổ. |
| `src/data/vietnam-map-paths.ts` | **47,791 bytes** (~47.79 KB); `VIETNAM_PROVINCES`: **63 tỉnh/thành**, **3,432 lệnh `M`/`L`**, làm tròn `.toFixed(1)` trong `projectVietnamCoord`. | Chi tiết tỉnh ở mức trung bình, nhưng khi zoom `3.2×` các đoạn ngắn bị bậc thang nhẹ; thiếu đường bờ biển tổng và sông ngòi. |
| `VIETNAM_MAP_BOUNDS` (`vietnam-map-paths.ts`) | `{ minLon: 101.8, maxLon: 115.8, minLat: 7.8, maxLat: 23.8, width: 640, height: 760, padX: 26, padY: 24 }`. | Biên trên/dưới sát mép đất liền và Trường Sa, không chừa vùng đệm cho thanh HUD `top-12` và `bottom-4`. |
| `src/data/earth-vietnam-atlas.ts` | **635 dòng** (~25.58 KB); 6 trạm VN, 4 trạm US, Hoàng Sa (9 đảo), Trường Sa (10 đảo), 7 đảo lớn (`VIETNAM_MAJOR_ISLANDS`). | Đầy đủ dữ liệu CV & chủ quyền, nhưng `envelope` của Trường Sa (`ry: 88`) bị tràn sát mép dưới `viewBox` (`y ~ 756/760`). |
| `src/components/EarthVietnamAtlas.tsx` | **1,887 dòng** (~74.68 KB); wrapper `lg:col-span-7` (`h-[500px] sm:h-[610px]`) + Station Inspector `lg:col-span-5` (`lg:h-[610px]`). | Khối logic 3D + 2D + Inspector nằm chung một tệp lớn; `EarthGlobeCanvas` rebuild toàn bộ WebGL mỗi khi `isVi` thay đổi. |
| `tests/earth-atlas.test.mjs` | **91 dòng** (`node:test`); kiểm tra 63 tỉnh qua regex, trạm atlas, phép chiếu cầu, export ở `world-globe-outlines.ts`. | Dòng 10 dùng regex tham lam (`\[[\s\S]*\]`), dễ hỏng nếu thêm mảng mới phía sau `VIETNAM_PROVINCES`. |

### 1.4. Chẩn đoán vấn đề trực quan từ 2 ảnh chụp hiện trạng

1. **Hiện trạng Quả cầu 3D (tham chiếu ảnh chụp Quả cầu 3D):**
   - **Đường biên thô & đa giác hóa:** Các quần đảo Đông Nam Á (Sumatra, Java, Kalimantan, Sulawesi, Philippines, Papua) và đường bờ biển lục địa Á – Úc bị gấp khúc thành các đa giác góc nhọn vì dữ liệu chỉ có `1,845` đỉnh với bước lượng tử hóa `0.1°`.
   - **Việt Nam bị che khuất:** Đường viền Việt Nam 38 đỉnh không đủ độ sắc nét, lại bị 6 marker trạm (`r = 0.036–0.047`) kết hợp các vòng pulse Hoàng Sa / Trường Sa / đất liền đè gần kín mặt chữ S ở góc nhìn mặc định (`z = 5.4`).
   - **Răng cưa khi zoom:** Vì đường biên giới được rasterize tĩnh vào texture `2048×1024` thay vì vẽ thêm lớp vector 3D độc lập, mép biên bị mờ khi chuyển góc camera lại gần (`z = 2.75`).
   - **Xếp chồng HUD đáy:** Ở độ rộng hẹp, thanh chú giải (`Việt Nam · Quê hương Sa Đéc · Chứng chỉ Quốc tế`) và nút CTA `"Mở rộng Bản đồ Việt Nam ↗"` bị rớt xuống 2 tầng lệch bên trái.

2. **Hiện trạng Bản đồ Việt Nam 2D (tham chiếu ảnh chụp Bản đồ 2D):**
   - **Khoảng trống lớn & thiếu ngữ cảnh địa lý:** Toàn bộ vùng phía tây (Lào, Campuchia, Thái Lan), phía bắc (Nam Trung Quốc, đảo Hải Nam) và phía đông (Philippines, Đài Loan) là khoảng đen `#070A10` trống trải. Không gian biển chỉ có dòng chữ `"BIỂN ĐÔNG"` mờ (`opacity 0.24`), thiếu Vịnh Bắc Bộ, Vịnh Thái Lan, thềm lục địa, la bàn và thước tỷ lệ.
   - **Thiếu chi tiết nội địa:** 63 tỉnh có sắc độ phẳng giống nhau, thiếu hệ thống sông ngòi chính (Sông Hồng, Sông Đà, Sông Hương, Sông Tiền, Sông Hậu...), thiếu lớp đường bờ biển tổng thể tách biệt với ranh giới hành chính nội tỉnh, và các đảo ven bờ chỉ là chấm tròn nhỏ.
   - **Va chạm & cắt chữ nghiêm trọng (HUD Clipping / Overlap):**
     - Thanh telemetry trên cùng (`top-3.5` tại `EarthVietnamAtlas.tsx:1619`) bị **cắt mất nửa trên chữ** sát mép khung trên (`"Bản đồ 63 tỉnh/thành · Di chuột xem địa danh"` và tọa độ `"10.82°N · 106.63°E"`).
     - Dải nút chọn vùng `REGION_PRESETS` (`top-12 left-4`) đặt sát phần cực bắc của tỉnh Hà Giang (`y ~ 48.3` trong `viewBox`).
     - Thanh đáy (`bottom-4 inset-x-4`) gồm nút `"← Thu về Trái Đất 3D"` và badge `"63 tỉnh/thành · Hoàng Sa & Trường Sa"` **đè trực tiếp lên cực nam** (Côn Đảo `y ~ 692`, Cà Mau `y ~ 696`) và **cắt ngang phần đáy elip Quần đảo Trường Sa** (`center.y ~ 668 + ry 88 = 756`).
     - Trên mobile (`< 640px`), container `h-[500px]` thu nhỏ SVG `640×760`, dải 5 nút vùng miền dễ xuống dòng chạm cụm nút zoom bên phải, đồng thời thiếu tương tác chạm (tap-to-inspect) cho tỉnh/đảo vì đang phụ thuộc `onMouseEnter`.

---

## Chương 2: Kiến trúc Nâng cấp Quả cầu 3D (R2 + R4)

### 2.1. Phân tích nguyên nhân gốc rễ

Chất lượng hiển thị thấp của `EarthGlobeCanvas` xuất phát từ 4 nguyên nhân kỹ thuật phối hợp:
1. **Độ phân giải hình học dữ liệu gốc quá thấp:** `WORLD_CONTINENT_RINGS` chỉ giữ `1,845` đỉnh với bước làm tròn `0.1°` (~11.1 km). Ở tỷ lệ Đông Nam Á có nhiều eo biển và đảo nhỏ (Indonesia > 17,000 đảo, Philippines > 7,000 đảo, vịnh Bắc Bộ), mức lượng tử hóa `0.1°` triệt tiêu toàn bộ đường cong tự nhiên.
2. **Rasterization đơn lớp độ phân giải cố định:** Toàn bộ bờ biển được vẽ một lần lên `<canvas>` `2048×1024`. Với chu vi xích đạo `40,075 km`, mỗi pixel tương đương `~19.57 km`. Khi `isZoomingIntoVietnam` đẩy camera từ `z = 5.4` vào `z = 2.75`, texel bị phóng đại vượt ngưỡng 1:1 gây nhòe cạnh.
3. **Thiếu lớp Vector 3D độc lập trên mặt cầu:** Đường biên giới hiện là pixel trên `CanvasTexture`, không phải hình học vector GPU (`LineSegments`), nên không giữ được độ sắc nét sub-pixel khi xoay và phóng to.
4. **Tỷ lệ lưới cầu, marker & vòng đời WebGL chưa tối ưu:** `SphereGeometry(1.85, 64, 48)` chỉ chia mỗi `5.625°` theo kinh độ; bán kính `markerGeo` (`0.036`) và `pulseGeo` quá lớn che phủ toàn bộ lãnh thổ Việt Nam (`38` đỉnh); ngoài ra `useEffect` chính ở `EarthVietnamAtlas.tsx:753` đưa `isVi` vào dependency array nên mỗi lần đổi ngôn ngữ `VI ↔ EN` sẽ hủy và dựng lại toàn bộ `WebGLRenderer` + texture.

### 2.2. Nguồn dữ liệu vector tĩnh cục bộ thay thế (Tuân thủ R4)

Áp dụng chiến lược **Đa phân giải Kết hợp (Hybrid Multi-Resolution)** hoàn toàn từ dữ liệu công khai chuẩn cartography **Natural Earth v5.x**, đóng gói tĩnh 100% trong repo:

1. **Lớp nền toàn cầu (`Global 1:50m`):**
   - Nguồn: Natural Earth `1:50m Cultural Vectors` (`ne_50m_admin_0_countries`, `ne_50m_land`, `ne_50m_coastline` — tương đương gói `world-atlas/countries-50m.json` dùng ở bước build-time).
   - Mục đích: Cung cấp đường bờ biển và ranh giới các quốc gia toàn thế giới mượt mà, giữ đầy đủ các đảo chính (Nhật Bản, Anh, Madagascar, New Zealand, Cuba, Sri Lanka, quần đảo Mã Lai, Đài Loan, Hải Nam).
2. **Lớp tăng cường khu vực Đông Nam Á & Việt Nam (`Regional 1:10m`):**
   - Nguồn: Natural Earth `1:10m` (`ne_10m_admin_0_countries`, `ne_10m_coastline`) cắt theo bounding box Đông Nam Á (`lon: 92°E..132°E, lat: -12°S..30°N`) kết hợp biên giới đất liền Việt Nam + tách riêng polygon các đảo lớn ven bờ (Phú Quốc, Cát Bà, Côn Đảo) ở độ chi tiết cao.
   - Đồng thời trích xuất **thềm lục địa / đẳng sâu tĩnh** từ `ne_50m_bathymetry_K_200` / `ne_50m_bathymetry_L_0` (và `ne_10m_bathymetry` cắt vùng Biển Đông nếu cần tăng độ mượt cục bộ) để tô sắc thái đại dương có chiều sâu.
3. **Quy trình tiền xử lý Build-Time (Offline Script — không chạy runtime):**
   - Sử dụng thuật toán **Visvalingam-Whyatt** (`topojson-simplify`: `presimplify` + `simplify`) để loại bỏ đỉnh dư thừa theo diện tích tam giác nhỏ nhất mà vẫn bảo toàn hình thái học của eo biển và bán đảo.
   - Lượng tử hóa TopoJSON delta-encoding hoặc làm tròn tọa độ: **`0.01°–0.02°`** (~1.1–2.2 km) cho toàn cầu và **`0.002°–0.005°`** (~220–550 m) cho Việt Nam và các đảo Đông Nam Á.
   - **Xử lý bắt buộc Antimeridian (`±180°`):** Trước khi đưa vào dữ liệu xuất ra, mọi đoạn nối giữa hai đỉnh liên tiếp có `|Δlon| > 180°` (ví dụ bán đảo Chukotka, Fiji, Nam Cực) **bắt buộc phải được cắt tách tại kinh tuyến `±180°`** (`lon = ±180` với `lat` nội suy tuyến tính). Nếu không cắt, khi rasterize lên `CanvasTexture` 2D equirectangular, `ctx.lineTo()` sẽ vẽ một vạch ngang nối từ mép phải sang mép trái toàn bản đồ.

### 2.3. Kiến trúc render kết hợp 2 lớp (Hybrid Texture + 3D Vector LineSegments)

```
┌───────────────────────────────────────────────────────────────────────────┐
│                    KIẾN TRÚC RENDER QUẢ CẦU 3D HYBRID                     │
├───────────────────────────────────────────────────────────────────────────┤
│  Lớp 3 (Trên cùng): Beacons, Hoàng Sa/Trường Sa & Bezier Telemetry Arcs   │
│   • markerGeo: r = 0.022–0.026 | pulseGeo: (0.034, 0.044), opacity <= 0.45│
├───────────────────────────────────────────────────────────────────────────┤
│  Lớp 2 (Crisp Vector): THREE.LineSegments trên r = globeRadius * 1.0025   │
│   • Chia đoạn theo cung lớn (Great-Circle Subdivision) bước <= 2°–3°      │
│   • Gộp 2 BufferGeometry (2 draw calls):                                  │
│     1) Đường bờ & biên giới thế giới (rgba(161,161,170,0.38))             │
│     2) Đường viền sắc nét Việt Nam + đảo lớn (#FFF0C7 / #E5B85C)          │
├───────────────────────────────────────────────────────────────────────────┤
│  Lớp 1 (Base Surface): SphereGeometry(1.85, 96, 64) + CanvasTexture       │
│   • Adaptive Resolution: 4096×2048 (Desktop) / 2048×1024 (Mobile/RAM thấp)│
│   • Đọc renderer.capabilities.maxTextureSize SAU khi tạo WebGLRenderer    │
│   • Nền đại dương + Bathymetry tĩnh + Fill lục địa + Halo Việt Nam        │
└───────────────────────────────────────────────────────────────────────────┘
```

#### Các giải pháp kỹ thuật chi tiết cho Quả cầu 3D:

1. **Khởi tạo Adaptive Texture an toàn theo phần cứng:**
   - Khởi tạo `THREE.WebGLRenderer` **trước** rồi mới đọc `renderer.capabilities.maxTextureSize` (không suy đoán trước khi có WebGL context).
   - Xác định ngưỡng phần cứng với **type guard an toàn cho `deviceMemory`** (vì Safari và Firefox chưa hỗ trợ thuộc tính này trong DOM `Navigator`):
     ```ts
     const nav = navigator as Navigator & { deviceMemory?: number };
     const isLowMemory = typeof nav.deviceMemory === "number" && nav.deviceMemory < 4;
     const isMobileViewport = window.innerWidth < 768;
     const maxTex = renderer.capabilities.maxTextureSize;
     const use4K = maxTex >= 4096 && !isMobileViewport && !isLowMemory;
     const texWidth = use4K ? 4096 : 2048;
     const texHeight = use4K ? 2048 : 1024;
     ```
   - Vẽ lên `CanvasTexture` ở `texWidth × texHeight`: nền đại dương `#070A11`–`#0A0E16`, các dải thềm lục địa bathymetry mờ (`rgba(56,189,248,0.035)` ở vùng biển nông `-200m`), fill đa giác lục địa `#161B26`, hào quang ấm quanh Việt Nam và lưới kinh/vĩ tuyến mỗi `15°` sắc nét hơn.
   - Đảm bảo trước khi vẽ polygon 2D lên canvas, toàn bộ ring đều đã được **antimeridian-split** (`|Δlon| <= 180°`).

2. **Lớp Vector 3D sắc nét (`THREE.LineSegments`) & Great-Circle Subdivision:**
   - Chuyển đổi các đường bờ biển & biên giới từ `[lon, lat]` sang tọa độ Descartes 3D qua `latLngToSphereVector(lat, lon, globeRadius * 1.0025)`.
   - **Bắt buộc chia nhỏ theo cung lớn (Great-Circle Subdivision):** Nếu hai đỉnh liên tiếp trên một biên giới thẳng (như biên giới Mỹ–Canada, Bắc Phi, hoặc một số đoạn biên dài) có khoảng cách góc tâm `Δθ > 2.5°` (ngưỡng khuyến nghị `<= 2°–3°`), tiến hành nội suy SLERP trên mặt cầu để chèn các đỉnh trung gian sao cho mỗi phân đoạn nhỏ đều có góc tâm `<= 2.5°`. Nếu bỏ qua bước này, dây cung nối thẳng sẽ bị chìm xuyên vào bên trong bề mặt cong của `SphereGeometry(1.85, 96, 64)` gây đứt nét cục bộ.
   - Gộp toàn bộ các đoạn biên giới thế giới vào **01 `THREE.BufferGeometry`** (`LineSegments` draw call #1) và toàn bộ đường viền Việt Nam + Phú Quốc/Côn Đảo vào **01 `THREE.BufferGeometry`** (`LineSegments` draw call #2). Có thể bật nhẹ `polygonOffset` trên material bề mặt `earthMat` (`polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1`) để chống z-fighting tuyệt đối ở mọi góc nhìn zoom `z = 2.75`.

3. **Nâng lưới cầu, thu gọn Marker & Tối ưu vòng đời WebGL:**
   - Nâng phân đoạn lưới cầu từ `SphereGeometry(1.85, 64, 48)` lên **`SphereGeometry(1.85, 96, 64)`** giúp đường chân trời của quả cầu mịn tuyệt đối khi zoom sát.
   - Thu nhỏ kích thước marker để trả lại sự thông thoáng cho dải đất chữ S:
     - `markerGeo`: giảm bán kính từ `0.036` xuống **`0.022–0.026`** (scale trạm chính `vn-hcm` / `vn-dong-thap` từ `1.3×` xuống `1.15×`).
     - `pulseGeo`: giảm từ `RingGeometry(0.052, 0.068, 28)` xuống **`RingGeometry(0.034, 0.044, 28)`**, giảm `baseScale` xuống `0.85–1.05` và giới hạn `opacity` tối đa `0.42` để tránh quầng sáng chồng chéo che phủ đường bờ biển.
   - **Tách `isVi` khỏi dependency array `useEffect` (`EarthVietnamAtlas.tsx:753`):** Lưu `isVi` vào `const isViRef = useRef(isVi)` và đồng bộ qua effect nhỏ (`isViRef.current = isVi`). Trong `onPointerMove`, đọc `isViRef.current` thay vì đóng gói `isVi` trong closure WebGL. Nhờ vậy, khi người dùng chuyển đổi ngôn ngữ `VI ↔ EN`, WebGL context và texture `4096×2048` **không bị hủy và khởi tạo lại**.
   - **Xử lý lỗi `webglcontextlost` & Fallback 2D:** Gắn listener `webglcontextlost` / `webglcontextrestored` trên `renderer.domElement`. Nếu trình duyệt mất WebGL context hoặc thiết bị từ chối khởi tạo `WebGLRenderer` (hiện tại khối `catch { return; }` đang để màn hình trống đen), hiển thị thông báo trạng thái kèm nút chuyển trực tiếp sang **Bản đồ Việt Nam 2D SVG** (`onExpandVietnam`).

4. **Tối ưu HUD đáy Quả cầu 3D:**
   - Trên desktop, giữ thanh chú giải (Legend) và nút `"Mở rộng Bản đồ Việt Nam ↗"` trên cùng 1 hàng (`flex-nowrap` ở `md:` trở lên, tách gọn nội dung chú giải ngắn gọn hơn).
   - Trên mobile (`< 640px`), đặt nút CTA `"Mở rộng Bản đồ Việt Nam"` nổi bật phía trên hoặc thu gọn legend thành 3 badge nhỏ 1 dòng (`gap-2 text-[10px]`) để tránh chiếm quá nhiều diện tích dưới đáy quả cầu.

### 2.4. Ước lượng định lượng & Bảng đánh đổi (Trade-off Analysis)

| Tiêu chí kỹ thuật | Hiện trạng (`1da37ee`) | Đề xuất tối ưu (Sau nâng cấp) | Đánh đổi (Trade-off) & Biện pháp kiểm soát |
|---|---|---|---|
| **Số đỉnh toàn cầu** | `1,845` đỉnh (`213` rings, lượng tử `0.1°`) | **`18,000 – 26,000` đỉnh** (`1:50m` + `1:10m` ĐNA, bước `0.01°–0.02°`) | Tăng ~12× số đỉnh nhưng vẫn gọn trong 2 `LineSegments` static buffer; GPU dựng 1 lần khi mount. |
| **Số đỉnh Việt Nam (3D)** | `38` đỉnh (`1` ring) | **`800 – 1,500` đỉnh** (`1:10m`, bước `0.003°`, kèm đảo Phú Quốc, Côn Đảo) | Tái hiện trọn vẹn đường cong chữ S, vịnh Hạ Long, mũi Cà Mau và các đảo lớn trên quả cầu. |
| **Dung lượng asset 3D** | `24.37 KB` raw (`~7.5 KB` gzip) | **`190 – 280 KB` raw** (**`< 75 KB` gzip**) | Nằm trong chunk `EarthVietnamAtlas` (`dynamic ssr: false`), **0 KB** ảnh hưởng tới First Load JS trang `/`. |
| **Độ phân giải Texture** | Cố định `2048×1024` (~`8 MB` VRAM) | Adaptive **`4096×2048`** (~`32 MB` VRAM) / fallback **`2048×1024`** (~`8 MB`) | Chỉ bật 4K khi `maxTextureSize >= 4096`, viewport `>= 768px` và không có `deviceMemory < 4`. |
| **Lưới cầu & Vector 3D** | `SphereGeometry(1.85, 64, 48)` (~`6,144` tam giác); không có vector 3D | `SphereGeometry(1.85, 96, 64)` (~`12,288` tam giác) + **2 `LineSegments`** | Chỉ tăng thêm **`+2` draw calls** (tổng `<= 55` draw calls); không vỡ pixel khi zoom `z = 2.75`. |
| **Thời gian Init (CPU)** | `~25–40 ms` | **`< 120 ms`** (desktop), **`< 200 ms`** (mobile 2K) | Không rebuild khi đổi `VI ↔ EN` nhờ `isViRef`; rasterize 1 lần duy nhất mỗi lần mount chế độ 3D. |
| **Khung hình (FPS)** | `~60 fps` desktop | **`>= 55–60 fps`** desktop, **`>= 48–50 fps`** mobile | Đã có `IntersectionObserver` + `visibilitychange` tự tạm dừng vòng lặp `requestAnimationFrame` khi cuộn ra ngoài. |

---

## Chương 3: Kiến trúc Nâng cấp & Hoàn thiện Bản đồ Việt Nam 2D (R3 + R4)

Mục tiêu của Chương 3 là giải quyết dứt điểm 3 nhóm vấn đề trên Bản đồ Việt Nam 2D: **(A) Nâng độ chi tiết nội địa**, **(B) Lấp khoảng trống xung quanh bằng ngữ cảnh địa lý – biển**, và **(C) Tái cấu trúc bố cục HUD & cảm ứng Desktop/Mobile** không cắt chữ, không che phủ lãnh thổ/hải đảo.

### 3.1. Trụ cột A — Chi tiết hóa nội địa Việt Nam

1. **Bảo toàn 100% dữ liệu chủ quyền & nghiệp vụ:**
   - Giữ nguyên toàn vẹn **63 tỉnh/thành** trong `VIETNAM_PROVINCES` (cùng 8 ID trọng yếu kiểm thử trong `tests/earth-atlas.test.mjs`), **Quần đảo Hoàng Sa** (TP. Đà Nẵng, 9 đảo), **Quần đảo Trường Sa** (Tỉnh Khánh Hòa, 10 đảo) và **7 đảo lớn ven bờ** (`VIETNAM_MAJOR_ISLANDS`).
2. **Nâng độ chính xác chiếu & Đường bờ biển tổng (2-Layer Coastline):**
   - Trong `projectVietnamCoord`, nâng độ làm tròn tọa độ từ `.toFixed(1)` lên **`.toFixed(2)`** khi sinh lại hoặc chiếu path chi tiết, giúp giảm răng cưa bậc thang ở mức zoom `2.5×–3.2×`.
   - Bổ sung lớp **đường bờ biển tổng ngoài đất liền (`outer coastline`)** tách biệt với đường ranh giới liên tỉnh:
     - **Lớp viền sáng tiết chế (Subtle Coastline Rim):** `stroke="rgba(229, 184, 92, 0.14)"`, `strokeWidth={2.4 / Math.sqrt(zoom.scale)}` (tuyệt đối tránh hiệu ứng neon lòe loẹt để giữ tỷ lệ accent `#E5B85C` `<= 5%` theo `docs/DESIGN_SYSTEM.md`).
     - **Nét bờ biển chính:** `stroke="rgba(247, 223, 164, 0.42)"` hoặc `#64748B`, `strokeWidth={0.95 / Math.sqrt(zoom.scale)}`.
     - Ranh giới liên tỉnh giữ mảnh hơn (`rgba(255, 255, 255, 0.12)`) để phân cấp thị giác rõ giữa biên giới quốc gia/bờ biển và ranh giới hành chính cấp tỉnh.
3. **Cảnh báo bảo vệ Regex Test (`tests/earth-atlas.test.mjs:10`):**
   - Kiểm tra thực tế tại `tests/earth-atlas.test.mjs:10` cho thấy test đang dùng biểu thức chính quy tham lam (greedy match):
     ```js
     src.match(/export const VIETNAM_PROVINCES: VietnamProvincePath\[\] = (\[[\s\S]*\]);/)
     ```
   - Vì `[\s\S]*` khớp đến dấu `];` **cuối cùng** trong tệp, nếu thêm bất kỳ mảng nào kết thúc bằng `];` phía sau `VIETNAM_PROVINCES` trong `src/data/vietnam-map-paths.ts`, `JSON.parse(match[1])` sẽ sập ngay lập tức.
   - **Quy tắc kiến trúc bắt buộc:** Tuyệt đối **không** đặt thêm mảng/hằng số có dấu `];` sau `VIETNAM_PROVINCES` trong `src/data/vietnam-map-paths.ts`. Toàn bộ dữ liệu mới (đường bờ biển tổng, sông ngòi, láng giềng, đẳng sâu) **phải tách ra các module riêng** (`src/data/vietnam-rivers.ts`, `src/data/sea-context-paths.ts`).
4. **Bổ sung hệ thống sông ngòi chính (`src/data/vietnam-rivers.ts`):**
   - Dữ liệu tĩnh trích từ Natural Earth `ne_10m_rivers_lake_centerlines` cắt theo lãnh thổ Việt Nam, biên dịch thành SVG path cục bộ (< 12 KB raw).
   - Bao gồm tối thiểu **11 hệ thống sông tiêu biểu** trải dài 3 miền:
     - **Miền Bắc:** Sông Hồng, Sông Đà, Sông Lô / Sông Thái Bình.
     - **Miền Trung:** Sông Mã, Sông Cả (Lam), Sông Hương, Sông Thu Bồn, Sông Ba (Đà Rằng).
     - **Miền Nam:** Sông Đồng Nai, Sông Tiền, Sông Hậu (với độ nhấn nhẹ tại vùng Đồng Tháp – Sa Đéc quê hương).
   - Style hiển thị: `fill="none"`, `stroke="#38BDF8"`, `strokeOpacity={0.24}`, `strokeWidth={0.85 / Math.sqrt(zoom.scale)}`, `strokeLinecap="round"`. Tên sông chỉ hiện khi `zoom.scale >= 1.5` (kèm song ngữ `vi`/`en`) để giữ bản đồ thoáng ở góc nhìn toàn quốc.
5. **Nâng cấp đa giác đảo ven bờ & lớp nền địa hình cách điệu:**
   - Thay thế/bổ sung nét vẽ đa giác thực tế (thay vì chỉ chấm tròn đơn điệu) cho các đảo có diện tích rõ trong `viewBox` như **Phú Quốc, Cát Bà, Côn Đảo, Lý Sơn, Phú Quý, Bạch Long Vĩ** (vẫn giữ điểm anchor & vùng click trong `VIETNAM_MAJOR_ISLANDS`).
   - Thêm lớp phân vùng địa lý nền siêu nhẹ (`opacity 0.04–0.07`) cách điệu các dải địa hình đặc trưng (vùng núi Tây Bắc – Đông Bắc, dãy Trường Sơn, đồng bằng sông Hồng & ĐBSCL) bằng gradient hoặc đường nét đứt mảnh, tạo cảm giác bản đồ chuyên nghiệp tương đương bản đồ biên tập.

### 3.2. Trụ cột B — Lấp khoảng trống xung quanh bằng Bối cảnh Địa lý (Regional Context)

1. **Quốc gia & vùng lãnh thổ láng giềng (`src/data/sea-context-paths.ts`):**
   - Trích xuất từ Natural Earth `1:10m` / `1:50m` cắt gọn theo `VIETNAM_MAP_BOUNDS` mở rộng: **Trung Quốc (phía Nam & đảo Hải Nam), Lào, Campuchia, Thái Lan**, cùng phần rìa của **Myanmar, Malaysia, Philippines (Luzon/Palawan), Đài Loan**.
   - **Phân cấp thị giác nghiêm ngặt (tuân thủ Design System 80/15/5):**
     - Đất liền láng giềng tô màu tối mờ `fill="#0D1018"` (tối hơn rõ rệt so với đất liền Việt Nam `#131720`), `stroke="rgba(255, 255, 255, 0.065)"`, `strokeWidth={0.55 / Math.sqrt(zoom.scale)}`, `pointerEvents="none"` (không phản hồi hover/click).
     - Nhãn quốc gia láng giềng hiển thị siêu tiết chế (`fill="rgba(161, 161, 170, 0.28)"`, `fontSize={9.5 / Math.sqrt(zoom.scale)}`, `letterSpacing="0.22em"`, song ngữ `vi`/`en`: `LÀO / LAOS`, `CAMPUCHIA / CAMBODIA`, `THÁI LAN / THAILAND`, `TRUNG QUỐC / CHINA`, `ĐẢO HẢI NAM / HAINAN`).
2. **Ngữ cảnh biển & chi tiết hàng hải (Cartographic Marine Layer):**
   - **Đẳng sâu thềm lục địa tĩnh:** Trích xuất từ Natural Earth `ne_50m_bathymetry_K_200` (mực `-200m`) / `ne_50m_bathymetry_L_0` (hoặc `ne_10m_bathymetry` cắt vùng Biển Đông) đóng gói tĩnh cùng `sea-context-paths.ts`. Vẽ vùng nước nông ven bờ (`opacity: 0.035`, fill `#38BDF8`) và đường đẳng sâu nét đứt mảnh (`stroke="rgba(56, 189, 248, 0.085)"`).
   - **Hệ thống nhãn biển & vịnh song ngữ (tọa độ tính qua `projectVietnamCoord`):**
     - **`BIỂN ĐÔNG` / `EAST SEA`**: đặt tại trung tâm vùng biển mở (`~14.2°N, 111.5°E`, điều chỉnh không đè lên Hoàng Sa hay Trường Sa), `opacity: 0.34`, `letterSpacing="0.32em"`.
     - **`VỊNH BẮC BỘ` / `GULF OF TONKIN`**: đặt tại `~19.6°N, 107.7°E`, `opacity: 0.28`.
     - **`VỊNH THÁI LAN` / `GULF OF THAILAND`**: đặt tại `~9.1°N, 102.2°E`, `opacity: 0.28`.
   - **Hoa gió la bàn (`Compass Rose`) & Thước tỷ lệ (`Scale Bar`):**
     - **Compass Rose** vector tối giản (bán kính `20px`, 4 hướng chính `N/E/S/W` theo phong cách Observatory `#E5B85C` / `#717A`), đặt trong vùng biển trống phía đông-bắc hoặc đông-nam bên trong safe zone (`bottom` nâng cao hơn bottom bar).
     - **Scale Bar** động tính theo tỷ lệ chiếu `cos(16°)`: hiển thị đồng thời **`km` và hải lý (`nm`)**, tự co giãn độ dài vạch chia theo `zoom.scale` (`Math.round(baseKm / zoom.scale)`), đặt cố định ngay phía trên thanh bottom bar (không đè lên bản đồ).

### 3.3. Trụ cột C — Bố cục Responsive Desktop & Mobile, HUD Safe Zones & Touch UX

#### 1) Mở rộng `VIETNAM_MAP_BOUNDS` & Tính đồng bộ toàn bộ tọa độ dẫn xuất

Để loại bỏ triệt để tình trạng nút vùng miền chạm cực bắc Hà Giang và bottom bar đè lên Cà Mau / Côn Đảo / Trường Sa:
- **Mở rộng `VIETNAM_MAP_BOUNDS`** (ví dụ đề xuất chuẩn hóa cho bước triển khai):
  - `minLon: 100.2`, `maxLon: 116.8` (mở rộng sang Lào, Thái Lan, Vịnh Thái Lan ở phía tây và Biển Đông ở phía đông)
  - `minLat: 6.4`, `maxLat: 24.8` (chừa khoảng không phía bắc trên Hà Giang cho Nam Trung Quốc + `REGION_PRESETS`, và chừa khoảng không phía nam dưới Cà Mau / An Bang (Trường Sa) cho bottom bar)
  - `width: 680`, `height: 820`, `padX: 24`, `padY: 44` (vùng đệm an toàn trên/dưới rõ rệt trong `viewBox`).
- **Ràng buộc đồng bộ bắt buộc khi đổi `VIETNAM_MAP_BOUNDS`:**
  1. Cập nhật lại toàn bộ đường `d` và `cx, cy` trong `VIETNAM_PROVINCES` (`src/data/vietnam-map-paths.ts`) bằng `projectVietnamCoord` mới.
  2. Tính lại **`REGION_PRESETS`** (`tx, ty` cho `all`, `south`, `central`, `north`, `islands`) theo đúng `width/2, height/2` mới để khi bấm preset không bị lệch tâm khung hình.
  3. Cập nhật **`transformOrigin`** trong `<g style={{ transformOrigin: ... }}>` tại `EarthVietnamAtlas.tsx:1068` từ `"320px 380px"` sang **`"${VIETNAM_MAP_BOUNDS.width / 2}px ${VIETNAM_MAP_BOUNDS.height / 2}px"`** (ví dụ `"340px 410px"`).
  4. Tính lại **`VIETNAM_ARCHIPELAGOS[i].envelope`** (`rx, ry` trong `src/data/earth-vietnam-atlas.ts`) từ bán kính bao phủ thực tế các điểm `islets` chiếu theo bounds mới, đảm bảo elip bao trọn 100% các đảo mà không tràn ra ngoài safe zone đáy.
  5. Tính lại tọa độ **nhãn kinh tuyến `104°E`** (hiện hardcode `labelY = 660` ở `EarthVietnamAtlas.tsx:1100`) và **nhãn biển/vịnh** (`BIỂN ĐÔNG`, `VỊNH BẮC BỘ`, `VỊNH THÁI LAN`) bằng `projectVietnamCoord` thay vì số pixel cố định (`472, 476`).

#### 2) Thiết kế HUD Safe Zones & Sơ đồ Bố cục Desktop / Mobile

```
=== BỐ CỤC DESKTOP (lg >= 1024px · 7/12 cột bản đồ + 5/12 cột Inspector) ===
┌───────────────────────────────────────────────┬───────────────────────────────┐
│ [●] BẢN ĐỒ HÀNH TINH TRÁI ĐẤT · VIỆT NAM      │   (o Trái Đất 3D) (● VN Map)  │
├───────────────────────────────────────────────┼───────────────────────────────┤
│ [Top Telemetry Bar: bg-gradient-to-b]         │  [Filter Pills]               │
│  (i) Bản đồ 63 tỉnh · Di chuột  10.82°N·106.63│  [6 Station Selector Pills]   │
│ ───────────────────────────────────────────── │ ───────────────────────────── │
│ [Toàn quốc][M.Nam][M.Trung][M.Bắc][HS · TS]   │  VN-HCM · 10.82°N · 106.63°E  │
│                                           [+] │  TP. Hồ Chí Minh              │
│     (Vùng đệm an toàn trên: Trung Quốc)   [-] │  ┌─────────────────────────┐  │
│                                           [R] │  │ CEH Technology Platform │  │
│   [LÀO]      Hà Nội •  • Hải Phòng       [FS] │  ├─────────────────────────┤  │
│             (Vịnh Bắc Bộ)                     │  │ Đại học FPT TP.HCM      │  │
│     [THÁI]      Quảng Trị •                   │  ├─────────────────────────┤  │
│       [CAM]      Quảng Ngãi •  (Hoàng Sa)     │  │ Phòng Lab R&D Cá nhân   │  │
│                                               │  └─────────────────────────┘  │
│               TP.HCM •        BIỂN ĐÔNG       │                               │
│         Sa Đéc •                              │                               │
│  (Vịnh Thái Lan)              (Trường Sa)     │                               │
│     (Vùng đệm an toàn dưới + Scale/Compass)   │                               │
│ [← Thu về Trái Đất 3D]   [63 tỉnh · HS & TS]  │                               │
└───────────────────────────────────────────────┴───────────────────────────────┘

=== BỐ CỤC MOBILE (< 640px · Xếp dọc 100% chiều rộng) ===
┌───────────────────────────────────────────────┐
│ [●] BẢN ĐỒ · VIỆT NAM    [3D] [● VN]          │
├───────────────────────────────────────────────┤
│ (i) Chạm tỉnh/đảo để xem · 10.82°N · 106.63°E │
│ < Toàn quốc | M.Nam | M.Trung | M.Bắc | HS >  │ <-- 1 dòng cuộn ngang
├──────────────────────────────────────────┬────┤
│                                          │[+] │
│        Bản đồ SVG (h-[460px] sm:h-[610]) │[-] │ <-- Tách khỏi Preset
│        (touch-action: pan-y ở scale=1)   │[R] │
│        (Pinch-to-zoom + Pan khi scale>1) │[FS]│
│                                          └────┘
│  ┌─────────────────────────────────────────┐  │
│  │ TP. Phú Quốc · Kiên Giang          [×]  │  │ <-- Floating Bottom Card
│  └─────────────────────────────────────────┘  │     (khi chạm tỉnh/đảo)
│  [← 3D Earth]          [63 tỉnh · HS & TS]    │
├───────────────────────────────────────────────┤
│  Station Inspector (6 trạm · Lịch sử · Dự án) │
└───────────────────────────────────────────────┘
```

#### 3) Khắc phục triệt để các lỗi HUD, CLS & Tương tác Mobile

1. **Sửa lỗi cắt chữ thanh Telemetry trên cùng (`EarthVietnamAtlas.tsx:1619`):**
   - Nguyên nhân: `top-3.5` đặt chữ nổi trực tiếp lên khu vực mép trên có `overflow-hidden`, dễ bị cắt khi kích thước màn hình thay đổi hoặc đè lên nút vùng miền `top-12`.
   - Giải pháp: Chuyển thanh telemetry + hàng nút `REGION_PRESETS` vào một **HUD Top Stack có nền gradient mờ** (`bg-gradient-to-b from-[#070A10]/92 via-[#070A10]/65 to-transparent pt-3 pb-4 px-3.5 sm:px-4`), đặt thanh telemetry làm hàng 1 và hàng Preset làm hàng 2 (`mt-2`). Thanh telemetry không bao giờ bị clip mép trên.
2. **Sửa lỗi dải nút Preset va chạm nút Zoom trên Mobile:**
   - Trên màn hình `< 640px`, hàng nút `REGION_PRESETS` dùng `flex-nowrap overflow-x-auto no-scrollbar pr-2` (cuộn ngang 1 dòng duy nhất, không xuống 2 tầng). Cụm nút Zoom (`+`, `-`, `Reset`, `Fullscreen`) đặt ở `top-[88px] right-3` (phía dưới hẳn hàng Preset), hoàn toàn không chồng lấn.
3. **Đồng bộ chiều cao Skeleton tránh CLS (`src/view/AboutSection.tsx:14`):**
   - Đổi loading placeholder ở `AboutSection.tsx:14` từ `h-[560px]` thành cấu trúc khung giả khớp chiều cao thực tế: Command Bar (`~61px`) + vùng nội dung `h-[500px] sm:h-[610px]` (tổng `h-[561px]` mobile / `h-[671px]` desktop, hoặc `min-h-[561px] sm:min-h-[671px]`), loại bỏ hoàn toàn Cumulative Layout Shift (`CLS = 0`) khi `EarthVietnamAtlas` tải xong.
4. **Cơ chế Touch UX chuẩn mực cho Mobile (Chống xung đột Pan/Click & Không khóa cuộn trang):**
   - **Không khóa cuộn trang khi `zoom.scale === 1`:** Đặt `style={{ touchAction: zoom.scale > 1 ? "none" : "pan-y" }}` trên thẻ `<svg>` để người dùng vuốt dọc cuộn trang portfolio bình thường khi bản đồ đang ở tỷ lệ `1×`. Chỉ kích hoạt `touch-action: none` (cho phép kéo pan đa hướng) khi `zoom.scale > 1` hoặc khi phát hiện **2 ngón tay** (`pinch-to-zoom`).
   - **Chống kích hoạt nhầm `onClick` khi kéo pan (`movedDistance < 6px`):** Theo dõi tổng khoảng cách di chuyển con trỏ (`movedDistance += Math.hypot(dx, dy)`) từ `onPointerDown` tới `onPointerUp`. Chỉ cho phép hàm chọn tỉnh/đảo/trạm (`onClick` / tap-to-inspect) thực thi khi `movedDistance < 6` px.
   - **Pinch-to-Zoom 2 ngón (Native Pointer Events):** Lưu `Map<number, { x: number; y: number }>` cho các `pointerId` đang chạm. Khi có 2 điểm chạm, tính tỷ lệ khoảng cách mới/cũ để cập nhật `zoom.scale` mượt mà trong biên `[1, 3.2]`, không cần cài thư viện gesture bên ngoài.
   - **Tap-to-Inspect & Floating Bottom Card:** Hỗ trợ chạm (`onClick`) cho toàn bộ **63 tỉnh/thành**, **Hoàng Sa/Trường Sa** và **7 đảo lớn** (chứ không chỉ `onMouseEnter`). Trên mobile, khi chạm vào tỉnh chưa có trạm, hiển thị **Floating Bottom Card** gọn phía trên bottom bar kèm **nút đóng (`×`)** (nhãn aria song ngữ `vi`/`en`), giải quyết tình trạng tooltip hover bị kẹt trên màn hình cảm ứng.
5. **Chuẩn hóa song ngữ `vi`/`en` cho mọi nhãn mới:**
   - Thay `i18n.language === "vi"` bằng `Boolean(i18n.language?.startsWith("vi"))` tại `AboutSection.tsx:22` và `EarthVietnamAtlas.tsx:1482`.
   - Mọi thành phần mới (tên quốc gia láng giềng, tên vịnh/biển, tên sông, đơn vị thước tỷ lệ `km / hải lý (nm)`, chú thích la bàn, nút đóng card mobile, thông báo fallback WebGL) đều phải khai báo cặp khóa `{ vi: string; en: string }`.

---

## Chương 4: Ràng buộc Dữ liệu Cục bộ 100% & Quy trình Pipeline Tĩnh (R4)

### 4.1. Kiến trúc lưu trữ dữ liệu cục bộ

Toàn bộ dữ liệu hình học 3D và 2D được biên dịch sẵn thành các module TypeScript tĩnh nằm trong `src/data/`, không đọc tệp thô qua HTTP và không gọi bất kỳ dịch vụ bản đồ ngoài nào:

| Tệp dữ liệu trong `src/data/` | Vai trò & Nguồn gốc tĩnh | Ràng buộc tương thích |
|---|---|---|
| `src/data/world-globe-outlines.ts` *(Cập nhật)* | Chứa `WORLD_CONTINENT_RINGS` (Natural Earth `1:50m` + `1:10m` ĐNA, đã **antimeridian-split** tại `±180°`) và `VIETNAM_GLOBE_RINGS` (`1:10m`, kèm đảo Phú Quốc & Côn Đảo). | Giữ nguyên export `LonLatRing`, `WORLD_CONTINENT_RINGS`, `VIETNAM_GLOBE_RINGS` để `tests/earth-atlas.test.mjs` pass. |
| `src/data/vietnam-map-paths.ts` *(Cập nhật)* | Chứa `VIETNAM_MAP_BOUNDS` (mở rộng safe zone), `projectVietnamCoord` (`.toFixed(2)`), `VIETNAM_PROVINCES` (63 tỉnh mượt hơn). | **Không thêm** bất kỳ mảng nào kết thúc bằng `];` sau `VIETNAM_PROVINCES` (tránh bẫy regex ở `tests/earth-atlas.test.mjs:10`). |
| `src/data/sea-context-paths.ts` *(Tạo mới)* | Chứa `SEA_NEIGHBOR_COUNTRIES` (TQ, Lào, Campuchia, Thái Lan, Myanmar, Malaysia, Philippines, Đài Loan), `VIETNAM_OUTER_COASTLINE`, `SEA_BATHYMETRY_BANDS` (`ne_50m_bathymetry_*` / `ne_10m_bathymetry`), và nhãn địa danh biển/vịnh song ngữ. | Tọa độ SVG đã được chiếu sẵn theo `VIETNAM_MAP_BOUNDS` mới ở bước build-time. |
| `src/data/vietnam-rivers.ts` *(Tạo mới)* | Chứa `VIETNAM_RIVERS` (11 hệ thống sông lớn Bắc – Trung – Nam trích từ `ne_10m_rivers_lake_centerlines`), mỗi sông có `id`, `name: { vi, en }`, `d`, `labelPos`. | Chỉ hiển thị tên sông khi `zoom.scale >= 1.5` để tối ưu thị giác. |
| `src/data/earth-vietnam-atlas.ts` *(Tinh chỉnh)* | Cập nhật `envelope` (`rx, ry`) của Hoàng Sa & Trường Sa khớp `VIETNAM_MAP_BOUNDS` mới; giữ nguyên 6 trạm VN, 4 trạm US, 7 đảo lớn và các hàm toán học. | Bảo toàn 100% các token tên địa danh mà `tests/earth-atlas.test.mjs` kiểm tra. |

### 4.2. Quy trình Pipeline sinh dữ liệu tĩnh một lần (Reproducible Offline Build)

Để giữ `package.json` runtime sạch sẽ (không đẩy thư viện GIS hay bộ dữ liệu Natural Earth thô hàng chục MB vào bundle client), việc chuyển đổi dữ liệu chỉ chạy một lần qua script cục bộ `scripts/build-geo-data.mjs` ở bước phát triển:

```
[Nguồn tĩnh Natural Earth 1:50m & 1:10m + Bathymetry] (Thư mục tạm ngoài bundle)
        │
        ▼ (1) Lọc vùng & Cắt biên (Clip Sea Context theo BBox Đông Nam Á)
        │
        ▼ (2) Antimeridian Split tại ±180° (|Δlon| > 180°) cho toàn cầu 3D
        │
        ▼ (3) Đơn giản hóa Visvalingam-Whyatt (topojson-simplify)
        │      • Global 3D: giữ ~18k–26k đỉnh (bước 0.01°–0.02°)
        │      • VN 3D: giữ ~800–1,500 đỉnh | VN 2D: .toFixed(2)
        │
        ▼ (4) Chiếu Equirectangular cos(16°) & Xuất module .ts tĩnh
        │
        ▼
[src/data/world-globe-outlines.ts | vietnam-map-paths.ts | sea-context-paths.ts | vietnam-rivers.ts]
```

**Bảo chứng Zero External Calls:**
- `0` lời gọi `fetch()`, `XMLHttpRequest`, hay `<img src="https://...">` tải bản đồ/tile bên ngoài trong bất kỳ tệp nào thuộc `src/components/EarthVietnamAtlas.tsx` và `src/data/*`.
- Toàn bộ bản đồ 3D và 2D hoạt động đầy đủ ngay cả khi ngắt mạng hoàn toàn (offline mode) sau khi ứng dụng đã tải xong bundle trang chủ.

---

## Chương 5: Lộ trình Triển khai, Phạm vi Tệp, Ngưỡng Mục tiêu & Phương án Kiểm chứng (R5)

### 5.1. Lộ trình triển khai 4 Phase

#### Phase 1 — Chuẩn bị & Biên dịch Dữ liệu Địa lý Cục bộ
- **Công việc:**
  1. Thiết lập script `scripts/build-geo-data.mjs` (dùng `topojson-client`, `topojson-simplify`, `world-atlas` hoặc gói Natural Earth tĩnh ở `devDependencies` / bước sinh dữ liệu một lần).
  2. Tái tạo `src/data/world-globe-outlines.ts` (đạt `18,000–26,000` đỉnh toàn cầu, `800–1,500` đỉnh VN + Phú Quốc/Côn Đảo, đã cắt antimeridian `±180°`).
  3. Mở rộng `VIETNAM_MAP_BOUNDS`, xuất lại `VIETNAM_PROVINCES` trong `src/data/vietnam-map-paths.ts` (độ chính xác `.toFixed(2)`, bảo toàn 63 tỉnh và quy tắc không đặt mảng `];` sau `VIETNAM_PROVINCES`).
  4. Tạo `src/data/sea-context-paths.ts` (quốc gia láng giềng Đông Nam Á, đường bờ biển tổng, đẳng sâu `ne_50m_bathymetry_*` / `ne_10m_bathymetry`, nhãn biển/vịnh song ngữ) và `src/data/vietnam-rivers.ts` (11 sông chính).
  5. Cập nhật `envelope` Hoàng Sa/Trường Sa trong `src/data/earth-vietnam-atlas.ts` và mở rộng unit test trong `tests/earth-atlas.test.mjs`.
- **Tiêu chí thoát Phase 1:** `node --test tests/earth-atlas.test.mjs` đạt 100%, tổng dung lượng raw dữ liệu mới `< 400 KB`.

#### Phase 2 — Nâng cấp Quả cầu 3D (`EarthGlobeCanvas`)
- **Công việc:**
  1. Đọc `renderer.capabilities.maxTextureSize` sau khi khởi tạo `WebGLRenderer`, kết hợp type guard `deviceMemory` và kích thước viewport để cấp phát adaptive `CanvasTexture` (`4096×2048` desktop / `2048×1024` mobile), vẽ thêm lớp bathymetry tĩnh.
  2. Bổ sung lớp 3D Vector `THREE.LineSegments` (2 draw calls: thế giới + Việt Nam) kèm thuật toán **great-circle subdivision (`<= 2°–3°`)** và `polygonOffset` chống chìm dây cung/z-fighting.
  3. Nâng `SphereGeometry(1.85, 96, 64)`, thu gọn `markerGeo` (`0.022–0.026`) và `pulseGeo` (`0.034–0.044`, `opacity <= 0.42`).
  4. Tách `isVi` sang `isViRef` khỏi dependency `useEffect`, thêm listener `webglcontextlost` + giao diện fallback 2D, chỉnh gọn thanh legend + CTA đáy quả cầu.
- **Tiêu chí thoát Phase 2:** Chuyển đổi `VI ↔ EN` không làm nháy/tạo lại WebGL; biên giới Việt Nam và Đông Nam Á sắc nét ở cả `z = 5.4` và `z = 2.75`.

#### Phase 3 — Nâng cấp Bản đồ Việt Nam 2D (`VietnamDetailedSvg`) & Responsive Layout
- **Công việc:**
  1. Tích hợp vào `VietnamDetailedSvg` các lớp mới theo đúng thứ tự z-layer SVG: nền đại dương + đẳng sâu → quốc gia láng giềng mờ (`#0D1018`) → lớp địa hình nền & 63 tỉnh → đường bờ biển tổng 2 lớp → hệ thống 11 sông ngòi → nhãn biển/vịnh (`BIỂN ĐÔNG`, `VỊNH BẮC BỘ`, `VỊNH THÁI LAN`) → Hoàng Sa, Trường Sa & đa giác đảo ven bờ → telemetry arcs & 6 trạm VN → `Compass Rose` & `Scale Bar` động (`km`/`nm`).
  2. Đồng bộ `REGION_PRESETS`, `transformOrigin`, nhãn `104°E` theo `VIETNAM_MAP_BOUNDS` mới.
  3. Thiết kế lại HUD Top Stack (gradient backdrop chống cắt chữ telemetry) và Responsive Mobile (Preset 1 dòng cuộn ngang, tách cụm nút Zoom, Floating Bottom Card có nút đóng `×`).
  4. Cài đặt cơ chế touch UX: `movedDistance < 6px` chống xung đột pan/click, `touch-action: pan-y` khi `zoom.scale === 1`, pinch-to-zoom 2 ngón khi `scale > 1` hoặc 2 điểm chạm.
  5. Đồng bộ chiều cao skeleton `loading` tại `src/view/AboutSection.tsx:14` và chuẩn hóa `i18n.language?.startsWith("vi")`.
- **Tiêu chí thoát Phase 3:** Không còn chữ bị cắt ở mép trên/dưới trên cả desktop và mobile; chạm được mọi tỉnh/đảo trên mobile; không khóa cuộn dọc trang khi chưa zoom.

#### Phase 4 — Kiểm thử Tích hợp, Đo đạc Hiệu năng & Đối chiếu Trực quan
- **Công việc:** Chạy toàn bộ bộ kiểm chứng tĩnh (`tsc`, `lint`, `build`, `node --test`), kiểm tra kích thước chunk JS/gzip, đo FPS/CLS và chụp ảnh đối chiếu trước–sau trên Desktop (`1440×900`) & Mobile (`390×844`) cho cả 2 ngôn ngữ `vi`/`en` và chế độ Fullscreen.

### 5.2. Phạm vi tệp dự kiến trong giai đoạn thực thi sau

| Trạng thái | Đường dẫn tệp | Mô tả phạm vi thay đổi & Bảo toàn tương thích |
|---|---|---|
| **Chỉnh sửa** | `src/data/world-globe-outlines.ts` | Nâng cấp mật độ đỉnh `1:50m` + `1:10m` ĐNA, antimeridian split; **giữ nguyên** tên export `WORLD_CONTINENT_RINGS`, `VIETNAM_GLOBE_RINGS`. |
| **Chỉnh sửa** | `src/data/vietnam-map-paths.ts` | Cập nhật `VIETNAM_MAP_BOUNDS`, `projectVietnamCoord` (`.toFixed(2)`), làm mượt `VIETNAM_PROVINCES`; **giữ nguyên** 63 ID & không đặt mảng mới phía sau. |
| **Chỉnh sửa** | `src/data/earth-vietnam-atlas.ts` | Tinh chỉnh `envelope` (`rx, ry`) theo `VIETNAM_MAP_BOUNDS` mới; **giữ nguyên** toàn bộ `ATLAS_STATIONS`, `VIETNAM_ARCHIPELAGOS`, `VIETNAM_MAJOR_ISLANDS`. |
| **Chỉnh sửa** | `src/components/EarthVietnamAtlas.tsx` | Nâng cấp `EarthGlobeCanvas` (adaptive 4K/2K, `LineSegments`, `isViRef`, fallback) và `VietnamDetailedSvg` (bối cảnh biển/láng giềng/sông, HUD safe zones, touch UX, `startsWith("vi")`). |
| **Chỉnh sửa** | `src/view/AboutSection.tsx` | Đồng bộ chiều cao skeleton `loading` (`line 14`), chuẩn hóa `i18n.language?.startsWith("vi")` (`line 22`), tùy chọn cập nhật copy `Next.js 16` (`line 42`). |
| **Chỉnh sửa** | `tests/earth-atlas.test.mjs` | Giữ nguyên toàn bộ test hiện có, bổ sung assertion cho dữ liệu `sea-context-paths.ts`, `vietnam-rivers.ts`, antimeridian & không gọi `fetch` ngoài. |
| **Chỉnh sửa (nếu cần)** | `package.json` | Chỉ thêm `topojson-client`, `topojson-simplify`, `@types/topojson-client` vào `devDependencies` (tuyệt đối không đưa data thô vào `dependencies`). |
| **Tạo mới** | `src/data/sea-context-paths.ts` | Đường nét quốc gia láng giềng ĐNA, đường bờ biển tổng VN, đẳng sâu `ne_50m_bathymetry_*`/`ne_10m_bathymetry`, nhãn biển/vịnh song ngữ. |
| **Tạo mới** | `src/data/vietnam-rivers.ts` | Dữ liệu vector tĩnh 11 hệ thống sông lớn Việt Nam kèm nhãn song ngữ `vi`/`en`. |
| **Tạo mới (tùy chọn)** | `scripts/build-geo-data.mjs` | Script build-time offline để tái sinh các tệp dữ liệu tĩnh từ nguồn Natural Earth. |

### 5.3. Bảng ngưỡng mục tiêu định lượng (KPIs Nghiệm thu)

| Chỉ số đo kiểm (KPI) | Baseline (`1da37ee`) | Ngưỡng mục tiêu bắt buộc (Target) | Ghi chú phương pháp đo |
|---|---|---|---|
| **Tổng dung lượng dữ liệu vector mới (raw)** | `~72.16 KB` (`world` + `vn2d`) | **`< 400 KB`** (tổng cả 3D + láng giềng + sông ngòi + đẳng sâu) | Đo `fs.statSync` trên các tệp trong `src/data/`. |
| **Dung lượng tăng thêm sau Gzip vào chunk `EarthVietnamAtlas`** | `~18 KB` gzip | **`< 110 KB` gzip** (`< 75 KB` gzip cho 3D; `< 35 KB` gzip cho 2D bổ sung) | Kiểm tra output `next build` & `gzip -9` trên bundle chunk. |
| **Tác động lên First Load JS trang `/`** | `0 KB` (lazy client) | **`0 KB` tăng thêm** | Bảo toàn cơ chế `next/dynamic(..., { ssr: false })`. |
| **Thời gian Init `EarthGlobeCanvas`** | `~30 ms` | **`< 120 ms`** (Desktop 4K), **`< 220 ms`** (Mobile 2K) | Đo bằng `performance.mark/measure` quanh quá trình tạo texture + geometry. |
| **Bộ nhớ Texture GPU (`CanvasTexture`)** | `8 MB` (`2048×1024`) | **`<= 32 MB`** (Desktop `4096×2048`), **`<= 8 MB`** (Mobile/RAM thấp) | `width × height × 4 bytes` (RGBA8). |
| **Số WebGL Draw Calls** | `~52` draw calls | **`<= 60` draw calls** (chỉ tăng `+2` cho `LineSegments`) | Kiểm tra qua WebGL inspector / `renderer.info.render.calls`. |
| **Tốc độ khung hình (FPS)** | `~60 fps` | **`>= 55–60 fps`** (Desktop xoay 360°), **`>= 45–50 fps`** (Mobile) | Đo bằng Chrome DevTools Performance panel trong 5s kéo xoay liên tục. |
| **Cumulative Layout Shift (CLS)** | Lệch `~111px` khi mount (`560` vs `671px`) | **`CLS = 0`** khi mount và khi chuyển đổi 3D ↔ 2D | Đồng bộ chiều cao placeholder ở `AboutSection.tsx:14`. |
| **External Network Requests (Map/Tile)** | `0` requests | **`0` requests** (100% cục bộ) | Kiểm tra DevTools Network tab (filter Fetch/XHR/Img). |

### 5.4. Quy trình & Lệnh kiểm chứng chuẩn cho giai đoạn thực thi sau

Sau khi hoàn thành việc viết code qua các Phase 1–3, đội kỹ thuật bắt buộc chạy tuần tự toàn bộ bộ lệnh và quy trình kiểm chứng sau trước khi nghiệm thu:

1. **Kiểm tra kiểu dữ liệu & cú pháp tĩnh:**
   ```bash
   npx tsc --noEmit
   npm run lint
   ```
   *Yêu cầu đạt:* `0` lỗi TypeScript, `0` lỗi/cảnh báo ESLint mới phát sinh.

2. **Kiểm tra Unit Test Dữ liệu & Tương thích:**
   ```bash
   node --test tests/earth-atlas.test.mjs
   ```
   *Yêu cầu đạt:* Pass 100% toàn bộ các assertion hiện hữu (63 tỉnh, 6 trạm VN, 4 trạm quốc tế, Hoàng Sa, Trường Sa, 7 đảo lớn, phép chiếu cầu) và các assertion mới (có dữ liệu láng giềng/sông ngòi, không có chuỗi `fetch(` trong các tệp bản đồ, mọi ring toàn cầu không có bước nhảy `|Δlon| > 180°`).

3. **Kiểm tra Production Build & Kích thước Bundle:**
   ```bash
   npm run build
   ```
   *Yêu cầu đạt:* Build thành công không lỗi; kiểm tra bảng chunk xác nhận First Load JS của route `/` không tăng và chunk của `EarthVietnamAtlas` nằm trong ngưỡng `< 110 KB` gzip tăng thêm.

4. **Kiểm chứng Trình duyệt Thực tế & Chụp ảnh Đối chiếu Trước–Sau (Playwright / Chrome DevTools MCP):**
   - **Kịch bản Desktop (`1440×900`):**
     - Chụp Quả cầu 3D ở góc mặc định (`z = 5.4`) và góc cận Việt Nam: xác nhận đường bờ biển Đông Nam Á mượt, không đứt nét tại antimeridian `±180°`, Việt Nam chữ S rõ không bị marker che khuất, thanh legend + nút CTA nằm gọn 1 hàng.
     - Chuyển đổi ngôn ngữ `VI ↔ EN` ngay trên Quả cầu 3D: xác nhận không có hiện tượng nháy trắng/rebuild WebGL.
     - Chuyển sang Bản đồ Việt Nam 2D ở các góc: `Toàn quốc`, `Miền Bắc`, `Miền Trung`, `Miền Nam`, `Hoàng Sa · Trường Sa`, và `Fullscreen`: xác nhận thanh telemetry trên cùng không bị cắt chữ, `REGION_PRESETS` không chạm Hà Giang, thanh đáy không đè Cà Mau/Côn Đảo/Trường Sa, hiển thị rõ quốc gia láng giềng mờ, tên sông (khi zoom `>= 1.5`), `BIỂN ĐÔNG`, `VỊNH BẮC BỘ`, `VỊNH THÁI LAN`, hoa gió la bàn và thước tỷ lệ `km / nm`.
   - **Kịch bản Mobile (`390×844`):**
     - Kiểm tra cuộn trang dọc qua khu vực bản đồ ở `zoom.scale === 1` (`touch-action: pan-y` hoạt động bình thường, không bị khóa trang).
     - Kiểm tra Preset cuộn ngang 1 dòng không chạm cụm nút zoom, chạm vào 1 tỉnh bất kỳ và 1 đảo mở được Floating Bottom Card có nút đóng `×`, kéo pan khi zoom `> 1` không kích hoạt click nhầm khi `movedDistance >= 6px`.
   - **Kiểm tra Console & Network:** `0` lỗi WebGL, `0` lỗi hydration React 19, `0` request mạng ra API/tile bản đồ ngoài.
