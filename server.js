'use strict';

const http = require('node:http');
const https = require('node:https');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const { execFile } = require('node:child_process');
const { WebSocketServer } = require('ws');
let cachedTikTokConn = null;
async function getTikTokConnClass() {
  if (cachedTikTokConn) return cachedTikTokConn;
  const mod = await import('tiktok-live-connector');
  cachedTikTokConn = mod.TikTokLiveConnection || mod.WebcastPushConnection || (mod.default && (mod.default.TikTokLiveConnection || mod.default.WebcastPushConnection));
  if (!cachedTikTokConn) throw new Error('Không tìm thấy TikTokLiveConnection');
  return cachedTikTokConn;
}

const PORT = Number(process.env.PORT || 3010);
const ROOT = __dirname;
const DATA_DIR = process.env.TAYDUKY_DATA_DIR || path.join(ROOT, 'data');
const STORAGE_FILE = path.join(DATA_DIR, 'storage.json');

fs.mkdirSync(DATA_DIR, { recursive: true });

const DEFAULT_PK_CONFIG = {
  version: 2,
  enabled: true,
  wins: { current: 0, target: 50 },
  social: {
    like: { action: 1, amount: 1, number: 30, units: 0 },     // TAP = UP (+Đồ Đệ)
    likeTarget: { action: 0, amount: 1, number: 0, units: 0 },
    follow: { action: 3, amount: 1, number: 0, units: 2000 }, // FL = DOWN (Đẩy lùi)
    share: { action: 2, amount: 1, number: 0, units: 2000 },  // SHARE = UP (Đẩy tới)
    join: { action: 0, amount: 1, number: 0, units: 0 },
  },
  gifts: [
    // Tầng 1 (1 xu): TikTok (↑ +6KM Ngộ Không) vs Rose (↓ -6KM Phật Tổ)
    { giftId: '5269', actionId: 24, number: 1, units: 6000 },
    { giftId: '5655', actionId: 3,  number: 1, units: 6000 },
    // Tầng 2 (5 xu): Finger Heart (↑ +30KM Chu Tước) vs Ice cream (↓ -30KM Thanh Long)
    { giftId: '5487', actionId: 28, number: 1, units: 30000 },
    { giftId: '7412', actionId: 27, number: 1, units: 30000 },
    // Tầng 3 (10 xu): Rosa (↑ +60KM Na Tra) vs Lucky Pig (↓ -60KM Long Vương)
    { giftId: '8913', actionId: 26, number: 1, units: 60000 },
    { giftId: '8825', actionId: 25, number: 1, units: 60000 },
    // Tầng 4 (20-30 xu): Perfume (↑ +150KM Ngộ Không) vs Doughnut (↓ -150KM Phật Tổ)
    { giftId: '5658', actionId: 22, number: 1, units: 150000 },
    { giftId: '5879', actionId: 23, number: 1, units: 150000 },
    // Tầng 5 (99-100 xu): Hand Heart (↑ +300KM +1W) vs Hat & Mustache (↓ -300KM -1W)
    { giftId: '5660', actionId: 22, number: 1, units: 300000 },
    { giftId: '5660', actionId: 10, number: 1, units: 0 },
    { giftId: '6427', actionId: 23, number: 1, units: 300000 },
    { giftId: '6427', actionId: 11, number: 1, units: 0 },
    // Tầng 6 VIP (500-1000 xu): Galaxy (↑ +1.000KM +5W) vs Money Gun (↓ -1.000KM -5W)
    { giftId: '11046', actionId: 22, number: 1, units: 1000000 },
    { giftId: '11046', actionId: 10, number: 5, units: 0 },
    { giftId: '7168',  actionId: 23, number: 1, units: 1000000 },
    { giftId: '7168',  actionId: 11, number: 5, units: 0 },
  ],
};

// --- Persistent JSON storage ---
let store = {};
try {
  if (fs.existsSync(STORAGE_FILE)) {
    store = JSON.parse(fs.readFileSync(STORAGE_FILE, 'utf8')) || {};
  }
} catch (_) {
  store = {};
}
if (!store.config || Number(store.config.version || 0) < DEFAULT_PK_CONFIG.version) {
  store.config = DEFAULT_PK_CONFIG;
}
// Auto-reset Top Tap Tim & Top Donate fresh on every new LIVE app launch (keeps PK gift config!)
store.donators = {};
store.likers = {};
saveStore();
function saveStore() {
  try {
    fs.writeFileSync(STORAGE_FILE, JSON.stringify(store, null, 2));
  } catch (e) {
    console.error('[storage] save error:', e.message);
  }
}

// --- Game SDK host ---
const listeners = new Map();
const handlers = new Map();
const clients = new Set();
let audioLeaderId = null;

function broadcastSys(event, data, targetWs) {
  const msg = JSON.stringify({ type: 'sys', event, data });
  if (targetWs) {
    if (targetWs.readyState === 1) targetWs.send(msg);
    return;
  }
  for (const ws of clients) {
    if (ws.readyState === 1) ws.send(msg);
  }
}

function broadcastGame(event, data, targetRole) {
  if (event === 'matchFrame') {
    let overlayCount = 0;
    for (const ws of clients) if (ws.readyState === 1 && ws.role === 'overlay') overlayCount++;
    if (overlayCount <= 1) return;
  }
  const msg = JSON.stringify({ type: 'game', event, data });
  for (const ws of clients) {
    if (ws.readyState !== 1) continue;
    if (targetRole && ws.role !== targetRole) continue;
    ws.send(msg);
  }
}

function broadcastHud(event, data) {
  const msg = JSON.stringify({ type: 'hud', event, data });
  for (const ws of clients) {
    if (ws.readyState === 1 && ws.role === 'hud') ws.send(msg);
  }
}

function getTopDonators(limit = 5) {
  const map = store.donators && typeof store.donators === 'object' ? store.donators : {};
  return Object.values(map)
    .sort((a, b) => (b.diamonds || 0) - (a.diamonds || 0))
    .slice(0, limit);
}

function getTopLikers(limit = 5) {
  const map = store.likers && typeof store.likers === 'object' ? store.likers : {};
  return Object.values(map)
    .sort((a, b) => (b.likes || 0) - (a.likes || 0))
    .slice(0, limit);
}

let likeSaveTimer = null;
function recordLikes(user, count) {
  if (!user) return;
  const uid = String(user.id || user.uniqueId || user.name || '');
  if (!uid) return;
  const add = Math.max(1, Math.min(200, Number(count) || 1));
  if (!store.likers || typeof store.likers !== 'object') store.likers = {};
  const prev = store.likers[uid] || { userId: uid, name: user.name || 'Viewer', avatar: '', likes: 0 };
  store.likers[uid] = {
    userId: uid,
    name: String(user.name || prev.name || 'Viewer').slice(0, 40),
    avatar: String(user.avatar || prev.avatar || ''),
    likes: (Number(prev.likes) || 0) + add,
  };
  if (!likeSaveTimer) {
    likeSaveTimer = setTimeout(() => { likeSaveTimer = null; saveStore(); }, 3000);
  }
  broadcastHud('topLikes', getTopLikers(10));
}

function recordDonation(user, diamonds, giftName, giftImage) {
  if (!user) return;
  const uid = String(user.id || user.uniqueId || user.name || '');
  if (!uid) return;
  if (!store.donators || typeof store.donators !== 'object') store.donators = {};
  const prev = store.donators[uid] || { userId: uid, name: user.name || 'Viewer', avatar: '', diamonds: 0 };
  store.donators[uid] = {
    userId: uid,
    name: String(user.name || prev.name || 'Viewer').slice(0, 40),
    avatar: String(user.avatar || prev.avatar || ''),
    diamonds: (Number(prev.diamonds) || 0) + Math.max(1, Number(diamonds) || 0),
    lastGift: String(giftName || prev.lastGift || ''),
    lastGiftIcon: String(giftImage || prev.lastGiftIcon || ''),
  };
  saveStore();
  broadcastHud('top', getTopDonators(10));
}

function updateAudioLeader() {
  const overlays = [...clients].filter((c) => c.readyState === 1 && c.role === 'overlay' && c.wantAudio);
  const currentStillAlive = overlays.some((c) => c.clientId === audioLeaderId);
  if (!currentStillAlive) {
    audioLeaderId = overlays.length ? overlays[0].clientId : null;
  }
  for (const ws of clients) {
    if (ws.readyState !== 1) continue;
    const isLeader = ws.clientId === audioLeaderId;
    if (ws.isAudioLeader !== isLeader) {
      ws.isAudioLeader = isLeader;
      broadcastSys('audioRole', isLeader, ws);
    }
  }
}

function dispatchEvent(type, payload) {
  if (type === 'gift') {
    if (!payload.isDemo) {
      recordDonation(payload.user, payload.totalDiamonds || payload.count || 1, payload.giftName, payload.giftImage);
    }
    broadcastHud('alert', {
      kind: 'gift',
      user: payload.user,
      giftName: payload.giftName,
      giftImage: payload.giftImage,
      count: payload.count,
      diamonds: payload.totalDiamonds,
    });
  } else if (type === 'like') {
    if (!payload.isDemo) {
      recordLikes(payload.user, payload.count || 1);
    }
  } else if (type === 'follow' || type === 'share' || type === 'member') {
    broadcastHud('alert', { kind: type, user: payload.user });
  }
  const fns = listeners.get(type);
  if (!fns) return;
  for (const fn of fns) {
    try {
      fn(payload);
    } catch (e) {
      console.error(`[game.on:${type}]`, e);
    }
  }
}

const liveState = {
  connected: false,
  username: '',
  error: '',
  conn: null,
};

function notifyLiveStatus() {
  broadcastSys('status', {
    connected: liveState.connected,
    username: liveState.username,
    error: liveState.error,
  });
}

const game = {
  storage: {
    get(key, fallback) {
      return Object.prototype.hasOwnProperty.call(store, key) ? store[key] : fallback;
    },
    set(key, val) {
      store[key] = val;
      saveStore();
      if (key === 'config') broadcastHud('config', val);
    },
  },
  on(event, fn) {
    if (!listeners.has(event)) listeners.set(event, new Set());
    listeners.get(event).add(fn);
  },
  handle(name, fn) {
    handlers.set(name, fn);
  },
  emit(event, data, targetRole) {
    if (event === 'matchOver') {
      broadcastHud('matchOver', {
        wins: Number(data && data.wins) || 0,
        topDonators: getTop5Donators(),
        topInteractors: getTopInteractors(),
      });
      return;
    }
    if (event === 'matchStart') {
      broadcastHud('matchStart', true);
      return;
    }
    broadcastGame(event, data, targetRole);
  },
  speak(text) {
    console.log('[speak]', text);
  },
  log(...args) {
    console.log('[game]', ...args);
  },
  live: {
    status: () => ({
      connected: liveState.connected,
      username: liveState.username,
      error: liveState.error,
    }),
  },
  onStop() {},
};

// Load game backend
require('./backend/index.js')(game);

// --- Toxic / profanity filter (VN + EN) ---
const TOXIC_RE = /\b(dm|đm|đmm|dmm|dcm|đcm|địt|dit|đụ|du\s*ma|đụ\s*má|đéo|deo|lồn|lon|cặc|cac|buồi|buoi|đĩ|con\s*đĩ|chó\s*đẻ|óc\s*chó|oc\s*cho|súc\s*vật|suc\s*vat|vãi\s*lồn|vl|vcl|đb|ngu\s*vãi|fuck|shit|bitch|asshole|nigger|cunt)\b/i;

function isToxicText(text) {
  return TOXIC_RE.test(String(text || ''));
}

function sanitizeName(name) {
  const s = String(name || 'Viewer').trim();
  return isToxicText(s) ? 'Người xem' : s.slice(0, 40);
}

const matchInteractors = new Map();
const sessionFollowed = new Set();
const sessionShared = new Set();
function recordInteraction(user, pts = 1) {
  if (!user) return;
  const uid = String(user.id || user.uniqueId || user.name || '');
  if (!uid) return;
  const prev = matchInteractors.get(uid) || { userId: uid, name: user.name || 'Viewer', avatar: '', score: 0 };
  matchInteractors.set(uid, {
    userId: uid,
    name: String(user.name || prev.name || 'Viewer').slice(0, 40),
    avatar: String(user.avatar || prev.avatar || ''),
    score: prev.score + Math.max(1, Number(pts) || 1),
  });
}
function getTopInteractors() {
  return [...matchInteractors.values()].sort((a, b) => b.score - a.score).slice(0, 5);
}
function getTop5Donators() {
  const map = store.donators && typeof store.donators === 'object' ? store.donators : {};
  return Object.values(map).sort((a, b) => (b.diamonds || 0) - (a.diamonds || 0)).slice(0, 5);
}

// --- TikTok LIVE connector (supports v1 & v2.6.0 payloads) ---
function normUser(d = {}) {
  const u = d.user || d;
  const avatar =
    (u.avatarThumb && Array.isArray(u.avatarThumb.urlList) && u.avatarThumb.urlList[0]) ||
    (u.avatarMedium && Array.isArray(u.avatarMedium.urlList) && u.avatarMedium.urlList[0]) ||
    (u.avatarLarge && Array.isArray(u.avatarLarge.urlList) && u.avatarLarge.urlList[0]) ||
    (u.profilePicture && Array.isArray(u.profilePicture.url) && u.profilePicture.url[0]) ||
    u.profilePictureUrl ||
    d.profilePictureUrl ||
    '';
  const id = String(u.userId || d.userId || u.displayId || u.uniqueId || d.uniqueId || '');
  const uniqueId = String(u.displayId || u.uniqueId || d.uniqueId || '');
  const name = sanitizeName(u.nickname || d.nickname || uniqueId || 'Viewer');
  return {
    id,
    uniqueId,
    name,
    speakName: name,
    avatar: String(avatar),
  };
}

function eventMsgId(d = {}) {
  return String((d.common && d.common.msgId) || d.msgId || `${Date.now()}-${Math.random()}`);
}

async function connectTikTok(rawUsername) {
  const username = String(rawUsername || '').trim().replace(/^@/, '');
  if (!username) throw new Error('Thiếu TikTok username');
  if (liveState.reconnectTimer) {
    clearTimeout(liveState.reconnectTimer);
    liveState.reconnectTimer = null;
  }
  liveState.manualDisconnect = false;
  if (liveState.conn) {
    try { liveState.conn.disconnect(); } catch (_) {}
    liveState.conn = null;
  }
  liveState.connected = false;
  liveState.username = username;
  liveState.error = '';
  notifyLiveStatus();

  const TikTokConn = await getTikTokConnClass();
  const MAX_TRIES = 5;
  let lastErr = null;

  const bindConnEvents = (conn) => {
    conn.on('member', (d) => {
      dispatchEvent('member', { id: eventMsgId(d), user: normUser(d) });
    });
    conn.on('chat', (d) => {
      const text = String(d.comment ?? d.content ?? d.text ?? '');
      if (isToxicText(text)) {
        console.log('[filter] blocked toxic chat');
        return;
      }
      const user = normUser(d);
      recordInteraction(user, 5);
      dispatchEvent('chat', { id: eventMsgId(d), text, comment: text, user });
    });
    conn.on('like', (d) => {
      const cnt = Number(d.count ?? d.likeCount ?? 1) || 1;
      const tot = Number(d.total ?? d.totalLikeCount ?? 0) || 0;
      const user = normUser(d);
      recordInteraction(user, cnt);
      dispatchEvent('like', {
        id: eventMsgId(d),
        count: cnt,
        totalLikes: tot,
        user,
      });
    });
    conn.on('gift', (d) => {
      const giftType = (d.giftDetails && d.giftDetails.giftType) ?? (d.extendedGiftInfo && d.extendedGiftInfo.type) ?? (d.gift && d.gift.type) ?? d.giftType;
      if (giftType === 1 && !d.repeatEnd) return;
      const count = Number(d.repeatCount || d.comboCount || 1);
      const giftId = String(d.giftId || (d.giftDetails && d.giftDetails.id) || (d.extendedGiftInfo && d.extendedGiftInfo.id) || '');
      const giftName = String((d.giftDetails && d.giftDetails.giftName) || (d.extendedGiftInfo && d.extendedGiftInfo.name) || (d.gift && d.gift.name) || d.giftName || 'Gift');
      const diamondCount = Number((d.giftDetails && d.giftDetails.diamondCount) ?? (d.extendedGiftInfo && d.extendedGiftInfo.diamond_count) ?? (d.gift && d.gift.diamondCount) ?? d.diamondCount ?? 0);
      const giftImage = String(
        (d.giftDetails && d.giftDetails.giftImage && d.giftDetails.giftImage.url && d.giftDetails.giftImage.url[0]) ||
        (d.extendedGiftInfo && d.extendedGiftInfo.icon && d.extendedGiftInfo.icon.url_list && d.extendedGiftInfo.icon.url_list[0]) ||
        d.giftPictureUrl ||
        ''
      );
      const user = normUser(d);
      recordInteraction(user, Math.max(10, diamondCount * count));
      dispatchEvent('gift', {
        id: eventMsgId(d),
        giftId,
        giftName,
        giftImage,
        count,
        totalDiamonds: diamondCount * count,
        user,
      });
    });
    conn.on('follow', (d) => {
      const user = normUser(d);
      const fk = String(user.id || user.uniqueId || user.name || '').trim().toLowerCase();
      if (fk && sessionFollowed.has(fk)) return;
      if (fk) sessionFollowed.add(fk);
      recordInteraction(user, 15);
      dispatchEvent('follow', { id: eventMsgId(d), user });
    });
    conn.on('share', (d) => {
      const user = normUser(d);
      const sk = String(user.id || user.uniqueId || user.name || '').trim().toLowerCase();
      if (sk && sessionShared.has(sk)) return;
      if (sk) sessionShared.add(sk);
      recordInteraction(user, 15);
      dispatchEvent('share', { id: eventMsgId(d), user });
    });
    conn.on('social', (d) => {
      const key = String(d?.common?.displayText?.key || '').toLowerCase();
      const act = Number(d?.actionType || 0);
      const user = normUser(d);
      const uk = String(user.id || user.uniqueId || user.name || '').trim().toLowerCase();
      if (act === 1 || key.includes('follow')) {
        if (uk && sessionFollowed.has(uk)) return;
        if (uk) sessionFollowed.add(uk);
        recordInteraction(user, 15);
        dispatchEvent('follow', { id: eventMsgId(d), user });
      } else if (act === 3 || key.includes('share')) {
        if (uk && sessionShared.has(uk)) return;
        if (uk) sessionShared.add(uk);
        recordInteraction(user, 15);
        dispatchEvent('share', { id: eventMsgId(d), user });
      }
    });
    conn.on('streamEnd', () => {
      liveState.manualDisconnect = true;
      liveState.connected = false;
      liveState.error = 'Phiên LIVE đã kết thúc';
      notifyLiveStatus();
      console.log('[tiktok] stream ended');
    });
    conn.on('disconnected', () => {
      if (liveState.conn !== conn) return;
      liveState.connected = false;
      notifyLiveStatus();
      console.log('[tiktok] disconnected');
      if (!liveState.manualDisconnect && liveState.username) {
        liveState.reconnectTimer = setTimeout(() => {
          if (!liveState.manualDisconnect && !liveState.connected && liveState.username) {
            console.log(`[tiktok] auto-reconnecting to @${liveState.username}...`);
            connectTikTok(liveState.username).catch((e) => {
              console.error('[tiktok] auto-reconnect failed:', e && e.message ? e.message : e);
            });
          }
        }, 3000);
      }
    });
    conn.on('error', (err) => {
      console.error('[tiktok] error:', err && err.message ? err.message : err);
    });
  };

  for (let attempt = 1; attempt <= MAX_TRIES; attempt++) {
    const conn = new TikTokConn(username, {
      processInitialData: false,
      enableExtendedGiftInfo: attempt === 1,
      fetchRoomInfoOnConnect: true,
    });
    liveState.conn = conn;
    bindConnEvents(conn);
    try {
      await conn.connect();
      liveState.connected = true;
      liveState.error = '';
      notifyLiveStatus();
      console.log(`[tiktok] connected to @${username} (attempt ${attempt})`);
      return { ok: true, username, attempt };
    } catch (err) {
      lastErr = err;
      const msg = String(err && err.message ? err.message : err);
      console.warn(`[tiktok] attempt ${attempt}/${MAX_TRIES} failed:`, msg);
      try { conn.disconnect(); } catch (_) {}
      if (liveState.conn === conn) liveState.conn = null;
      const isRetryable = /DEVICE_BLOCKED|WebSocket|Timed out|ECONNRESET|ETIMEDOUT|502|504|429|fetch/i.test(msg);
      const isOffline = /isn't online|not live|offline|ended|User not found/i.test(msg);
      if (isOffline || !isRetryable || attempt === MAX_TRIES) {
        throw err;
      }
      await new Promise((r) => setTimeout(r, 900 * attempt));
    }
  }
  throw lastErr || new Error('Không kết nối được TikTok LIVE');
}

function disconnectTikTok() {
  liveState.manualDisconnect = true;
  if (liveState.reconnectTimer) {
    clearTimeout(liveState.reconnectTimer);
    liveState.reconnectTimer = null;
  }
  if (liveState.conn) {
    try { liveState.conn.disconnect(); } catch (_) {}
    liveState.conn = null;
  }
  liveState.connected = false;
  liveState.error = '';
  notifyLiveStatus();
  return { ok: true };
}

// --- /sdk/live-sdk.js (LiveGameTool SDK v1 compatible) ---
const LIVE_SDK_JS = `(() => {
  window.LiveSDK = {
    init({ role = 'overlay', audio = true, music = true } = {}) {
      return new Promise((resolve, reject) => {
        const proto = location.protocol === 'https:' ? 'wss:' : 'ws:';
        const q = new URLSearchParams({
          role: String(role),
          audio: audio ? '1' : '0',
          music: music ? '1' : '0',
        });
        const ws = new WebSocket(proto + '//' + location.host + '/ws?' + q.toString());
        const sysHandlers = new Map();
        const gameHandlers = new Map();
        const pending = new Map();
        let seq = 1;
        let resolved = false;

        const sdk = {
          role,
          clientId: '',
          roomId: 'default',
          isAudioLeader: false,
          live: { status: { connected: false, username: '' } },
          call(method, payload) {
            return new Promise((res, rej) => {
              if (ws.readyState !== 1) return rej(new Error('Socket not connected'));
              const id = seq++;
              pending.set(id, { res, rej });
              ws.send(JSON.stringify({ type: 'call', id, method, payload }));
            });
          },
          on(event, fn) {
            if (!sysHandlers.has(event)) sysHandlers.set(event, new Set());
            sysHandlers.get(event).add(fn);
            return () => sysHandlers.get(event)?.delete(fn);
          },
          onGame(event, fn) {
            if (!gameHandlers.has(event)) gameHandlers.set(event, new Set());
            gameHandlers.get(event).add(fn);
            return () => gameHandlers.get(event)?.delete(fn);
          },
        };

        function emitLocal(map, event, data) {
          const set = map.get(event);
          if (!set) return;
          for (const fn of set) {
            try { fn(data); } catch (e) { console.error('[LiveSDK]', e); }
          }
        }

        ws.onmessage = (e) => {
          let msg;
          try { msg = JSON.parse(e.data); } catch { return; }
          if (msg.type === 'res' && pending.has(msg.id)) {
            const { res, rej } = pending.get(msg.id);
            pending.delete(msg.id);
            if (msg.error) rej(new Error(msg.error));
            else res(msg.result);
          } else if (msg.type === 'sys') {
            if (msg.event === 'hello' && msg.data) {
              sdk.clientId = msg.data.clientId || sdk.clientId;
              sdk.roomId = msg.data.roomId || 'default';
              sdk.isAudioLeader = Boolean(msg.data.isAudioLeader);
              if (msg.data.live) sdk.live.status = msg.data.live;
              if (!resolved) {
                resolved = true;
                resolve(sdk);
              }
              emitLocal(sysHandlers, 'hello', msg.data);
            } else if (msg.event === 'status') {
              sdk.live.status = msg.data || { connected: false, username: '' };
              emitLocal(sysHandlers, 'status', sdk.live.status);
            } else if (msg.event === 'audioRole') {
              sdk.isAudioLeader = Boolean(msg.data);
              emitLocal(sysHandlers, 'audioRole', sdk.isAudioLeader);
            } else {
              emitLocal(sysHandlers, msg.event, msg.data);
            }
          } else if (msg.type === 'game') {
            emitLocal(gameHandlers, msg.event, msg.data);
          }
        };

        ws.onerror = () => {
          if (!resolved) {
            resolved = true;
            reject(new Error('WebSocket connection failed'));
          }
        };
      });
    },
  };
})();`;

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.svg': 'image/svg+xml',
  '.webp': 'image/webp',
  '.mp3': 'audio/mpeg',
  '.wav': 'audio/wav',
  '.ogg': 'audio/ogg',
  '.woff2': 'font/woff2',
  '.ttf': 'font/ttf',
};

function readBody(req) {
  return new Promise((resolve) => {
    let data = '';
    req.on('data', (c) => { data += c; });
    req.on('end', () => {
      try { resolve(JSON.parse(data || '{}')); } catch { resolve({}); }
    });
  });
}

const server = http.createServer(async (req, res) => {
  const urlPath = decodeURIComponent((req.url || '/').split('?')[0]);

  if (urlPath === '/sdk/live-sdk.js') {
    res.writeHead(200, { 'Content-Type': 'application/javascript; charset=utf-8' });
    return res.end(LIVE_SDK_JS);
  }

  if (urlPath === '/api/leaderboard' && req.method === 'GET') {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    return res.end(JSON.stringify({
      ok: true,
      selfHosted: true,
      wins: (store.config && store.config.wins) || { current: 0, target: 50 },
      topDonators: getTop5Donators(),
      topInteractors: getTopInteractors(),
    }));
  }

  if (urlPath === '/api/tiktok/status' && req.method === 'GET') {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    return res.end(JSON.stringify({
      connected: liveState.connected,
      username: liveState.username,
      error: liveState.error,
    }));
  }

  if (urlPath === '/api/tiktok/connect' && req.method === 'POST') {
    const body = await readBody(req);
    try {
      const r = await connectTikTok(body.username);
      res.writeHead(200, { 'Content-Type': 'application/json' });
      return res.end(JSON.stringify(r));
    } catch (e) {
      const msg = (e && e.message) ? String(e.message) : 'Không kết nối được';
      liveState.error = msg;
      notifyLiveStatus();
      res.writeHead(400, { 'Content-Type': 'application/json' });
      return res.end(JSON.stringify({ ok: false, error: msg }));
    }
  }

  if (urlPath === '/api/tiktok/disconnect' && req.method === 'POST') {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    return res.end(JSON.stringify(disconnectTikTok()));
  }

  if (urlPath === '/api/tts' && req.method === 'GET') {
    res.writeHead(204);
    return res.end();
  }

  if (urlPath === '/api/youtube/resolve' && req.method === 'POST') {
    const body = await readBody(req);
    let ytUrl = String(body.url || '').trim();
    if (!ytUrl) {
      res.writeHead(400, { 'Content-Type': 'application/json' });
      return res.end(JSON.stringify({ ok: false, error: 'Thiếu link YouTube' }));
    }
    if (/^[a-zA-Z0-9_-]{11}$/.test(ytUrl)) ytUrl = `https://www.youtube.com/watch?v=${ytUrl}`;
    else if (!/^https?:\/\//i.test(ytUrl)) ytUrl = 'https://' + ytUrl;

    const ytCacheDir = path.join(DATA_DIR, 'yt-cache');
    try { fs.mkdirSync(ytCacheDir, { recursive: true }); } catch (_) {}
    const hash = crypto.createHash('md5').update(ytUrl).digest('hex').slice(0, 12);
    const outFile = path.join(ytCacheDir, `${hash}.m4a`);

    const resolveYtDlp = () => {
      const candidates = [
        process.resourcesPath ? path.join(process.resourcesPath, 'bin', 'yt-dlp.exe') : '',
        path.join(__dirname, 'bin', 'yt-dlp.exe'),
        path.join(path.dirname(process.execPath), 'resources', 'bin', 'yt-dlp.exe'),
        path.join(path.dirname(process.execPath), 'bin', 'yt-dlp.exe'),
      ].filter(Boolean);
      for (const p of candidates) {
        try { if (fs.existsSync(p)) return p; } catch (_) {}
      }
      return 'yt-dlp';
    };
    const ytDlpBin = resolveYtDlp();

    const envUtf8 = { ...process.env, PYTHONIOENCODING: 'utf-8' };
    execFile(ytDlpBin, ['--no-playlist', '--no-warnings', '--get-title', ytUrl], { timeout: 15000, env: envUtf8, windowsHide: true }, (_tErr, tOut) => {
      const title = String(tOut || '').trim().split(/\r?\n/)[0] || 'Nhạc YouTube';
      const sendReady = () => {
        if (!global.__ytFiles) global.__ytFiles = new Map();
        global.__ytFiles.set(hash, outFile);
        res.writeHead(200, { 'Content-Type': 'application/json' });
        return res.end(JSON.stringify({ ok: true, title, streamPath: `/api/youtube/stream?id=${hash}&t=${Date.now()}` }));
      };
      if (fs.existsSync(outFile) && fs.statSync(outFile).size > 8000) {
        return sendReady();
      }
      // Download clean ad-free audio to local cache so HTML5 <audio> plays 100% reliably with zero 403 & smooth seek!
      execFile(ytDlpBin, [
        '-f', 'bestaudio[ext=m4a]/bestaudio',
        '--no-playlist',
        '--no-warnings',
        '--sponsorblock-remove', 'sponsor,intro,outro,selfpromo',
        '-o', outFile,
        ytUrl,
      ], { timeout: 45000, env: envUtf8, windowsHide: true }, (dErr, _dOut, dStderr) => {
        if (dErr || !fs.existsSync(outFile) || fs.statSync(outFile).size < 2000) {
          res.writeHead(500, { 'Content-Type': 'application/json' });
          return res.end(JSON.stringify({ ok: false, error: (dStderr || (dErr && dErr.message) || 'Không tải được nhạc').slice(0, 180) }));
        }
        return sendReady();
      });
    });
    return;
  }

  if (urlPath === '/api/youtube/stream' && req.method === 'GET') {
    const u = new URL(req.url, 'http://localhost');
    const id = String(u.searchParams.get('id') || '').replace(/[^a-f0-9]/gi, '');
    const filePath = (global.__ytFiles && global.__ytFiles.get(id)) || path.join(DATA_DIR, 'yt-cache', `${id}.m4a`);
    if (!id || !fs.existsSync(filePath)) {
      res.writeHead(404);
      return res.end('Stream not found');
    }
    const stat = fs.statSync(filePath);
    const total = stat.size;
    const range = req.headers.range;
    if (range) {
      const m = /bytes=(\d+)-(\d*)/.exec(range);
      const start = m ? Math.min(total - 1, Number(m[1])) : 0;
      const end = (m && m[2]) ? Math.min(total - 1, Number(m[2])) : total - 1;
      res.writeHead(206, {
        'Content-Range': `bytes ${start}-${end}/${total}`,
        'Accept-Ranges': 'bytes',
        'Content-Length': (end - start) + 1,
        'Content-Type': 'audio/mp4',
      });
      fs.createReadStream(filePath, { start, end }).pipe(res);
    } else {
      res.writeHead(200, {
        'Accept-Ranges': 'bytes',
        'Content-Length': total,
        'Content-Type': 'audio/mp4',
      });
      fs.createReadStream(filePath).pipe(res);
    }
    return;
  }

  if (urlPath === '/api/hud/voice' && req.method === 'POST') {
    const body = await readBody(req);
    store.voiceOn = body.on !== false;
    if (body.voice === 'male' || body.voice === 'female') store.voiceType = body.voice;
    saveStore();
    broadcastHud('voice', { on: store.voiceOn, voice: store.voiceType || 'male' });
    res.writeHead(200, { 'Content-Type': 'application/json' });
    return res.end(JSON.stringify({ ok: true, voiceOn: store.voiceOn, voice: store.voiceType || 'male' }));
  }

  if (urlPath === '/api/hud/stop-voice' && req.method === 'POST') {
    broadcastHud('stopVoice', true);
    res.writeHead(200, { 'Content-Type': 'application/json' });
    return res.end(JSON.stringify({ ok: true }));
  }

  if (urlPath === '/api/voice-changer/open' && req.method === 'POST') {
    const lnk = 'c:\\Users\\Lenovo\\Desktop\\tiktok\\VoiceChanger.lnk';
    if (fs.existsSync(lnk)) {
      execFile('cmd.exe', ['/c', 'start', '', lnk], () => {});
      res.writeHead(200, { 'Content-Type': 'application/json' });
      return res.end(JSON.stringify({ ok: true }));
    }
    res.writeHead(404, { 'Content-Type': 'application/json' });
    return res.end(JSON.stringify({ ok: false, error: 'Chưa thấy VoiceChanger.lnk' }));
  }

  if (urlPath === '/api/hud/reset-top' && req.method === 'POST') {
    store.donators = {};
    store.likers = {};
    saveStore();
    broadcastHud('top', []);
    broadcastHud('topLikes', []);
    res.writeHead(200, { 'Content-Type': 'application/json' });
    return res.end(JSON.stringify({ ok: true }));
  }

  if (urlPath === '/api/top-board/open' && req.method === 'POST') {
    if (typeof global.__openTopBoard === 'function') global.__openTopBoard();
    res.writeHead(200, { 'Content-Type': 'application/json' });
    return res.end(JSON.stringify({ ok: true, url: `http://127.0.0.1:${PORT}/top-board.html?transparent=1` }));
  }

  if (urlPath === '/api/rooms/simulate' && req.method === 'POST') {
    const body = await readBody(req);
    const type = String(body.type || '');
    if (type === 'chat' && isToxicText(body.text)) {
      res.writeHead(200, { 'Content-Type': 'application/json' });
      return res.end(JSON.stringify({ ok: true, blocked: true }));
    }
    const cleanName = sanitizeName(body.name || 'Khách test');
    const user = {
      id: body.userId || cleanName || 'test-user',
      uniqueId: cleanName || 'test-user',
      name: cleanName,
      avatar: body.avatar || '',
    };
    dispatchEvent(type, {
      id: 'sim-' + Date.now() + '-' + Math.random(),
      isDemo: Boolean(body.isDemo),
      user,
      text: body.text || '',
      count: Number(body.count || 1),
      totalLikes: Number(body.totalLikes || 0),
      giftId: String(body.giftId || ''),
      giftName: String(body.giftName || ''),
      totalDiamonds: Number(body.diamonds || 0),
    });
    res.writeHead(200, { 'Content-Type': 'application/json' });
    return res.end(JSON.stringify({ ok: true }));
  }

  // Static files
  let rel = urlPath === '/' ? 'index.html' : urlPath.replace(/^\/+/, '');
  if (rel.endsWith('/')) rel += 'index.html';
  const filePath = path.resolve(ROOT, rel);
  if (!filePath.startsWith(ROOT)) {
    res.writeHead(403);
    return res.end('Forbidden');
  }
  fs.stat(filePath, (err, st) => {
    if (err) {
      res.writeHead(404);
      return res.end('Not found');
    }
    const target = st.isDirectory() ? path.join(filePath, 'index.html') : filePath;
    const ext = path.extname(target).toLowerCase();
    res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream' });
    fs.createReadStream(target).pipe(res);
  });
});

const wss = new WebSocketServer({ server, path: '/ws' });
wss.on('connection', (ws, req) => {
  const u = new URL(req.url, 'http://localhost');
  ws.role = u.searchParams.get('role') || 'overlay';
  ws.wantAudio = ws.role === 'overlay' && u.searchParams.get('audio') !== '0';
  ws.clientId = crypto.randomUUID();
  ws.isAudioLeader = false;
  clients.add(ws);

  if (ws.wantAudio && !audioLeaderId) {
    audioLeaderId = ws.clientId;
    ws.isAudioLeader = true;
  }

  broadcastSys('hello', {
    clientId: ws.clientId,
    roomId: 'default',
    isAudioLeader: ws.isAudioLeader,
    topDonators: getTopDonators(10),
    topLikers: getTopLikers(10),
    config: store.config || DEFAULT_PK_CONFIG,
    voiceOn: false,
    voiceType: 'male',
    live: {
      connected: liveState.connected,
      username: liveState.username,
    },
  }, ws);

  ws.on('message', async (raw) => {
    let msg;
    try { msg = JSON.parse(raw.toString()); } catch { return; }
    if (msg.type === 'call') {
      const fn = handlers.get(msg.method);
      if (!fn) {
        ws.send(JSON.stringify({ type: 'res', id: msg.id, error: `Unknown method: ${msg.method}` }));
        return;
      }
      try {
        const result = await fn(msg.payload, { role: ws.role, clientId: ws.clientId });
        ws.send(JSON.stringify({ type: 'res', id: msg.id, result }));
      } catch (e) {
        ws.send(JSON.stringify({ type: 'res', id: msg.id, error: e.message }));
      }
    }
  });

  ws.on('close', () => {
    clients.delete(ws);
    if (ws.clientId === audioLeaderId) updateAudioLeader();
  });
});

server.listen(PORT, '127.0.0.1', () => {
  console.log(`Tây Du Ký Online Server đang chạy tại http://127.0.0.1:${PORT}`);
  console.log(`- Game Overlay (OBS): http://127.0.0.1:${PORT}/`);
  console.log(`- Admin Panel:        http://127.0.0.1:${PORT}/admin/`);
});
