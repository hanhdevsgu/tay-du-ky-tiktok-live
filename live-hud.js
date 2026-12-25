/* Tây Du Ký Online — Symmetrical 2-Sided PK Gift Overlay (Left: -> UP Ngộ Không | Right: Phật Tổ DOWN <-) */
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

    /* Symmetrical Left (UP / Ngộ Không) & Right (DOWN / Phật Tổ) Gift Columns */
    .tdk-side {
      position: absolute;
      top: 29%;
      display: flex;
      flex-direction: column;
      gap: clamp(2px, 0.55vh, 4px);
      z-index: 6;
    }
    #tdk-side-left {
      left: 4px;
      align-items: flex-start;
    }
    #tdk-side-right {
      right: 4px;
      align-items: flex-end;
    }

    .tdk-side-hdr {
      display: inline-flex;
      align-items: center;
      gap: 4px;
      padding: 2px 7px;
      border-radius: 6px;
      font-size: clamp(9px, 1.85vw, 13px);
      font-weight: 900;
      letter-spacing: 0.03em;
      text-transform: uppercase;
      color: #ffffff;
      text-shadow: -1px -1px 0 #000, 1px -1px 0 #000, -1px 1px 0 #000, 1px 1px 0 #000;
      box-shadow: 0 2px 8px rgba(0, 0, 0, 0.72);
    }
    .tdk-side-hdr.up {
      background: linear-gradient(90deg, rgba(2, 132, 199, 0.92), rgba(16, 185, 129, 0.88));
      border: 1px solid rgba(125, 211, 252, 0.85);
    }
    .tdk-side-hdr.dn {
      background: linear-gradient(90deg, rgba(220, 38, 38, 0.88), rgba(185, 28, 28, 0.94));
      border: 1px solid rgba(252, 165, 165, 0.85);
    }

    .tdk-gift-row {
      display: flex;
      align-items: center;
      gap: clamp(3px, 0.7vw, 6px);
      padding: 1.5px 6px 1.5px 4px;
      border-radius: 8px;
      background: rgba(8, 12, 22, 0.72);
      box-shadow: 0 2px 8px rgba(0, 0, 0, 0.65);
    }
    #tdk-side-left .tdk-gift-row {
      border-left: 2.5px solid #38bdf8;
      border-top: 1px solid rgba(56, 189, 248, 0.28);
      border-bottom: 1px solid rgba(56, 189, 248, 0.2);
      border-right: 1px solid rgba(255, 255, 255, 0.1);
    }
    #tdk-side-right .tdk-gift-row {
      flex-direction: row-reverse;
      padding: 1.5px 4px 1.5px 6px;
      border-right: 2.5px solid #f87171;
      border-top: 1px solid rgba(248, 113, 113, 0.28);
      border-bottom: 1px solid rgba(248, 113, 113, 0.2);
      border-left: 1px solid rgba(255, 255, 255, 0.1);
      text-align: right;
    }

    .tdk-gift-ico {
      width: clamp(19px, 3.6vw, 28px);
      height: clamp(19px, 3.6vw, 28px);
      object-fit: contain;
      flex: none;
      filter: drop-shadow(0 1px 4px rgba(0, 0, 0, 0.9));
    }

    .tdk-gift-meta {
      display: flex;
      flex-direction: column;
      line-height: 1.05;
    }
    .tdk-gift-val {
      font-size: clamp(9.5px, 1.9vw, 13.5px);
      font-weight: 900;
      letter-spacing: 0.01em;
      white-space: nowrap;
      text-shadow: -1.2px -1.2px 0 #000, 1.2px -1.2px 0 #000, -1.2px 1.2px 0 #000, 1.2px 1.2px 0 #000;
    }
    #tdk-side-left .tdk-gift-val { color: #e0f2fe; }
    #tdk-side-right .tdk-gift-val { color: #fee2e2; }

    .tdk-gift-win {
      display: inline-block;
      margin-left: 3px;
      padding: 0 3px;
      border-radius: 4px;
      font-size: 0.8em;
      font-weight: 900;
      vertical-align: middle;
    }
    .tdk-gift-win.up {
      background: #facc15;
      color: #1c1917;
      text-shadow: none;
    }
    .tdk-gift-win.dn {
      background: #ef4444;
      color: #ffffff;
      text-shadow: none;
    }

    .tdk-gift-sub {
      font-size: clamp(7.5px, 1.35vw, 10px);
      font-weight: 800;
      color: #fde047;
      white-space: nowrap;
      text-shadow: 0 1px 2px #000;
    }

    /* Bottom-Center Compact Free-Play Instruction Strip */
    #tdk-free-bar {
      position: absolute;
      bottom: 4px;
      left: 50%;
      transform: translateX(-50%);
      display: inline-flex;
      align-items: center;
      gap: 6px;
      padding: 2px 10px;
      border-radius: 999px;
      background: rgba(8, 10, 18, 0.76);
      border: 1px solid rgba(250, 204, 21, 0.45);
      box-shadow: 0 2px 10px rgba(0, 0, 0, 0.72);
      white-space: nowrap;
      font-size: clamp(8.5px, 1.6vw, 12px);
      font-weight: 900;
      text-shadow: 0 1px 3px #000;
    }
    .tdk-fb-up { color: #7dd3fc; }
    .tdk-fb-dn { color: #fca5a5; }
    .tdk-fb-mid { color: #fde047; }

    /* Top-Center Compact Gift Toast Pill */
    @keyframes tdkShine {
      0% { transform: translateX(-120%) skewX(-20deg); }
      100% { transform: translateX(260%) skewX(-20deg); }
    }
    #tdk-alert {
      position: absolute;
      top: 8px;
      left: 50%;
      transform: translate(-50%, -12px) scale(0.94);
      opacity: 0;
      overflow: hidden;
      display: flex;
      align-items: center;
      gap: 8px;
      padding: 5px 14px;
      border-radius: 999px;
      background: linear-gradient(90deg, rgba(102, 16, 20, 0.92), rgba(161, 72, 12, 0.92));
      border: 1.8px solid #fde047;
      box-shadow: 0 6px 22px rgba(0, 0, 0, 0.78), 0 0 18px rgba(250, 204, 21, 0.55);
      transition: opacity 0.22s ease, transform 0.24s cubic-bezier(.2,1.3,.4,1);
      z-index: 8;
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
      width: 28px; height: 28px; border-radius: 50%; object-fit: cover;
      border: 1.5px solid #fde047; flex: none; background: #451a03; color: #fff;
      display: flex; align-items: center; justify-content: center; font-size: 12px; font-weight: 900;
    }
    .tdk-alert-txt {
      font-size: clamp(11px, 1.5vw, 15px); font-weight: 900; color: #ffffff; white-space: nowrap;
      text-shadow: 0 1px 4px #000;
    }
    .tdk-alert-gift { width: 28px; height: 28px; object-fit: contain; flex: none; }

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
      z-index: 9;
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
      text-align: center; font-size: 18px; font-weight: 900; color: #fde047;
      margin-bottom: 10px; text-shadow: 0 2px 6px #000;
    }
    .tdk-sum-cols { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
    .tdk-sum-col { background: rgba(16, 4, 6, 0.65); border: 1px solid rgba(250, 204, 21, 0.38); border-radius: 10px; padding: 8px 10px; }
    .tdk-sum-col h4 { margin: 0 0 6px; font-size: 12px; font-weight: 900; color: #fcd34d; border-bottom: 1px solid rgba(250, 204, 21, 0.22); padding-bottom: 4px; }
    .tdk-sum-row { display: flex; align-items: center; gap: 8px; padding: 4px 0; font-size: 12px; font-weight: 800; }
    .tdk-sum-rank { width: 22px; color: #fde047; font-weight: 900; flex: none; }
    .tdk-sum-av { width: 24px; height: 24px; border-radius: 50%; object-fit: cover; border: 1.5px solid #fde047; background: #451a03; color: #fff; display: flex; align-items: center; justify-content: center; font-size: 10px; flex: none; }
    .tdk-sum-name { flex: 1; min-width: 0; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .tdk-sum-val { color: #fde047; font-weight: 900; flex: none; }
  `;

  const style = document.createElement('style');
  style.textContent = css;
  document.head.appendChild(style);

  const root = document.createElement('div');
  root.id = 'tdk-hud';
  root.innerHTML = `
    <div id="tdk-alert"></div>
    <div id="tdk-side-left" class="tdk-side">
      <div class="tdk-side-hdr up">➔ UP · NGỘ KHÔNG</div>
      <div id="tdk-gifts-up"></div>
    </div>
    <div id="tdk-side-right" class="tdk-side">
      <div class="tdk-side-hdr dn">PHẬT TỔ · DOWN ⬅</div>
      <div id="tdk-gifts-dn"></div>
    </div>
    <div id="tdk-free-bar">
      <span class="tdk-fb-up">1 = NGỘ KHÔNG (↑)</span>
      <span class="tdk-fb-mid">•</span>
      <span class="tdk-fb-dn">2 = PHẬT TỔ (↓)</span>
      <span class="tdk-fb-mid">• TIM / SHARE ↑ • FL ↓</span>
    </div>
    <div id="tdk-summary"></div>
  `;
  document.body.appendChild(root);

  const alertEl = document.getElementById('tdk-alert');
  const upEl = document.getElementById('tdk-gifts-up');
  const dnEl = document.getElementById('tdk-gifts-dn');
  const sumEl = document.getElementById('tdk-summary');
  const giftCatalogMap = new Map((window.GIFT_CATALOG || []).map((g) => [String(g[0]), g]));
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  function giftIconUrl(giftId) {
    const cat = giftCatalogMap.get(String(giftId));
    return cat ? cat[3] : '';
  }

  // Matches DEFAULT_PK_CONFIG (v2) 100% — every single gift triggers the exact displayed distance & win bonus!
  const UP_GIFTS = [
    { giftId: '5269',  val: '+6.000m',     sub: 'TikTok · 1 xu',     win: '' },
    { giftId: '5487',  val: '+30.000m',    sub: 'Tim Ngón · 5 xu',   win: '' },
    { giftId: '8913',  val: '+60.000m',    sub: 'Rosa · 10 xu',      win: '' },
    { giftId: '5658',  val: '+150.000m',   sub: 'Nước Hoa · 20 xu',  win: '' },
    { giftId: '5660',  val: '+300.000m',   sub: 'Tim Tay · 100 xu',  win: '+1W' },
    { giftId: '11046', val: '+1.000.000m', sub: 'Galaxy · 1000 xu',  win: '+5W' },
  ];

  const DN_GIFTS = [
    { giftId: '5655', val: '-6.000m',     sub: 'Hoa Hồng · 1 xu',   win: '' },
    { giftId: '7412', val: '-30.000m',    sub: 'Kem · 5 xu',        win: '' },
    { giftId: '8825', val: '-60.000m',    sub: 'Heo · 10 xu',       win: '' },
    { giftId: '5879', val: '-150.000m',   sub: 'Donut · 30 xu',     win: '' },
    { giftId: '6427', val: '-300.000m',   sub: 'Mũ Râu · 99 xu',    win: '-1W' },
    { giftId: '7168', val: '-1.000.000m', sub: 'Súng Tiền · 500 xu',win: '-5W' },
  ];

  function renderSide(container, list, dir) {
    container.style.display = 'flex';
    container.style.flexDirection = 'column';
    container.style.gap = 'clamp(2px, 0.55vh, 4px)';
    container.innerHTML = list.map((g) => {
      const ico = giftIconUrl(g.giftId);
      const winBadge = g.win ? `<span class="tdk-gift-win ${dir}">${esc(g.win)}</span>` : '';
      return `
        <div class="tdk-gift-row">
          ${ico ? `<img class="tdk-gift-ico" src="${esc(ico)}" alt="" referrerpolicy="no-referrer">` : ''}
          <div class="tdk-gift-meta">
            <span class="tdk-gift-val">${esc(g.val)}${winBadge}</span>
            <span class="tdk-gift-sub">${esc(g.sub)}</span>
          </div>
        </div>`;
    }).join('');
  }

  renderSide(upEl, UP_GIFTS, 'up');
  renderSide(dnEl, DN_GIFTS, 'dn');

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
      if (msg.type === 'hud') {
        if (msg.event === 'alert') showAlert(msg.data);
        else if (msg.event === 'matchOver') showMatchSummary(msg.data);
        else if (msg.event === 'matchStart') { clearTimeout(sumTimer); sumEl.classList.remove('show'); }
      }
    };
    ws.onclose = () => setTimeout(connectHud, 2000);
    ws.onerror = () => { try { ws.close(); } catch {} };
  }
  connectHud();
})();
