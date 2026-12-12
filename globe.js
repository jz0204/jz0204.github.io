'use strict';

const radians = Math.PI / 180;
const globeRadius = .827;
const globeHome = {lon: -98, lat: 26};

// The map is equirectangular. Start at the prime meridian, with north at -Y.
function globePosition(lon, lat) {
  const x = lon*radians, y = lat*radians;
  return [Math.sin(x)*Math.cos(y), -Math.sin(y), Math.cos(x)*Math.cos(y)];
}

function globeView({lon, lat}) {
  const x = lon*radians, y = lat*radians;
  const s = Math.sin(x), c = Math.cos(x), t = Math.sin(y), u = Math.cos(y);
  return [c,s*t,s*u, 0,u,-t, -s,c*t,c*u];
}

async function createGlobe(canvas) {
  const earth = new Image(), clouds = new Image();
  clouds.src = 'assets/blue-marble.webp';
  earth.src = 'assets/black-marble.webp';
  const viewer = await createViewer(canvas, `
    out vec2 point;
    void main(){
      vec2 p = vec2(gl_VertexID==1 ? 3. : -1., gl_VertexID==2 ? 3. : -1.);
      point = vec2(p.x,-p.y);
      gl_Position = vec4(p,0.,1.);
    }`, `
    uniform mat3 view;
    uniform float radius;
    uniform sampler2D lights, clouds;
    in vec2 point;
    out vec4 color;

    const float pi = 3.14159265;
    void main(){
      vec2 p=point/radius;
      float r=length(p);
      float edge=1.-smoothstep(.998,1.002,r);
      float sun=clamp(.52-.45*p.y-.29*p.x,0.,1.);
      float glow=exp(-max(r-1.,0.)*36.);
      vec3 haze=mix(vec3(.04,.31,.97),vec3(.21,.68,1.),sun);
      vec3 sky=haze*(.06+.38*sun)*glow;
      sky+=vec3(.2,.42,.69)*(.2+.8*sun)*pow(glow,6.);
      if (edge<=0.) {
        color=vec4(sky,min(1.,glow));
        return;
      }

      vec3 n=vec3(p,sqrt(max(0.,1.-r*r)));
      vec3 world=n*view;
      vec2 uv=vec2(.5+atan(world.x,world.z)/(2.*pi), .5+asin(clamp(world.y,-1.,1.))/pi);
      vec3 sampleColor=textureLod(lights,uv,.08).rgb;
      vec3 soft=textureLod(lights,uv,2.3).rgb;
      float coast=smoothstep(.07,.18,sampleColor.b);
      float land=max(.0,sampleColor.b-.065);
      float lamp=pow(max(0.,sampleColor.r-.33*sampleColor.b-.05),.68);
      float bloom=max(0.,soft.r-.26*soft.b-.05);
      float phase=pow(max(0.,dot(n,normalize(vec3(-.6,-.66,.23)))),2.);
      vec3 planet=vec3(.008,.021,.068)+coast*vec3(.009,.042,.115);
      planet+=land*vec3(.12,.39,.76);
      planet+=vec3(.035,.113,.238)*phase;
      vec3 daylight=textureLod(clouds,uv,0.).rgb;
      float cloud=smoothstep(.22,1.,min(daylight.r,daylight.g));
      planet+=vec3(.032,.082,.164)*smoothstep(.08,.26,daylight.g);
      planet*=.65+.48*sun;
      planet+=vec3(.32,.54,.84)*cloud*(.06+.48*phase+.126*sun);
      planet+=vec3(1.,.52,.115)*bloom*1.73;
      planet+=mix(vec3(1.,.55,.21),vec3(1.,.84,.55),lamp)*lamp*1.82;

      float limb=1.-n.z;
      planet+=haze*pow(limb,2.75)*(.33+.76*sun);
      planet+=vec3(.63,.85,1.)*pow(limb,12.)*sun;
      color=vec4(mix(sky,planet,edge),1.);
    }`);
  if (!viewer) return;
  const {gl, uniforms} = viewer;
  await Promise.all([earth.decode(), clouds.decode()]);
  viewer.texture(earth);
  gl.activeTexture(gl.TEXTURE1);
  viewer.texture(clouds);
  gl.uniform1i(uniforms.clouds, 1);
  return function draw(view, radius) {
    viewer.resize();
    gl.uniformMatrix3fv(uniforms.view,false,view);
    gl.uniform1f(uniforms.radius,radius);
    gl.drawArrays(gl.TRIANGLES,0,3);
  };
}

function earthView(canvas, pause) {
  const scene = canvas.parentElement;
  const reset = $('.reset');
  const points = {
    campus: [-96.34,30.62],
    subway: [-74,40.75],
    jev: [-122.38,37.78],
    shanhe: [108.94,34.26]
  };
  const pins = $$('.pins a').map(link => ({
    link,
    position: globePosition(...points[link.dataset.open])
  }));
  let draw, drag, animation, flight, playing = false;
  let center = {...globeHome};
  let radius = globeRadius;
  let drift = 0, last = 0;

  function render() {
    const view = globeView(center);
    draw?.(view,radius);
    const width = canvas.clientWidth;
    for (const {link,position:[x,y,z]} of pins) {
      const depth = x*view[2]+y*view[5]+z*view[8];
      const u = (x*view[0]+y*view[3]+z*view[6])*radius;
      const v = (x*view[1]+y*view[4]+z*view[7])*radius;
      link.hidden = depth<.08 || Math.abs(u)>.9 || Math.abs(v)>.9;
      if (link.hidden) continue;
      link.style.transform = `translate(${(1+u)*width/2}px,${(1+v)*width/2}px)`;
      link.style.setProperty('--dx',Math.max(-.62-u,Math.min(.62-u,0))*width/2+'px');
    }
  }

  function tick(now) {
    animation = 0;
    if (flight) {
      const t = Math.min(1,(now-flight.start)/900);
      const ease = t*t*(3-2*t);
      center.lon = flight.lon+flight.angle*ease;
      center.lat = flight.lat+(flight.endLat-flight.lat)*ease;
      if (t>=1) flight = null;
    } else if (playing && now-last >= 40) {
      // Drift gently around the selected location so its pin stays in view.
      const next = drift + Math.min(70,now-last)*.00013;
      center.lon += (Math.sin(next)-Math.sin(drift))*13;
      drift = next;
    } else if (playing) {
      animation = requestAnimationFrame(tick);
      return;
    }
    last = now;
    render();
    if (playing || flight) animation = requestAnimationFrame(tick);
  }

  function play(active) {
    playing = active;
    if (draw && playing && !animation) animation = requestAnimationFrame(tick);
    if (!playing && !flight) {
      cancelAnimationFrame(animation);
      animation = 0;
    }
  }

  function select(id) {
    for (const {link} of pins) link.classList.toggle('active',link.dataset.open===id);
    const [lon,lat] = points[id];
    const destination = id==='campus' ? globeHome : {lon:lon-2,lat:lat-5};
    const angle = destination.lon-center.lon;
    radius = globeRadius;
    drift = 0;
    if (!draw || reducedMotion.matches) {
      center = {...destination};
      render();
    } else {
      // Cross the antimeridian along the shorter arc.
      flight = {...center,start:performance.now(),angle:angle-360*Math.round(angle/360),endLat:destination.lat};
      if (!animation) animation = requestAnimationFrame(tick);
    }
  }

  function turn(lon,lat) {
    flight = null;
    center = {lon,lat:Math.max(-85,Math.min(85,lat))};
    render();
  }

  function key(name) {
    if (name==='Home') select(featured);
    else if (name==='+' || name==='=' || name==='-') {
      radius = Math.max(.62,Math.min(1.6,radius + (name === '-' ? -.12 : .12)));
      render();
    } else if (name.startsWith('Arrow')) {
      pause(true);
      const delta = {ArrowRight:[9,0],ArrowLeft:[-9,0],ArrowUp:[0,8],ArrowDown:[0,-8]}[name];
      turn(center.lon+delta[0],center.lat+delta[1]);
    } else return false;
    return true;
  }

  canvas.addEventListener('pointerdown',event => {
    if (!draw) return;
    pause(true);
    flight = null;
    drag = {x:event.clientX,y:event.clientY,...center};
    canvas.setPointerCapture(event.pointerId);
  });
  canvas.addEventListener('pointermove',event => {
    if (!drag) return;
    const degrees = 160/(radius*canvas.clientWidth);
    turn(drag.lon-(event.clientX-drag.x)*degrees, drag.lat+(event.clientY-drag.y)*degrees);
  });
  canvas.addEventListener('lostpointercapture', () => { drag = null; });
  reset.addEventListener('click', () => select(featured));
  createGlobe(canvas).then(renderer => {
    if (!renderer) {
      $('.motion').hidden = reset.hidden = true;
      canvas.removeAttribute('tabindex');
      canvas.setAttribute('aria-label','Earth at night');
      return;
    }
    draw = renderer;
    render();
    scene.classList.add('ready');
    $('.pins').hidden = reset.disabled = false;
    play(playing);
  }).catch(error => {
    $('.motion').hidden = reset.hidden = true;
    console.warn(error);
  });
  canvas.addEventListener('webglcontextlost', () => {
    play(false);
    draw = null;
    $('.pins').hidden = reset.disabled = $('.motion').hidden = true;
    scene.classList.remove('ready');
  });
  return {select, play, resize:render, key};
}
