// One simulation lease per launcher room. The backend survives overlay reloads.
module.exports = game => {
  let owner, until = 0, frame = null, serial = 0, controller = false;
  const pending = [];
  const owns = from => from.role === 'overlay' && owner === from.clientId;
  game.handle('joinMatch', ({audio, primary}, from) => {
    if (from.role !== 'overlay' || !from.clientId) throw Error('Overlay required');
    if (Date.now() >= until || (primary && !controller) || (audio && frame && !controller && !owns(from))) {
      owner = from.clientId;
      controller = Boolean(primary);
      until = Date.now() + 2000;
      game.emit('matchOwner', { owner }, 'overlay');
    }
    return { owner, frame, pending: owns(from) ? pending : [] };
  });
  game.handle('leaveMatch', (_, from) => {
    if (owns(from)) until = 0;
  });
  game.handle('matchFrame', (next, from) => {
    if (!owns(from) || Date.now() >= until || typeof next.body !== 'string' || next.body.length > 2500000) return false;
    until = Date.now() + 2000;
    frame = next;
    while (pending.length && pending[0].id <= next.ack) pending.shift();
    game.emit('matchFrame', { owner, frame }, 'overlay');
    return true;
  });
  function enqueue(kind, data) {
    const input = { id: ++serial, kind, data };
    pending.push(input);
    if (pending.length > 500) pending.shift();
    game.emit('matchInput', input, 'overlay');
  }
  game.handle('matchControl', ({kind, data}, from) => {
    if (from.role === 'overlay' && ['press','release','settings','menu'].includes(kind)) enqueue(kind, data);
  });
  return { owns, action: data => enqueue('action', data) };
};
