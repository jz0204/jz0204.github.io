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
    action: 'Open atlas',
    source: 'https://github.com/jz0204/Civilization-style-CN'
  },
  campus: {
    title: 'Aggieland Campus Simulator',
    category: '3D simulation · Texas',
    screenshot: 'assets/projects/campus.webp',
    alt: 'The simulator’s character creator and a 3D rendering of Academic Plaza.',
    story: 'I used elevation surveys, aerial imagery, and building footprints to make a walkable Texas A&M campus. Start at Academic Plaza, scoot to the Century Tree, or fly over campus. You can even challenge a friend to a race to class.',
    action: 'Play simulator',
    source: 'https://github.com/jz0204/am_simulator'
  },
  jev: {
    category: 'Remote sensing · Global',
    screenshot: 'assets/projects/stac-explorer.webp',
    alt: 'A Sentinel-2 image of San Francisco Bay, with the matching satellite catalog record.',
    story: 'Try “Show me Sentinel-2 imagery of San Francisco Bay in September 2025 with less than 10% cloud cover.” I built this map interface to search public SpatioTemporal Asset Catalogs (STAC) in plain language. Inspect the scene footprint and cloud cover before downloading an image.',
    action: 'Find imagery',
    source: 'https://github.com/jz0204/jev-stac-explorer'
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
  place.title ??= $('h3', link).textContent.trim();
  place.demo = link.href;
  place.source ??= $('.game-links a:last-child', link.parentElement).href;
}

const cards = $$('.project');
for (const card of cards) {
  function selectCard() {
    for (const item of cards) item.classList.toggle('current', card === item);
  }
  card.addEventListener('pointerenter', selectCard);
  card.addEventListener('focus', selectCard);
}

const theme = $('.theme');
const dialog = $('#detail');
const hasDialog = typeof dialog.showModal === 'function';
let night = root.dataset.theme === 'night';

function applyTheme() {
  root.dataset.theme = night ? 'night' : 'day';
  theme.title = night ? 'Switch to day' : 'Switch to night';
  theme.setAttribute('aria-label', theme.title);
  $('meta[name="theme-color"]').content = night ? '#031321' : '#f4f9f5';
  for (const image of $$('.still, .landscape')) {
    const src = image.src.replace(/(-night)?(-small)?\.webp$/, (night ? '-night' : '') + '$2.webp');
    if (image.src !== src) image.src = src;
  }
}
applyTheme();
$('.settings').hidden = false;
theme.addEventListener('click', () => {
  const switchLight = () => {
    night = !night;
    applyTheme();
    try { localStorage.setItem('landscape', root.dataset.theme); } catch {}
  };
  if (reducedMotion.matches || !document.startViewTransition) return switchLight();
  const {x, y, width, height} = theme.getBoundingClientRect();
  root.style.setProperty('--switch', (x+width/2) + 'px ' + (y+height/2) + 'px');
  document.startViewTransition(switchLight);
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
  for (const pin of $$('.pins a')) pin.href = places[pin.dataset.open].demo;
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
    const melody = motifs[$('.project.current').dataset.open];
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

// Keep the poster and ordinary project links usable even without WebGL.
function enableIsland() {
  const island = $('.island');
  const model = $('.model');
  const canvas = $('canvas', model);
  const pins = $$('.pins a');
  const controls = $('.model-controls');
  const motion = $('.motion');
  const expand = $('.expand');
  const zoomIn = $('.zoom.in'), zoomOut = $('.zoom.out');
  const home = { angle: .132, pitch: .512 };
  const frame = [16.6, 13.28, 1.92];
  let {angle, pitch} = home;
  let destination = angle;
  const areas = [];
  const footprints = { shanhe: [1.34, 1.77], campus: [1.52, 1.32], jev: [1.41, .55], subway: [1.06, .52] };
  let render;
  let marks;
  let visible = false;
  let initialized = false;
  let paused = reducedMotion.matches;
  let dirty = true;
  let request, drag, hover;
  let expanded = false;
  let zoom = 1;
  let last = 0;
  let elapsed = 0;

  async function start() {
    const scene = buildIsland();
    try {
      render = await islandRenderer(canvas, scene);
    } catch (error) {
      console.warn('Using the island poster.', error);
      return;
    }
    if (!render) return;
    marks = scene.marks;
    resize();
  }

  function resize() {
    const width = Math.min(expanded ? 1920 : 1450, Math.round(model.clientWidth * Math.min(devicePixelRatio, 1.7)));
    if (width !== canvas.width) {
      canvas.width = width;
      canvas.height = Math.round(width * .8);
    }
    update();
  }

  function positionPins(camera) {
    const bounds = model.getBoundingClientRect();
    areas.length = 0;
    const unit = bounds.width/frame[0];
    for (const pin of pins) {
      const [x,y,z] = marks[pin.dataset.open];
      const u = (camera[0]*x + camera[6]*z) / frame[0] + .5;
      const v = .5 - (camera[1]*x + camera[4]*y + camera[7]*z - frame[2]) / frame[1];
      pin.style.left = u*100 + '%';
      pin.style.top = v*100 + '%';
      const depth = camera[2]*x + camera[8]*z;
      const left = bounds.x + u*bounds.width, top = bounds.y + v*bounds.height - 22;
      pin.hidden = (pin.dataset.open === 'subway' && depth < -1.5)
        || (expanded && (left < 18 || left > innerWidth-18 || top < 18 || top > innerHeight-55));
      if (pin.hidden) continue;
      const [w, h] = footprints[pin.dataset.open];
      areas.push({pin, depth, x: u*bounds.width, y: v*bounds.height, rx: w*unit, ry: h*unit});
    }
    // Keep the nearer target usable when two landmarks line up.
    areas.sort((a,b) => b.depth - a.depth);
    for (const area of areas) {
      area.pin.hidden = areas.some(p => p.depth > area.depth && Math.hypot(p.x-area.x, p.y-area.y) < 38);
    }
    $('.compass').style.rotate = -angle + 'rad';
  }

  function pick(event) {
    // The landmarks have large, forgiving hit areas even on small touchscreens.
    return areas.find(({pin, x, y, rx, ry}) => !pin.hidden
      && ((event.offsetX-x)/rx)**2 + ((event.offsetY-y-ry)/ry)**2 <= 1)?.pin;
  }

  function highlight(pin) {
    if (pin === hover) return;
    hover?.classList.remove('pointed');
    pin?.classList.add('pointed');
    canvas.classList.toggle('over', Boolean(pin));
    hover = pin;
  }

  function update() {
    dirty = true;
    if (!render || !visible || document.hidden || dialog.open) {
      cancelAnimationFrame(request);
      request = 0;
      last = 0;
    } else if (!request) request = requestAnimationFrame(draw);
  }

  function draw(now) {
    request = 0;
    // Draw pointer input immediately. The slow scenery only needs 24 fps.
    if (dirty || now - last >= 40) {
      if (last && !paused) elapsed += Math.min(.1, (now - last) / 1000);
      const ease = paused || reducedMotion.matches || !last ? 1 : 1 - Math.exp((last-now)/48);
      angle += (destination-angle)*ease;
      last = now;
      const camera = islandCamera(angle, pitch);
      render(camera, frame, Number(night), elapsed, dirty);
      if (dirty) {
        positionPins(camera);
        model.classList.add('live');
        canvas.hidden = $('.pins').hidden = controls.hidden = false;
        dirty = Math.abs(destination-angle) > .0005;
      }
    }
    if (!paused) request = requestAnimationFrame(draw);
  }

  function orbit(dx, dy) {
    destination -= dx;
    pitch = Math.max(.33, Math.min(.64, pitch + dy));
    update();
  }

  function reset() {
    highlight(null);
    pitch = home.pitch;
    destination = home.angle + Math.round((angle-home.angle)/(2*Math.PI))*2*Math.PI;
    if (expanded) changeZoom(1);
    else update();
  }

  canvas.addEventListener('pointerdown', event => {
    if (!event.isPrimary || event.button !== 0) return;
    canvas.setPointerCapture(event.pointerId);
    drag = {last: event, moved: false};
  });
  canvas.addEventListener('pointermove', event => {
    if (!drag) return highlight(pick(event));
    if (drag.last.pointerId !== event.pointerId) return;
    const dx = event.clientX-drag.last.clientX;
    const distanceY = event.clientY-drag.last.clientY;
    if (!drag.moved && Math.hypot(dx, distanceY) < 5) return;
    highlight(null);
    drag.moved = true;
    drag.last = event;
    const dy = distanceY/canvas.clientHeight;
    if (expanded && zoom > 1) frame[2] = Math.max(-1.5, Math.min(5.6, frame[2] + dy*frame[1]));
    orbit(dx*5/Math.min(canvas.clientWidth, innerWidth), expanded && zoom > 1 ? 0 : dy);
  });
  canvas.addEventListener('pointerleave', () => highlight(null));
  canvas.addEventListener('pointerup', event => {
    if (drag && !drag.moved && drag.last.pointerId === event.pointerId) pick(event)?.click();
  });
  canvas.addEventListener('lostpointercapture', () => { drag = null; });
  canvas.addEventListener('keydown', event => {
    switch (event.key) {
      case 'ArrowLeft': orbit(-.21, 0); break;
      case 'ArrowRight': orbit(.21, 0); break;
      case 'ArrowUp': orbit(0, -.047); break;
      case 'ArrowDown': orbit(0, .047); break;
      case 'Home': reset(); break;
      default: return;
    }
    event.preventDefault();
  });

  function describeButton(button, label, icon) {
    button.title = label;
    button.setAttribute('aria-label', label);
    $('use', button).setAttribute('href', '#' + icon);
  }

  function pause(value) {
    paused = value;
    describeButton(motion, paused ? 'Play animation' : 'Pause animation', paused ? 'play' : 'pause');
    last = 0;
    update();
  }

  function changeZoom(value) {
    zoom = Math.max(1, Math.min(2, value));
    zoomOut.disabled = zoom === 1;
    zoomIn.disabled = zoom === 2;
    if (zoom === 1) frame[2] = 1.92;
    island.style.setProperty('--zoom', zoom);
    resize();
  }

  function enlarge(value) {
    expanded = value;
    island.classList.toggle('enlarged', value);
    for (const item of $$('.skip, header, .hero-copy, .work, .games, .about, footer')) item.inert = value;
    describeButton(expand, value ? 'Exit enlarged view' : 'Enlarge island', value ? 'compress' : 'expand');
    (value ? canvas : expand).focus({preventScroll: true});
    changeZoom(value ? (innerWidth < innerHeight ? 1.5 : 1.25) : 1);
  }

  zoomIn.addEventListener('click', () => changeZoom(zoom + .25));
  zoomOut.addEventListener('click', () => changeZoom(zoom - .25));
  $('.reset').addEventListener('click', reset);
  expand.addEventListener('click', () => enlarge(!expanded));
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && expanded && !dialog.open) enlarge(false);
  });
  motion.addEventListener('click', () => pause(!paused));
  new MutationObserver(update).observe(root, {attributes: true, attributeFilter: ['data-theme']});
  reducedMotion.addEventListener('change', () => pause(reducedMotion.matches));
  document.addEventListener('visibilitychange', update);
  new MutationObserver(update).observe(dialog, {attributes: true, attributeFilter: ['open']});
  new ResizeObserver(resize).observe(model);
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    if (visible && !initialized) {
      initialized = true;
      start();
    }
    update();
  }).observe(model);

  canvas.addEventListener('webglcontextlost', event => {
    event.preventDefault();
    if (expanded) enlarge(false);
    render = null;
    update();
    model.classList.remove('live');
    canvas.hidden = $('.pins').hidden = controls.hidden = true;
  });
  canvas.addEventListener('webglcontextrestored', start);
  pause(paused);
}
enableIsland();
