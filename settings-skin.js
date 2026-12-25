/* Paint the filled part of each settings slider (CSS reads --fill). */
(() => {
  const panel = document.getElementById('settings');
  const sliders = panel.querySelectorAll('input[type=range]');
  const paint = (el) => {
    const min = Number(el.min || 0), max = Number(el.max || 100);
    el.style.setProperty('--fill', ((el.value - min) / (max - min)) * 100 + '%');
  };
  const paintAll = () => sliders.forEach(paint);
  panel.addEventListener('input', (e) => { if (e.target.type === 'range') paint(e.target); });
  new MutationObserver(paintAll).observe(panel, { attributes: true, attributeFilter: ['hidden'] });
  paintAll();
})();
