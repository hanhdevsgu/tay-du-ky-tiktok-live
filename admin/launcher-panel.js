'use strict';
(() => {
  const ready = LiveSDK.init({ role: 'panel', audio: false, music: false });
  const stateCallbacks = [];
  let lastState = null;
  const receive = state => { lastState = state; stateCallbacks.forEach(fn => fn(state)); };
  ready.then(sdk => {
    if (!new URLSearchParams(location.search).get('room')) return;
    let timer = null;
    const heal = () => { if (!sdk.roomId && !timer) timer = setTimeout(() => location.reload(), 3000); };
    sdk.on('hello', heal);
    heal();
  }).catch(() => {});
  ready.then(async sdk => {
    sdk.onGame('state', receive);
    const state = await sdk.call('getState');
    receive(state);
  }).catch(error => console.error('Không kết nối được bảng điều khiển:', error));
  window.zombieBridge = {
    loadConfig: async () => (await ready).call('getConfig'),
    saveConfig: async config => (await ready).call('saveConfig', config),
    sendAction: async action => (await ready).call('testAction', action),
    onState: fn => { stateCallbacks.push(fn); if (lastState) fn(lastState); },
  };
})();
