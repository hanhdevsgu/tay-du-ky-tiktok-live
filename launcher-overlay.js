'use strict';
(async () => {
  const sdk = await LiveSDK.init({ role: 'overlay' });
  const applyAudioRole = leader => {
    window.zombieAudioLeader = Boolean(leader);
    music.muted = !leader;
    if (sfxBus) sfxBus.gain.value = leader ? sfxVol : 0;
  };
  applyAudioRole(sdk.isAudioLeader);
  sdk.on('audioRole', applyAudioRole);
  function updateStatus(status) {
    const demo = (new URLSearchParams(location.search).get('room') || '').startsWith('demo-');
    liveSetStatus(status?.connected ? 'connected' : 'idle', status?.connected ? 'Đã kết nối LIVE' : demo ? 'Chơi thử' : 'Chưa kết nối LIVE');
  }
  updateStatus(sdk.live.status);
  sdk.on('status', updateStatus);
  let lastWins = null;
  function receiveConfig(config) {
    const wins = config?.enabled && config.wins ? JSON.stringify(config.wins) : null;
    if (wins && wins !== lastWins) {
      liveServerWins({ current: Math.max(0, Number(config.wins.current) || 0), target: Math.max(0, Number(config.wins.target) || 0) });
    }
    lastWins = wins;
  }
  sdk.onGame('config', receiveConfig);
  function applyAction(action) {
    if (G.state !== 'play' || loginOpen() || livePointsOpen()) return;
    const resolved = liveResolveAction(action.actionId, action.units, action.number, action.name, {
      viewerId: action.viewerId || null, avatarUrl: action.avatarUrl || undefined
    });
    if (resolved) liveQueue.push(resolved);
  }
  receiveConfig(await sdk.call('getConfig'));
  await connectMatch(sdk, applyAction);
  setInterval(() => {
    if (!window.matchHost) return;
    sdk.call('setState', {
      preview: new URLSearchParams(location.search).get('preview') === '1',
      gameState: G.state, loggedIn: !loginOpen(), blocked: livePointsOpen(),
      status: sdk.live.status?.connected ? 'connected' : 'idle',
      statusText: '', wins: liveWins.current, target: liveWins.target,
      pending: liveQueue.pending || 0,
    }).catch(() => {});
  }, 1000);
})().catch(error => console.error('Tây Du Ký Online launcher:', error));
