'use strict';

// All dimensions use the same 552-unit square as the screen overlay in index.html.
const consolePose = {pitch: .31, yaw: -.41, roll: .165};
const focalLength = 1340;

function projectFace(matrix) {
  const [a,b,c,d,e,f,g,h,i] = matrix;
  // CSS scales the square to its final size after projecting the front face at z = 23.
  return `perspective(${focalLength}px) matrix3d(${a},${b},${c},0,${d},${e},${f},0,${g},${h},${i},0,0,0,0,1) translateZ(23px)`;
}

function consoleMesh() {
  const vertices = [], indices = [];
  const blue = 0, seam = 1, glass = 2, graphite = 3, orange = 4, pearl = 5, inset = 6, metal = 7;

  function rounded(w, h, r, segments = 14) {
    const edge = [];
    for (let side = 0; side < 4; side++) {
      const x = (side === 0 || side === 3 ? 1 : -1) * (w/2-r);
      const y = (side < 2 ? 1 : -1) * (h/2-r);
      for (let k = 0; k <= segments; k++) {
        const t = (side+k/segments)*Math.PI/2;
        const nx = Math.cos(t), ny = Math.sin(t);
        edge.push([x+r*nx,y+r*ny,nx,ny]);
      }
    }
    return edge;
  }

  function cross() {
    const edge = [];
    for (let side = 0; side < 4; side++) {
      const x = Math.cos(side*Math.PI/2), y = Math.sin(side*Math.PI/2);
      for (const [cx,cy,r] of [[47,12,5],[23,23,-6],[12,47,5]]) {
        for (let k = 0; k <= 7; k++) {
          const t = (r > 0 ? k : 7-k)*Math.PI/14;
          const nx = Math.cos(t), ny = Math.sin(t);
          const u = cx+r*nx, v = cy+r*ny;
          edge.push([u*x-v*y,v*x+u*y,nx*x-ny*y,ny*x+nx*y]);
        }
      }
    }
    return edge;
  }

  // Sweep a rounded bevel along the outline. Both shell halves have a curved
  // back edge. The thinner controls disappear into the casing at their base.
  function part(edge, x, y, back, front, bevel, material, angle = 0, bottom = 0, key = 0) {
    const c = Math.cos(angle), s = Math.sin(angle);
    const n = edge.length;
    function vertex(u,v,z,nx,ny,nz) {
      vertices.push(x+c*u-s*v, y+s*u+c*v, z, c*nx-s*ny, s*nx+c*ny, nz, material, key);
    }
    let previous;
    function ring(offset, z, t) {
      const start = vertices.length/8;
      const m = Math.cos(t);
      for (const [u,v,nx,ny] of edge) vertex(u-offset*nx,v-offset*ny,z,m*nx,m*ny,Math.sin(t));
      if (previous !== undefined) {
        for (let a=0; a<n; a++) {
          const b = (a+1)%n;
          indices.push(previous+a,previous+b,start+a, previous+b,start+b,start+a);
        }
      }
      previous = start;
    }
    if (bottom) {
      for (let j=0; j<7; j++) {
        const t = (j-7)*Math.PI/14;
        ring(bottom*(1-Math.cos(t)),back+bottom*(1+Math.sin(t)),t);
      }
    }
    ring(0,back+bottom,0);
    for (let j=0; j<=7; j++) {
      const t = j*Math.PI/14;
      ring(bevel*(1-Math.cos(t)),front-bevel*(1-Math.sin(t)),t);
    }
    const center = vertices.length/8;
    vertex(0,0,front,0,0,1);
    for (let i=0; i<n; i++) indices.push(center,previous+i,previous+(i+1)%n);
  }

  part(rounded(397,412,39),0,0,-33,-6,3,blue,0,14);
  part(rounded(395,410,38),0,0,-7,-3.5,1,seam);
  part(rounded(400,416,39),0,0,-4,20,9,blue,0,2.8);
  part(rounded(372,226,24),0,-80,17,21.2,2,seam);
  part(rounded(369,223,23),0,-80,20,23,2.1,glass);

  part(rounded(128,128,64),-115,113,18,21,2.3,inset);
  part(cross(),-115,113,20,36,4.3,graphite,0,0,1);
  part(rounded(149,73,36.5),109,109,18,21,2.4,inset,-.54);
  for (const [x,y,material,key] of [[77,128,pearl,2],[141,90,orange,3]]) {
    part(rounded(60,60,30),x,y,20,22.5,1.5,seam);
    part(rounded(54,54,27),x,y,21,36,5,material,0,0,key);
  }
  part(rounded(45,20,10),-7,146,18,21.8,1.4,seam);
  part(rounded(40,15,7.5),-7,146,20,26,3,graphite,0,0,4);

  // Shoulder switches, volume rocker and bottom USB socket.
  for (const x of [-115,115]) part(rounded(89,14,6),x,-207,-22,-6,5,graphite,0,4);
  part(rounded(13,38,5),198,-128,-18,-4,4,orange,0,4);
  part(rounded(12,73,5),198,-45,-18,-4,4,graphite,0,4);
  part(rounded(39,4,1.8),0,206.2,-15,-3,3,seam,0,3);
  part(rounded(25,3,1.4),0,207.3,-10,-8,.9,metal);
  for (let i=0; i<5; i++) part(rounded(5,4,2,5),98+i*11,205.5,-14,-6,1.8,seam,0,2);

  return {vertices: new Float32Array(vertices), indices: new Uint16Array(indices)};
}

// The contact shadows, speaker perforations and printed details share one texture.
// The screen itself uses a separate HTML video layer so playback costs no WebGL frames.
function consolePrint() {
  const sheet = document.createElement('canvas');
  sheet.width = sheet.height = 1536;
  const c = sheet.getContext('2d');
  c.scale(3,3);
  c.translate(256,256);
  function shape(x,y,w,h,r,color,angle=0) {
    c.save();
    c.translate(x,y);
    c.rotate(angle);
    c.fillStyle = color;
    c.beginPath();
    c.roundRect(-w/2,-h/2,w,h,r);
    c.fill();
    c.restore();
  }
  function shade(x,y,w,h,r,angle=0) {
    c.save();
    c.shadowColor = '#010320fc';
    c.shadowBlur = 17;
    c.shadowOffsetX = 6;
    c.shadowOffsetY = 12;
    shape(x,y,w,h,r,'#030723',angle);
    c.restore();
  }
  shade(0,-80,367,221,22);
  shade(-115,113,123,123,61);
  shade(109,109,145,69,34,-.54);
  shade(-7,146,43,18,9);
  shape(0,-80,369,223,23,'#10111a');
  shape(0,-84,347,197,12,'#03040a');
  shape(-115,113,128,128,64,'#0e219a');
  shape(109,109,149,73,36.5,'#1527a1',-.54);
  for (const [x,y] of [[77,128],[141,90]]) shade(x,y,60,60,30);
  shade(-115,113,104,34,5);
  shade(-115,113,34,104,5);
  c.clearRect(-166,97,102,32);
  c.clearRect(-131,62,32,102);
  for (const [x,y,symbol] of [[77,128,'B'],[141,90,'A']]) {
    c.save();
    c.beginPath();
    c.arc(x,y,27,0,2*Math.PI);
    c.clip();
    c.clearRect(x-27,y-27,54,54);
    c.restore();
    c.font = 'bold 23px Arial';
    c.textAlign = 'center';
    c.fillStyle = '#ffffff99';
    c.fillText(symbol,x,y+9.5);
    c.fillStyle = x===77 ? '#383b4c' : '#982a00';
    c.fillText(symbol,x,y+8);
  }
  c.save();
  c.translate(-115,113);
  for (let i=0; i<4; i++) {
    c.rotate(Math.PI/2);
    c.fillStyle = '#090c18';
    c.beginPath();
    c.moveTo(43,0); c.lineTo(34,-7); c.lineTo(34,7); c.fill();
    c.strokeStyle = '#626573';
    c.lineWidth = .8;
    c.stroke();
  }
  const center = c.createRadialGradient(2,5,0,0,0,12);
  center.addColorStop(0,'#464959');
  center.addColorStop(.87,'#11141d');
  center.addColorStop(1,'#4e5463');
  shape(0,0,24,24,12,center);
  c.restore();
  c.clearRect(-25,140,36,12);
  for (const x of [-9.5,-4.5]) shape(x,146,2.2,6.8,1,'#eef3ff');

  for (let column=0; column<8; column++) {
    for (let row=0; row<4; row++) {
      if ((row===0 || row===3) && (column===0 || column===7)) continue;
      const x=118+column*7, y=154+row*7;
      shape(x,y+.94,3.85,3.9,2,'#a2bcfcac');
      shape(x,y,3.8,3.8,2,'#080f4f');
      shape(x,y-.56,2.7,2.5,1.4,'#03071e');
    }
  }
  c.fillStyle='#f2f6ff';
  c.font='italic 900 15px Arial';
  c.fillText('JZ', -6, 26);
  for (const [i,color] of ['#456cff','#a7bcff','#f2f6ff'].entries()) shape(9+i*4,21,2.5,9,.3,color,.45);
  c.save();
  c.shadowColor='#a3ffb4';
  c.shadowBlur=14;
  shape(-159,21,4.8,4.8,2.4,'#91ffb0');
  c.restore();
  return sheet;
}

async function createConsole(canvas) {
  const viewer = await createViewer(canvas, `
    layout(location=0) in vec3 position;
    layout(location=1) in vec3 normal;
    layout(location=2) in float kind;
    layout(location=3) in float key;
    uniform mat3 pose;
    uniform float pressed;
    out vec3 N, P, object;
    flat out int material;
    void main(){
      object = position;
      vec3 point = position;
      if(key == pressed) point.z -= 3.8;
      P = pose*point;
      N = pose*normal;
      material = int(kind);
      gl_Position = vec4(P.x/276.,-P.y/276.,-P.z/500.,1.-P.z/${focalLength}.);
    }`, `
    uniform sampler2D decals;
    uniform mat3 pose;
    in vec3 P, N, object;
    flat in int material;
    out vec4 color;

    float grain(vec2 p){
      return fract(52.982 * fract(dot(p, vec2(.06711,.00584))))-.5;
    }

    void main(){
      vec3 n = normalize(N);
      vec3 V = normalize(vec3(0,0,1340)-P);
      vec3 light = normalize(vec3(-.48,-.83,.79));
      float soft = .5+.5*dot(n,light);
      vec3 R = reflect(-V,n);
      float front = dot(n,pose[2]);
      float fresnel = pow(1.-max(0., dot(n,V)),3.);
      float spec = max(0.,dot(R,light));
      float textureNoise = grain(gl_FragCoord.xy);
      float edge = pow(max(0.,dot(R, normalize(vec3(.93,-.17,-.29)))),18.);
      float strip = pow(max(0.,dot(R, normalize(vec3(.21,-.85,-.43)))),11.);
      float shine = .11*pow(spec,14.) + .18*pow(spec,98.) + .41*edge + .52*strip;
      vec4 ink = texture(decals,object.xy/512.+.5);
      vec3 base = vec3(.117,.255,.987);
      if(material == 1) base = vec3(.042,.052,.109);
      if(material == 2) base = vec3(.069,.073,.1);
      if(material == 3) base = vec3(.156,.159,.194);
      if(material == 4) base = vec3(1.,.307,.018);
      if(material == 5) base = vec3(.887,.893,.853);
      if(material == 6) base = vec3(.102,.187,.74);
      if(material == 7) base = vec3(.65,.68,.75);

      vec3 col = base*(.19+.85*soft+(-P.x-P.y)*.00046);
      if(material==0) {
        col.r += (1.-soft)*.04;
        col += vec3(.026,.048,.085) * max(0., -n.y);
        col *= 1.-.24*(1.-smoothstep(-32.,1.,object.z));
        if(object.z < -5.) col *= .78;
        if(object.z > 19.9) col = mix(col,ink.rgb,ink.a);
      }
      if(material==6) col = mix(col,ink.rgb, ink.a * smoothstep(.32,1.,front));
      if(material==2) {
        col = mix(col,ink.rgb, ink.a);
        col += vec3(.04,.044,.063)*(1.-smoothstep(-150.,110.,P.x+.57*P.y));
      }
      if(material>=3 && material<=5){
        col *= .57+.43*smoothstep(21.,35.,object.z);
        if(object.z > 25.9 && front>.96) col=mix(col,ink.rgb,ink.a);
      }
      if(material==3) shine *= .67;
      if(material==0) shine *= .76;
      if(material==2) shine *= .54;
      if(material==4 || material==5) shine *= .51;
      col += vec3(1.,1.,1.)*shine + vec3(.29,.38,.56)*fresnel;
      col += textureNoise * (material==2 ? .008 : .043);
      color = vec4(col,1.);
    }`);
  if (!viewer) return;
  const {gl,uniforms} = viewer;
  const {vertices,indices} = consoleMesh();
  gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER,vertices,gl.STATIC_DRAW);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer());
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,indices,gl.STATIC_DRAW);
  for (const [i,size,offset] of [[0,3,0],[1,3,12],[2,1,24],[3,1,28]]) {
    gl.vertexAttribPointer(i,size,gl.FLOAT,false,32,offset);
    gl.enableVertexAttribArray(i);
  }
  gl.enable(gl.DEPTH_TEST);
  viewer.texture(consolePrint());
  return function draw(pose,pressed) {
    viewer.resize(1.5);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.uniformMatrix3fv(uniforms.pose,false,pose);
    gl.uniform1f(uniforms.pressed,pressed || -1);
    gl.drawElements(gl.TRIANGLES,indices.length,gl.UNSIGNED_SHORT,0);
  };
}

function arcadeView(canvas, pause) {
  const scene = canvas.parentElement;
  const chassis = $('.chassis');
  const face = $('.face');
  const video = $('video', face);
  let draw, pressed, frame, preview;
  let pose = {...consolePose};
  let target = {...pose};
  let drag;

  function render() {
    const matrix = rotation(pose.pitch, pose.yaw, pose.roll);
    face.style.transform = projectFace(matrix);
    draw?.(matrix,pressed);
  }

  function resize() {
    chassis.style.transform = 'scale(' + canvas.clientWidth/552 + ')';
    render();
  }

  function settle() {
    frame = 0;
    let moving = false;
    for (const key of ['pitch','yaw','roll']) {
      const delta = target[key]-pose[key];
      if (Math.abs(delta)<.001 || reducedMotion.matches) pose[key] = target[key];
      else {
        pose[key] += delta*.18;
        moving = true;
      }
    }
    render();
    if (moving) frame = requestAnimationFrame(settle);
  }

  function tilt(pitch=consolePose.pitch,yaw=consolePose.yaw,roll=consolePose.roll) {
    if (!draw) return;
    target = {pitch: Math.max(-.58,Math.min(.68,pitch)), yaw: Math.max(-.9,Math.min(.9,yaw)),roll};
    if (!frame) frame = requestAnimationFrame(settle);
  }

  function select(id) {
    const {label,demo} = places[id];
    for (const link of [$('.key-a'),$('.screen')]) {
      link.href = demo;
      link.title = 'Play ' + label;
      link.setAttribute('aria-label',link.title);
    }
    video.pause();
    video.poster = 'assets/previews/' + id + '.webp';
    video.removeAttribute('src');
    video.load();
    preview = 'assets/previews/' + id + '.mp4';
  }

  function play(active) {
    if (!active) {
      video.pause();
      return;
    }
    if (!video.hasAttribute('src')) video.src = preview;
    video.play().catch(error => {
      // A switch to another preview interrupts the previous play request.
      if (error.name !== 'AbortError') pause(true);
    });
  }

  function key(name) {
    if (name === 'Home') tilt();
    else if (name === 'ArrowUp' || name === 'ArrowDown') tilt(target.pitch + (name === 'ArrowUp' ? .13 : -.13),target.yaw);
    else return false;
    return true;
  }

  canvas.addEventListener('pointerdown',event => {
    if (!draw) return;
    drag = {x:event.clientX, y:event.clientY, ...pose};
    canvas.setPointerCapture(event.pointerId);
  });
  scene.addEventListener('pointermove',event => {
    if (drag) {
      const x = (event.clientX-drag.x)/canvas.clientWidth;
      const y = (event.clientY-drag.y)/canvas.clientWidth;
      tilt(drag.pitch-2*y,drag.yaw+2.8*x);
    } else if (event.pointerType === 'mouse' && !reducedMotion.matches) {
      const rect = canvas.getBoundingClientRect();
      const x = (event.clientX-rect.left)/rect.width-.5;
      const y = (event.clientY-rect.top)/rect.height-.5;
      tilt(consolePose.pitch-.21*y, consolePose.yaw+.25*x, consolePose.roll+.05*x);
    }
  });
  canvas.addEventListener('lostpointercapture', () => {
    drag = null;
    tilt();
  });
  scene.addEventListener('pointerleave', () => { if (!drag) tilt(); });
  for (const button of $$('[data-key]')) {
    button.addEventListener('pointerdown',() => {
      pressed = +button.dataset.key;
      render();
    });
  }
  function release() {
    if (!pressed) return;
    pressed = 0;
    render();
  }
  window.addEventListener('pointerup',release);
  window.addEventListener('pointercancel',release);

  // The still has the identical pose, so its video and controls also work without WebGL.
  resize();
  chassis.hidden = false;
  createConsole(canvas).then(renderer => {
    if (!renderer) {
      canvas.setAttribute('aria-label','Handheld. Use left and right to change games or Space to pause.');
      return;
    }
    draw = renderer;
    resize();
    scene.classList.add('ready');
  }).catch(console.warn);
  canvas.addEventListener('webglcontextlost', () => {
    draw = null;
    scene.classList.remove('ready');
    pose = {...consolePose};
    render();
  });
  return {select, play, resize, key};
}
