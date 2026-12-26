'use strict';
const plate = document.querySelector('.rock-plate');
const image = plate.querySelector('img');
const detail = document.querySelector('#detail');
const art = {
  cobalt: ['rocky-character-v3.png', 'Rocky in blue stone'],
  ink: ['rocky-ink.png', 'Ink portrait of Rocky'],
  shell: ['rocky-shell.png', 'Rocky inside a clear faceted ball']
};
function show() {
  const [key, ...options] = location.hash.slice(1).split('-');
  const id = Object.hasOwn(art, key) ? key : 'ink';
  const close = options.includes('detail');
  const placement = options.includes('arm') ? 'arm' : 'front';
  const linkTo = (view, position, zoom) => '#' + view + (position === 'arm' ? '-arm' : '') + (zoom ? '-detail' : '');
  if (!image.hasAttribute('src') || plate.dataset.art !== id) {
    plate.dataset.art = id;
    image.src = 'assets/' + art[id][0];
  }
  plate.dataset.placement = placement;
  image.alt = art[id][1] + (close ? ', detail of' : ', with') + ' a cracked Maui palm on his ' +
    (placement === 'arm' ? 'raised arm' : 'front plate');
  plate.parentElement.classList.toggle('detail', close);
  detail.textContent = close ? 'See the full portrait' : 'See the mark up close';
  detail.onclick = () => { location.hash = linkTo(id, placement, !close); };
  document.querySelectorAll('nav a').forEach(link => {
    const {view, placement: position} = link.dataset;
    link.hash = linkTo(view || id, position || placement, close);
    if (view === id || position === placement) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  });
}
addEventListener('hashchange', show);
show();
