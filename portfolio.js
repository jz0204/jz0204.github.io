'use strict';

const $ = (selector, root = document) => root.querySelector(selector);
const $$ = selector => Array.from(document.querySelectorAll(selector));
const root = document.documentElement;
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');

$('#copyright').textContent = new Date().getFullYear();

const places = {
  shanhe: {
    category: 'Interactive atlas · China',
    screenshot: 'assets/projects/shanhe-atlas.webp',
    alt: 'A hexagonal terrain map of China with the city dossier for Xi’an open.',
    story: 'Pick a train in China and follow it from station to station. I built this hexagonal atlas so you can switch between 26 map themes along the way, from elevation to crops and population. Search 2,270 settlements in English or Chinese to explore a city up close.',
    action: 'Open atlas'
  },
  campus: {
    title: 'Aggieland Campus Simulator',
    category: '3D simulation · Texas',
    screenshot: 'assets/projects/campus.webp',
    alt: 'The simulator’s character creator and a 3D rendering of Academic Plaza.',
    story: 'I used elevation surveys, aerial imagery, and building footprints to make a walkable campus in College Station. Start at Academic Plaza, scoot to the Century Tree, or fly over campus. You can even challenge a friend to a race to class.',
    action: 'Play simulator'
  },
  jev: {
    category: 'Remote sensing · Global',
    screenshot: 'assets/projects/stac-explorer.webp',
    alt: 'A Sentinel-2 image of San Francisco Bay, with the matching satellite catalog record.',
    story: 'Try “Show me Sentinel-2 imagery of San Francisco Bay in September 2025 with less than 10% cloud cover.” I built this map interface to search public SpatioTemporal Asset Catalogs (STAC) in plain language. Inspect the scene footprint and cloud cover before downloading an image.',
    action: 'Find imagery'
  },
  subway: {
    title: 'NYC Subway Simulator',
    category: 'First-person simulation · New York',
    screenshot: 'assets/projects/passenger.webp',
    alt: 'The passenger view inside a 7 train bound for Flushing–Main Street.',
    story: 'Step inside one of the dots on a live subway map. Pick a moving train, walk along the platform, then take a window seat or drive the route yourself. Try the G train at Bedford–Nostrand to walk between cars as the train rounds a bend.',
    action: 'Play simulator'
  },
  bellworn: {
    category: 'Action roguelike',
    screenshot: 'assets/projects/foundry.webp',
    alt: 'The Bellkeeper encounter in Bellworn, seen from above.',
    story: 'Start in the flooded Tide Court and climb toward Eclipse Spire. The bell turns the Choir’s magic back on it, so the most dangerous moment is also your best chance to strike. Try the daily run to play the same route as everyone else.',
    action: 'Play Bellworn'
  },
  echo: {
    title: 'Echo Below · 沉潮',
    category: 'First-person shooter · Chinese',
    screenshot: 'assets/projects/habitat.webp',
    alt: 'Inside the underwater station in Echo Below.',
    story: 'A research station in the North Atlantic has gone silent. Every sixty seconds, the tide gauge picks up a pattern of knocks. Follow the signal 212 meters below the surface to find the thirteen missing crew members.',
    action: 'Play in Chinese'
  },
  pinefall: {
    title: 'Pinefall · 余烬 · 松溪镇',
    category: 'Survival · Chinese',
    screenshot: 'assets/projects/pinefall.webp',
    alt: 'A survivor crosses the street outside a market in Pinefall.',
    story: 'Two short calls and one long one come through a walkie-talkie. Search the quiet streets of Pinefall for supplies, choose a house to fortify for the night, or head straight for the radio tower to reach other survivors.',
    action: 'Play in Chinese'
  }
};

for (const link of $$('.project, .cover')) {
  const place = places[link.dataset.open];
  place.label = $('h3', link).textContent.trim();
  place.title ??= place.label;
  place.demo = link.href;
  place.source = $('.game-links a:last-child', link.parentElement).href;
}

const dialog = $('#detail');
const hasDialog = typeof dialog.showModal === 'function';
const night = root.dataset.view === 'earth';
const projects = $$(night ? '.pins a' : '.cover').map(link => link.dataset.open);
let featured = projects[0];

if (night) {
  $('#work').prepend($('#projects'));
  $('.intro').textContent = 'I build interactive maps and 3D simulations, from New York’s subway to a campus in College Station.';
  $('meta[name="theme-color"]').content = '#050914';
}
$('[data-mode="' + root.dataset.view + '"]').setAttribute('aria-current','page');
$('.settings').hidden = false;

const menu = $('.menu');
menu.hidden = false;
function showNavigation(open) {
  menu.setAttribute('aria-expanded',String(open));
  $('use',menu).setAttribute('href',open ? '#cross' : '#menu');
}
menu.addEventListener('click',() => showNavigation(menu.getAttribute('aria-expanded') !== 'true'));
document.addEventListener('click',event => {
  if (menu.getAttribute('aria-expanded') === 'true' && !menu.contains(event.target)) showNavigation(false);
});
document.addEventListener('keydown',event => {
  if (event.key === 'Escape' && menu.getAttribute('aria-expanded') === 'true') {
    showNavigation(false);
    menu.focus();
  }
});

// With no dialog support the same anchors lead straight to the working projects.
let opener;
let previousScroll;
function syncProject() {
  const id = location.hash.slice('#project/'.length);
  if (location.hash.startsWith('#project/') && Object.hasOwn(places, id)) {
    const place = places[id];
    $('#project-title').textContent = place.title;
    $('#project-category').textContent = place.category;
    $('#project-story').textContent = place.story;
    $('#screenshot').alt = place.alt;
    $('#screenshot').src = place.screenshot;
    $('#source').href = place.source;
    $('#live').href = place.demo;
    $('#live').textContent = place.action;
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
  for (const link of $$('[data-open]')) {
    link.href = '#project/' + link.dataset.open;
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
} else {
  for (const pin of $$('[data-open]')) pin.href = places[pin.dataset.open].demo;
}

// Keep the printout usable in a PDF reader without JavaScript.
window.addEventListener('beforeprint', () => {
  for (const link of $$('[data-open]')) link.href = places[link.dataset.open].demo;
  const home = $('link[rel="canonical"]').href;
  $('.brand').href = home;
  for (const link of $$('[data-mode]')) link.href = home + '?view=' + link.dataset.mode;
});
window.addEventListener('afterprint', () => {
  if (hasDialog) for (const link of $$('[data-open]')) link.href = '#project/' + link.dataset.open;
  $('.brand').href = '#top';
  for (const link of $$('[data-mode]')) link.href = '?view=' + link.dataset.mode;
});

// Each project has its own short melody. Nothing plays or loads until requested.
function enableSound() {
  const Audio = window.AudioContext || window.webkitAudioContext;
  if (!Audio) return;
  const button = $('.sound');
  const motifs = {
    subway: [62, 66, 69, 73, 71, 66],
    bellworn: [62, 74, 69, 66, 73, 71],
    echo: [59, 66, 64, 62, 57, 69],
    pinefall: [64, 59, 62, 69, 66, 64],
    shanhe: [62, 69, 66, 64, 71, 69],
    campus: [66, 69, 74, 71, 69, 64],
    jev: [64, 71, 69, 62, 66, 74]
  };
  let audio, volume, timer, startup, noticeTimer;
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
    const melody = motifs[featured];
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
    const message = $('#scene-update');
    clearTimeout(noticeTimer);
    message.className = 'notice';
    message.textContent = 'Sound is unavailable on this device.';
    noticeTimer = setTimeout(() => { message.className = 'sr-only'; }, 4000);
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

function enableShowcase() {
  const scene = $(night ? '.earth' : '.arcade');
  const canvas = $('canvas', scene);
  const motion = $('.motion');
  const selected = $('.selected');
  let paused = reducedMotion.matches || navigator.connection?.saveData;
  let visible = false;
  const exhibit = night ? earthView(canvas, pause) : arcadeView(canvas, pause);

  function select(step) {
    featured = projects[(projects.indexOf(featured) + step + projects.length) % projects.length];
    $('.selected span').textContent = places[featured].label;
    for (const link of [selected, $('.key-b')]) {
      link.dataset.open = featured;
      link.href = hasDialog ? '#project/' + featured : places[featured].demo;
    }
    exhibit.select(featured);
    updatePlayback();
  }

  function updatePlayback() {
    const action = paused ? 'Play' : 'Pause';
    motion.title = action + (night ? ' rotation' : ' preview');
    motion.setAttribute('aria-label',motion.title);
    $('use',motion).setAttribute('href',paused ? '#play' : '#pause');
    $('.key-pause').setAttribute('aria-label',motion.title);
    exhibit.play(!paused && visible && !document.hidden && !dialog.open);
  }

  function pause(value) {
    paused = value;
    updatePlayback();
  }

  $('.selector').hidden = false;
  for (const button of $$('.previous, .next')) {
    button.addEventListener('click', () => select(button.classList.contains('next') ? 1 : -1));
  }
  for (const button of [motion,$('.key-pause')]) {
    button.addEventListener('click', () => pause(!paused));
  }
  canvas.addEventListener('keydown', event => {
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    if (event.key === ' ') pause(!paused);
    else if (event.key === 'Enter') selected.click();
    else if (!night && event.key === 'ArrowLeft') select(-1);
    else if (!night && event.key === 'ArrowRight') select(1);
    else if (!exhibit.key(event.key)) return;
    event.preventDefault();
  });
  reducedMotion.addEventListener('change', () => pause(reducedMotion.matches));
  document.addEventListener('visibilitychange', updatePlayback);
  window.addEventListener('pageshow',updatePlayback);
  window.addEventListener('pagehide', () => exhibit.play(false));
  new MutationObserver(updatePlayback).observe(dialog,{attributeFilter: ['open']});
  new IntersectionObserver(entries => {
    // A resize can report both exit and re-entry in a single batch.
    visible = entries.at(-1).isIntersecting;
    updatePlayback();
  }).observe(scene);
  new ResizeObserver(exhibit.resize).observe(scene);

  select(0);
}
enableShowcase();
