HOÀNG THÀNH THĂNG LONG // QUẦN THỂ ĐOAN MÔN · ĐIỆN KÍNH THIÊN · HẬU LÂU · CỘT CỜ & ĐỊA TẦNG KHẢO CỔ
Build a museum-grade, standalone interactive 3D architectural & archaeological cutaway diorama (1:100 / multi-zone museum scale) of Thang Long Imperial Citadel (Hoàng Thành Thăng Long) — uniting multiple iconic zones (Đoan Môn, Thềm Rồng & Điện Kính Thiên, Địa tầng khảo cổ 18 Hoàng Diệu, Hậu Lâu, Cột Cờ Hà Nội & Sân chầu / Mạch nước cổ) across both Present (Hiện tại: heritage & archaeological strata) and Reconstructed Past (Quá khứ · Phục dựng: layered resurrection of stone, brick, timber joinery & glazed roof tiles), with hover-to-highlight zone selection, smooth camera glide into detailed zone inspection, and full Present/Past & cutaway controls working in both Overview and Zone Detail modes (Three.js + TypeScript + Vite + vite-plugin-singlefile, strictly offline single-file dist-wall/index.html with 0 external network requests and 0 console errors/warnings).

Work exclusively inside the current working directory. Initialize a clean Vite + TypeScript + Three.js + vite-plugin-singlefile project (npm run build and npm run build:wall producing dist-wall/index.html), build all geometry, GLSL shaders, Canvas2D brick/tile/lacquer/strata textures, lighting, animation, HUD, and WebAudio procedurally from scratch (zero external URLs/CDNs/fonts), and self-verify in real macOS headless Chrome (--use-gl=angle --use-angle=metal, 1440×810) across all modes before finishing.

1. Multi-Zone Citadel Overview, Hover/Click Zone Glide & Layered Resurrection ("Hiện tại" <-> "Quá khứ · Phục dựng") (60+ Distinct Procedural Assemblies)
MULTI-ZONE CITADEL COMPOSITION (Quần thể các phân khu trên sa bàn bảo tàng)
Assemble distinct, spatially organized zones on a cohesive dark-walnut & brushed-brass museum exhibition plinth (Hoàng Thành Thăng Long) with landscaped courtyards, ancient trees using GPU-instanced delicate alpha-cutout leaf clusters (strictly ZERO chunky low-poly spheres!), and a custom GLSL courtyard water / ancient canal (Mạch nước cổ):

Đoan Môn (Five-Arch Gate & Watch Pavilion): Weathered baked-clay brick ramparts (Gạch vồ), five arched portals, stepped side stairs, and timber upper pavilion.

Thềm Rồng & Điện Kính Thiên (Dragon Stairways & Central Palace Axis): Carved bluestone dragon balustrades (Rồng đá) and ceremonial steps anchoring the central imperial axis.

Địa tầng khảo cổ (Stratified Archaeological Cutaway): Clean vertical earth-and-masonry cutaway revealing multi-dynasty foundation courses (Lý – Trần – Lê – Nguyễn), ancient brick wells (Giếng cổ), and subterranean drainage channels (Cống thoát nước cổ).

Hậu Lâu (Rear Pavilion / Princess Tower): Multi-tiered timber pavilion with sweeping eaves, GPU-instanced ribbed roof tiles, and warm hanging lanterns along the northern citadel axis.

Cột Cờ Hà Nội (Hanoi Flag Tower): Stepped octagonal/tiered masonry base, ascending galleries, and towering flagpole landmark framing the citadel vista.

HOVER HIGHLIGHT & CLICK-TO-ZOOM ZONE DETAIL (Di chuột làm nổi bật & Ấn để trượt vào xem chi tiết)
Hover (Di chuột): Raycast cleanly across selectable zones in Overview/active modes; hovering a zone highlights its boundary/emissive rim subtly without harsh glare and displays a clean Vietnamese zone tag (Tên khu + mô tả ngắn + gợi ý ấn để xem chi tiết).

Click (Ấn vào khu vực): Smoothly glides the camera and orbit target into that specific zone's Zone Detail View (Chi tiết khu vực), revealing fine architectural/archaeological sub-assemblies and allowing seamless return to Overview (Toàn cảnh) or switching between zones.

DUAL-ERA LAYERED RESURRECTION (Hiện tại <-> Quá khứ · Phục dựng — Hoạt động ở cả Toàn cảnh lẫn Chi tiết)
Both in Overview (Toàn cảnh) and Zone Detail (Chi tiết từng khu), users can switch between Hiện tại and Quá khứ · Phục dựng:

Hiện tại (Hiện trạng & Khảo cổ): Shows surviving masonry/gates/flag tower, courtyard setting, and exposed stratified archaeological layers/foundations.

Quá khứ · Phục dựng (Hồi sinh từng lớp): Triggers a staged, smooth resurrection sequence where earth/stone/brick foundations (Gạch, đất đá & nền móng), timber columns, beams & brackets (Khung gỗ & đấu củng), and sweeping roofs, glazed tiles & ridge ornaments (Mái ngói lưu ly & chi tiết cung đình) lift, arc, and snap cleanly into a complete reconstructed imperial palace complex over the central axis and zones — with every layer remaining inspectable when zooming into any zone.

2. Interactive Controls, Three Hanoi/Thang Long Climates & Cutaway Explode
Top-left minimal museum header: THANG LONG IMPERIAL CITADEL · 1:100 MULTI-ZONE DIORAMA / Hoàng Thành Thăng Long · Quần Thể Hiện Tại & Phục Dựng Quá Khứ + live telemetry (active mode Toàn cảnh / Chi tiết: <Khu>, active era Hiện tại / Quá khứ · Phục dựng, resurrection %, active climate).

Era & Zone Navigation Controls:

Clear toggle / scrub for Hiện tại vs Quá khứ · Phục dựng with staged layered assembly animation (Gạch đất đá -> Khung gỗ & Đấu củng -> Mái ngói & Chi tiết) that works identically whether viewing the full citadel or a zoomed-in zone.

Quick zone selector pills + Quay lại Toàn cảnh button alongside direct 3D hover & click on zones.

Top-right pills (Key 3 / clickable): 3 Iconic Thang Long / Red River Delta Atmospheres:

Thu Vàng Thăng Long (Golden Autumn Sunset — Default Hero Mood! Warm amber-gold late-afternoon sun bathing the brick ramparts, stone dragons, strata & rising timber/glazed-tile layers — strictly ZERO bloom whiteout!)

Đêm Trăng Cổ Thành (Moonlit Citadel Night — deep indigo night sky, soft silver-blue moonlight, mist wisps & warm glowing lanterns lighting up the zones and cutaway)

Mưa Phùn Hà Nội (Fine Red River Drizzle — gentle silver rain streaks, subtle wet brick/tile sheen, courtyard mist & warm interior glow against crisp amber highlights — strictly ZERO bloom whiteout)
Plus [M] Âm Thanh Thăng Long WebAudio toggle.

Bottom control dock:

1 Toàn Cảnh Quần Thể (Overview: dramatic 3/4 museum framing showing all zones, courtyard water, greenery, and archaeological cutaway cleanly above bottom dock)

2 Chi Tiết Khu Vực (Detail: glides into the selected or focused zone — e.g. Thềm Rồng & Điện Kính Thiên / Đoan Môn / Địa tầng khảo cổ / Hậu Lâu / Cột Cờ Hà Nội — with Present/Past layers active)

4 Bóc Tách Kỹ Thuật (Explode: engineering & strata separation along warm gold technical axes with 8 crisp Vietnamese/bilingual CAD callout cards, 4 left + 4 right, 0 card overlaps, 0 HUD overlaps, 0 out-of-bounds — works in Overview and adapts cleanly to the active zone)

Space Chuyển Đổi Quá Khứ – Hiện Tại (toggles staged layered resurrection/reversion animation across the active scope)

3. Warm Organic Soundscape (src/audio.ts)
Interactive WebAudio soundscape unlocked on click / [M]: soft Red River delta breeze/rain bed + serene Vietnamese pentatonic đàn bầu / đàn tranh & warm felt-piano motif + delicate bronze bell resonance + subtle earthy/wooden/ceramic layer-settling harmonics as layers rise and lock into place, plus gentle UI hover/glide feedback (RMS ~0.12–0.15, Peak <= 0.85, warm and serene — zero harsh hiss or creepy synth sweeps).

4. Chrome Metal Safety & Deterministic Automation Hooks (REQUIRED)
NEVER use MeshPhysicalMaterial transmission > 0 with MSAA EffectComposer (HalfFloatType). Guard all GLSL pow(max(x, 1e-5), y) and divisions against NaN/Inf. Selective bloom threshold >= 0.90, zero blown-out whiteout highlights across all 3 climates. Zero external network requests.

Expose deterministic hooks on window:

window.__setDioramaState(opts): accepts { era?: 'present' | 'past', eraProgress?: number, view?: 'overview' | 'detail' | 'explode', activeZone?: string | null, hoveredZone?: string | null, weather?: 'autumn' | 'night' | 'drizzle', exploded?: boolean, explodeProgress?: number, ceremony?: boolean, time?: number, autoOrbit?: boolean }

window.__advanceSimulation(dt): advances all animations deterministically by dt seconds and renders a frame.

window.__setCameraPose(pos: [number, number, number], target: [number, number, number])

window.__getDioramaMetrics(): returns { fps, triangles, drawCalls, era, eraProgress, view, activeZone, hoveredZone, weather, exploded, explodeProgress, calloutCount, calloutOverlaps, calloutOutOfBounds }.

Build, self-verify via headless Chrome Metal screenshots across Overview & Zone Detail modes, Present & Reconstructed Past eras, all 3 climates + Explode CAD View, fix any visual/bloom/clipping/overlap issues, and ensure dist-wall/index.html is cleanly rebuilt and verified at the end.