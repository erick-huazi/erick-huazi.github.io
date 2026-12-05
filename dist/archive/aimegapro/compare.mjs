async function enableComparison() {
  const viewer = document.querySelector('#wipe');
  const pair = document.querySelector('#pair-fallback');
  const surface = viewer.querySelector('.wipe-surface');
  const slider = viewer.querySelector('#split-position');
  const readout = viewer.querySelector('#split-readout');
  try {
    await Promise.all(Array.from(surface.querySelectorAll('img'), image => image.decode()));
  } catch {
    return;
  }
  function update() {
    const split = slider.valueAsNumber;
    surface.style.setProperty('--split', split + '%');
    const text = split === 0 ? '仅 FSRCNN' : split === 100 ? '仅双三次插值' : '双三次 ' + split + '% · FSRCNN ' + (100 - split) + '%';
    readout.textContent = text;
    slider.setAttribute('aria-valuetext', text);
  }
  slider.addEventListener('input', update);
  update();
  viewer.hidden = false;
  pair.hidden = true;
}
enableComparison();
