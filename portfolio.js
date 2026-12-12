'use strict';

const $ = (selector, root = document) => root.querySelector(selector);
const $$ = selector => Array.from(document.querySelectorAll(selector));
const root = document.documentElement;
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');

$('#copyright').textContent = new Date().getFullYear();

// One landscape and one project for each stamp, in page order.
const places = {
  shanhe: {
    location: 'Li River, China',
    art: $('#panorama').getAttribute('src'),
    nightArt: 'assets/scenes/river-night.webp',
    sky: [.721, .278],
    description: 'A red-sailed boat on the Li River, among limestone peaks and pines.',
    category: 'Interactive atlas · China',
    screenshot: 'assets/projects/shanhe-atlas.webp',
    alt: 'A hexagonal terrain map of China with the city dossier for Xi’an open.',
    story: 'Pick a train in China and follow it from station to station. I built this hexagonal atlas so you can switch between 26 map themes along the way, from elevation to crops and population. Search 2,270 settlements in English or Chinese to explore a city up close.',
    action: 'Open atlas',
    source: 'https://github.com/jz0204/Civilization-style-CN'
  },
  campus: {
    title: 'Aggieland Campus Simulator',
    location: 'College Station, Texas',
    art: 'assets/scenes/campus.webp',
    nightArt: 'assets/scenes/campus-night.webp',
    sky: [.628, .374],
    description: 'Students outside the domed Academic Building at Texas A&M, framed by a live oak.',
    category: '3D simulation · Texas',
    screenshot: 'assets/projects/campus.webp',
    alt: 'The simulator’s character creator and a 3D rendering of Academic Plaza.',
    story: 'I used elevation surveys, aerial imagery, and building footprints to make a walkable Texas A&M campus. Start at Academic Plaza, scoot to the Century Tree, or fly over campus. You can even challenge a friend to a race to class.',
    action: 'Play simulator',
    source: 'https://github.com/jz0204/am_simulator'
  },
  jev: {
    location: 'San Francisco Bay',
    art: 'assets/scenes/bay.webp',
    nightArt: 'assets/scenes/bay-night.webp',
    sky: [.676, .307],
    description: 'The Golden Gate Bridge and small sailboats on San Francisco Bay.',
    category: 'Remote sensing · Global',
    screenshot: 'assets/projects/stac-explorer.webp',
    alt: 'A Sentinel-2 image of San Francisco Bay, with the matching satellite catalog record.',
    story: 'Try “Show me Sentinel-2 imagery of San Francisco Bay in September 2025 with less than 10% cloud cover.” I built this map interface to search public SpatioTemporal Asset Catalogs (STAC) in plain language. Inspect the scene footprint and cloud cover before downloading an image.',
    action: 'Find imagery',
    source: 'https://github.com/jz0204/jev-stac-explorer'
  }
};
const cards = $$('.project');
const sequence = cards.map(card => {
  const place = places[card.dataset.open];
  place.title ??= $('h3', card).textContent.trim();
  place.demo = card.href;
  return card.dataset.open;
});
const hero = $('.hero');
const theme = $('.theme');
const locationLink = $('.location');
const panorama = $('.panorama');
const dialog = $('#detail');
const hasDialog = typeof dialog.showModal === 'function';
const sceneBar = $('.scene-bar');
const sceneMessage = $('#scene-update');
const imageSizes = $('#panorama').sizes;
let current = 0;
let target = 0;
let night = root.dataset.theme === 'night';
let targetNight = night;
let revision = 0;
let noticeTimer;

function announce(message, visible = false) {
  clearTimeout(noticeTimer);
  sceneMessage.className = visible ? 'notice' : 'sr-only';
  sceneMessage.textContent = message;
  if (visible) noticeTimer = setTimeout(() => { sceneMessage.className = 'sr-only'; }, 4000);
}

function describeScene() {
  const id = sequence[current];
  const place = places[id];
  hero.dataset.place = id;
  hero.style.setProperty('--track-size', current + 1);
  $('#number').textContent = String(current + 1).padStart(2, '0');
  $('#location-name').textContent = place.location;
  locationLink.href = hasDialog ? '#project/' + id : place.demo;
  locationLink.setAttribute('aria-label', place.location + ', open ' + place.title);
  locationLink.title = 'Explore ' + place.title;
  if (!hasDialog) locationLink.removeAttribute('aria-haspopup');
  theme.title = night ? 'Switch to day' : 'Switch to night';
  theme.setAttribute('aria-label', theme.title);
  $('meta[name="theme-color"]').content = night ? '#031321' : '#fcf4e3';
}

// Decode the next print before swapping. A second request supersedes an older one.
async function changeScene(index, useNight, initial = false) {
  const token = ++revision;
  target = (index + sequence.length) % sequence.length;
  targetNight = useNight;
  const place = places[sequence[target]];
  const image = new Image();
  const path = useNight ? place.nightArt : place.art;
  if (useNight) image.className = 'moonlit';
  image.alt = place.description;
  image.width = 1944;
  image.height = 810;
  if (imageSizes) {
    image.sizes = imageSizes;
    image.srcset = path.replace('.webp', '-small.webp') + ' 1200w, ' + path + ' 1944w';
  }
  image.src = path;
  sceneBar.setAttribute('aria-busy', 'true');
  try {
    await image.decode();
  } catch {
    if (token !== revision) return;
    if (initial) {
      night = false;
      root.dataset.theme = 'day';
      describeScene();
    }
    target = current;
    targetNight = night;
    sceneBar.removeAttribute('aria-busy');
    announce('Could not load this landscape. Try again.', true);
    return;
  }
  if (token !== revision) return;
  const old = $('#panorama');
  const lightingChanged = night !== useNight;
  const animate = !initial && !reducedMotion.matches;
  const reveal = animate && lightingChanged && document.startViewTransition;
  function commit() {
    if (token !== revision) return;
    current = target;
    night = useNight;
    root.dataset.theme = night ? 'night' : 'day';
    old.removeAttribute('id');
    old.alt = '';
    image.id = 'panorama';
    old.before(image);
    if (animate && !reveal && old.animate) {
      const fade = old.animate({opacity: [1, 0]}, {duration: 580, easing: 'ease-in-out', fill: 'both'});
      fade.onfinish = () => old.remove();
    } else old.remove();
    describeScene();
    sceneBar.removeAttribute('aria-busy');
    if (!initial) {
      announce(place.location + ', ' + (night ? 'night' : 'day') +
        '. Landscape ' + (current + 1) + ' of ' + sequence.length + '.');
      if (lightingChanged) {
        try { localStorage.setItem('landscape', root.dataset.theme); } catch {}
      }
    }
  }
  if (reveal) {
    // Day and night meet at the sun's position in each woodcut.
    const bounds = panorama.getBoundingClientRect();
    const x = bounds.left + place.sky[0] * bounds.width;
    const y = bounds.top + place.sky[1] * bounds.height;
    root.style.setProperty('--sky-center', x + 'px ' + y + 'px');
    document.startViewTransition(commit);
  } else commit();
}

describeScene();
$('.settings').hidden = false;
sceneBar.hidden = false;
if (night) changeScene(0, true, true);
theme.addEventListener('click', () => changeScene(target, !targetNight));
const move = step => changeScene(target + step, targetNight);
$('.next').addEventListener('click', () => move(1));
$('.previous').addEventListener('click', () => move(-1));
sceneBar.addEventListener('keydown', event => {
  if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
    event.preventDefault();
    move(event.key === 'ArrowRight' ? 1 : -1);
  }
});

let startTouch;
hero.addEventListener('touchstart', event => {
  startTouch = event.touches.length === 1 && !event.target.closest('a,button') ? event.touches[0] : null;
}, {passive: true});
hero.addEventListener('touchend', event => {
  if (!startTouch) return;
  const dx = event.changedTouches[0].clientX - startTouch.clientX;
  const dy = event.changedTouches[0].clientY - startTouch.clientY;
  if (Math.abs(dx) > 48 && Math.abs(dx) > 1.7 * Math.abs(dy)) move(dx < 0 ? 1 : -1);
  startTouch = null;
}, {passive: true});

// With no dialog support the same anchors lead straight to the working projects.
let opener;
let previousScroll;
function syncProject() {
  const id = location.hash.slice('#project/'.length);
  if (location.hash.startsWith('#project/') && sequence.includes(id)) {
    const place = places[id];
    $('#project-title').textContent = place.title;
    $('#project-category').textContent = place.category;
    $('#project-story').textContent = place.story;
    $('#screenshot').alt = place.alt;
    $('#screenshot').src = place.screenshot;
    $('#source').href = place.source;
    $('#live').href = place.demo;
    $('#live').firstChild.textContent = place.action + ' ';
    if (!dialog.open) {
      previousScroll = window.scrollY;
      dialog.showModal();
    }
    dialog.scrollTop = 0;
  } else if (dialog.open) {
    dialog.close();
    opener?.focus({preventScroll: true});
    window.scrollTo({top: previousScroll, behavior: 'instant'});
  }
}

function dismissProject() {
  if (history.state?.project) history.back();
  else {
    // A direct link might be the visitor's first entry on the site.
    history.replaceState(null, '', location.href.split('#')[0]);
    syncProject();
  }
}

if (hasDialog) {
  for (const link of $$('[data-open], .location')) {
    if (link.dataset.open) link.href = '#project/' + link.dataset.open;
    link.setAttribute('aria-haspopup', 'dialog');
    link.addEventListener('click', event => {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      opener = link;
      history.pushState({project: true}, '', link.hash);
      syncProject();
    });
  }
  window.addEventListener('hashchange', syncProject);
  $('button', dialog).addEventListener('click', dismissProject);
  dialog.addEventListener('click', event => {
    if (event.target === dialog) dismissProject();
  });
  dialog.addEventListener('cancel', event => {
    event.preventDefault();
    dismissProject();
  });
  syncProject();
}

// Keep the printout usable in a PDF reader without JavaScript.
window.addEventListener('beforeprint', () => {
  for (const link of $$('[data-open]')) link.href = places[link.dataset.open].demo;
});
window.addEventListener('afterprint', () => {
  if (hasDialog) for (const link of $$('[data-open]')) link.href = '#project/' + link.dataset.open;
});

// Each print has its own short melody. Nothing plays or loads until requested.
function enableSound() {
  const Audio = window.AudioContext || window.webkitAudioContext;
  if (!Audio) return;
  const button = $('.sound');
  const motifs = {
    shanhe: [62, 69, 66, 64, 71, 69],
    campus: [66, 69, 74, 71, 69, 64],
    jev: [64, 71, 69, 62, 66, 74]
  };
  let audio, volume, timer, startup;
  let bar = 0;

  function note(pitch, at, duration, level, attack) {
    const tone = audio.createOscillator();
    tone.frequency.value = 440 * 2 ** ((pitch - 69) / 12);
    const envelope = audio.createGain();
    envelope.gain.setValueAtTime(0, at);
    envelope.gain.linearRampToValueAtTime(level, at + attack);
    envelope.gain.exponentialRampToValueAtTime(.0001, at + duration);
    tone.connect(envelope).connect(volume);
    tone.start(at);
    tone.stop(at + duration);
  }

  function phrase() {
    const time = audio.currentTime + .04;
    const melody = motifs[sequence[current]];
    const bass = [38, 45, 47, 42][bar % 4];
    note(bass, time, 10, .094, 1.65);
    note(bass + 12, time, 8, .035, 1.15);
    [0, 1.1, 2.75].forEach((offset, i) => {
      const pitch = melody[(bar * 3 + i) % melody.length];
      const start = time + offset * (night ? 1.25 : 1);
      note(pitch, start, 6, .055, .085);
      note(pitch + 12, start, 2.7, night ? .003 : .009, .04);
    });
    bar++;
    timer = setTimeout(phrase, night ? 7200 : 5900);
  }

  function stop() {
    clearTimeout(timer);
    clearTimeout(startup);
    button.removeAttribute('aria-busy');
    button.setAttribute('aria-pressed', 'false');
    button.title = 'Play soundscape';
    if (!audio) return;
    const closing = audio;
    audio = null;
    volume?.gain.setTargetAtTime(0, closing.currentTime, .045);
    setTimeout(() => closing.close(), 280);
  }

  function unavailable() {
    stop();
    announce('Sound is unavailable on this device.', true);
  }

  button.hidden = false;
  button.addEventListener('click', async () => {
    if (audio) return stop();
    let context;
    try {
      context = new Audio();
      audio = context;
      volume = context.createGain();
      volume.connect(context.destination);
      // A quiet echo fills the space between phrases.
      const echo = context.createDelay();
      const feedback = context.createGain();
      echo.delayTime.value = .55;
      feedback.gain.value = .22;
      volume.connect(echo).connect(feedback).connect(echo);
      feedback.connect(context.destination);
      // Browsers with no audio output can leave resume() waiting indefinitely.
      button.setAttribute('aria-busy', 'true');
      startup = setTimeout(unavailable, 3500);
      await context.resume();
      if (context !== audio) return;
      clearTimeout(startup);
      button.removeAttribute('aria-busy');
      button.setAttribute('aria-pressed', 'true');
      button.title = 'Pause soundscape';
      phrase();
    } catch {
      if (!context || context === audio) unavailable();
    }
  });
  document.addEventListener('visibilitychange', () => { if (document.hidden) stop(); });
  window.addEventListener('pagehide', stop);
}
enableSound();
