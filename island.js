'use strict';

// A hand-built model in Y-up coordinates. The front of the island faces +Z.
function buildIsland() {
  const { sin, cos, PI, atan2, hypot, sqrt } = Math;
  const turn = 2 * PI;
  let seed = 8464;
  const random = () => (seed = Math.imul(1664525, seed) + 1013904223 >>> 0) / 4294967296;
  const range = (a, b) => a + random() * (b - a);
  const pick = options => options[Math.floor(random() * options.length)];
  const tint = (color, k) => (Math.min(255, (color >> 16) * k) << 16)
    | (Math.min(255, (color >> 8 & 255) * k) << 8) | Math.min(255, (color & 255) * k);

  // One interleaved buffer. The extra byte distinguishes windows, lamps and water.
  let buffer = new ArrayBuffer(1024 * 1024);
  let positions = new Float32Array(buffer);
  let packed = new Uint32Array(buffer);
  let cursor = 0;
  const parts = {};
  const lamp = 0x1ffbd51;
  const windowLight = 0x147655f;
  const chalk = 0xffedc9, ash = 0xbda47e, wood = 0x7b4a32, ink = 0x233d40;
  const red = 0xdd4223, gold = 0xffb93c, tile = 0x26595a;
  const stone = 0xc8bb99;
  const marks = {};
  let origin = [0, 0, 0], c = 1, s = 0;
  const point = (x, y, z) => [origin[0] + c * x + s * z, origin[1] + y, origin[2] + c * z - s * x];
  function at(x, y, z, angle, draw) {
    const old = origin, u = c, v = s;
    origin = point(x, y, z);
    c = u * cos(angle) - v * sin(angle);
    s = v * cos(angle) + u * sin(angle);
    draw();
    origin = old;
    c = u;
    s = v;
  }

  function vertex(p, color) {
    positions[cursor++] = p[0];
    positions[cursor++] = p[1];
    positions[cursor++] = p[2];
    packed[cursor++] = color;
  }
  function face(color, a, b, d, e) {
    if (cursor + 24 > positions.length) {
      buffer = new ArrayBuffer(buffer.byteLength * 2);
      positions = new Float32Array(buffer);
      positions.set(new Float32Array(packed.buffer));
      packed = new Uint32Array(buffer);
    }
    vertex(a, color);
    vertex(b, color);
    vertex(d, color);
    if (e) {
      vertex(a, color);
      vertex(d, color);
      vertex(e, color);
    }
  }
  function band(color, lower, upper, variation = 0) {
    for (let i = 0; i < lower.length; i++) {
      const j = (i + 1) % lower.length;
      face(variation ? tint(color, 1 + range(-variation, variation)) : color, lower[i], lower[j], upper[j], upper[i]);
    }
  }
  function rectangle(x, y, z, width, depth) {
    const w = width / 2, d = depth / 2;
    return [point(x - w, y, z + d), point(x + w, y, z + d), point(x + w, y, z - d), point(x - w, y, z - d)];
  }
  function box(color, x, y, z, w, h, d, taper = 1) {
    const lower = rectangle(x, y - h / 2, z, w, d);
    const upper = rectangle(x, y + h / 2, z, w * taper, d * taper);
    band(color, lower, upper);
    face(color, ...upper);
    face(color, ...lower);
  }
  function circle(x, y, z, r, sides, depth = r) {
    const ring = [];
    for (let i = 0; i < sides; i++) {
      const a = turn * i / sides;
      ring.push(point(x + r * sin(a), y, z + depth * cos(a)));
    }
    return ring;
  }
  function round(color, x, y, z, r, h, top = r, sides = 8) {
    const lower = circle(x, y, z, r, sides);
    const tip = point(x, y + h, z);
    if (!top) {
      for (let i = 0; i < sides; i++) face(color, lower[i], lower[(i + 1) % sides], tip);
      return;
    }
    const upper = circle(x, y + h, z, top, sides);
    band(color, lower, upper);
    for (let i = 1; i < sides - 1; i++) face(color, upper[0], upper[i], upper[i + 1]);
  }
  function beam(color, a, b, width, height = width) {
    const dx = b[0] - a[0], dz = b[2] - a[2];
    const k = .5 * width / hypot(dx, dz);
    function end([x, y, z]) {
      return [point(x + dz*k, y - height/2, z - dx*k), point(x - dz*k, y - height/2, z + dx*k),
        point(x - dz*k, y + height/2, z + dx*k), point(x + dz*k, y + height/2, z - dx*k)];
    }
    band(color, end(a), end(b));
  }

  function part(name, draw) {
    const start = cursor / 4;
    draw();
    parts[name] = { start, count: cursor / 4 - start };
  }

  // Shoreline, limestone outcrops and grass caps share the same irregular contours.
  function hill(x, z, h, w, d, top, grass, slope = 0) {
    const count = Math.max(12, Math.ceil((w + d) * 4));
    const outline = [];
    for (let i = 0; i < count; i++) {
      const a = (i + random() * .44) * turn / count;
      const k = 1 + sin(5 * a + x) * .048 + sin(8 * a) * .025 + range(-.04, .04);
      outline.push([k * sin(a) * w, k * cos(a) * d, random()]);
    }
    const ledge = (y, radius, roughness) => outline.map(([dx, dz, v]) => {
      const r = radius * (1 + roughness * (v - .5));
      const X = x + dx*r + y*slope, Z = z + dz*r;
      // Reserve clearance inside the viaduct, including on the back of the hill.
      const k = Math.max(1, hypot(X/5.42, Z/4.3));
      return point(X/k, y*h + (v - .5)*roughness*.35, Z/k);
    });
    let previous = ledge(-.18, 1, .25);
    for (const [level, fraction, color, rough] of [
      [.12, .08, 0x74877a, .32], [.48, .45, 0xb4aa8c, .22], [.78, .78, 0xd1bd98, .21],
      [.91, .85, 0x9c9b68, .12], [.986, .925, tint(grass, .86), .065], [1, 1, grass, 0]
    ]) {
      const ring = ledge(level, 1 - fraction * (1 - top), rough);
      band(color, previous, ring, .085);
      previous = ring;
    }
    const center = point(x + h * slope, h, z);
    previous.forEach((p, i) => face(grass, p, previous[(i + 1) % count], center));
  }

  function pebble(x, y, z, radius, color, height = radius * .8) {
    const n = 6;
    const lower = circle(x, y - .04, z, radius, n, radius * .83);
    const middle = circle(x, y + height * .5, z, .86 * radius, n, radius * .77);
    for (const p of middle) p[1] += height * range(-.18,.15);
    const tip = point(x + radius * .26, y + height, z + radius * .13);
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      face(color, lower[i], lower[j], middle[j], middle[i]);
      face(color, middle[i], middle[j], tip);
    }
  }

  const pines = [0x337358, 0x236558, 0x19514b, 0x64904f, 0x347455];
  const leaves = [0x7da748, 0x609345, 0xa3b84a, 0x417f47, 0x8aab42];
  function pine(x, y, z, h) {
    const green = pick(pines);
    round(wood, x, y - h*.24, z, h*.045, h*.67, h*.027, 5);
    for (let i = 0; i < 3; i++) {
      const base = .16 + .2*i;
      round(tint(green, .8 + .16*i), x, y + h * base, z, h*(.256 - .044*i), h*.44, 0, 7);
    }
  }
  function tree(x, y, z, h, color = pick(leaves)) {
    round(wood, x, y - h*.2, z, h*.05, h*.9, h*.032, 6);
    for (let i = 0; i < 3; i++) {
      const theta = i * 2.4;
      const r = h * (.26 + random() * .07);
      const l = x + .15 * h * cos(theta), m = z + .15 * h * sin(theta);
      const bottom = y + h * (.28 + .095 * i);
      const lower = circle(l, bottom, m, r*.55, 6);
      const upper = circle(l, bottom + r*.82, m, r, 6);
      band(tint(color, .84), lower, upper);
      const tip = point(l, bottom + r*1.65, m);
      const cap = circle(l, bottom + r*1.5, m, r*.64, 6);
      band(color, upper, cap);
      for (let j = 0; j < 6; j++) face(tint(color, 1.07), cap[j], cap[(j + 1) % 6], tip);
    }
  }
  function orchard(x, y, z, w, d, count, size) {
    for (let i = 0; i < count; i++) {
      const X = x + range(-w, w), Z = z + range(-d, d);
      const h = size * range(.54, 1.25);
      if (i % 4) pine(X, y, Z, h);
      else tree(X, y, Z, h * .82, random() < .26 ? 0xef912d : pick(leaves));
    }
  }

  function landscape() {
    hill(-.15, -.5, .68, 5.42, 3.99, .89, 0x98b958);
    hill(-1.83, -.07, 1.54, 2.88, 2.91, .76, 0xb0c95b);
    hill(2.07, -.6, 1.48, 3.03, 2.72, .79, 0x89ae46);
    hill(1.91, -1.52, 3.13, 2.45, 2.25, .66, 0x9db850);
    hill(-.26, -2.8, 4.36, 1.45, 1.49, .31, 0x73a34d, -.068);
    hill(-1.08, -2.45, 3.59, .84, 1.08, .42, 0x71a355, -.015);
    hill(.27, -2.16, 3.24, 1.04, 1.18, .35, 0x77a542);
    hill(.08, -3.84, 2.01, 1.36, .784, .55, 0x69984d);
    hill(-1.51, -2.96, 2.98, 1.26, 1.04, .45, 0x99ba5a);
    hill(3.76, -2.21, 2.61, 1.35, 1.12, .39, 0x75a343, .05);
    hill(-4.43, -1.5, 1.65, 1.1, 1.19, .45, 0x90b253);
    hill(-3.28, 2.23, .8, 1.43, 1.3, .62, 0x97b646);
    hill(3.24, 2.07, .77, 1.46, 1.31, .62, 0xabc453);
    for (let i = 0; i < 120; i++) {
      const a = range(0, turn), radius = range(.06, .34);
      const k = range(.93, 1.07);
      pebble(5.34*k*sin(a), 0, 3.95*k*cos(a)-.36, radius, pick([0xa29d87, 0x697e72, 0xbab598, 0x6c876e]), radius*range(.7, 1.8));
    }

    pine(-.31, 4.36, -2.93, .81);
    pine(-.64, 4.36, -2.84, .65);
    pine(-.51, 4.36, -2.68, .48);
    orchard(-1.12, 3.59, -2.45, .24, .2, 6, .74);
    orchard(.27, 3.24, -2.15, .26, .21, 5, .96);
    orchard(.08, 2.01, -3.97, .64, .14, 7, .91);
    orchard(-1.48, 2.97, -2.97, .39, .29, 6, 1.05);
    orchard(3.9, 2.6, -2.18, .3, .2, 4, .93);
    orchard(-4.43, 1.63, -1.52, .31, .25, 7, 1.12);
    orchard(-3.14, 1.55, -1.25, .48, .39, 8, 1.38);
    orchard(-.35, 1.55, -1.42, .26, .49, 7, 1.41);
    orchard(-3.25, .81, 2.27, .58, .4, 9, 1.09);
    orchard(3.26, .77, 2.13, .58, .36, 7, .89);
    orchard(3.88, 1.49, -.15, .36, .72, 11, 1.03);
    orchard(1.01, 3.13, -1.32, .28, .55, 7, .79);
    orchard(2.94, 3.13, -1.96, .19, .39, 6, .84);
    orchard(-4.47, .68, .65, .26, .7, 9, 1.02);
    orchard(2.55, 1.47, -2.96, .72, .26, 10, 1.09);

    tree(-.14, 1.5, .36, 1.23, 0xff9333);
    tree(-3.52, 1.53, .13, 1.1, 0xfabb36);
    tree(3.15, 1.48, .1, .96, 0xf36b28);
    tree(2.68, 1.48, .5, .66);
  }

  function academicBuilding() {
    const brick = 0xc76a3f, cornice = 0xf4cf92;
    marks.campus = point(0, 2.77, 0);
    box(0xe1ce9f, 0, .015, .44, 3.5, .034, 2.33);
    box(0x9ebb53, 0, .043, 1.39, 3.44, .028, .4);
    box(0xf5d49d, 0, .019, 1.81, .72, .04, .56);
    for (const side of [-1,1]) {
      for (let i = 0; i < 5; i++) pebble(side*(.96+i*.126), .07, 1.39, .096, 0x749836, .128);
    }
    box(stone, 0, .09, 0, 3.22, .18, 1.47);
    box(brick, 0, .74, 0, 3.1, 1.13, 1.35);
    for (const side of [-1, 1]) {
      for (let i = -5; i <= 5; i++) {
        for (const y of [.38, .74, 1.1]) {
          box(ink, i*.278, y, .677*side, .154, .244, .024);
          box(i % 3 ? windowLight : 0x325157, i*.278, y, .692*side, .109, .194, .015);
          box(cornice, i*.278, y-.12, .7*side, .183, .028, .061);
        }
        if (i !== 5) box(cornice, (i+.5)*.278, .714, .68*side, .049, 1.105, .04);
      }
      for (let i = -2; i <= 2; i++) {
        box(i%2 ? windowLight : ink, side*1.552, .75, i*.25, .015, .94, .13);
      }
    }
    for (const y of [.2, .564, .93, 1.28]) box(cornice, 0, y, 0, 3.18, .045, 1.41);
    box(chalk, 0, 1.35, 0, 3.32, .09, 1.54);
    band(0xa64529, rectangle(0, 1.4, 0, 3.37, 1.58), rectangle(0, 1.68, 0, 2.37, .06));

    // Portico and six Ionic columns.
    for (let i = 0; i < 7; i++) box(chalk, 0, .032 + i*.035, 1.395-i*.067, 1.32, .07, .11);
    box(chalk, 0, .223, .84, 1.42, .12, .565);
    for (let i = -2.5; i <= 2.5; i++) {
      const x = i*.245;
      box(chalk, x, .33, 1.006, .169, .10, .17);
      round(chalk, x, .38, 1.006, .063, .96, .052);
      round(cornice, x, 1.32, 1.006, .08, .054);
      box(chalk, x, 1.39, 1.006, .162, .08, .17);
    }
    box(ash, 0, 1.43, .83, 1.46, .16, .67);
    box(chalk, 0, 1.49, .85, 1.61, .07, .71);
    face(cornice, point(-.78, 1.51, 1.17), point(.78, 1.51, 1.17), point(0, 1.86, 1.17));
    for (const side of [-1, 1]) {
      face(brick, point(0, 1.86, 1.19), point(.82*side, 1.53, 1.19), point(.82*side, 1.53, .29), point(0, 1.86, .29));
      beam(chalk, [0, 1.86, 1.19], [.82*side, 1.53, 1.19], .08, .077);
    }

    round(cornice, 0, 1.45, 0, .681, .5, .66, 24);
    for (let i = 0; i < 20; i++) {
      at(0, 0, 0, i*turn/20, () => box(i%3 ? windowLight : ink, 0, 1.805, .661, .11, .19, .03));
    }
    round(chalk, 0, 1.945, 0, .712, .07, .711, 24);
    let previous = circle(0, 2, 0, .672, 24);
    for (let i = 1; i <= 6; i++) {
      const a = i*1.38/6;
      const ring = circle(0, 2 + sin(a)*.55, 0, cos(a)*.672, 24);
      band(0x5d9e86, previous, ring);
      for (let j = 0; j < 24; j += 2) {
        const k = j*turn/24;
        const rib = t => [.683*cos(t)*sin(k), 2+sin(t)*.56, .683*cos(t)*cos(k)];
        beam(0x397569, rib(a-1.38/6), rib(a), .021, .019);
      }
      previous = ring;
    }
    round(0x3a776a, 0, 2.48, 0, .17, .23, .134, 12);
    round(0x79b89b, 0, 2.71, 0, .17, .105, 0, 12);
    round(gold, 0, 2.8, 0, .034, .09, .009);
    for (const side of [-1, 1]) {
      for (let i = 0; i < 6; i++) pebble(side*(.84+i*.14), .082, 1.09, .135, 0x5c823e, .16);
    }
  }

  // Sweep the ridge to the four upturned corners, including the shadowed soffit.
  function eaves(y, radius, h, ridge) {
    for (let side = 0; side < 4; side++) {
      at(0, y, 0, side*PI/2, () => {
        const along = side % 2 === 0;
        const length = along ? ridge : 0, depth = along ? 0 : ridge;
        const roof = (u, t) => [
          u * (radius*(1-t)+length*t),
          h*t*t + radius*.16*u**6*(1-t)**2,
          radius*(1-t)+depth*t
        ];
        for (let i = 0; i < 12; i++) {
          const a = i/6 - 1, b = (i+1)/6 - 1;
          for (let j = 0; j < 5; j++) {
            const l = j/5, r = (j+1)/5;
            face(i%2 ? tile : 0x316663, point(...roof(a,l)), point(...roof(b,l)), point(...roof(b,r)), point(...roof(a,r)));
          }
          const p = roof(a, 0), q = roof(b, 0);
          beam(gold, p, q, .037, .047);
          const edge = p => point(p[0], p[1]-.09, p[2]);
          face(0x81351b, point(...p), point(...q), edge(q), edge(p));
          face(wood, edge(p), edge(q), point(0, -.14, 0));
        }
        for (let j = 0; j < 5; j++) beam(0x588278, roof(1, j/5), roof(1, (j+1)/5), .05, .059);
        round(gold, radius, .15*radius, radius, .032, .094, 0);
      });
    }
    if (ridge) box(0x42817b, 0, y+h, 0, ridge*2+.1, .082, .087);
  }

  function bellTower() {
    box(0x827b68, 0, .21, 0, 2.025, .42, 2.025, .96);
    box(stone, 0, .44, 0, 2.034, .09, 2.034);
    for (let level = 0; level < 3; level++) {
      const y = .54 + level*.78, w = .764 - level*.126;
      box(red, 0, y+.295, 0, w*2, .59, w*2);
      box(wood, 0, y, 0, 2*w+.25, .076, 2*w+.25);
      for (let side = 0; side < 4; side++) at(0, y, 0, side*PI/2, () => {
        for (let i = -2; i <= 2; i++) {
          const x = i*w*.4;
          box(0x562717, x, .29, w, w*.32, .399, .026);
          box(i%2 ? 0x1693b1f : 0x1383932, x, .34, w+.018, w*.26, .205, .02);
          box(red, x, .33, w+.03, .024, .212, .02);
          box(0xcd321a, x, .29, w+.086, .058, .64, .065);
          box(gold, x, .5, w+.088, .09, .052, .09);
        }
        box(0x186466, 0, .56, w+.051, 2*w+.16, .115, .15);
        box(red, 0, .166, w+.151, w*2+.33, .037, .042);
        for (let i = -4; i <= 4; i++) box(red, i*(w+.14)/4, .08, w+.144, .028, .205, .028);
        if (level === 0) {
          for (let i = -4; i <= 4; i++) box(chalk, i*.236, -.02, .982, .053, .269, .053);
          box(chalk, 0, .068, .982, 2, .037, .045);
          box(ink, 0, -.25, .998, .31, .32, .031);
        }
        if (level < 2) round(0x1ed3f14, w+.13, .295, w+.13, .066, .134, .06, 8);
      });
      eaves(y+.7, w+.335, level === 2 ? .62 : .41, level === 2 ? 0 : w*.5);
    }
    round(gold, 0, 3.41, 0, .097, .208, .029);
    round(gold, 0, 3.58, 0, .044, .139, 0);
    marks.shanhe = point(0, 3.72, 0);
  }

  // The train and all viaduct elements follow this same ellipse.
  function track(t) {
    return [5.8*sin(t), 1.04, 4.67*cos(t), atan2(4.67*sin(t), 5.8*cos(t))];
  }
  function railway() {
    const spans = 26, step = turn/spans;
    for (let i = 0; i < spans; i++) {
      const t = i*step, [x,,z,a] = track(t);
      at(x, 0, z, a, () => {
        box(0x8d8370, 0, .09, 0, .39, .2, .69);
        box(stone, 0, .42, 0, .26, .56, .55, .88);
        box(chalk, 0, .52, 0, .3, .053, .6);
        if (i%2 === 0 && i !== 2) {
          round(ink, 0, 1, -.307, .018, .869, .011, 5);
          box(ink, 0, 1.855, -.209, .025, .033, .21);
          box(lamp, 0, 1.819, -.122, .073, .052, .126);
        }
      });
      for (let j = 0; j < 8; j++) {
        function section(f) {
          const [x,,z,a] = track(t+step*f);
          const bottom = .51 + sqrt(1-(2*f-1)**2)*.31;
          const edge = (h, width) => point(x+sin(a)*width, h, z+cos(a)*width);
          return [edge(bottom,-.245), edge(bottom,.245), edge(.926,.245), edge(.926,-.245)];
        }
        const p = section(j/8), q = section((j+1)/8);
        face(0x8b765f, p[0], q[0], q[1], p[1]);
        face(stone, p[1], q[1], q[2], p[2]);
        face(stone, p[0], q[0], q[3], p[3]);
      }
      for (let j = 0; j < 4; j++) {
        const [x,,z,a] = track(t+j*step/4);
        const [u,,v] = track(t+(j+1)*step/4);
        const len = hypot(u-x,v-z);
        at((x+u)/2, 0, (z+v)/2, atan2(z-v,u-x), () => {
          box(chalk, 0, .932, 0, len+.035, .093, .585);
          box(0x80644f, 0, .982, 0, len+.01, .027, .5);
          for (const side of [-1,1]) {
            box(ink, 0, 1.016, .155*side, len+.014, .042, .04);
            box(0xc2ac8a, 0, 1.01, .277*side, len+.02, .074, .041);
          }
        });
        at(x, 0, z, a, () => box(wood, 0, 1.001, 0, .06, .023, .422));
      }
    }
    const [x,y,z,a] = track(.63);
    at(x, y, z, a, () => {
      box(stone, 0, -.009, -.734, 2.06, .25, .79);
      for (const side of [-1,1]) {
        box(stone, side*.754, -.57, -.72, .22, 1, .45);
        box(0x88482d, side*.741, .493, -.735, .068, .78, .08);
      }
      box(0xf4cf8c, 0, .422, -.85, .94, .62, .44);
      box(ink, 0, .47, -.622, .74, .27, .023);
      box(windowLight, 0, .47, -.6, .65, .18, .023);
      box(chalk, 0, .75, -.68, 2.15, .086, .756);
      band(0x984d37, rectangle(0, .79, -.68, 2.29, .86), rectangle(0, 1.084, -.68, 1.79, .027));
      box(red, 0, 1.081, -.68, 1.857, .048, .047);
      marks.subway = point(0, 1.11, -.68);
    });
  }
  function trainCar(color, trim) {
    box(ink, 0, .104, 0, .935, .1, .363);
    box(ink, 0, .156, 0, 1.152, .06, .22);
    for (const k of [-.32,.32]) box(0x31484e, k, .062, 0, .216, .123, .385);
    box(color, 0, .326, 0, 1.06, .434, .429);
    box(0xffdfaa, 0, .364, 0, 1.065, .225, .435);
    box(0xf3e7ca, 0, .551, 0, 1.067, .078, .45, .91);
    box(trim, 0, .19, 0, 1.061, .017, .438);
    for (const side of [-1,1]) {
      for (let i = -2; i <= 2; i++) {
        box(windowLight, .198*i, .366, .222*side, .163, .156, .017);
      }
      box(0x294955, side*.536, .367, 0, .013, .164, .36);
      box(red, side*.543, .365, 0, .013, .169, .018);
      box(chalk, side*.538, .128, 0, .013, .028, .407);
      box(lamp, side*.538, .484, 0, .022, .052, .132);
      for (let i=0; i<2; i++) box(trim, .303*(i?1:-1), .318, side*.227, .018, .314, .014);
      box(trim, side*.536, .18, 0, .012, .11, .385);
      for (const k of [-1,1]) box(0x1fff4ca, side*.545, .187, .139*k, .024, .063, .061);
      box(0x9c9786, .281*side, .612, 0, .28, .046, .256);
    }
  }

  function sailboat() {
    const bow = point(0, .228, -.655), stern = point(0, .192, .58);
    const deck = [bow, point(.193,.179,-.27), point(.18,.147,.26), stern, point(-.18,.147,.26), point(-.193,.179,-.27)];
    const hull = deck.map(([x,,z]) => [x*.63,-.024,z*.8]);
    band(wood, deck, hull);
    for (let i=1; i<5; i++) face(0xe2b976, bow, deck[i], deck[i+1]);
    for (let i=0; i<2; i++) {
      const height = i ? .74 : 1.15, base = i ? .395 : -.014, w = i ? .302 : .492;
      round(wood, 0, .143, base, .019, height, .013, 6);
      for (let j=0; j<5; j++) {
        function edge(t) {
          const y = .277 + height*.795*t;
          return [point(-w*.105, y, base-.09*t), point(-w*.367, y+.059, base-w*.535),
            point(-w*.386, y+.127, base-w*(1.03-.17*t*t))];
        }
        const a = edge(j/5), b = edge((j+1)/5);
        for (let k=0; k<2; k++) {
          face(j%2 ? 0xe04b1b : 0xf26020, a[k], b[k], b[k+1], a[k+1]);
        }
      }
    }
  }

  function lighthouse() {
    hill(0, 0, .36, .88, .71, .66, 0xb0b34c);
    for (let i = 0; i < 13; i++) {
      const a = i*2.4;
      pebble(.79*sin(a), 0, .665*cos(a), range(.086,.225), 0x808981);
    }
    round(stone, 0, .33, 0, .409, .13, .386, 12);
    for (let i=0; i<3; i++) round(i===1 ? red : chalk, 0, .46+i*.334, 0, .263-i*.027, .334, .236-i*.027, 12);
    round(ink, 0, 1.448, 0, .303, .084, .299, 12);
    round(lamp, 0, 1.52, 0, .144, .265);
    round(red, 0, 1.782, 0, .237, .167, 0, 12);
    for (let i=0; i<8; i++) at(0,0,0,i*turn/8,()=>box(ink,0,1.665,.146,.018,.287,.018));
    round(ink, 0, 1.917, 0, .027, .13, .011);
    box(wood, 0, .592, .254, .112, .262, .025);
  }

  function satellite() {
    box(chalk, 0, 0, 0, .64, .63, .59);
    box(0xf5a42f, 0, 0, .268, .599, .55, .213);
    box(ink, 0, 0, .388, .33, .322, .21);
    box(0x387d94, 0, 0, .491, .22, .195, .008);
    box(ash, 0, .04, 0, 1.49, .067, .063);
    for (const side of [-1,1]) {
      box(chalk, side*1.035, .058, 0, 1.038, .06, .63);
      for (let i = 0; i < 4; i++) for (let j = -1; j <= 1; j++) {
        box((i+j)%2 ? 0x255790 : 0x1f457a, side*(.654+.25*i), .057, .2*j, .235, .069, .187);
      }
    }
    round(ash, 0, .305, 0, .04, .187);
    round(chalk, 0, .44, 0, .068, .1, .226, 14);
    round(gold, 0, .49, 0, .022, .145);
  }

  function quay() {
    at(-1.42, .696, 2.965, .17, () => {
      box(stone, 0, -.249, -.039, .709, .5, .38);
      for (let i=0; i<8; i++) box(ash, 0, -.043*i, .105*i, .654, .089, .113);
      for (let i=0; i<4; i++) box(wood, 0, -.356, .855+i*.092, .62, .062, .084);
      for (const z of [.864, 1.12]) for (const side of [-1,1]) round(ink, .269*side, -.7, z, .042, .484);
    });
    stairway([1.56, 3.15, -.097], [1.09, 1.504, 1.354], 14);
    stairway([1.125, 1.511, 1.439], [1.68, .717, 2.454], 8);
    beam(0xf5d49d, [-1.25,1.555,1.56], [-1.14,1.555,2.196], .58, .052);
    stairway([-1.14, 1.58, 2.16], [-1.42, .719, 2.96], 8);
    for (let i=0; i<8; i++) box(0xe4c895, 1.68+i*.125, .695, 2.49+i*.068, .194, .03, .349);
  }

  function stairway(start, end, n) {
    const [x,y,z] = start;
    const [u,v,w] = end;
    const length = hypot(u-x,w-z);
    at(x,y,z,atan2(u-x,w-z),()=>{
      const h = (y-v)/n, d = length/n;
      for (let i=0; i<=n; i++) {
        box(0xf3d6a9, 0, -h*i-.085, i*d, .508, .17, d+.03);
        box(0x9a7957, 0, -h*i-.29, i*d, .47, .29, d+.025);
        if (i%2===0) for (const side of [-1,1]) {
          box(0x9b4220, side*.224, .097-h*i, i*d, .037, .255, .039);
          box(gold, side*.224, .238-h*i, i*d, .051, .033, .052);
        }
      }
      for (const side of [-1,1]) beam(red,[side*.224,.222,0],[side*.224,.222-h*n,length],.039,.044);
    });
  }

  function garden() {
    // Poppies and small white flowers at the edge of the two terraces.
    for (const [x,y,z,count] of [[-2.06,1.54,1.88,13],[-.63,1.54,1.55,9],
      [2.07,1.48,1.29,17],[2.99,1.48,.987,8],[-.83,.68,2.456,10]]) {
      for (let i=0; i<count; i++) {
        const X = x+range(-.295,.295), Z = z+range(-.076,.076);
        round(pick(leaves), X, y-.126, Z, .08, .267, 0, 5);
        round(pick([red,0xfee090,chalk]), X, y+.079, Z, .027, .039, .044, 5);
      }
    }
    at(2.37, 1.49, .96, -.24, () => {
      for (const side of [-1,1]) {
        box(ink, side*.198, .036, 0, .038, .12, .166);
        box(ink, side*.198, .162, -.079, .026, .194, .022);
      }
      box(wood, 0, .11, 0, .555, .036, .179);
      box(wood, 0, .226, -.064, .555, .078, .029);
    });
  }

  function stream() {
    // Centerline from the upper spring, over two cascades, to the inlet.
    const path = [[.525,2.875,-.18,.161],[.489,2.93,.27,.253],[.465,2.895,.438,.246],
      [.42,2.62,.596,.21],[.402,1.65,.826,.243],[.457,1.595,1.113,.29],
      [.491,1.57,1.677,.26],[.473,1.49,1.827,.22],[.421,.761,2.145,.277],
      [.36,.725,2.357,.345],[.19,.728,2.842,.313],[.104,.718,3.521,.334],
      [.082,.623,3.652,.28],[.036,.025,3.923,.316]];
    for (let i=1; i<path.length; i++) {
      const [x,y,z,r] = path[i], [u,v,w,q] = path[i-1];
      const falling = v-y>.078;
      for (let j=0; j<9; j++) {
        const a = j/4.5 - 1, b = (j+1)/4.5 - 1;
        const color = falling ? (j%4 ? 0x267dade : 0x2cdfbf0) : (j%3 ? 0x246b9b6 : 0x25bcaca);
        face(color, point(x+r*a,y,z),point(x+r*b,y,z),point(u+q*b,v,w),point(u+q*a,v,w));
      }
      for (const side of [-1,1]) {
        pebble(x+(r+.084)*side, y-.16, z, .205, pick([0x7f9f4c,0x678d4c,0x89886d]),.247);
        if (falling) for (let k=0;k<3;k++) {
          pebble(x+side*r*random(),y,z+random()*.064,.083,0xc0efe3,.047);
        }
      }
    }
  }

  part('land', () => {
    landscape();
    at(-1.94, 1.54, -.20, .36, academicBuilding);
    at(1.94, 3.13, -1.5, -.41, bellTower);
    quay();
    stream();
    railway();
    garden();
    at(-5.19, 0, 3.75, .56, lighthouse);
  });
  part('train', () => trainCar(0xe83717, 0xa2381a));
  part('local', () => trainCar(0x15948b, 0x075657));
  part('boat', sailboat);
  part('satellite', satellite);
  part('gull', () => {
    for (const side of [-1, 1]) {
      face(ink, [0,0,-.055], [side*.17,.075,0], [side*.36,.029,.076], [side*.14,.051,.064]);
    }
  });
  return { data: new Uint8Array(buffer, 0, cursor*4), parts, marks, track };
}
