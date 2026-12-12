'use strict';

// Return the same rotation for the device mesh, its HTML screen and the globe's pins.
// Coordinates are in CSS order, with positive z toward the viewer.
function rotation(pitch, yaw, roll = 0) {
  const a = Math.sin(pitch), b = Math.cos(pitch);
  const c = Math.sin(yaw), d = Math.cos(yaw);
  const e = Math.sin(roll), f = Math.cos(roll);
  return [
    f*d, e*d, -c,
    f*c*a-e*b, e*c*a+f*b, d*a,
    f*c*b+e*a, e*c*b-f*a, d*b
  ];
}

async function createViewer(canvas, vertex, fragment) {
  const gl = canvas.getContext('webgl2', {alpha: true, antialias: true});
  if (!gl) return;
  const parallel = gl.getExtension('KHR_parallel_shader_compile');
  const program = gl.createProgram();
  for (const [kind, source] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]]) {
    const shader = gl.createShader(kind);
    gl.shaderSource(shader, '#version 300 es\nprecision highp float;\n' + source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
    gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  if (parallel) {
    while (!gl.getProgramParameter(program, parallel.COMPLETION_STATUS_KHR)) {
      await new Promise(requestAnimationFrame);
    }
  }
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    throw new Error(gl.getProgramInfoLog(program) + gl.getAttachedShaders(program).map(s => gl.getShaderInfoLog(s)).join('\n'));
  }
  gl.useProgram(program);
  const uniforms = {};
  for (let i = 0; i < gl.getProgramParameter(program, gl.ACTIVE_UNIFORMS); i++) {
    const {name} = gl.getActiveUniform(program, i);
    uniforms[name] = gl.getUniformLocation(program, name);
  }

  function texture(image) {
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.generateMipmap(gl.TEXTURE_2D);
  }

  function resize(minScale = 1) {
    const size = Math.min(1440, Math.round(canvas.clientWidth * Math.max(minScale, Math.min(devicePixelRatio, 2))));
    if (size === canvas.width) return;
    canvas.width = canvas.height = size;
    gl.viewport(0, 0, size, size);
  }
  return {gl, uniforms, texture, resize};
}
