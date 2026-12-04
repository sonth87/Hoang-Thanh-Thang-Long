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

export const OVERVIEW_CAM: CamPose = { pos: [-104, 90, 143], target: [-12, -8, 22] };
export const OVERVIEW_EXPLODE_CAM: CamPose = { pos: [-112, 100, 152], target: [-12, -4, 22] };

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
    cam: { pos: P(-19, 11.5, 99), target: P(0, 3.2, 77) }, explodeCam: { pos: P(-28.5, 18.5, 111), target: P(0, 4.8, 78.5) },
    hit: { min: P(-4.6, 0, 72.6), max: P(4.6, 9, 81.6) }, ring: [-4.6, 4.6, 72.6, 81.6], levels: 5,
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
    cam: { pos: P(-10.4, 7.6, 46.2), target: P(0, 1.9, 32.6) }, explodeCam: { pos: P(-14.6, 11.2, 51.6), target: P(0, 3.0, 32.6) },
    hit: { min: P(-4.8, 0, 29.8), max: P(4.8, 5.5, 34.8) }, ring: [-5.2, 5.2, 29.8, 34.8], levels: 3,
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
    cam: { pos: P(-27, 23, 36), target: P(1.5, -1, 17.4) }, explodeCam: { pos: P(-28, 25, 37.5), target: P(1.5, 0.8, 17.4) },
    hit: { min: P(-15.2, 0, 5.4), max: P(18.2, 2.5, 29.8) }, ring: [-15.3, 18.3, 5.3, 30.0], levels: 3,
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
    cam: { pos: P(-12.8, 9.6, 15.6), target: P(0, 1.4, 0.4) }, explodeCam: { pos: P(-19.4, 15.6, 23), target: P(0, 3.4, 0.4) },
    hit: { min: P(-6, 0, -4.5), max: P(6, 6, 5.7) }, ring: [-6.1, 6.1, -4.5, 5.8], levels: 3,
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
    cam: { pos: P(-7.6, 5.4, -20.4), target: P(0, 1.6, -29.8) }, explodeCam: { pos: P(-14.2, 10.6, -12.6), target: P(0, 3.6, -29.8) },
    hit: { min: P(-2.6, 0, -32.2), max: P(2.6, 5, -27.6) }, ring: [-2.7, 2.7, -32.3, -27.5], levels: 3,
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
    cam: { pos: P(-78, 19, 37), target: P(-42.5, -2, 2.5) }, explodeCam: { pos: P(-88, 25, 46), target: P(-42.5, 0.4, 2.5) },
    hit: { min: P(-56.2, -4.2, -14.2), max: P(-27.8, 3, 14.2) }, ring: [-56.2, -27.8, -14.2, 14.2], levels: 5,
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
