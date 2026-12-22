// The "console": draws the world into a small framebuffer with the PlayStation's
// habits (wobbling vertices, affine textures, 5-bit colour, ordered dither, vertex
// fog) and then shows that picture through a warm television tube.
import { m4 } from './math.js';
import { S } from './tex.js';
import { STRIDE } from './mesh.js';

const COMMON = `#version 300 es
precision highp float; precision highp int; precision mediump sampler2DArray;`;
const VS = COMMON + `
layout(location=0) in vec3 aP; layout(location=1) in vec2 aU; layout(location=2) in vec4 aN; layout(location=3) in vec4 aC; layout(location=4) in vec4 aX;
uniform mat4 uVP, uCV, uM; uniform vec2 uP0; uniform float uGrid, uSnap, uAffine, uTime, uExp, uScroll;
uniform vec3 uCam, uSun, uSunC, uAmb, uGnd, uFog, uFogS, uLamp, uHL, uHD, uTint; uniform vec2 uFogR; uniform float uHead, uGlow;
out vec3 vU; out vec3 vC; out vec4 vF; flat out float vL;
void main(){
  vec4 w = uM * vec4(aP, 1.); vec3 n = mat3(uM) * aN.xyz;
  float hi = floor(aX.w * .5 + .01); if (aX.w - hi * 2. > .5) { vec2 r = normalize(uCam.xz - w.xz + vec2(1e-4)); w.xyz += vec3(r.y, 0., -r.x) * aN.x * 63. * length(uM[0].xyz) + vec3(0., aN.y * 63., 0.); n = vec3(r.x * .5, .8, r.y * .5); }
  float sw = aX.z / 255.; w.xyz += sw * vec3(sin(uTime * 1.3 + w.x * .12 + w.z * .07), sin(uTime * .9 + w.x * .05) * .6, cos(uTime * 1.1 + w.z * .1)) * (uScroll > 0. ? 6. : 1.);
  vec4 c = uVP * w; 
  vec3 cv = (uCV * w).xyz;                                  // seen from between the eyes, so both eyes wobble together
  if (cv.z < -.2 && uSnap > 0.) { vec2 t = cv.xy / -cv.z; vec2 d = (floor(t / uGrid + .5) * uGrid - t); c.xy += d * uP0 * c.w * uSnap; }
  gl_Position = c;
  vec3 e = w.xyz - uCam; float dist = length(e); vec3 dir = e / max(dist, .01);
  float ex = aN.w * uExp, h = n.y * .5 + .5;
  vec3 l = (mix(uGnd, uAmb, h) + uSunC * max(dot(n, uSun), 0.)) * mix(.2, 1., ex) + uLamp * aC.a * mix(1.6, 1., ex);
  vec3 hd = w.xyz - uHL; float hl = length(hd); hd /= max(hl, .1);
  l += uHead * vec3(1., .88, .66) * smoothstep(.72, .985, dot(hd, uHD)) * max(.42, -dot(n, hd)) * 1.6 / (1. + hl * hl * .0011);
  vC = aC.rgb * 1.86 * l * uTint;
  float f = clamp((dist - uFogR.x) / (uFogR.y - uFogR.x), 0., 1.) * aX.y / 255.; f = f * (2. - f) * .55 + f * f * .45;
  vF = vec4(mix(uFog, uFogS, pow(max(dot(dir, uSun), 0.), 4.)) * mix(.35, 1., ex), f);
  float q = mix(1., max(c.w, 1.2), uAffine); vU = vec3(aU * q, q); vL = aX.x + hi * 256.;
}`;
const FS = cut => COMMON + `
in vec3 vU; in vec3 vC; in vec4 vF; flat in float vL; uniform sampler2DArray uT; uniform vec2 uDO; uniform float uGlow, uDither, uAlpha; out vec4 o;
const float B[16] = float[](-4.,0.,-3.,1.,2.,-2.,3.,-1.,-3.,1.,-4.,0.,3.,-1.,2.,-2.);
void main(){
  vec4 t = texture(uT, vec3(vU.xy / vU.z, vL), -.9);
  ${cut ? 'if (t.a < .3) discard;' : ''}
  vec3 c = t.a > .75 ? t.rgb * uGlow : min(t.rgb * vC, 1.);
  c = mix(c, vF.rgb, t.a > .75 ? vF.a * .8 : vF.a) * uAlpha;
  ivec2 p = ivec2(gl_FragCoord.xy + uDO) & 3;
  c = mix(c, floor(clamp(c * 255. + B[p.y * 4 + p.x], 0., 255.) / 8.) * 8. / 248., uDither); o = vec4(c, 1.);
}`;
const SKYVS = COMMON + `
layout(location=0) in vec3 aP; uniform mat4 uVP; uniform vec3 uCam, uZen, uMid, uFog, uFogS, uSun, uSunC; out vec3 vC;
void main(){ vec3 d = normalize(aP); vec4 c = uVP * vec4(uCam + d * 900., 1.); gl_Position = c.xyww;
  float h = d.y, s = max(dot(d, uSun), 0.); vec3 hor = mix(uFog, uFogS, pow(s, 4.));
  vC = h < .0 ? hor : h < .22 ? mix(hor, uMid, h / .22) : mix(uMid, uZen, min(1., (h - .22) / .5)); vC += uSunC * (pow(s, 24.) * .45 + pow(s, 5.) * .12); }`;
const SKYFS = COMMON + `
in vec3 vC; uniform vec2 uDO; uniform float uDither; out vec4 o; const float B[16] = float[](-4.,0.,-3.,1.,2.,-2.,3.,-1.,-3.,1.,-4.,0.,3.,-1.,2.,-2.);
void main(){ ivec2 p = ivec2(gl_FragCoord.xy + uDO) & 3; vec3 c = vC; c = mix(c, floor(clamp(c * 255. + B[p.y * 4 + p.x], 0., 255.) / 8.) * 8. / 248., uDither); o = vec4(c, 1.); }`;
const QVS = COMMON + `
uniform vec4 uR; uniform mat4 uMVP; uniform float u3D; out vec2 vP; void main(){ vec2 p = vec2(gl_VertexID & 1, gl_VertexID >> 1); vP = p; gl_Position = u3D > .5 ? uMVP * vec4(p * 2. - 1., 0., 1.) : vec4(uR.xy + p * uR.zw, 0., 1.); }`;
const TUBE = COMMON + `
precision mediump sampler2D; in vec2 vP; uniform sampler2D uI; uniform vec2 uRes, uView; uniform float uCrt, uFlat, uTime, uFade; out vec4 o;
vec3 px(vec2 uv){ vec2 p = uv * uRes, f = fract(p) - .5, w = max(fwidth(p), 1e-4); vec2 k = clamp((abs(f) - (.5 - w * .5)) / w, 0., .5) * sign(f); return textureLod(uI, (floor(p) + .5 + k) / uRes, 0.).rgb; }
void main(){
  vec2 uv = vP; vec3 c; float edge = 1.;
  if (uFlat > .5) {
    float a = uView.x / uView.y, A = 4. / 3.; vec2 q = (vP - .5) * (a > A ? vec2(a / A, 1.) : vec2(1., A / a)) * 1.03; vec2 r = q * (1. + uCrt * .16 * dot(q.yx, q.yx)); uv = r + .5;
    vec2 m = smoothstep(vec2(.5), vec2(.496), abs(r)); edge = m.x * m.y;
    vec2 g = clamp(uv, .04, .96); float dd = length(max(abs(r) - .5, 0.)); vec3 room = textureLod(uI, g, 5.).rgb * .32 * exp(-dd * 5.) * step(.004, dd);
    if (edge < .01) { o = vec4(room * uFade, 1.); return; }
    c = px(uv) * edge;
  } else c = px(uv);
  if (uCrt > 0.) {
    vec3 g = textureLod(uI, uv, 2.5).rgb * .55 + textureLod(uI, uv, 4.).rgb * .45; float lum = dot(c, vec3(.3, .6, .1));
    float s = .5 + .5 * cos(uv.y * uRes.y * 6.28318); c *= 1. - uCrt * (uFlat > .5 ? .34 : .13) * (1. - s) * (1. - lum * .55);
    if (uFlat > .5) { float m = mod(gl_FragCoord.x, 3.); c *= mix(vec3(1.), .92 + .16 * vec3(m < 1., m >= 1. && m < 2., m >= 2.), uCrt * .7); }
    c = c * (1. + uCrt * .10) + g * g * .32 * uCrt * vec3(1.12, .92, .74); c = mix(c, c * vec3(1.05, 1., .91) + vec3(.012, .006, .014), uCrt);
    if (uFlat > .5) { vec2 v = uv - .5; c *= 1. - dot(v, v) * .55 * uCrt; }
  }
  o = vec4(c * uFade, 1.);
}`;
const OVL = COMMON + `
precision mediump sampler2D; in vec2 vP; uniform sampler2D uI; uniform vec2 uRes; uniform float uSharp; out vec4 o;
void main(){ if (uSharp > 1.5) { o = vec4(texelFetch(uI, ivec2(vec2(1. - vP.x, vP.y) * uRes), 0).rgb, 1.); return; } vec2 uv = vec2(vP.x, 1. - vP.y); vec2 p = uv * uRes, f = fract(p) - .5, w = max(fwidth(p), 1e-4); vec2 k = clamp((abs(f) - (.5 - w * .5)) / w, 0., .5) * sign(f);
  vec4 t = uSharp > .5 ? texture(uI, (floor(p) + .5 + k) / uRes) : texelFetch(uI, ivec2(p), 0); if (t.a < .5) discard;
  if (uSharp > .5) { t.rgb *= .86 + .14 * cos(p.y * 6.283); t.rgb = t.rgb * 1.12 + .02; } o = vec4(t.rgb, 1.); }`;

export class Renderer {
  constructor(canvas) {
    const gl = this.gl = canvas.getContext('webgl2', { antialias: false, alpha: false, xrCompatible: true, powerPreference: 'high-performance' }); if (!gl) throw Error('This browser has no WebGL 2.');
    this.p = { op: this.prog(VS, FS(false)), cut: this.prog(VS, FS(true)), sky: this.prog(SKYVS, SKYFS), tube: this.prog(QVS, TUBE), ovl: this.prog(QVS, OVL) };
    this.opt = { grid: 1, affine: .8, snap: 1, dither: 1, crt: 1 }; this.targets = []; this.empty = gl.createVertexArray(); this.id = m4.create(); this.stats = { tris: 0, draws: 0 };
    const sp = [], si = []; const nu = 24, el = [-.35, -.05, 0, .06, .13, .22, .36, .55, .8, 1]; for (const e of el) for (let i = 0; i <= nu; i++) { const a = i / nu * 6.28318, r = Math.sqrt(1 - e * e); sp.push(Math.cos(a) * r, e, Math.sin(a) * r); } for (let j = 0; j + 1 < el.length; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i, b = a + nu + 1; si.push(a, a + 1, b + 1, a, b + 1, b); }
    this.sky = { vao: gl.createVertexArray(), n: si.length }; gl.bindVertexArray(this.sky.vao); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(sp), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(si), gl.STATIC_DRAW); gl.bindVertexArray(null);
  }
  prog(vs, fs) {
    const gl = this.gl, p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) { const h = gl.createShader(t); gl.shaderSource(h, s); gl.compileShader(h); if (!gl.getShaderParameter(h, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(h)); gl.attachShader(p, h); }
    gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(p));
    const u = {}; for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) { const a = gl.getActiveUniform(p, i); u[a.name] = [gl.getUniformLocation(p, a.name), a.type]; }
    return { p, set: o => { for (const k in o) { const q = u[k]; if (!q) continue; const v = o[k]; switch (q[1]) { case gl.FLOAT: gl.uniform1f(q[0], v); break; case gl.FLOAT_VEC2: gl.uniform2fv(q[0], v); break; case gl.FLOAT_VEC3: gl.uniform3fv(q[0], v); break; case gl.FLOAT_VEC4: gl.uniform4fv(q[0], v); break; case gl.FLOAT_MAT4: gl.uniformMatrix4fv(q[0], false, v); break; default: gl.uniform1i(q[0], v); } } }, u };
  }
  textures({ data, layers }) {
    const gl = this.gl; this.tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D_ARRAY, this.tex); gl.texStorage3D(gl.TEXTURE_2D_ARRAY, 5, gl.RGBA8, S, S, layers);
    let src = data, s = S; for (let l = 0; l < 5; l++) { gl.texSubImage3D(gl.TEXTURE_2D_ARRAY, l, 0, 0, 0, s, s, layers, gl.RGBA, gl.UNSIGNED_BYTE, src); const h = s >> 1, d = new Uint8Array(h * h * 4 * layers);
      // Mips keep the alpha code: holes and lights win by majority, never by blending.
      for (let k = 0; k < layers; k++) for (let y = 0; y < h; y++) for (let x = 0; x < h; x++) { const o = (k * h * h + y * h + x) * 4; let n = 0, r = [0, 0, 0], g = 0; for (const [a, b] of [[0, 0], [1, 0], [0, 1], [1, 1]]) { const i = (k * s * s + (y * 2 + b) * s + x * 2 + a) * 4; if (src[i + 3] > 60) { n++; if (src[i + 3] > 190) g++; for (let c = 0; c < 3; c++) r[c] += src[i + c]; } } if (n) for (let c = 0; c < 3; c++) d[o + c] = r[c] / n; d[o + 3] = n < 2 ? 0 : g * 2 >= n ? 255 : 128; } src = d; s = h; }
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.NEAREST_MIPMAP_NEAREST], [gl.TEXTURE_MAG_FILTER, gl.NEAREST], [gl.TEXTURE_WRAP_S, gl.REPEAT], [gl.TEXTURE_WRAP_T, gl.REPEAT]]) gl.texParameteri(gl.TEXTURE_2D_ARRAY, k, v);
  }
  upload(mesh) {
    if (!mesh.idx.length) return null; const gl = this.gl, vao = gl.createVertexArray(), vb = gl.createBuffer(), ib = gl.createBuffer(); this.bag?.push([vao, vb, ib]); gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferData(gl.ARRAY_BUFFER, mesh.u8.subarray(0, mesh.n * STRIDE), gl.STATIC_DRAW);
    for (const [i, n, t, z, o] of [[0, 3, gl.FLOAT, false, 0], [1, 2, gl.FLOAT, false, 12], [2, 4, gl.BYTE, true, 20], [3, 4, gl.UNSIGNED_BYTE, true, 24], [4, 4, gl.UNSIGNED_BYTE, false, 28]]) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, t, z, STRIDE, o); }
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); const big = mesh.n > 65535; gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, big ? new Uint32Array(mesh.idx) : new Uint16Array(mesh.idx), gl.STATIC_DRAW); gl.bindVertexArray(null);
    return { vao, n: mesh.idx.length, type: big ? gl.UNSIGNED_INT : gl.UNSIGNED_SHORT, ...mesh.bounds() };
  }
  free(bag) { const gl = this.gl; for (const [v, ...b] of bag) { gl.deleteVertexArray(v); b.forEach(q => gl.deleteBuffer(q)); } }
  target(i, w, h) {
    const gl = this.gl; let t = this.targets[i]; if (t && t.w === w && t.h === h) return t; if (t) { gl.deleteTexture(t.tex); gl.deleteRenderbuffer(t.rb); gl.deleteFramebuffer(t.fb); }
    t = { w, h, tex: gl.createTexture(), rb: gl.createRenderbuffer(), fb: gl.createFramebuffer() }; const lv = Math.floor(Math.log2(Math.max(w, h))) + 1; gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, t.tex); gl.texStorage2D(gl.TEXTURE_2D, lv, gl.RGBA8, w, h);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    gl.bindRenderbuffer(gl.RENDERBUFFER, t.rb); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, w, h); gl.bindFramebuffer(gl.FRAMEBUFFER, t.fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t.tex, 0); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, t.rb); return this.targets[i] = t;
  }
  canvasTex(cv, old) { const gl = this.gl, t = old || gl.createTexture(); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, cv); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); return t; }

  // view: { pos, world (camera matrix), proj }. centre: view matrix between the eyes.
  draw(i, view, centre, scene, density) {
    const gl = this.gl, P = view.proj, o = this.opt, w = Math.max(16, Math.round(2 / P[0] * density)), h = Math.max(16, Math.round(2 / P[5] * density)), T = this.target(i, w, h), e = scene.env;
    const V = m4.invRigid(this.V ||= m4.create(), view.world), VP = m4.mul(this.VP ||= m4.create(), P, V);
    gl.bindFramebuffer(gl.FRAMEBUFFER, T.fb); gl.viewport(0, 0, w, h); gl.disable(gl.BLEND); gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.depthMask(true); gl.enable(gl.CULL_FACE); gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D_ARRAY, this.tex);
    // Line the dither grid up at infinity, so the eyes agree on where it is.
    const DO = [-Math.round(P[8] * w / 2 + w / 2) + 4096, -Math.round(P[9] * h / 2 + h / 2) + 4096];
    const com = { uVP: VP, uCV: centre, uP0: [P[0], P[5]], uGrid: 1 / density, uAffine: o.affine, uDither: o.dither, uTime: scene.time, uCam: view.pos, uSun: e.sun, uSunC: e.sunC, uAmb: e.amb, uGnd: e.gnd, uFog: e.fog, uFogS: e.fogS, uLamp: e.lamp, uFogR: e.fogR, uZen: e.zen, uMid: e.mid, uHL: scene.head.p, uHD: scene.head.d, uHead: scene.head.k, uGlow: e.glow, uDO: DO, uT: 0, uAlpha: 1, uTint: [1, 1, 1], uScroll: 0 };
    const vis = b => { for (let k = 0; k < 5; k++) { const s = k & 1 ? -1 : 1, r = k >> 1; let a, bb, c, d; if (k < 4) { a = VP[3] + s * VP[r]; bb = VP[7] + s * VP[4 + r]; c = VP[11] + s * VP[8 + r]; d = VP[15] + s * VP[12 + r]; } else { a = VP[3]; bb = VP[7]; c = VP[11]; d = VP[15]; } if (a * b.c[0] + bb * b.c[1] + c * b.c[2] + d < -b.r * Math.hypot(a, bb, c)) return false; } return true; };
    const put = (g, pr, q) => { pr.set({ uM: q?.m || this.id, uExp: q?.exp ?? 1, uSnap: o.snap * (q?.snap ?? 1), uAffine: o.affine * (q?.affine ?? 1), uTint: q?.tint || [1, 1, 1], uScroll: q?.anim ? 1 : 0, uGlow: q?.glow ?? e.glow, uAlpha: q?.alpha ?? 1, ...(q?.env || null) }); gl.bindVertexArray(g.vao); gl.drawElements(gl.TRIANGLES, g.n, g.type, 0); this.stats.tris += g.n / 3; this.stats.draws++; };
    const far = b => !b.far && Math.hypot(b.c[0] - view.pos[0], b.c[2] - view.pos[2]) - b.r > e.fogR[1] * 1.02;
    for (const kind of ['op', 'cut']) {
      const pr = this.p[kind]; gl.useProgram(pr.p); pr.set(com); if (kind === 'cut') gl.disable(gl.CULL_FACE);
      for (const d of scene.dyn) if (d.g[kind]) put(d.g[kind], pr, d);
      pr.set({ uM: this.id, uExp: 1, uSnap: o.snap, uAffine: o.affine, uTint: [1, 1, 1], uScroll: 0, uGlow: e.glow, uAlpha: 1, uSun: e.sun, uSunC: e.sunC });
      for (const c of scene.chunks) { const g = c[kind]; if (g && !far(g) && vis(g)) { gl.bindVertexArray(g.vao); gl.drawElements(gl.TRIANGLES, g.n, g.type, 0); this.stats.tris += g.n / 3; this.stats.draws++; } }
    }
    gl.useProgram(this.p.sky.p); this.p.sky.set(com); gl.bindVertexArray(this.sky.vao); gl.drawElements(gl.TRIANGLES, this.sky.n, gl.UNSIGNED_SHORT, 0);
    // Additive polygons: beams, halos, stars. The PS1's "B + F" blend.
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.depthMask(false); const pr = this.p.op; gl.useProgram(pr.p); pr.set({ ...com, uFog: [0, 0, 0], uFogS: [0, 0, 0] });
    for (const d of scene.dyn) if (d.g.add) put(d.g.add, pr, { ...d, glow: d.glow ?? 1 });
    pr.set({ uM: this.id, uExp: 1, uSnap: o.snap, uAffine: o.affine, uTint: [1, 1, 1], uAlpha: 1, uScroll: 0, uGlow: e.halo }); for (const c of scene.chunks) if (c.add && !far(c.add) && vis(c.add)) { gl.bindVertexArray(c.add.vao); gl.drawElements(gl.TRIANGLES, c.add.n, c.add.type, 0); this.stats.draws++; }
    gl.disable(gl.BLEND); gl.depthMask(true);
    if (scene.hud) { gl.disable(gl.DEPTH_TEST); this.overlay(scene.hud, [320, 240], null, [-1, -1, 2, 2], 0); }
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, T.tex); gl.generateMipmap(gl.TEXTURE_2D); return T;
  }
  overlay(tex, res, mvp, rect, sharp) { const gl = this.gl, p = this.p.ovl; gl.disable(gl.CULL_FACE); gl.useProgram(p.p); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, tex); p.set({ uI: 1, uRes: res, u3D: mvp ? 1 : 0, uMVP: mvp || this.id, uR: rect || [0, 0, 1, 1], uSharp: sharp }); gl.bindVertexArray(this.empty); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); }
  show(T, fb, vp, flat, time, fade = 1) { const gl = this.gl, p = this.p.tube; gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.viewport(...vp); gl.disable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE); gl.disable(gl.BLEND); gl.useProgram(p.p); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, T.tex); p.set({ uI: 1, uRes: [T.w, T.h], uView: [vp[2], vp[3]], uCrt: this.opt.crt, uFlat: flat ? 1 : 0, uTime: time, uFade: fade, u3D: 0, uMVP: this.id, uR: [-1, -1, 2, 2] }); gl.bindVertexArray(this.empty); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); }
}
