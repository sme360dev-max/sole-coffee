/**
 * The hero cup's latte ripple: the same cut-out, drawn through a tiny hand-written WebGL
 * shader. Over the foam (an ellipse mask in the image's own coordinates) the pointer sets off a
 * soft radial wobble that fades about 1.2s after the pointer stops; the cup, saucer and handle
 * are never displaced. No library. If WebGL or the image fails, nothing changes: the plain
 * image stays.
 */

/** the foam, in the image's UV space (centre, radii), measured on hero-cappuccino */
const FOAM = { cx: 0.492, cy: 0.256, rx: 0.292, ry: 0.208 };
const FADE_MS = 1200;

const VERT = `
attribute vec2 p;
varying vec2 uv;
void main() {
  uv = vec2(p.x * 0.5 + 0.5, 0.5 - p.y * 0.5);
  gl_Position = vec4(p, 0.0, 1.0);
}`;

const FRAG = `
precision mediump float;
varying vec2 uv;
uniform sampler2D tex;
uniform vec2 ptr;
uniform float amp;
uniform float time;
uniform float aspect;
uniform vec4 foam;
void main() {
  // the foam mask: 1 inside the ellipse, feathered to 0 well before the rim
  float e = length((uv - foam.xy) / foam.zw);
  float mask = 1.0 - smoothstep(0.72, 1.0, e);
  vec2 d = (uv - ptr) * vec2(aspect, 1.0);
  float r = length(d);
  // a gentle travelling ring: small, damped with distance, fading with amp
  float wave = sin(r * 70.0 - time * 6.0) * exp(-r * 11.0) * amp * mask;
  vec2 dir = r > 0.0001 ? d / r : vec2(0.0);
  vec2 shifted = uv + dir * vec2(1.0 / aspect, 1.0) * wave * 0.008;
  vec4 c = texture2D(tex, shifted);
  // a touch of light on the crests (premultiplied: scale by alpha)
  c.rgb += wave * 0.07 * c.a;
  gl_FragColor = c;
}`;

export type Ripple = {
  /** move the pointer over the canvas (client coordinates); returns true when it is over the foam */
  point(clientX: number, clientY: number): boolean;
  /** draw a frame; returns true while the ripple is still fading */
  frame(now: number): boolean;
  destroy(): void;
};

function shader(gl: WebGLRenderingContext, type: number, source: string) {
  const s = gl.createShader(type);
  if (!s) return null;
  gl.shaderSource(s, source);
  gl.compileShader(s);
  return gl.getShaderParameter(s, gl.COMPILE_STATUS) ? s : null;
}

/** Builds the ripple over `img` (in `host`), once its image has loaded. Resolves null on any failure. */
export async function createRipple(host: HTMLElement, img: HTMLImageElement): Promise<Ripple | null> {
  const source = new Image();
  source.decoding = "async";
  source.src = img.currentSrc || img.src;
  try {
    await source.decode();
  } catch {
    return null;
  }

  const canvas = document.createElement("canvas");
  canvas.setAttribute("aria-hidden", "true");
  canvas.dataset.ripple = "";
  const gl = canvas.getContext("webgl", { premultipliedAlpha: true, alpha: true, antialias: false });
  if (!gl) return null;
  const vs = shader(gl, gl.VERTEX_SHADER, VERT);
  const fs = shader(gl, gl.FRAGMENT_SHADER, FRAG);
  const program = gl.createProgram();
  if (!vs || !fs || !program) return null;
  gl.attachShader(program, vs);
  gl.attachShader(program, fs);
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
  gl.useProgram(program);

  const buffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(program, "p");
  gl.enableVertexAttribArray(loc);
  gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);

  const texture = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);

  const u = (name: string) => gl.getUniformLocation(program, name);
  const uPtr = u("ptr");
  const uAmp = u("amp");
  const uTime = u("time");
  const uAspect = u("aspect");
  gl.uniform4f(u("foam"), FOAM.cx, FOAM.cy, FOAM.rx, FOAM.ry);
  gl.uniform1i(u("tex"), 0);

  // size the canvas to the image as shown (capped at 2x), and keep it so on resize
  const size = () => {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const w = Math.max(1, Math.round(img.clientWidth * dpr));
    const h = Math.max(1, Math.round(img.clientHeight * dpr));
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
      gl.viewport(0, 0, w, h);
    }
    gl.uniform1f(uAspect, img.clientWidth / Math.max(1, img.clientHeight));
  };
  const resize = new ResizeObserver(size);
  resize.observe(img);
  size();

  const state = { x: 0.5, y: 0.25, tx: 0.5, ty: 0.25, last: -Infinity, amp: 0 };
  const draw = (now: number) => {
    gl.uniform2f(uPtr, state.x, state.y);
    gl.uniform1f(uAmp, state.amp);
    gl.uniform1f(uTime, now / 1000);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  };
  draw(performance.now());
  // straight after the picture, so the steam stays on top
  const picture = img.closest("picture");
  if (picture) picture.after(canvas);
  else host.appendChild(canvas);
  host.setAttribute("data-rippling", "");

  return {
    point(clientX, clientY) {
      const r = canvas.getBoundingClientRect();
      const x = (clientX - r.left) / r.width;
      const y = (clientY - r.top) / r.height;
      const over = ((x - FOAM.cx) / FOAM.rx) ** 2 + ((y - FOAM.cy) / FOAM.ry) ** 2 < 1;
      if (over) {
        state.tx = x;
        state.ty = y;
        state.last = performance.now();
      }
      return over;
    },
    frame(now) {
      const since = now - state.last;
      const target = since < FADE_MS ? 1 - since / FADE_MS : 0;
      state.amp += (target - state.amp) * 0.12;
      state.x += (state.tx - state.x) * 0.2;
      state.y += (state.ty - state.y) * 0.2;
      const live = state.amp > 0.004 || target > 0;
      if (!live) state.amp = 0;
      draw(now);
      return live;
    },
    destroy() {
      resize.disconnect();
      canvas.remove();
      host.removeAttribute("data-rippling");
      gl.getExtension("WEBGL_lose_context")?.loseContext();
    },
  };
}
