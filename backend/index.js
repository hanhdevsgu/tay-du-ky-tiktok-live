'use strict';

// The launcher owns LIVE connections and delivers already-normalized events.
module.exports = (game) => {
  const match = require('./room.js')(game);
  let config = game.storage.get('config', null);
  let state = { gameState: 'menu', loggedIn: true, blocked: false, status: 'idle' };
  let likes = 0, milestone = null, mainStateAt = 0;
  const followed = new Set();
  const shared = new Set();
  const seen = new Set();
  const viewerTeam = new Map(); // viewerKey -> 1 (Ngộ Không #22) or 2 (Phật Tổ #23)
  const viewerLikeBuf = new Map(); // per-viewer accumulated likes so EVERY tapper shows their own avatar & stacks real meters!
  const viewerChatCd = new Map(); // 1.8s anti-spam per viewer
  // Journey mode actions: 1-17 (classic) + 21-28 (journey gods)
  const MAX_ACTION_ID = 28;
  function viewerKey(user) {
    return String(user?.id || user?.uniqueId || user?.name || '').trim().toLowerCase();
  }
  function emitTeamGod(team, units, user) {
    const actionId = team === 2 ? 23 : 22; // 22 = Tôn Ngộ Không (Phe 1), 23 = Phật Tổ (Phe 2)
    match.action({
      actionId,
      number: 1,
      units: Math.max(100, Math.min(1000000, Math.floor(units))),
      name: String(user?.name || user?.uniqueId || 'Viewer').slice(0, 100),
      viewerId: String(user?.id || user?.uniqueId || '').slice(0, 100),
      avatarUrl: String(user?.avatar || '').slice(0, 2048),
    });
  }
  function emitAction(rule, user, multiplier = 1) {
    const actionId = Math.floor(Number(rule?.actionId ?? rule?.action));
    if (!Number.isInteger(actionId) || actionId < 1 || actionId > MAX_ACTION_ID) return;
    const quantity = Number(rule.number ?? rule.amount) || 1;
    match.action({
      actionId, number: Math.max(1, Math.min(100000, Math.floor(quantity * multiplier))),
      units: Math.max(0, Math.min(1000000, Math.floor(Number(rule.units) || 0))),
      name: String(user?.name || user?.uniqueId || 'Viewer').slice(0, 100),
      viewerId: String(user?.id || user?.uniqueId || '').slice(0, 100),
      avatarUrl: String(user?.avatar || '').slice(0, 2048)
    });
  }
  function social(key, ev) {
    const rule = config?.social?.[key];
    if (config?.enabled && rule) emitAction({ ...rule, number: rule.amount }, ev.user);
  }
  function unique(ev) {
    if (!ev?.id) return true;
    if (seen.has(ev.id)) return false;
    seen.add(ev.id);
    if (seen.size > 2000) seen.delete(seen.values().next().value);
    return true;
  }
  game.on('gift', ev => {
    if (!config?.enabled || !unique(ev)) return;
    for (const rule of config.gifts || []) {
      if (String(rule.giftId || '') === String(ev.giftId || '') && String(ev.giftId || '')) {
        emitAction(rule, ev.user, Math.max(1, Math.floor(Number(ev.count) || 1)));
      }
    }
  });
  game.on('chat', ev => {
    if (!config?.enabled || !unique(ev)) return;
    const key = viewerKey(ev.user);
    if (!key) return;
    const raw = String(ev.text ?? ev.comment ?? '').trim().toLowerCase();
    let team = viewerTeam.get(key) || 0;
    if (/^(1+|ngộ không|ngo khong|nk)\b/.test(raw)) {
      team = 1;
      viewerTeam.set(key, 1);
    } else if (/^(2+|phật tổ|phat to|pt)\b/.test(raw)) {
      team = 2;
      viewerTeam.set(key, 2);
    }
    if (!team) return;
    const now = Date.now();
    if (now - (viewerChatCd.get(key) || 0) < 1800) return;
    viewerChatCd.set(key, now);
    // Mỗi lượt chat của thành viên phe cộng +200m đẩy cho Thần Tướng phe đó!
    emitTeamGod(team, 200, ev.user);
  });
  game.on('like', ev => {
    if (!config?.enabled || !unique(ev)) return;
    const cnt = Math.max(0, Math.floor(Number(ev.count) || 0));
    const key = viewerKey(ev.user);
    if (key && cnt > 0) {
      // Mặc định tap tim đẩy phe Ngộ Không (1); nếu đã gõ 2 thì đẩy phe Phật Tổ (2)
      const team = viewerTeam.get(key) === 2 ? 2 : 1;
      const prev = viewerLikeBuf.get(key) || { pending: 0, shown: false };
      prev.pending += cnt;
      // Lần tap đầu của mỗi người hiện ngay avatar (+100m); mỗi 30 tim tiếp theo cộng 20m/tim (+600m/30 tim, chống lạm phát!)
      if (!prev.shown) {
        prev.shown = true;
        const firstMeters = Math.max(100, Math.min(2000, prev.pending * 20));
        prev.pending = 0;
        viewerLikeBuf.set(key, prev);
        emitTeamGod(team, firstMeters, ev.user);
      } else if (prev.pending >= 30) {
        const triggerLikes = prev.pending;
        prev.pending = 0;
        viewerLikeBuf.set(key, prev);
        const meters = Math.max(200, Math.min(5000, triggerLikes * 20));
        emitTeamGod(team, meters, ev.user);
      } else {
        viewerLikeBuf.set(key, prev);
      }
    }
    const rule = config.social?.like;
    const step = Math.floor(Number(rule?.number) || 0);
    if (step > 0) {
      likes += cnt;
      if (likes >= step) { likes = 0; social('like', ev); }
    }
    const target = config.social?.likeTarget;
    const targetStep = Math.floor(Number(target?.number) || 0);
    if (targetStep > 0) {
      const next = Math.floor(Math.max(0, Number(ev.totalLikes) || 0) / targetStep);
      if (milestone !== null && next > milestone) social('likeTarget', ev);
      milestone = next;
    }
  });
  for (const [type, key] of [['member', 'join'], ['share', 'share'], ['follow', 'follow']]) {
    game.on(type, ev => {
      if (!unique(ev)) return;
      const vk = viewerKey(ev.user);
      if (type === 'follow') {
        if (vk && followed.has(vk)) return;
        if (vk) followed.add(vk);
      }
      if (type === 'share') {
        if (vk && shared.has(vk)) return;
        if (vk) shared.add(vk);
      }
      if (type === 'follow' || type === 'share') {
        const t = vk ? (viewerTeam.get(vk) || 0) : 0;
        if (t) emitTeamGod(t, 1000, ev.user); // Follow/Share tiếp sức +1000m (tối đa 1 lần/người)
      }
      social(key, ev);
    });
  }
  game.handle('getConfig', () => config);
  game.handle('saveConfig', (next, from) => {
    if (from.role !== 'panel') throw new Error('Chỉ bảng điều khiển được sửa cấu hình');
    if (!next || typeof next !== 'object' || JSON.stringify(next).length > 100000) throw new Error('Cấu hình không hợp lệ');
    config = next;
    likes = 0; milestone = null;
    game.storage.set('config', config);
    game.emit('config', config);
    return true;
  });
  game.handle('testAction', (payload, from) => {
    if (from.role !== 'panel') throw new Error('Chỉ bảng điều khiển được gửi lệnh thử');
    emitAction(payload, { name: 'Admin' }); return true;
  });
  game.handle('getState', () => state);
  game.handle('setState', (next, from) => {
    if (!match.owns(from) || !next || typeof next !== 'object') return false;
    if (next.preview && Date.now() - mainStateAt < 3000) return false;
    if (!next.preview) mainStateAt = Date.now();
    const prevGameState = state.gameState;
    state = next;
    // Start clean with 100% real viewer interactions (no fake auto-opening gods!)
    if (prevGameState !== 'play' && next.gameState === 'play' && !next.preview) {
      game.emit('matchStart', true);
    }
    // End-of-match PK Summary Leaderboard when round ends!
    if (prevGameState === 'play' && next.gameState !== 'play' && !next.preview) {
      game.emit('matchOver', { wins: next.wins || 0 });
    }
    if (config?.enabled && config.wins && Number.isFinite(next.wins) && config.wins.current !== next.wins) {
      config.wins.current = next.wins;
      game.storage.set('config', config);
    }
    game.emit('state', state, 'panel');
    return true;
  });
};
