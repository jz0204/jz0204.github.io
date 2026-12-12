'use strict';

// Orthographic projection keeps distant landmarks large enough to pick.
function islandCamera(angle, pitch) {
  const s = Math.sin(angle), c = Math.cos(angle);
  const u = Math.sin(pitch), v = Math.cos(pitch);
  return [c, -s*u, s*v, 0, v, u, -s, -c*u, c*v];
}

// Voxelize the stationary surfaces once. Lower mip levels approximate how much
// of the sky a point can see under the trees, eaves and railway.
function islandOcclusion(model) {
  const volume = new Uint8Array(128 * 64 * 128);
  const positions = new Float32Array(model.data.buffer);
  for (let i = 0; i < model.parts.land.count*4; i += 12) {
    const ax = positions[i], ay = positions[i+1], az = positions[i+2];
    const bx = positions[i+4]-ax, by = positions[i+5]-ay, bz = positions[i+6]-az;
    const cx = positions[i+8]-ax, cy = positions[i+9]-ay, cz = positions[i+10]-az;
    const steps = Math.ceil(13*Math.max(Math.hypot(bx,by,bz), Math.hypot(cx,cy,cz)));
    for (let j=0; j<=steps; j++) {
      for (let k=0; k<=steps-j; k++) {
        const u = j/steps, v = k/steps;
        const x = Math.floor((ax+bx*u+cx*v)*8+64);
        const y = Math.floor((ay+by*u+cy*v)*8);
        const z = Math.floor((az+bz*u+cz*v)*8+64);
        if (y>=0) volume[x + 128*(y + 64*z)] = 255;
      }
    }
  }
  return volume;
}

async function islandRenderer(canvas, model) {
  const gl = canvas.getContext('webgl2', { alpha: true, premultipliedAlpha: false, antialias: true });
  if (!gl) return;

  const parallel = gl.getExtension('KHR_parallel_shader_compile');
  function program(vertex, fragment) {
    const program = gl.createProgram();
    for (const [kind, source] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]]) {
      const shader = gl.createShader(kind);
      gl.shaderSource(shader, '#version 300 es\nprecision highp float;\n' + source);
      gl.compileShader(shader);
      gl.attachShader(program, shader);
      gl.deleteShader(shader);
    }
    gl.linkProgram(program);
    return {program};
  }

  function activate(shader) {
    const {program} = shader;
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      throw new Error(gl.getProgramInfoLog(program) + gl.getAttachedShaders(program).map(s => gl.getShaderInfoLog(s)).join('\n'));
    }
    gl.useProgram(program);
    for (let i = 0; i < gl.getProgramParameter(program, gl.ACTIVE_UNIFORMS); i++) {
      const {name} = gl.getActiveUniform(program, i);
      shader[name] = gl.getUniformLocation(program, name);
    }
  }

  const buffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ARRAY_BUFFER, model.data, gl.STATIC_DRAW);
  gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 16, 0);
  gl.vertexAttribPointer(1, 4, gl.UNSIGNED_BYTE, true, 16, 12);
  gl.enableVertexAttribArray(0);
  gl.enableVertexAttribArray(1);
  gl.enable(gl.DEPTH_TEST);

  const sun = islandCamera(-1.04, .89);
  const lightSpace = `
    uniform mat3 sun;
    vec3 shadowPosition(vec3 p) {
      vec3 s = sun * p;
      return vec3(s.xy / 8., -s.z / 14.);
    }`;
  const illumination = lightSpace + `
    uniform highp sampler2DShadow shadow;
    float sunlight(vec3 p) {
      vec3 s = shadowPosition(p) * .5 + .5;
      if (max(abs(s.x - .5), abs(s.y - .5)) > .499) return 1.;
      s.z -= .00055;
      float v = 0.;
      for (int k=0; k<8; ++k) {
        float a = float(k)*2.39996;
        vec2 offset = vec2(cos(a), sin(a))*sqrt(float(k))*.00053;
        v += texture(shadow, s + vec3(offset,0.));
      }
      return v * .125;
    }`;

  const depth = program(`
    layout(location=0) in vec3 position;
    ${lightSpace}
    void main(){ gl_Position = vec4(shadowPosition(position), 1.); }
  `, 'void main(){}');
  const scene = program(`
    layout(location=0) in vec3 position;
    layout(location=1) in vec4 color;
    uniform vec4 pose;
    uniform float bank;
    uniform mat3 camera;
    uniform vec3 frame;
    uniform float mirror;
    out vec3 world;
    out vec4 paint;
    void main() {
      float c = cos(pose.w), s = sin(pose.w);
      vec3 v = position;
      v.xy = mat2(cos(bank),sin(bank),-sin(bank),cos(bank))*v.xy;
      v.xz = mat2(c,-s,s,c)*v.xz;
      world = v + pose.xyz;
      vec3 p = camera * vec3(world.x, mirror*world.y, world.z);
      gl_Position = vec4((p.xy - vec2(0.,frame.z))*2./frame.xy, -p.z/20., 1.);
      paint = vec4(color.bgr, color.a*255.);
    }
  `, `
    ${illumination}
    uniform float night;
    uniform float mirror;
    uniform highp sampler3D volume;
    uniform float time;
    in vec4 paint;
    in vec3 world;
    out vec4 frag;
    float occlusion(vec3 p, vec3 n) {
      vec3 v = vec3(.5,0.,.5) + p/vec3(16.,8.,16.);
      vec3 step = n/vec3(16.,8.,16.);
      float near = textureLod(volume, v+step*.209, 1.2).r;
      float far = textureLod(volume, v+step*.435, 2.3).r;
      float distant = textureLod(volume, v+step*.84, 3.35).r;
      return clamp(1.04 - near*.64 - far*.71 - distant*.53, .39, 1.);
    }
    float glowAt(vec3 d) { return 1./(1.+dot(d,d)*3.3); }
    void main() {
      vec3 n = normalize(cross(dFdx(world), dFdy(world)));
      if (world.y < -.001) discard;
      float diffuse = max(0., (sun*n).z);
      float light = diffuse * (mirror > 0. ? sunlight(world+n*.014) : .8);
      float ao = mirror > 0. ? occlusion(world,n) : 1.;
      vec3 sky = vec3(.51, .60, .68) + n.y*.177;
      vec3 bounce = max(0., n.x)*vec3(.14, .083, .038);
      vec3 lit = paint.rgb * ((sky + bounce)*ao + vec3(.648,.568,.428)*light*(.6+.4*ao));
      lit += .045 * vec3(.58,.89,.94) * (1.-light);
      lit = mix(lit, vec3(.088,.258,.277), .22*(1.-smoothstep(0.,.26,world.y)));
      vec3 blue = paint.rgb * (vec3(.16,.31,.56) + vec3(.27,.324,.423)*light + .106*n.y)*ao;
      float lanterns = glowAt(world-vec3(-1.46,2.2,1.13)) + glowAt(world-vec3(1.69,3.95,-.39))
        + glowAt(world-vec3(2.86,1.6,3.31)) + glowAt(world-vec3(-5.18,1.64,3.75));
      blue += lanterns * vec3(.82,.39,.103) * (.27 + paint.rgb);
      blue += .17 * max(0.,-n.x+n.y*.26) * vec3(.23,.56,.79);
      vec3 color = mix(lit, blue, night);
      if (paint.a > 1.5) {
        float streak = sin(world.y*22.+world.x*4.-world.z*17.+time*4.);
        color = paint.rgb * mix(vec3(1.),vec3(.25,.77,.93),night) + streak*.03;
      } else if (paint.a > .5) color = mix(color, vec3(1.,.665,.155) + paint.r*.277, night);
      if (mirror < 0.) color = mix(color, vec3(.12,.39,.42), .22);
      frag = vec4(color, 1.);
    }
  `);
  const sea = program(`
    uniform mat3 camera;
    uniform vec3 frame;
    out vec2 uv;
    out vec3 coord;
    void main() {
      uv = vec2(gl_VertexID == 1 ? 2. : 0., gl_VertexID == 2 ? 2. : 0.);
      vec2 screen = (uv-.5)*frame.xy + vec2(0.,frame.z);
      vec3 p = vec3(screen, -screen.y * camera[1].y / camera[1].z);
      coord = transpose(camera)*p;
      gl_Position = vec4(uv*2.-1., -p.z/20., 1.);
    }
  `, `
    ${illumination}
    uniform float night;
    uniform float time;
    uniform sampler2D reflected;
    uniform vec3 vessel;
    uniform vec2 trainPosition;
    in vec2 uv;
    in vec3 coord;
    out vec4 frag;
    float noise(vec2 p) {
      vec3 q = fract(vec3(p.xyx)*.1031);
      q += dot(q,q.yzx+33.33);
      return fract((q.x+q.y)*q.z);
    }
    void main() {
      vec2 xy = coord.xz;
      float radius = length((xy+vec2(0.,.4))*vec2(.8, 1.));
      float strength = 1.-smoothstep(5.1,7.92, radius);
      strength *= 1.-smoothstep(.319,.55,length((uv-.5)*vec2(.91,.96)));
      strength *= smoothstep(0.,.15,min(uv.x,1.-uv.x))*smoothstep(0.,.124,uv.y);
      if (strength<.002) discard;
      float v = uv.y*290.;
      float ripple = sin(xy.x*3. + 1.7*time + v) + sin(v*.74 - 1.35*time + xy.y);
      vec2 wave = vec2(sin(v*3.+time*.7), ripple)*.004;
      vec4 island = texture(reflected, clamp(uv+wave,.001,.999));
      vec3 base = mix(vec3(.192,.695,.709),vec3(.627,.864,.846),smoothstep(4.,7.5,radius));
      base = mix(base, vec3(.066,.36,.47), night);
      base *= .76 + .24 * sunlight(coord);
      base = mix(base, island.rgb, island.a * (.36 + ripple*.04));
      // Reflections from the two trains cross the viaduct half a lap apart.
      if (night > .0) {
        float d = min(length(xy-trainPosition), length(xy+trainPosition));
        float platform = max(0.,1. - abs(length(xy*vec2(.81,1.))-4.98)*1.3);
        base += night * platform * (1. - smoothstep(1., 2.66, d)) * vec3(.25,.18,.086) * (.74+ripple*.17);
        vec2 light = xy-vec2(-5.19,3.75);
        vec2 beam = vec2(cos(time*.74),sin(time*.74));
        float sweep = pow(max(0.,dot(normalize(light),beam)), 54.);
        base += night * vec3(1.,.55,.19) * (.44+.42*sweep) / (1.+2.2*dot(light,light));
      }
      vec2 fromBoat = xy-vessel.xz;
      float wake = abs(length(fromBoat * mat2(.56,-.83,.83,.56) * vec2(1.,.46)) - .32 + ripple*.014);
      base += (1.-smoothstep(.005,.031,wake))*(.27-.15*night);
      float edge = radius + .091*sin(xy.x*4.) + .132*cos(xy.y*2.) + .025*ripple;
      float line = 1. - smoothstep(.01,.048,abs(fract(edge*1.25-time*.095)-.5));
      base += line * (.132-.08*night) * (1.-smoothstep(4.4,6.2,edge));
      vec2 cells = vec2(uv.x*46. + ripple*.05, uv.y*142.);
      vec2 offset = fract(cells)-.5;
      float sparkle = smoothstep(.92,1., noise(floor(cells))) * (1.-smoothstep(.02,.11,abs(offset.y)));
      sparkle *= (1.-smoothstep(.13,.49,abs(offset.x))) * (.53+.47*cos(time*1.7+v));
      base += sparkle * (.89-.51*night);
      frag = vec4(base + ripple*.009, strength);
    }
  `);

  // Link all three shaders before asking for results. While the GPU compiles,
  // the browser can show the poster and respond to navigation.
  const volume = islandOcclusion(model);
  if (parallel) {
    const ready = shader => gl.getProgramParameter(shader.program, parallel.COMPLETION_STATUS_KHR);
    while (![depth, scene, sea].every(ready)) {
      await new Promise(requestAnimationFrame);
      if (gl.isContextLost()) return;
    }
  }
  activate(depth);
  const shadow = gl.createTexture();
  gl.activeTexture(gl.TEXTURE0);
  gl.bindTexture(gl.TEXTURE_2D, shadow);
  gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, 2048, 2048);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE);
  const shadowMap = gl.createFramebuffer();
  gl.bindFramebuffer(gl.FRAMEBUFFER, shadowMap);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, shadow, 0);
  gl.drawBuffers([gl.NONE]);
  gl.readBuffer(gl.NONE);
  gl.viewport(0, 0, 2048, 2048);
  gl.clear(gl.DEPTH_BUFFER_BIT);
  gl.enable(gl.POLYGON_OFFSET_FILL);
  gl.polygonOffset(2, 2);
  gl.uniformMatrix3fv(depth.sun, false, sun);
  gl.drawArrays(gl.TRIANGLES, model.parts.land.start, model.parts.land.count);
  gl.disable(gl.POLYGON_OFFSET_FILL);

  gl.activeTexture(gl.TEXTURE2);
  gl.bindTexture(gl.TEXTURE_3D, gl.createTexture());
  gl.texImage3D(gl.TEXTURE_3D, 0, gl.R8, 128, 64, 128, 0, gl.RED, gl.UNSIGNED_BYTE, volume);
  gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  gl.generateMipmap(gl.TEXTURE_3D);

  activate(scene);
  gl.uniformMatrix3fv(scene.sun, false, sun);
  gl.uniform1i(scene.volume, 2);

  // Cache the static reflection at a lower resolution than the moving surface.
  const reflection = gl.createFramebuffer();
  gl.bindFramebuffer(gl.FRAMEBUFFER, reflection);
  gl.activeTexture(gl.TEXTURE1);
  const reflected = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, reflected);
  gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8, 640, 480);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, reflected, 0);
  const z = gl.createRenderbuffer();
  gl.bindRenderbuffer(gl.RENDERBUFFER, z);
  gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT16, 640, 480);
  gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, z);

  activate(sea);
  gl.uniform1i(sea.reflected, 1);
  gl.uniformMatrix3fv(sea.sun, false, sun);

  function draw(name, x = 0, y = 0, z = 0, angle = 0, bank = 0) {
    const {start, count} = model.parts[name];
    gl.uniform4f(scene.pose, x, y, z, angle);
    gl.uniform1f(scene.bank, bank);
    gl.drawArrays(gl.TRIANGLES, start, count);
  }
  function view(shader, camera, frame, night) {
    gl.useProgram(shader.program);
    gl.uniformMatrix3fv(shader.camera, false, camera);
    gl.uniform3fv(shader.frame, frame);
    gl.uniform1f(shader.night, night);
  }
  // Integrate the ellipse by distance to keep couplers evenly spaced on bends.
  function train(name, t) {
    for (let i = 0; i < 4; i++) {
      draw(name, ...model.track(t));
      for (let j=0; j<4; j++) {
        const a = t - .027;
        t -= .286 / Math.hypot(5.8*Math.cos(a), 4.67*Math.sin(a));
      }
    }
  }
  const satellite = [-3.7, 5.68, -1.09];
  model.marks.jev = [satellite[0], satellite[1]+.6, satellite[2]];
  return function render(camera, frame, night, time, changed) {
    if (changed) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, reflection);
      gl.viewport(0,0,640,480);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      view(scene, camera, frame, night);
      gl.uniform1f(scene.mirror, -1);
      draw('land');
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    }
    gl.viewport(0,0,canvas.width,canvas.height);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    view(scene, camera, frame, night);
    gl.uniform1f(scene.mirror, 1);
    gl.uniform1f(scene.time, time);
    draw('land');
    train('train', .232 + time*.175);
    train('local', .232 + time*.175 + Math.PI);
    const boat = [1.47+Math.sin(time*.12)*.32, Math.sin(time*1.07)*.025, 6.11];
    draw('boat', ...boat, .97, .034*Math.sin(time));
    draw('satellite', satellite[0], satellite[1]+Math.sin(time*.55)*.073, satellite[2], Math.atan2(-camera[6],camera[0])-.53, .31);
    for (let i=0; i<5; i++) {
      const a = time*.18 + i*.14;
      draw('gull', 4.23*Math.cos(a) + i*.28, 4.69-i*.224 + Math.sin(a*4)*.165,
        Math.sin(a)*3.55, -a, Math.cos(i+time)*.16);
    }
    view(sea, camera, frame, night);
    gl.uniform1f(sea.time, time);
    gl.uniform3fv(sea.vessel, boat);
    const [x,,z] = model.track(-.066 + time*.175);
    gl.uniform2f(sea.trainPosition, x, z);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
}
