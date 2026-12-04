import type { ZoneId } from './parts';
import { compactQuery } from './device';
import { ZONES, ZONE_BY_ID, type CalloutDef } from './zones/meta';
import { WEATHER_LABEL, type WeatherId } from './weather';

export interface HudCallbacks {
  overview(): void;
  detail(z?: ZoneId): void;
  explode(): void;
  toggleEra(): void;
  setEra(e: 'present' | 'past'): void;
  scrub(p: number): void;
  scrubEnd(): void;
  weather(w: WeatherId): void;
  sound(): void;
  ceremony(): void;
}

const h = (tag: string, cls = '', html = '') => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (html) e.innerHTML = html;
  return e;
};

export interface CalloutLayout { count: number; overlaps: number; outOfBounds: number; hudOverlaps: number }

export class Hud {
  root = h('div'); hdr = h('div'); tele = h('div', 'tele'); bar = h('i');
  climate = h('div'); zones = h('div'); dock = h('div'); tag = h('div'); toast = h('div');
  leaders = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  cardsWrap = h('div');
  cards: HTMLDivElement[] = [];
  private teleV: Record<string, HTMLElement> = {};
  private wPills = new Map<WeatherId, HTMLElement>();
  private zPills = new Map<ZoneId, HTMLElement>();
  private soundPill!: HTMLElement;
  private backBtn!: HTMLElement;
  private bView: Record<string, HTMLElement> = {};
  private eraBtns: HTMLButtonElement[] = [];
  private slider!: HTMLInputElement;
  private pct!: HTMLElement;
  private stageBars: HTMLElement[] = [];
  private toastT = 0;
  private shownZone: ZoneId | null = null;
  private ceremonyPill!: HTMLElement;
  private markers: HTMLButtonElement[] = [];
  private picked: string | null = null;
  layout: CalloutLayout = { count: 0, overlaps: 0, outOfBounds: 0, hudOverlaps: 0 };

  constructor(private cb: HudCallbacks) {
    this.root.id = 'hud';
    document.body.appendChild(this.root);

    /* header + telemetry */
    this.hdr.id = 'hdr';
    this.hdr.append(
      h('div', 't1', 'THANG LONG IMPERIAL CITADEL · 1:100 MULTI-ZONE DIORAMA'),
      h('div', 't2', 'Hoàng Thành Thăng Long<span class="long"> · Quần Thể Hiện Tại &amp; Phục Dựng Quá Khứ</span>'),
      this.tele,
    );
    for (const [k, label] of [['mode', 'Chế độ'], ['era', 'Thời kỳ'], ['res', 'Phục dựng'], ['cli', 'Khí hậu'], ['perf', 'Kỹ thuật']]) {
      this.tele.append(h('div', 'k', label));
      const v = h('div', 'v'); this.teleV[k] = v; this.tele.append(v);
    }
    const barWrap = h('div', 'bar'); barWrap.append(this.bar); this.hdr.append(barWrap);
    this.root.append(this.hdr);

    /* climate pills */
    this.climate.id = 'climate';
    const k3 = h('span', 'pill key-hint', '<kbd>3</kbd>'); k3.style.cursor = 'default'; k3.style.padding = '0 8px';
    this.climate.append(k3);
    const dots: Record<WeatherId, string> = { autumn: '#e8a24c', night: '#7d8fd6', drizzle: '#aeb8c0' };
    const shortW: Record<WeatherId, string> = { autumn: 'Thu', night: 'Đêm', drizzle: 'Mưa' };
    for (const w of ['autumn', 'night', 'drizzle'] as WeatherId[]) {
      const p = h('button', 'pill pe', `<span class="dot" style="background:${dots[w]}"></span><span class="long">${WEATHER_LABEL[w]}</span><span class="short">${shortW[w]}</span>`);
      p.onclick = () => cb.weather(w);
      this.wPills.set(w, p); this.climate.append(p);
    }
    this.soundPill = h('button', 'pill pe', '<kbd>M</kbd><span class="long">Âm Thanh Thăng Long</span><span class="short">Âm thanh</span>');
    this.soundPill.onclick = () => cb.sound();
    this.climate.append(this.soundPill);
    this.ceremonyPill = h('button', 'pill pe compact-only', 'Đại lễ');
    this.ceremonyPill.onclick = () => cb.ceremony();
    this.climate.append(this.ceremonyPill);
    this.root.append(this.climate);

    /* zone pills */
    this.zones.id = 'zones';
    this.backBtn = h('button', 'pill pe back', '← Quay lại Toàn cảnh');
    this.backBtn.onclick = () => cb.overview();
    this.zones.append(this.backBtn);
    for (const z of ZONES) {
      const p = h('button', 'pill pe', z.short);
      p.title = z.name;
      p.onclick = () => cb.detail(z.id);
      this.zPills.set(z.id, p); this.zones.append(p);
    }
    this.root.append(this.zones);

    /* dock */
    this.dock.id = 'dock'; this.dock.classList.add('pe');
    const mk = (key: string, label: string, short: string, fn: () => void, id: string) => {
      const b = h('button', 'btn', `<kbd>${key}</kbd><span class="long">${label}</span><span class="short">${short}</span>`); b.classList.add(`b-${id}`); b.onclick = fn; this.bView[id] = b; return b;
    };
    this.dock.append(
      mk('1', 'Toàn Cảnh Quần Thể', 'Toàn cảnh', () => cb.overview(), 'overview'),
      mk('2', 'Chi Tiết Khu Vực', 'Chi tiết', () => cb.detail(), 'detail'),
      mk('4', 'Bóc Tách Kỹ Thuật', 'Bóc tách', () => cb.explode(), 'explode'),
      h('div', 'sep'),
    );
    const era = h('div'); era.id = 'era';
    const seg = h('div', 'seg');
    for (const [e, label] of [['present', 'Hiện tại'], ['past', 'Quá khứ<span class="long"> · Phục dựng</span>']] as const) {
      const b = document.createElement('button'); b.innerHTML = label; b.onclick = () => cb.setEra(e);
      this.eraBtns.push(b); seg.append(b);
    }
    const row = h('div', 'row');
    this.slider = document.createElement('input');
    this.slider.type = 'range'; this.slider.min = '0'; this.slider.max = '1000'; this.slider.value = '0';
    this.slider.oninput = () => cb.scrub(+this.slider.value / 1000);
    this.slider.onchange = () => cb.scrubEnd();
    this.pct = h('span', 'pct', '0%');
    row.append(this.slider, this.pct);
    era.append(seg, row);
    const stages = h('div'); stages.id = 'stages';
    for (const s of ['① Gạch, đất đá & nền móng', '② Khung gỗ & đấu củng', '③ Mái ngói & chi tiết']) {
      const sp = h('span', '', s); const i = h('i'); sp.append(i); this.stageBars.push(i); stages.append(sp);
    }
    const eraWrap = h('div'); eraWrap.style.display = 'flex'; eraWrap.style.flexDirection = 'column'; eraWrap.style.gap = '4px';
    eraWrap.append(era);
    this.dock.append(eraWrap, stages, h('div', 'sep'), mk('Space', 'Chuyển Đổi Quá Khứ – Hiện Tại', 'Đổi thời kỳ', () => cb.toggleEra(), 'space'));
    // stages under the slider for compactness
    era.append(stages);
    this.root.append(this.dock);

    /* hover tag, callouts, toast */
    this.tag.id = 'tag';
    this.root.append(this.tag);
    this.leaders.id = 'leaders';
    this.root.append(this.leaders);
    this.cardsWrap.id = 'cards';
    for (let i = 0; i < 8; i++) {
      const c = h('div', 'card') as HTMLDivElement;
      this.cards.push(c); this.cardsWrap.append(c);
    }
    this.root.append(this.cardsWrap);
    /* compact screens: numbered markers instead of eight side cards */
    for (let i = 0; i < 8; i++) {
      const b = h('button', 'marker pe', String(i + 1)) as HTMLButtonElement;
      b.onclick = () => { this.picked = this.picked === b.dataset.a ? null : b.dataset.a!; };
      this.markers.push(b); this.root.append(b);
    }
    // the zone row sits on top of the dock, whose height depends on the layout
    new ResizeObserver(() => this.root.style.setProperty('--dock-h', `${this.dock.offsetHeight}px`)).observe(this.dock);
    this.toast.id = 'toast';
    this.root.append(this.toast);
  }

  showToast(msg: string) {
    this.toast.textContent = msg;
    this.toast.classList.add('show');
    clearTimeout(this.toastT);
    this.toastT = window.setTimeout(() => this.toast.classList.remove('show'), 1800);
  }

  setTelemetry(o: { view: string; zone: ZoneId | null; era: 'present' | 'past'; eraP: number; weather: WeatherId; fps: number; tris: number; calls: number; sound: boolean; explode: number; ceremony: boolean }) {
    const zn = o.zone ? ZONE_BY_ID[o.zone].name : '';
    const mode = o.view === 'overview' ? '<b>Toàn cảnh</b>' : o.view === 'detail' ? `<b>Chi tiết:</b> ${zn}` : `<b>Bóc tách</b> · ${o.zone ? zn : 'Toàn cảnh'}`;
    this.teleV.mode.innerHTML = mode;
    this.teleV.era.innerHTML = o.era === 'present' ? '<b>Hiện tại</b> · Hiện trạng &amp; khảo cổ' : '<b>Quá khứ · Phục dựng</b>' + (o.ceremony ? ' · Đại lễ' : '');
    const p = Math.round(o.eraP * 100);
    const stage = o.eraP <= 0.001 ? 'chưa hồi sinh' : o.eraP < 0.42 ? 'gạch, đất đá & nền móng' : o.eraP < 0.72 ? 'khung gỗ & đấu củng' : o.eraP < 0.999 ? 'mái ngói & chi tiết' : 'hoàn chỉnh';
    this.teleV.res.innerHTML = `<b>${p}%</b> · ${stage}`;
    this.teleV.cli.innerHTML = `<b>${WEATHER_LABEL[o.weather]}</b>`;
    this.teleV.perf.textContent = `${o.fps.toFixed(0)} fps · ${(o.tris / 1e6).toFixed(2)}M tam giác · ${o.calls} lệnh vẽ`;
    this.bar.style.width = `${p}%`;
    for (const [w, el] of this.wPills) el.classList.toggle('on', w === o.weather);
    for (const [z, el] of this.zPills) el.classList.toggle('on', z === o.zone);
    if (o.zone !== this.shownZone) {
      this.shownZone = o.zone;
      const p = o.zone && this.zPills.get(o.zone);
      if (p) this.zones.scrollTo({ left: p.offsetLeft - (this.zones.clientWidth - p.offsetWidth) / 2, behavior: 'smooth' });
    }
    this.backBtn.style.display = o.view === 'overview' ? 'none' : '';
    this.soundPill.classList.toggle('on', o.sound);
    this.ceremonyPill.classList.toggle('on', o.ceremony);
    this.bView.overview.classList.toggle('on', o.view === 'overview');
    this.bView.detail.classList.toggle('on', o.view === 'detail');
    this.bView.explode.classList.toggle('on', o.view === 'explode');
    this.eraBtns[0].classList.toggle('on', o.era === 'present');
    this.eraBtns[1].classList.toggle('on', o.era === 'past');
    if (document.activeElement !== this.slider) this.slider.value = String(Math.round(o.eraP * 1000));
    this.slider.style.setProperty('--p', `${o.eraP * 100}%`);
    this.pct.textContent = `${p}%`;
    const st: [number, number][] = [[0, 0.42], [0.3, 0.72], [0.58, 1]];
    st.forEach(([a, b], i) => { this.stageBars[i].style.width = `${Math.max(0, Math.min(1, (o.eraP - a) / (b - a))) * 100}%`; });
  }

  showTag(zone: ZoneId | null, x: number, y: number, active: boolean) {
    if (!zone) { this.tag.classList.remove('show'); return; }
    const z = ZONE_BY_ID[zone];
    const key = zone + (active ? '1' : '0');
    if (this.tag.dataset.k !== key) {
      this.tag.dataset.k = key;
      this.tag.innerHTML = `<div class="n">${z.name}</div><div class="d">${z.desc}</div><div class="e">${z.en}</div><div class="h">${active ? 'Đang xem chi tiết khu vực này' : 'Ấn để xem chi tiết →'}</div>`;
    }
    const w = this.tag.offsetWidth || 240, hh = this.tag.offsetHeight || 90;
    const W = window.innerWidth, H = window.innerHeight;
    let tx = x + 18, ty = y + 16;
    if (tx + w > W - 12) tx = x - w - 18;
    if (ty + hh > H - 170) ty = y - hh - 16;
    tx = Math.max(12, tx); ty = Math.max(12, ty);
    this.tag.style.left = `${tx}px`; this.tag.style.top = `${ty}px`;
    this.tag.classList.add('show');
  }

  private rectOf(el: HTMLElement) { return el.getBoundingClientRect(); }

  private fillCard(c: HTMLDivElement, d: CalloutDef, no: number, pastHidden: boolean) {
    const key = d.anchor + (pastHidden ? 'd' : '');
    if (c.dataset.k !== key) {
      c.dataset.k = key;
      c.innerHTML = `<div class="hd"><span class="no">${String(no).padStart(2, '0')}</span><span class="ti">${d.title}</span>${d.past ? '<span class="tag">PHỤC DỰNG</span>' : ''}</div><div class="vi">${d.vi}</div><div class="en">${d.en}</div>`;
    }
    c.classList.toggle('dim', pastHidden);
  }

  /** tap a numbered marker to read its card, shown above the zone row */
  private layoutMarkers(defs: CalloutDef[], anchors: ({ x: number; y: number; onScreen: boolean } | null)[], alpha: number, eraP: number) {
    for (const c of this.cards) c.style.display = 'none';
    const top = this.climate.getBoundingClientRect().bottom + 15;
    const bottom = this.zones.getBoundingClientRect().top - 15;
    let n = 0;
    defs.forEach((d, i) => {
      const a = anchors[i];
      // markers never cover the header or the controls
      if (!a || !a.onScreen || a.y < top || a.y > bottom) return;
      const b = this.markers[i];
      b.dataset.a = d.anchor;
      b.style.display = 'block';
      b.style.left = `${a.x}px`; b.style.top = `${a.y}px`; b.style.opacity = String(alpha);
      b.classList.toggle('on', this.picked === d.anchor);
      n++;
    });
    const i = defs.findIndex((d) => d.anchor === this.picked);
    if (i >= 0) {
      const c = this.cards[0];
      this.fillCard(c, defs[i], i + 1, !!defs[i].past && eraP < 0.5);
      c.style.cssText = `display:block;opacity:${alpha}`;
    }
    this.layout = { count: n, overlaps: 0, outOfBounds: 0, hudOverlaps: 0 };
  }

  /** lay out 4 left + 4 right CAD cards with leader lines to projected anchors */
  layoutCallouts(defs: CalloutDef[] | null, anchors: ({ x: number; y: number; visible: boolean; onScreen: boolean } | null)[], alpha: number, eraP: number) {
    const W = window.innerWidth, H = window.innerHeight;
    while (this.leaders.firstChild) this.leaders.removeChild(this.leaders.firstChild);
    for (const m of this.markers) m.style.display = 'none';
    if (!defs || alpha <= 0.02) {
      this.picked = null;
      for (const c of this.cards) { c.style.opacity = '0'; c.style.display = 'none'; }
      this.layout = { count: 0, overlaps: 0, outOfBounds: 0, hudOverlaps: 0 };
      return;
    }
    if (compactQuery.matches) { this.layoutMarkers(defs, anchors, alpha, eraP); return; }
    const hb = this.rectOf(this.hdr), zb = this.rectOf(this.zones), db = this.rectOf(this.dock), cb = this.rectOf(this.climate);
    const top = Math.max(hb.bottom, cb.bottom) + 14;
    const bottom = Math.min(zb.top, db.top) - 14;
    const gap = 10;
    const cardW = Math.min(252, Math.max(180, (W - 760) / 2));
    const cardH = Math.min(100, (bottom - top - gap * 3) / 4);
    // assign: 4 leftmost anchors to the left column, rest right; within side sort by screen y
    const idx = defs.map((_, i) => i);
    const ax = (i: number) => anchors[i]?.x ?? W / 2;
    const ay = (i: number) => anchors[i]?.y ?? H / 2;
    idx.sort((a, b) => ax(a) - ax(b));
    const left = idx.slice(0, 4).sort((a, b) => ay(a) - ay(b));
    const right = idx.slice(4).sort((a, b) => ay(a) - ay(b));
    const rects: DOMRect[] = [];
    let n = 0;
    const place = (list: number[], side: 'L' | 'R') => {
      list.forEach((di, slot) => {
        const d = defs[di];
        const c = this.cards[n++];
        const x = side === 'L' ? 18 : W - 18 - cardW;
        const y = top + slot * (cardH + gap);
        const pastHidden = d.past && eraP < 0.5;
        this.fillCard(c, d, di + 1, !!pastHidden);
        c.style.display = 'block';
        c.style.left = `${x}px`; c.style.top = `${y}px`; c.style.width = `${cardW}px`; c.style.height = `${cardH}px`;
        c.style.opacity = String(alpha);
        rects.push(new DOMRect(x, y, cardW, cardH));
        const a = anchors[di];
        if (a && a.onScreen) {
          const sx = side === 'L' ? x + cardW : x;
          const sy = y + cardH / 2;
          const elbow = side === 'L' ? sx + 22 : sx - 22;
          const p = document.createElementNS('http://www.w3.org/2000/svg', 'path');
          p.setAttribute('d', `M${sx},${sy} L${elbow},${sy} L${a.x},${a.y}`);
          p.style.opacity = String(alpha * (pastHidden ? 0.45 : 1));
          if (pastHidden) p.setAttribute('stroke-dasharray', '4 3');
          this.leaders.append(p);
          const ci = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
          ci.setAttribute('cx', String(a.x)); ci.setAttribute('cy', String(a.y)); ci.setAttribute('r', '3.2');
          ci.style.opacity = String(alpha);
          this.leaders.append(ci);
        }
      });
    };
    place(left, 'L'); place(right, 'R');
    for (let i = n; i < 8; i++) { this.cards[i].style.display = 'none'; }
    // metrics
    const ov = (a: DOMRect, b: DOMRect) => a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;
    let overlaps = 0, oob = 0, hud = 0;
    const huds = [hb, zb, db, cb];
    for (let i = 0; i < rects.length; i++) {
      const r = rects[i];
      if (r.left < 0 || r.top < 0 || r.right > W || r.bottom > H) oob++;
      for (let j = i + 1; j < rects.length; j++) if (ov(r, rects[j])) overlaps++;
      for (const hr of huds) if (hr.width > 0 && ov(r, hr)) hud++;
    }
    this.layout = { count: rects.length, overlaps, outOfBounds: oob, hudOverlaps: hud };
  }
}
