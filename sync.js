// All browsers render locally. Only the lease holder advances physics and gifts.
window.matchHost = false;
window.matchControl = () => {};
function connectMatch(sdk, applyAction) {
  let ack = 0, last = -Infinity, nextFrameAt = 0, lastInterval = 0, busy = false, joining = false;
  const now = () => performance.now();
  const fields = ['goalM','houseHpM','finishS','vsHoldS','vsEase','vsBig','vsStyle','houseRegen','houseVs'];
  // Keep shared object references (flags, targets) and character methods on takeover.
  // Pusher definitions contain drawing functions and must retain identity.
  // Only their template keys travel over the wire.
  const templates = new Map(Object.entries(PUSHER_KINDS).map(([key,value])=>[value,key]));
  function encode() {
    const ids = new Map(), nodes = [];
    function pack(x) {
      // Canvas caches are rebuilt by the renderer on the receiving device.
      if (x?.cv instanceof HTMLCanvasElement) return undefined;
      if (typeof x === 'number' && !Number.isFinite(x)) return [null,String(x)];
      if (!x || typeof x !== 'object') return x;
      if (!ids.has(x)) {
        ids.set(x, nodes.length);
        if (templates.has(x)) {
          nodes.push(['template',templates.get(x)]);
          return [ids.get(x)];
        }
        const values = Array.isArray(x) ? [] : Object.create(null);
        nodes.push([x instanceof Zombie ? 'z' : x instanceof Map ? 'm' : x instanceof Set ? 's' : '', values]);
        const src = x instanceof Map || x instanceof Set ? [...x] : x;
        for (const k of Object.keys(src)) values[k] = pack(src[k]);
      }
      return [ids.get(x)];
    }
    const clock = now();
    window.matchClock = clock;
    const form = document.getElementById('settingsForm');
    const menu = settingsOpen() ? {
      language: LANG,
      scroll: form.scrollTop,
      controls: Array.from(form.querySelectorAll('input, select, output')).map(el => ({
        value: el.value, checked: el.checked, text: el.tagName === 'OUTPUT' ? el.textContent : undefined
      }))
    } : null;
    pack({g:G, paused:settingsOpen(), menu, journey:JOURNEY.snapshot(), sky:godSkyOn,
      winsAge:clock-liveWins.at, delta:liveWins.delta,
      banners:winFx.map(({d,at,bump,sounded})=>({d,at:at-clock,bump:bump-clock,sounded})), items:liveQueue.items, wait:liveQueue.wait, wins:liveWins.current,
      target:liveWins.target, elapsed:now()-G.endAt});
    return JSON.stringify(nodes);
  }
  function restore(body) {
    const nodes = JSON.parse(body);
    const refs = nodes.map(([type,v]) => type === 'template' ? PUSHER_KINDS[v] : type === 'z' ? Object.create(Zombie.prototype)
      : type === 'm' ? new Map() : type === 's' ? new Set() : Array.isArray(v) ? [] : {});
    const unpack = v => !Array.isArray(v) ? v : v[0] === null ? Number(v[1]) : refs[v[0]];
    nodes.forEach(([type,v],i) => {
      if (type === 'template' || type === 'm' || type === 's') return;
      for (const k of Object.keys(v)) if (k !== '__proto__') refs[i][k] = unpack(v[k]);
    });
    nodes.forEach(([type,v],i) => {
      if (type === 'm') Object.values(v).forEach(p => refs[i].set(...unpack(p)));
      if (type === 's') Object.values(v).forEach(p => refs[i].add(unpack(p)));
    });
    const {g,items,wait,wins,target,elapsed} = refs[0];
    const previous = G.state;
    for (const key of Object.keys(G)) if (!(key in g)) delete G[key];
    Object.assign(G,g);
    const {journey,sky,winsAge,delta,banners} = refs[0];
    JOURNEY.restore(journey);
    godSkyOn.splice(0,godSkyOn.length,...sky);
    const clock = now();
    window.matchClock = clock;
    liveWins.at = clock-winsAge;
    liveWins.delta = delta;
    const restored = banners.map(({d,at,bump,sounded},i)=>({
      d,at:clock+at,bump:clock+bump,sounded,
      art:winFx[i]?.d === d ? winFx[i].art : null
    }));
    winFx.splice(0,winFx.length,...restored);
    if (elapsed != null) G.endAt = now()-elapsed;
    if (!bgReady(G.bgKey)) bgLoad(G.bgKey);
    liveQueue.items = items;
    liveQueue.wait = wait;
    liveWins.current = wins;
    liveWins.target = target;
    if (G.state !== previous) {
      if (G.state === "play" && sdk.isAudioLeader) startMusic();
      if (G.state === 'menu') openSettings();
      else closeSettings();
    }
    if (G.state === 'play') {
      if (refs[0].paused && !settingsOpen()) openSettings();
      if (!refs[0].paused && settingsOpen()) closeSettings();
    }
    if (refs[0].menu && settingsOpen()) {
      const menu = refs[0].menu;
      if (LANG !== menu.language) setLang(menu.language);
      const form = document.getElementById('settingsForm');
      form.querySelectorAll('input, select, output').forEach((el, index) => {
        const value = menu.controls[index];
        if (!value) return;
        if (value.value !== undefined) el.value = value.value;
        if (value.checked !== undefined) el.checked = value.checked;
        if (el.tagName === 'OUTPUT') el.textContent = value.text || '';
      });
      form.scrollTop = menu.scroll;
    }
  }
  function input({id,kind,data}) {
    if (!window.matchHost || id <= ack) return;
    ack = id;
    if (kind === 'action') applyAction(data);
    if (kind === 'menu') goHome();
    if (kind === 'press') press();
    if (kind === 'release') release();
    if (kind === 'settings') {
      for (const key of fields) {
        if (typeof data[key] === typeof G[key] && (G.state === 'menu' || !['goalM','houseHpM'].includes(key))) G[key] = data[key];
      }
      if (G.state === 'menu') press();
      closeSettings();
    }
  }
  window.matchControl = kind => {
    const data = kind === 'settings' ? Object.fromEntries(fields.map(k => [k,G[k]])) : null;
    sdk.call('matchControl',{kind,data}).catch(console.warn);
  };
  sdk.onGame('matchInput',input);
  sdk.onGame('matchOwner', ({owner}) => {
    if (owner !== sdk.clientId) window.matchHost = false;
  });
  sdk.onGame('matchFrame', ({owner,frame}) => {
    last = now();
    if (owner === sdk.clientId) return;
    window.matchHost = false;
    restore(frame.body);
    ack = frame.ack;
  });
  async function join() {
    if (joining) return;
    joining = true;
    try {
      const {owner,frame,pending} = await sdk.call('joinMatch',{audio:sdk.isAudioLeader,primary:new URLSearchParams(location.search).get('controller') === '1'});
      window.matchHost = owner === sdk.clientId;
      if (frame) {
        restore(frame.body);
        if (G.state === "menu") openSettings();
        if (G.state === "play" && sdk.isAudioLeader) startMusic();
      }
      ack = frame?.ack || 0;
      last = now();
      pending.forEach(input);
    } catch (e) { console.warn(e); }
    finally { joining = false; }
  }
  window.publishMatch = () => {
    if (!window.matchHost || busy) return;
    const current = now();
    const interval = G.state === 'play' && !settingsOpen() ? 1000 / 60 : 200;
    if (interval !== lastInterval) { nextFrameAt = 0; lastInterval = interval; }
    if (current + 0.25 < nextFrameAt) return;
    // Keep the 60 Hz schedule across display refreshes without sending bursts
    // after a long pause or a slow response from the backend.
    nextFrameAt = !nextFrameAt || current - nextFrameAt > interval
      ? current + interval : nextFrameAt + interval;
    const body = encode();
    busy = true;
    sdk.call('matchFrame',{body,ack}).then(ok => {
      if (!ok) window.matchHost = false;
      else last = now();
    }).catch(console.warn).finally(() => { busy = false; });
  };
  sdk.on('audioRole', leader => { if (leader && !window.matchHost) join(); });
  sdk.on('hello', () => { window.matchHost = false; join(); });
  addEventListener('pagehide', () => {
    if (window.matchHost) sdk.call('leaveMatch').catch(()=>{});
    window.matchHost = false;
  });
  // Only a rendering tab should compete for an expired lease.
  function checkLease() {
    if (now()-last > 2100 && !joining) {
      window.matchHost = false;
      last = now();
      join();
    }
    requestAnimationFrame(checkLease);
  }
  requestAnimationFrame(checkLease);
  return join();
}
