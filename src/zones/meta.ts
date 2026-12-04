import type { ZoneId } from '../parts';

export interface CalloutDef { anchor: string; title: string; vi: string; en: string; past?: boolean }
export interface CamPose { pos: [number, number, number]; target: [number, number, number] }
export interface ZoneMeta {
  id: ZoneId;
  name: string;
  short: string;
  desc: string;
  en: string;
  cam: CamPose;
  explodeCam: CamPose;
  hit: { min: [number, number, number]; max: [number, number, number] };
  ring: [number, number, number, number]; // x0, x1, z0, z1
  levels: number; // explode datum levels
  callouts: CalloutDef[];
}

export const OVERVIEW_CAM: CamPose = { pos: [-49, 47, 60], target: [1.0, -8.0, -0.5] };
export const OVERVIEW_EXPLODE_CAM: CamPose = { pos: [-55, 56, 68], target: [1.0, -4.0, -0.5] };

export const OVERVIEW_CALLOUTS: CalloutDef[] = [
  { anchor: 'cc_flag', title: 'Cột Cờ Hà Nội', vi: 'Kỳ đài bát giác dựng năm 1812 trên ba tầng đế vuông.', en: 'Hanoi Flag Tower · 1812 octagonal tower' },
  { anchor: 'dm_arch', title: 'Đoan Môn', vi: 'Cổng chính năm cửa vòm xây gạch vồ, lầu canh phía trên.', en: 'Five-arch main gate · brick & timber' },
  { anchor: 'sc_canal', title: 'Mạch Nước Cổ', vi: 'Kênh dẫn & cống thoát nước bao quanh sân chầu.', en: 'Ancient canal & drainage network' },
  { anchor: 'kt_dragon', title: 'Thềm Rồng', vi: 'Hai đôi rồng đá thời Lê (1467) chầu bậc lên điện.', en: 'Lê-dynasty stone dragon stairway' },
  { anchor: 'kt_brackets', title: 'Điện Kính Thiên', vi: 'Chính điện 9 gian, khung gỗ lim, mái chồng diêm.', en: 'Throne hall · 9 bays, double roof', past: true },
  { anchor: 'hl_roof', title: 'Hậu Lâu', vi: 'Lầu ba tầng trên trục Bắc – lầu Công Chúa.', en: 'Rear pavilion · northern axis' },
  { anchor: 'kc_ly', title: 'Tầng Văn Hoá Lý', vi: 'Nền móng cung điện Lý (1009–1225) lộ ra ở độ sâu ~2 m.', en: 'Lý-dynasty foundation stratum' },
  { anchor: 'kc_nguyen', title: 'Địa Tầng 18 Hoàng Diệu', vi: 'Mặt cắt nhiều lớp Lý – Trần – Lê – Nguyễn chồng xếp.', en: 'Multi-dynasty stratigraphic section' },
];

const P = (x: number, y: number, z: number): [number, number, number] => [x, y, z];

export const ZONES: ZoneMeta[] = [
  {
    id: 'cotco', name: 'Cột Cờ Hà Nội', short: 'Cột Cờ', desc: 'Kỳ đài 1812 · ba tầng đế, tháp bát giác & vọng lâu', en: 'Hanoi Flag Tower',
    cam: { pos: P(-16.2, 11.9, 38), target: P(4, 3, 17) }, explodeCam: { pos: P(-22.1, 17.7, 46), target: P(4, 5.2, 17) },
    hit: { min: P(-0.5, 0, 13), max: P(9, 11, 21) }, ring: [-0.4, 8.4, 13.1, 20.9], levels: 5,
    callouts: [
      { anchor: 'cc_flag', title: 'Cột cờ & lá cờ', vi: 'Cột thép cao trên vọng lâu, tổng cao ~41 m.', en: 'Flagpole & lookout · 41 m' },
      { anchor: 'cc_tower', title: 'Thân tháp bát giác', vi: '39 cửa sổ rẻ quạt & 6 cửa tròn lấy sáng cầu thang xoắn.', en: 'Octagonal shaft, spiral stair' },
      { anchor: 'cc_tier3', title: 'Tầng đế thứ ba', vi: 'Bốn cửa trang trí hình hoa, tường gạch nghiêng.', en: 'Third tier · ornamental openings' },
      { anchor: 'cc_door', title: 'Tầng đế thứ hai', vi: 'Bốn cửa vòm: Nghênh Húc, Hồi Quang, Hướng Minh.', en: 'Second tier · four arched doors' },
      { anchor: 'cc_tier1', title: 'Tầng đế thứ nhất', vi: 'Nền vuông ~42,5 m, hai lối bậc lên phía Đông – Tây.', en: 'First tier · 42.5 m square base' },
      { anchor: 'cc_kiosk', title: 'Chòi canh gỗ', vi: 'Bốn chòi canh mái ngói xanh ở góc đế (phục dựng).', en: 'Timber guard kiosks', past: true },
      { anchor: 'cc_rampart', title: 'Thành Hà Nội 1805', vi: 'Tường thành kiểu Vauban với pháo đài góc (phục dựng).', en: 'Vauban-style rampart', past: true },
      { anchor: 'cc_gate', title: 'Cửa Nam & vọng lâu', vi: 'Cổng thành phía Nam, lầu gỗ mái lưu ly (phục dựng).', en: 'South gate pavilion', past: true },
    ],
  },
  {
    id: 'doanmon', name: 'Đoan Môn', short: 'Đoan Môn', desc: 'Cổng chính năm cửa vòm · lầu canh gỗ', en: 'Five-arch Gate & Watch Pavilion',
    cam: { pos: P(-15.5, 12.7, 30.2), target: P(4, 2.8, 7.2) }, explodeCam: { pos: P(-20.6, 17.6, 37.4), target: P(4, 5.3, 7.2) },
    hit: { min: P(-3.6, 0, 3.0), max: P(11.6, 9, 9.6) }, ring: [-3.9, 11.9, 3.0, 9.9], levels: 3,
    callouts: [
      { anchor: 'dm_arch', title: 'Năm cửa vòm', vi: 'Cửa giữa dành cho vua, bốn cửa bên cho quan lại.', en: 'Five arched portals' },
      { anchor: 'dm_brick', title: 'Gạch vồ thời Lê', vi: 'Gạch nung cỡ lớn, xây mạch vữa vôi – mật mía.', en: 'Large baked-clay bricks' },
      { anchor: 'dm_parapet', title: 'Tường chắn mái', vi: 'Lỗ châu mai bao quanh sân thượng lầu.', en: 'Crenellated parapet' },
      { anchor: 'dm_stairs', title: 'Bậc thang hai bên', vi: 'Hai lối bậc đá phía sau dẫn lên lầu.', en: 'Rear side stairways' },
      { anchor: 'dm_cols', title: 'Cột gỗ sơn son', vi: 'Cột lim sơn son đặt trên chân tảng đá.', en: 'Red-lacquered ironwood columns', past: true },
      { anchor: 'dm_brackets', title: 'Đấu củng', vi: 'Hệ đấu – củng đỡ xà & đẩy mái vươn xa.', en: 'Dou-gong bracket sets', past: true },
      { anchor: 'dm_roof', title: 'Mái chồng diêm', vi: 'Hai tầng mái, ngói ống lưu ly vàng.', en: 'Double eaves · glazed tiles', past: true },
      { anchor: 'dm_ridge', title: 'Lưỡng long chầu nguyệt', vi: 'Đôi rồng chầu ngọc trên bờ nóc.', en: 'Twin dragons ridge crest', past: true },
    ],
  },
  {
    id: 'sanchau', name: 'Sân Chầu & Mạch Nước Cổ', short: 'Sân Chầu', desc: 'Sân thiết triều · kênh nước cổ & cầu đá', en: 'Ceremonial Court & Ancient Canal',
    cam: { pos: P(-19, 20.5, 10), target: P(4.5, -0.8, 2.2) }, explodeCam: { pos: P(-19.5, 22, 10.5), target: P(4.5, 0.8, 2.2) },
    hit: { min: P(-14, 0, -0.3), max: P(19.5, 3, 5.4) }, ring: [-14.3, 19.6, -0.3, 5.45], levels: 3,
    callouts: [
      { anchor: 'sc_canal', title: 'Mạch nước cổ', vi: 'Kênh dẫn nước lộ thiên, kè đá xanh hai bờ.', en: 'Open ancient canal' },
      { anchor: 'sc_culvert', title: 'Cống thoát nước', vi: 'Ống cống gạch đổ nước từ sân vào kênh.', en: 'Brick drainage culverts' },
      { anchor: 'sc_bridge', title: 'Cầu đá vòm', vi: 'Cầu đá trên ngự đạo, lan can trụ đá.', en: 'Arched stone bridge' },
      { anchor: 'sc_paving', title: 'Ngự đạo & gạch Bát Tràng', vi: 'Đường giữa lát đá cho vua, sân lát gạch vuông.', en: 'Imperial path & court paving' },
      { anchor: 'sc_stele', title: 'Bia đá', vi: 'Bia ghi dấu nghi lễ thiết triều.', en: 'Commemorative steles' },
      { anchor: 'sc_incense', title: 'Đỉnh đồng', vi: 'Lư hương ba chân trên trục chính (phục dựng).', en: 'Bronze incense tripod', past: true },
      { anchor: 'sc_gallery', title: 'Tả vu – Hữu vu', vi: 'Dãy hành lang hai bên sân chầu (phục dựng).', en: 'Flanking galleries', past: true },
      { anchor: 'sc_galroof', title: 'Mái ngói xanh', vi: 'Mái hành lang lợp ngói lưu ly xanh.', en: 'Green-glazed gallery roofs', past: true },
    ],
  },
  {
    id: 'kinhthien', name: 'Thềm Rồng & Điện Kính Thiên', short: 'Kính Thiên', desc: 'Trục chính · rồng đá & chính điện', en: 'Dragon Stairway & Throne Hall',
    cam: { pos: P(-20, 16.8, 20.1), target: P(4, 2.2, -7.2) }, explodeCam: { pos: P(-26.4, 23.4, 26.4), target: P(4, 5.3, -7.2) },
    hit: { min: P(-6.2, 0, -13.2), max: P(14.2, 10, -0.2) }, ring: [-6.5, 14.5, -13.4, -0.1], levels: 3,
    callouts: [
      { anchor: 'kt_platform', title: 'Nền điện Kính Thiên', vi: 'Nền đá xanh cao ~2 m, móng gạch nhiều lớp.', en: 'Raised bluestone platform' },
      { anchor: 'kt_steps', title: 'Ba lối bậc', vi: 'Chín bậc đá chia ba lối, lối giữa là ngự đạo.', en: 'Nine-step triple stairway' },
      { anchor: 'kt_dragon', title: 'Rồng đá thời Lê', vi: 'Thân uốn khúc, vảy chạm nổi, đầu ngẩng ngậm ngọc.', en: 'Carved stone dragons · 1467' },
      { anchor: 'kt_french', title: 'Nhà Con Rồng (1886)', vi: 'Công trình thời Pháp xây trên nền điện cũ (hiện trạng).', en: 'French-era building (present)' },
      { anchor: 'kt_cols', title: 'Hệ cột lim', vi: 'Lưới cột lim sơn son trên chân tảng hoa sen.', en: 'Ironwood column grid', past: true },
      { anchor: 'kt_brackets', title: 'Đấu củng & xà', vi: 'Đấu củng nhiều tầng đỡ hệ mái nặng.', en: 'Bracket sets & tie-beams', past: true },
      { anchor: 'kt_roof', title: 'Mái ngói lưu ly', vi: 'Mái cong, đao vút, ngói ống men vàng.', en: 'Glazed-tile sweeping roof', past: true },
      { anchor: 'kt_ridge', title: 'Bờ nóc rồng chầu', vi: 'Rồng sành men xanh chầu ngọc trên nóc.', en: 'Dragon-crested ridge', past: true },
    ],
  },
  {
    id: 'haulau', name: 'Hậu Lâu', short: 'Hậu Lâu', desc: 'Lầu Công Chúa · ba tầng mái trên trục Bắc', en: 'Rear Pavilion / Princess Tower',
    cam: { pos: P(-15, 13.5, -35.5), target: P(4, 2.6, -17) }, explodeCam: { pos: P(-21, 20, -42), target: P(4, 5.2, -17) },
    hit: { min: P(-0.8, 0, -21.3), max: P(8.8, 9, -13.4) }, ring: [-1.0, 9.0, -21.3, -13.4], levels: 3,
    callouts: [
      { anchor: 'hl_terrace', title: 'Nền đá', vi: 'Nền đá xanh với ba bậc lên chính diện.', en: 'Stone terrace' },
      { anchor: 'hl_body', title: 'Thân lầu tầng một', vi: 'Tường gạch dày chịu lực, trát vôi.', en: 'Load-bearing brick storey' },
      { anchor: 'hl_window', title: 'Cửa vòm', vi: 'Cửa cuốn vòm bán nguyệt, cánh gỗ.', en: 'Round-arched openings' },
      { anchor: 'hl_posts', title: 'Đèn lồng trục Bắc', vi: 'Hàng cột đèn lồng dẫn lối lên lầu.', en: 'Northern-axis lanterns' },
      { anchor: 'hl_gallery', title: 'Hiên gỗ', vi: 'Hành lang cột sơn son, lan can con tiện.', en: 'Timber galleries', past: true },
      { anchor: 'hl_lantern', title: 'Đèn lồng dưới hiên', vi: 'Đèn lồng đỏ treo dọc diềm mái.', en: 'Hanging eave lanterns', past: true },
      { anchor: 'hl_roof', title: 'Mái lưu ly ba tầng', vi: 'Ba tầng mái ngói vàng, đao cong.', en: 'Three glazed roof tiers', past: true },
      { anchor: 'hl_ridge', title: 'Nóc lầu', vi: 'Lưỡng long chầu nguyệt trên nóc cao nhất.', en: 'Crowning ridge ornament', past: true },
    ],
  },
  {
    id: 'khaoco', name: 'Địa Tầng Khảo Cổ', short: 'Khảo Cổ', desc: '18 Hoàng Diệu · lớp Lý – Trần – Lê – Nguyễn', en: 'Archaeological Strata Cutaway',
    cam: { pos: P(-44.5, 13.7, 41.5), target: P(-22, -2.2, 11.5) }, explodeCam: { pos: P(-53.9, 18.4, 51.4), target: P(-22, 0.4, 11.5) },
    hit: { min: P(-30, -4.2, 1), max: P(-15, 3, 22) }, ring: [-30.2, -14.8, 0.8, 22.2], levels: 5,
    callouts: [
      { anchor: 'kc_nguyen', title: 'Lớp Nguyễn (1802–1945)', vi: 'Gạch lát & móng tường, lớp trên cùng.', en: 'Nguyễn stratum · top' },
      { anchor: 'kc_le', title: 'Lớp Lê (1428–1789)', vi: 'Móng tường gạch vồ, nền sỏi đầm.', en: 'Lê stratum · brick footings' },
      { anchor: 'kc_tran', title: 'Lớp Trần (1225–1400)', vi: 'Đất sét đỏ, than tro, ngói mũi hài.', en: 'Trần stratum · clay & charcoal' },
      { anchor: 'kc_ly', title: 'Lớp Lý (1009–1225)', vi: 'Nền móng cung điện với chân tảng hoa sen.', en: 'Lý stratum · palace footings' },
      { anchor: 'kc_daila', title: 'Lớp Đại La & phù sa', vi: 'Đất phù sa sông Hồng, dấu tích trước Lý.', en: 'Đại La & alluvial base' },
      { anchor: 'kc_well', title: 'Giếng cổ', vi: 'Giếng gạch xếp vòng, thời Trần.', en: 'Brick-lined ancient well' },
      { anchor: 'kc_drain', title: 'Cống thoát nước cổ', vi: 'Rãnh gạch có nắp ngói, dẫn nước ra kênh.', en: 'Covered brick drainage' },
      { anchor: 'kc_hall', title: 'Điện thời Lý', vi: 'Kiến trúc gỗ phục dựng trên chân tảng gốc.', en: 'Lý hall over original bases', past: true },
    ],
  },
];

export const ZONE_BY_ID = Object.fromEntries(ZONES.map((z) => [z.id, z])) as Record<ZoneId, ZoneMeta>;
