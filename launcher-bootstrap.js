// Keep browser-only preferences separate for each launcher room.
(() => {
  const room = new URLSearchParams(location.search).get('room') || 'default';
  const prefix = `tay-du-ky-online:${room}:`;
  window.zombieStorage = {
    getItem: key => localStorage.getItem(prefix + key),
    setItem: (key, value) => localStorage.setItem(prefix + key, value),
    removeItem: key => localStorage.removeItem(prefix + key),
  };
  window.zombieAudioLeader = false;
})();
