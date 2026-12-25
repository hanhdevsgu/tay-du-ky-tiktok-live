/* Tây Du Ký Online — Exact @rancon0601 Clean Streamer Layout (Vua Bá Khí + TAP=UP/FL=DOWN + Right Gift Card, No Spring-Bar!) */
(() => {
  'use strict';

  const css = `
    #tdk-hud {
      position: fixed;
      inset: 0;
      pointer-events: none;
      z-index: 5;
      font-family: "Segoe UI", system-ui, -apple-system, sans-serif;
      user-select: none;
      -webkit-font-smoothing: antialiased;
    }
    body:has(.modal:not([hidden])) #tdk-hud {
      display: none !important;
    }

    /* Top-Left: VUA BÁ KHÍ (Top #1 Donator Crown Badge — exact @rancon0601!) */
    #tdk-king {
      position: absolute;
      top: 12px;
      left: 14px;
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 2px;
    }
    .tdk-king-lbl {
      font-size: clamp(11px, 1.2vw, 15px);
      font-weight: 900;
      color: #fde047;
      letter-spacing: 0.04em;
      text-shadow: -1.5px -1.5px 0 #000, 1.5px -1.5px 0 #000, -1.5px 1.5px 0 #000, 1.5px 1.5px 0 #000, 0 0 10px rgba(250, 204, 21, 0.7);
    }
    .tdk-king-av {
      width: clamp(44px, 4.6vw, 58px);
      height: clamp(44px, 4.6vw, 58px);
      border-radius: 50%;
      object-fit: cover;
      border: 2.5px solid #facc15;
      background: rgba(15, 23, 42, 0.85);
      color: #fef08a;
      font-size: 18px;
      font-weight: 900;
      display: flex;
      align-items: center;
      justify-content: center;
      box-shadow: 0 0 16px rgba(250, 204, 21, 0.8), 0 4px 10px rgba(0, 0, 0, 0.8);
    }
    .tdk-king-name {
      font-size: clamp(11px, 1.15vw, 14px);
      font-weight: 900;
      color: #ffffff;
      max-width: 110px;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
      text-shadow: 0 1px 4px #000;
    }
    .tdk-king-xu {
      font-size: clamp(11px, 1.15vw, 14px);
      font-weight: 900;
      color: #fde047;
      text-shadow: 0 1px 4px #000;
    }

    /* Right Side: SỐ 1 / SỐ 2 + Translucent Vertical Gift List (fits cleanly in 540x304 16:9 stage!) */
    #tdk-right-panel {
      position: absolute;
      top: 4px;
      right: 6px;
      display: flex;
      flex-direction: column;
      align-items: flex-end;
      gap: 3px;
    }
    .tdk-quick-rules {
      text-align: right;
      font-size: clamp(10px, 2.2vw, 18px);
      font-weight: 900;
      line-height: 1.12;
      color: #fde047;
      letter-spacing: 0.02em;
      text-shadow: -1.4px -1.4px 0 #000, 1.4px -1.4px 0 #000, -1.4px 1.4px 0 #000, 1.4px 1.4px 0 #000, 0 2px 6px #000;
    }
    .tdk-gift-card {
      background: rgba(12, 16, 26, 0.65);
      border: 1px solid rgba(255, 255, 255, 0.2);
      border-radius: 9px;
      padding: 4px 7px;
      display: flex;
      flex-direction: column;
      gap: 3px;
      min-width: clamp(128px, 26vw, 210px);
      box-shadow: 0 4px 14px rgba(0, 0, 0, 0.6);
    }
    .tdk-g-row {
      display: flex;
      align-items: center;
      gap: 5px;
    }
    .tdk-g-row img {
      width: clamp(20px, 3.8vw, 32px);
      height: clamp(20px, 3.8vw, 32px);
      object-fit: contain;
      flex: none;
      filter: drop-shadow(0 1px 4px rgba(0, 0, 0, 0.85));
    }
    .tdk-g-txt {
      display: flex;
      flex-direction: column;
      line-height: 1.08;
      min-width: 0;
    }
    .tdk-g-top {
      font-size: clamp(9.5px, 1.85vw, 14px);
      font-weight: 900;
      color: #ffffff;
      text-shadow: 0 1px 3px #000;
    }
    .tdk-g-top.up { color: #86efac; }
    .tdk-g-top.dn { color: #fca5a5; }
    .tdk-g-sub {
      font-size: clamp(8.5px, 1.55vw, 12px);
      font-weight: 800;
      color: #fef08a;
      text-shadow: 0 1px 3px #000;
    }

    /* Top-Center Compact Gift Toast Pill (exact @rancon0601: "ri sent Hand Heart 💎") */
    @keyframes tdkShine {
      0% { transform: translateX(-120%) skewX(-20deg); }
      100% { transform: translateX(260%) skewX(-20deg); }
    }
    #tdk-alert {
      position: absolute;
      top: 10px;
      left: 50%;
      transform: translate(-50%, -12px) scale(0.94);
      opacity: 0;
      overflow: hidden;
      display: flex;
      align-items: center;
      gap: 9px;
      padding: 6px 15px;
      border-radius: 999px;
      background: linear-gradient(90deg, rgba(102, 16, 20, 0.92), rgba(161, 72, 12, 0.92));
      border: 1.8px solid #fde047;
      box-shadow: 0 6px 22px rgba(0, 0, 0, 0.78), 0 0 18px rgba(250, 204, 21, 0.55);
      transition: opacity 0.22s ease, transform 0.24s cubic-bezier(.2,1.3,.4,1);
    }
    #tdk-alert::after {
      content: "";
      position: absolute;
      inset: 0;
      width: 40%;
      background: linear-gradient(90deg, transparent, rgba(255, 255, 255, 0.35), transparent);
      animation: tdkShine 1.4s ease-in-out infinite;
    }
    #tdk-alert.show { opacity: 1; transform: translate(-50%, 0) scale(1); }
    .tdk-alert-av {
      width: 32px; height: 32px; border-radius: 50%; object-fit: cover;
      border: 1.8px solid #fde047; flex: none; background: #451a03; color: #fff;
      display: flex; align-items: center; justify-content: center; font-size: 13px; font-weight: 900;
    }
    .tdk-alert-txt {
      font-size: clamp(13px, 1.35vw, 16px); font-weight: 900; color: #ffffff; white-space: nowrap;
      text-shadow: 0 1px 4px #000;
    }
    .tdk-alert-gift { width: 32px; height: 32px; object-fit: contain; flex: none; }

    /* End-of-Match Summary Leaderboard Overlay */
    #tdk-summary {
      position: absolute;
      inset: 0;
      display: flex;
      align-items: center;
      justify-content: center;
      background: rgba(10, 3, 6, 0.72);
      opacity: 0;
      pointer-events: none;
      transition: opacity 0.28s ease;
    }
    #tdk-summary.show { opacity: 1; }
    .tdk-sum-card {
      width: min(88vw, 620px);
      background: linear-gradient(180deg, rgba(72, 14, 16, 0.96), rgba(26, 5, 9, 0.98));
      border: 2.5px solid #facc15;
      border-radius: 16px;
      padding: 14px 18px;
      box-shadow: 0 18px 50px rgba(0, 0, 0, 0.85);
      color: #fffbeb;
    }
    .tdk-sum-title {
      text-align: center; font-size: 19px; font-weight: 900; color: #fde047;
      margin-bottom: 10px; text-shadow: 0 2px 6px #000;
    }
    .tdk-sum-cols { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
    .tdk-sum-col { background: rgba(16, 4, 6, 0.65); border: 1px solid rgba(250, 204, 21, 0.38); border-radius: 10px; padding: 8px 10px; }
    .tdk-sum-col h4 { margin: 0 0 6px; font-size: 12px; font-weight: 900; color: #fcd34d; border-bottom: 1px solid rgba(250, 204, 21, 0.22); padding-bottom: 4px; }
    .tdk-sum-row { display: flex; align-items: center; gap: 8px; padding: 4px 0; font-size: 12.5px; font-weight: 800; }
    .tdk-sum-rank { width: 22px; color: #fde047; font-weight: 900; flex: none; }
    .tdk-sum-av { width: 26px; height: 26px; border-radius: 50%; object-fit: cover; border: 1.5px solid #fde047; background: #451a03; color: #fff; display: flex; align-items: center; justify-content: center; font-size: 11px; flex: none; }
    .tdk-sum-name { flex: 1; min-width: 0; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .tdk-sum-val { color: #fde047; font-weight: 900; flex: none; }
  `;

  const style = document.createElement('style');
  style.textContent = css;
  document.head.appendChild(style);

  const root = document.createElement('div');
  root.id = 'tdk-hud';
  root.innerHTML = `
    <div id="tdk-king"></div>
    <div id="tdk-alert"></div>
    <div id="tdk-right-panel">
      <div class="tdk-quick-rules">
        <span style="color:#86efac;">SỐ 1 = NGỘ KHÔNG (↑)</span><br>
        <span style="color:#fca5a5;">SỐ 2 = PHẬT TỔ (↓)</span><br>
        <span style="font-size:0.74em;color:#fde047;">TIM / SHARE = NGỘ KHÔNG • FL = PHẬT TỔ</span>
      </div>
      <div id="tdk-gift-card" class="tdk-gift-card"></div>
    </div>
    <div id="tdk-summary"></div>
  `;
  document.body.appendChild(root);

  const kingEl = document.getElementById('tdk-king');
  const alertEl = document.getElementById('tdk-alert');
  const giftCardEl = document.getElementById('tdk-gift-card');
  const sumEl = document.getElementById('tdk-summary');
  const giftCatalogMap = new Map((window.GIFT_CATALOG || []).map((g) => [String(g[0]), g]));
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  function giftIconUrl(giftId) {
    const cat = giftCatalogMap.get(String(giftId));
    return cat ? cat[3] : '';
  }

  function renderKing(topList) {
    const top1 = Array.isArray(topList) && topList.length > 0 ? topList[0] : null;
    if (!top1) {
      kingEl.innerHTML = `
        <div class="tdk-king-lbl">VUA BÁ KHÍ</div>
        <div class="tdk-king-av">?</div>
        <div class="tdk-king-name">Chưa có</div>
        <div class="tdk-king-xu">0 🪙</div>`;
      return;
    }
    const av = top1.avatar
      ? `<img class="tdk-king-av" src="${esc(top1.avatar)}" alt="" referrerpolicy="no-referrer">`
      : `<div class="tdk-king-av">${esc(String(top1.name || '?').charAt(0).toUpperCase())}</div>`;
    kingEl.innerHTML = `
      <div class="tdk-king-lbl">VUA BÁ KHÍ</div>
      ${av}
      <div class="tdk-king-name">${esc(top1.name)}</div>
      <div class="tdk-king-xu">${Number(top1.diamonds || 0).toLocaleString('vi-VN')} 🪙</div>`;
  }
  renderKing([]);

  function renderGiftCard() {
    const rows = [
      { giftId: '5655',  dir: 'up', top: '↑ 6KM NGƯU MA',    sub: 'Hoa Hồng (1 xu)' },
      { giftId: '5269',  dir: 'dn', top: '↓ 6KM THIÊN BINH', sub: 'TikTok (1 xu)' },
      { giftId: '5487',  dir: 'up', top: '↑ 30KM CHU TƯỚC',  sub: 'Tim Ngón (5 xu)' },
      { giftId: '7412',  dir: 'dn', top: '↓ 30KM THANH LONG',sub: 'Kem (5 xu)' },
      { giftId: '8913',  dir: 'up', top: '↑ 60KM NA TRA',    sub: 'Rosa (10 xu)' },
      { giftId: '5660',  dir: 'up', top: '↑ 120KM NGỘ KHÔNG',sub: 'Tim Tay (100 xu)' },
      { giftId: '6427',  dir: 'dn', top: '↓ 120KM PHẬT TỔ',  sub: 'Mũ Râu (99 xu)' },
    ];
    giftCardEl.innerHTML = rows.map((r) => {
      const ico = giftIconUrl(r.giftId);
      return `
        <div class="tdk-g-row">
          ${ico ? `<img src="${esc(ico)}" alt="" referrerpolicy="no-referrer">` : ''}
          <div class="tdk-g-txt">
            <span class="tdk-g-top ${r.dir}">${esc(r.top)}</span>
            <span class="tdk-g-sub">${esc(r.sub)}</span>
          </div>
        </div>`;
    }).join('');
  }
  renderGiftCard();

  let alertTimer = null;
  function showAlert(data) {
    if (!data || data.kind === 'member') return;
    const uName = (data.user && data.user.name) || 'Khán giả';
    const uAv = (data.user && data.user.avatar) || '';
    let txt = `${uName} vừa tương tác!`;
    if (data.kind === 'follow') txt = `${uName} vừa Follow → ↓ Đẩy Lùi!`;
    else if (data.kind === 'share') txt = `${uName} vừa Chia sẻ → ↑ Đẩy Tới!`;
    else if (data.kind === 'gift') {
      const cnt = Number(data.count || 1);
      txt = `${uName} tặng ${cnt > 1 ? cnt + 'x ' : ''}${data.giftName || 'Quà'}!`;
    }
    const av = uAv ? `<img class="tdk-alert-av" src="${esc(uAv)}" alt="" referrerpolicy="no-referrer">`
                   : `<div class="tdk-alert-av">${esc(uName.charAt(0).toUpperCase() || '?')}</div>`;
    const gImg = data.giftImage ? `<img class="tdk-alert-gift" src="${esc(data.giftImage)}" alt="" referrerpolicy="no-referrer">` : '';
    alertEl.innerHTML = `${av}<span class="tdk-alert-txt">${esc(txt)}</span>${gImg}`;
    requestAnimationFrame(() => alertEl.classList.add('show'));
    clearTimeout(alertTimer);
    alertTimer = setTimeout(() => alertEl.classList.remove('show'), 2800);
  }

  let sumTimer = null;
  function showMatchSummary(data) {
    const dons = (data && Array.isArray(data.topDonators)) ? data.topDonators : [];
    const ints = (data && Array.isArray(data.topInteractors)) ? data.topInteractors : [];
    const renderList = (arr, unit, key) => {
      if (!arr.length) return '<div class="tdk-sum-row" style="opacity:0.65;">Chưa có dữ liệu</div>';
      return arr.slice(0, 5).map((u, i) => {
        const av = u.avatar ? `<img class="tdk-sum-av" src="${esc(u.avatar)}" alt="" referrerpolicy="no-referrer">`
                            : `<div class="tdk-sum-av">${esc(String(u.name || '?').charAt(0).toUpperCase())}</div>`;
        return `<div class="tdk-sum-row"><span class="tdk-sum-rank">#${i + 1}</span>${av}<span class="tdk-sum-name">${esc(u.name)}</span><span class="tdk-sum-val">${Number(u[key] || 0).toLocaleString('vi-VN')} ${unit}</span></div>`;
      }).join('');
    };
    sumEl.innerHTML = `
      <div class="tdk-sum-card">
        <div class="tdk-sum-title">★ BẢNG TỔNG KẾT XẾP HẠNG TRẬN PK ★</div>
        <div class="tdk-sum-cols">
          <div class="tdk-sum-col"><h4>TOP 5 ĐẠI GIA (DONATE)</h4>${renderList(dons, 'xu', 'diamonds')}</div>
          <div class="tdk-sum-col"><h4>TOP 5 TƯƠNG TÁC LIVE</h4>${renderList(ints, 'đ', 'score')}</div>
        </div>
      </div>`;
    sumEl.classList.add('show');
    clearTimeout(sumTimer);
    sumTimer = setTimeout(() => sumEl.classList.remove('show'), 7500);
  }

  function connectHud() {
    const proto = location.protocol === 'https:' ? 'wss:' : 'ws:';
    const ws = new WebSocket(`${proto}//${location.host}/ws?role=hud&audio=0`);
    ws.onmessage = (e) => {
      let msg;
      try { msg = JSON.parse(e.data); } catch { return; }
      if (msg.type === 'sys' && msg.event === 'hello' && msg.data) {
        if (msg.data.topDonators) renderKing(msg.data.topDonators);
      } else if (msg.type === 'hud') {
        if (msg.event === 'top') renderKing(msg.data);
        else if (msg.event === 'alert') showAlert(msg.data);
        else if (msg.event === 'matchOver') showMatchSummary(msg.data);
        else if (msg.event === 'matchStart') { clearTimeout(sumTimer); sumEl.classList.remove('show'); }
      }
    };
    ws.onclose = () => setTimeout(connectHud, 2000);
    ws.onerror = () => { try { ws.close(); } catch {} };
  }
  connectHud();
})();
