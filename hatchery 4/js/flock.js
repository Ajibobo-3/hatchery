/*
 * 1,000 chickens in plain WebGL 2. Each one stands for a piece of BAWK's
 * model, and the whole flock flies between shapes: a field, one giant
 * chicken, a 10 x 10 x 10 block, and a rocket.
 */
(function () {
  'use strict';
  const N = 1000, TAU = Math.PI * 2;
  let seed = 1000;
  const rnd = () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let k = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    k = (k + Math.imul(k ^ (k >>> 7), 61 | k)) ^ k;
    return ((k ^ (k >>> 14)) >>> 0) / 4294967296;
  };
  const WHITE = [1, 0.985, 0.94], RED = [0.92, 0.2, 0.1], BEAK = [1, 0.58, 0.05], BROWN = [0.72, 0.4, 0.2], INK = [0.2, 0.14, 0.12], BLUE = [0.2, 0.42, 0.85], CREAM = [0.98, 0.88, 0.7];

  // ---------- one chicken, as boxes. Forward is +z; colour index 0 takes the bird's own colour. ----------
  function chicken() {
    const out = [];
    const box = (x, y, z, w, h, d, col, part = 0) => {
      const faces = [[0, 0, 1], [0, 0, -1], [1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0]];
      for (const n of faces) {
        const u = n[1] ? [1, 0, 0] : [0, 1, 0], v = [n[1] * u[2] - n[2] * u[1], n[2] * u[0] - n[0] * u[2], n[0] * u[1] - n[1] * u[0]];
        const c = (a, b) => [0, 1, 2].map(k => [x, y, z][k] + (n[k] + u[k] * a + v[k] * b) * [w, h, d][k] / 2);
        for (const p of [c(-1, -1), c(1, -1), c(1, 1), c(-1, -1), c(1, 1), c(-1, 1)]) out.push(...p, ...n, ...(col || [-1, -1, -1]), part);
      }
    };
    box(0, 0.40, -0.02, 0.46, 0.40, 0.60);          // body
    box(0, 0.58, -0.34, 0.30, 0.30, 0.16);          // tail
    box(0.25, 0.42, -0.04, 0.07, 0.24, 0.38, null, 2); // wings
    box(-0.25, 0.42, -0.04, 0.07, 0.24, 0.38, null, 3);
    box(0, 0.74, 0.22, 0.28, 0.42, 0.26, null, 1);  // head
    box(0, 0.72, 0.41, 0.14, 0.09, 0.14, BEAK, 1);
    box(0, 0.63, 0.38, 0.09, 0.10, 0.07, RED, 1);   // wattle
    box(0, 1.00, 0.22, 0.07, 0.12, 0.24, RED, 1);   // comb
    for (const m of [1, -1]) {
      box(m * 0.145, 0.79, 0.27, 0.02, 0.07, 0.07, INK, 1);
      box(m * 0.11, 0.11, 0.0, 0.05, 0.22, 0.05, BEAK);
      box(m * 0.11, 0.015, 0.06, 0.12, 0.03, 0.16, BEAK);
    }
    return new Float32Array(out);
  }

  // ---------- formations: [x, y, z, yaw, size, r, g, b] for every bird ----------
  function sculpt(inside, colour, count, ease) {
    // find the lattice spacing that fits the count, then thin the hidden middle
    let lo = 0.1, hi = 1, best = [], step = 0;
    const fill = s => {
      const pts = [];
      for (let y = s / 2; y < 9; y += s) for (let x = -4 + s / 2; x < 4; x += s) for (let z = -4 + s / 2; z < 4; z += s) if (inside(x, y, z)) pts.push([x, y, z]);
      return pts;
    };
    const shell = (pts, s) => pts.filter(([x, y, z]) => !(inside(x + s, y, z) && inside(x - s, y, z) && inside(x, y + s, z) && inside(x, y - s, z) && inside(x, y, z + s) && inside(x, y, z - s)));
    for (let k = 0; k < 16; k++) {
      const s = (lo + hi) / 2, skin = shell(fill(s), s);
      if (skin.length <= count) { hi = s; best = skin; step = s; } else lo = s;
    }
    const keep = new Set(best.map(String)), core = fill(step).filter(p => !keep.has(String(p)));
    while (best.length < count && core.length) best.push(core.splice(Math.floor(rnd() * core.length), 1)[0]);
    while (best.length < count) best.push(best[Math.floor(rnd() * best.length)].slice());
    return best.map(p => [...p, (rnd() - 0.5) * ease, step * 1.22, ...colour(...p)]);
  }
  const ball = (x, y, z, cx, cy, cz, a, b, c) => ((x - cx) / a) ** 2 + ((y - cy) / b) ** 2 + ((z - cz) / c) ** 2 < 1;

  function shapes() {
    const field = [];
    for (let k = 0; k < N; k++) {
      const r = 0.42 * Math.sqrt(k + 1.5) + (rnd() - 0.5) * 0.2, a = k * 2.399963, q = rnd();
      field.push([Math.cos(a) * r, 0, Math.sin(a) * r, rnd() * TAU, 0.62, ...(q < 0.78 ? WHITE : q < 0.9 ? CREAM : q < 0.97 ? BROWN : INK)]);
    }
    const head = (x, y, z) => ball(x, y, z, 0, 5.0, 1.15, 0.95, 1.2, 0.98);
    const comb = (x, y, z) => Math.abs(x) < 0.26 && (ball(x, y, z, 0, 6.35, 1.7, 1, 0.5, 0.42) || ball(x, y, z, 0, 6.5, 1.05, 1, 0.62, 0.45) || ball(x, y, z, 0, 6.2, 0.4, 1, 0.5, 0.4));
    const beak = (x, y, z) => Math.abs(x) < 0.42 - (z - 2) * 0.35 && z > 1.95 && z < 2.95 && Math.abs(y - 4.95) < 0.36 - (z - 2) * 0.22;
    const wattle = (x, y, z) => ball(x, y, z, 0, 4.2, 2.15, 0.3, 0.5, 0.3);
    const legs = (x, y, z) => Math.abs(Math.abs(x) - 0.6) < 0.2 && ((y < 1.1 && Math.abs(z) < 0.2) || (y < 0.28 && z > -0.3 && z < 0.95));
    const eye = (x, y, z) => Math.abs(x) > 0.58 && ball(x, y, z, 0, 5.25, 1.65, 2, 0.3, 0.3) && head(x, y, z);
    const wing = (x, y, z) => Math.abs(x) > 1.2 && ball(x, y, z, 0, 2.6, -0.35, 2, 0.85, 1.25);
    const body = (x, y, z) => ball(x, y, z, 0, 2.55, -0.1, 1.55, 1.55, 1.95) || ball(x, y, z, 0, 3.75, 0.8, 1.02, 1.25, 1.05) || ball(x, y, z, 0, 3.7, -1.85, 0.75, 1.15, 0.75);
    const giant = sculpt((x, y, z) => body(x, y, z) || head(x, y, z) || comb(x, y, z) || beak(x, y, z) || wattle(x, y, z) || legs(x, y, z),
      (x, y, z) => eye(x, y, z) ? INK : comb(x, y, z) || wattle(x, y, z) ? RED : beak(x, y, z) || legs(x, y, z) ? BEAK : wing(x, y, z) ? CREAM : WHITE, N, 0.5);

    const block = [];
    for (let k = 0; k < N; k++) {
      const x = k % 10, y = Math.floor(k / 100), z = Math.floor(k / 10) % 10;
      block.push([(x - 4.5) * 0.62, y * 0.62 + 0.15, (z - 4.5) * 0.62, 0, 0.5, ...WHITE]);
    }

    const tube = (x, y, z) => { const r = Math.hypot(x, z), w = y < 4.6 ? 1.05 : 1.05 * Math.sqrt(Math.max(0, 1 - ((y - 4.6) / 2.6) ** 2)); return y > 1.1 && y < 7.2 && r < w; };
    const fin = (x, y, z) => y > 0.45 && y < 2.9 && ((Math.abs(x) < 0.2 && Math.abs(z) > 0.9 && Math.abs(z) < 2.1 - (y - 0.5) * 0.5) || (Math.abs(z) < 0.2 && Math.abs(x) > 0.9 && Math.abs(x) < 2.1 - (y - 0.5) * 0.5));
    const bell = (x, y, z) => y > 0.6 && y <= 1.1 && Math.hypot(x, z) < 0.72;
    const rocket = sculpt((x, y, z) => tube(x, y, z) || fin(x, y, z) || bell(x, y, z),
      (x, y, z) => fin(x, y, z) ? RED : y > 5.5 ? RED : bell(x, y, z) ? INK : z > 0.4 && Math.hypot(x, y - 4.3) < 0.52 ? BLUE : Math.abs(y - 2.9) < 0.22 ? RED : WHITE, 800, 0.4);
    while (rocket.length < N) { // the rest are exhaust: size is negative as a marker
      const a = rnd() * TAU, r = rnd() * 0.6;
      rocket.push([Math.cos(a) * r, 0.3, Math.sin(a) * r, rnd() * TAU, -0.42, ...(rnd() < 0.5 ? BEAK : rnd() < 0.5 ? RED : WHITE)]);
    }
    // Shuffle so neighbours in one shape scatter in the next. The block keeps its order, as bird numbers.
    const mix = list => { for (let k = list.length - 1; k > 0; k--) { const j = Math.floor(rnd() * (k + 1)); [list[k], list[j]] = [list[j], list[k]]; } return list; };
    return { field, giant: mix(giant), block, rocket: mix(rocket) };
  }

  const VS = `#version 300 es
precision highp float;
layout(location=0)in vec3 P;layout(location=1)in vec3 No;layout(location=2)in vec3 C;layout(location=3)in float part;
layout(location=4)in vec4 A;layout(location=5)in vec4 A2;layout(location=6)in vec4 B;layout(location=7)in vec4 B2;
uniform mat4 M;uniform float t,k,lift,shadow,pick,busy;out vec3 n,c;out float hi,fade;
float h(float v){return fract(sin(v*91.17)*43758.5);}
void main(){float id=float(gl_InstanceID),r=h(id+1.);
 float q=clamp(k*1.7-r*.7,0.,1.);q=q*q*(3.-2.*q);float air=sin(q*3.14159);
 vec3 p=mix(A.xyz,B.xyz,q);float yaw=mix(A.w,B.w,q)+air*6.*(r-.5),s=mix(abs(A2.x),abs(B2.x),q);
 p.y+=air*(1.+r*2.2);p.xz+=air*vec2(sin(id),cos(id))*1.3;
 float ex=(A2.x<0.?1.-q:0.)+(B2.x<0.?q:0.);float tum=0.;
 float rise=lift*lift*.9;
 if(ex>.01&&lift>0.){float w=fract(t*1.4+r);p.y=mix(p.y,.4-w*(2.+lift*3.),ex);p.xz*=1.+w*3.2*ex;tum=(t*9.+r*6.)*ex;s*=1.-w*.55;}
 p.y+=rise;
 float idle=(1.-air)*busy;float peck=max(0.,sin(t*(1.5+r)+r*40.)-.72)*3.*idle;
 vec3 v=P;
 if(part>.5&&part<1.5){float a=peck*.9;vec2 o=v.yz-vec2(.58,.14);v.yz=vec2(.58,.14)+vec2(o.x*cos(a)-o.y*sin(a),o.x*sin(a)+o.y*cos(a));}
 float flap=(air+ex*step(.01,lift))*(.6+.6*sin(t*26.+r*9.));
 if(part>1.5){float m=part<2.5?1.:-1.;v.x+=m*flap*.22;v.y+=flap*.16;}
 vec3 nn=No;
 if(tum!=0.){float a=tum;v.y-=.45;v.yz=mat2(cos(a),sin(a),-sin(a),cos(a))*v.yz;v.y+=.45;nn.yz=mat2(cos(a),sin(a),-sin(a),cos(a))*nn.yz;}
 float y=yaw;mat2 R=mat2(cos(y),-sin(y),sin(y),cos(y));v.xz=R*v.xz;nn.xz=R*nn.xz;
 hi=abs(id-pick)<.5?1.:0.;s*=1.+hi*.35;fade=0.;
 if(shadow>.5){fade=clamp(1.-p.y*.55,0.,1.);p=vec3(p.x-.12*s,.004,p.z-.1*s)+vec3(P.x*1.7*s,0.,P.z*1.35*s);if(fade<.02)p=vec3(0,-99,0);}
 else p+=v*s;
 n=nn;c=C.x<0.?mix(A2.yzw,B2.yzw,q):C;gl_Position=M*vec4(p,1);}`;
  const FS = `#version 300 es
precision highp float;in vec3 n,c;in float hi,fade;out vec4 o;uniform vec3 ground;uniform float shadow;
void main(){if(shadow>.5){o=vec4(mix(ground,ground*vec3(.80,.70,.62),fade),1);return;}
 vec3 m=normalize(n);float l=max(dot(m,normalize(vec3(-.45,.75,.55))),0.);
 vec3 s=c*mix(mix(ground*.5+.2,vec3(.84,.80,.84),.6),vec3(1.06),smoothstep(.05,.8,l));
 o=vec4(mix(s,vec3(1.,.86,.2),hi*.75),1);}`;

  const dot = (p, q) => p[0] * q[0] + p[1] * q[1] + p[2] * q[2];
  const cross = (p, q) => [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]];
  const unit = p => { const l = Math.hypot(...p) || 1; return p.map(k => k / l); };

  function create(canvas) {
    const gl = canvas.getContext('webgl2', { antialias: true, alpha: false, powerPreference: 'high-performance' });
    if (!gl) return null;
    const bird = chicken(), forms = shapes(), names = Object.keys(forms);
    let prog, u, vaos, lost = false;
    function init() {
      prog = gl.createProgram();
      for (const [type, src] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, FS]]) {
        const sh = gl.createShader(type);
        gl.shaderSource(sh, src); gl.compileShader(sh);
        if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(sh));
        gl.attachShader(prog, sh);
      }
      gl.linkProgram(prog);
      u = Object.fromEntries(['M', 't', 'k', 'lift', 'shadow', 'pick', 'busy', 'ground'].map(k => [k, gl.getUniformLocation(prog, k)]));
      const birdBuf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, birdBuf); gl.bufferData(gl.ARRAY_BUFFER, bird, gl.STATIC_DRAW);
      const bufs = {};
      for (const name of names) {
        bufs[name] = gl.createBuffer();
        gl.bindBuffer(gl.ARRAY_BUFFER, bufs[name]);
        gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(forms[name].flat()), gl.STATIC_DRAW);
      }
      vaos = {};
      for (const a of names) for (const b of names) {
        const vao = vaos[a + b] = gl.createVertexArray();
        gl.bindVertexArray(vao);
        gl.bindBuffer(gl.ARRAY_BUFFER, birdBuf);
        [[0, 3, 0], [1, 3, 12], [2, 3, 24], [3, 1, 36]].forEach(([k, n, off]) => { gl.enableVertexAttribArray(k); gl.vertexAttribPointer(k, n, gl.FLOAT, false, 40, off); });
        [[a, 4], [b, 6]].forEach(([name, k]) => {
          gl.bindBuffer(gl.ARRAY_BUFFER, bufs[name]);
          for (const j of [0, 1]) { gl.enableVertexAttribArray(k + j); gl.vertexAttribPointer(k + j, 4, gl.FLOAT, false, 32, j * 16); gl.vertexAttribDivisor(k + j, 1); }
        });
      }
    }
    init();
    canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); lost = true; });
    canvas.addEventListener('webglcontextrestored', () => { init(); lost = false; });

    const state = { from: 'field', to: 'field', k: 1, lift: 0, yaw: 0.5, pitch: 0.2, dist: 13, look: 3, x: 0, y: 0, ground: [1, 0.76, 0.1], pick: -1 };
    let M = new Float32Array(16);
    function go(name) {
      if (name === state.to) return;
      // Turning back mid-flight retraces the path; anything else starts from the nearer shape.
      if (name === state.from) { [state.from, state.to] = [state.to, state.from]; state.k = 1 - state.k; } else { if (state.k > 0.5) state.from = state.to; state.to = name; state.k = 0; }
    }
    function draw(t) {
      if (lost) return;
      const dpr = Math.min(devicePixelRatio || 1, 2), w = Math.max(1, Math.round(canvas.clientWidth * dpr)), h = Math.max(1, Math.round(canvas.clientHeight * dpr));
      if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
      gl.viewport(0, 0, w, h);
      gl.clearColor(...state.ground, 1);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      const ty = 0.36, tx = ty * w / h, target = [0, state.look, 0], { yaw, pitch, dist } = state;
      const E = [Math.sin(yaw) * Math.cos(pitch) * dist, target[1] + Math.sin(pitch) * dist, Math.cos(yaw) * Math.cos(pitch) * dist];
      const F = unit(E.map((v, k) => target[k] - v)), R = unit(cross(F, [0, 1, 0])), U = cross(R, F), near = 0.1, far = 90;
      const a = (far + near) / (near - far), b = 2 * far * near / (near - far), row = (v, s) => [v[0] * s, v[1] * s, v[2] * s, -dot(v, E) * s];
      const X = row(R, 1 / tx), Y = row(U, 1 / ty), Z = row(F, -a), W = row(F, 1);
      Z[3] += b;
      for (let k = 0; k < 4; k++) { X[k] += W[k] * state.x; Y[k] += W[k] * state.y; M[k * 4] = X[k]; M[k * 4 + 1] = Y[k]; M[k * 4 + 2] = Z[k]; M[k * 4 + 3] = W[k]; }
      gl.useProgram(prog);
      gl.bindVertexArray(vaos[state.from + state.to]);
      gl.uniformMatrix4fv(u.M, false, M);
      gl.uniform1f(u.t, t); gl.uniform1f(u.k, state.k); gl.uniform1f(u.lift, state.lift); gl.uniform1f(u.pick, state.pick);
      gl.uniform1f(u.busy, (state.from === 'field' ? 1 - state.k : 0) + (state.to === 'field' ? state.k : 0) + 0.25);
      gl.uniform3fv(u.ground, state.ground);
      gl.disable(gl.DEPTH_TEST); gl.enable(gl.BLEND); gl.blendEquation(gl.MIN); // shadows never stack up
      gl.uniform1f(u.shadow, 1);
      gl.drawArraysInstanced(gl.TRIANGLES, 24, 12, N);
      gl.disable(gl.BLEND); gl.enable(gl.DEPTH_TEST);
      gl.uniform1f(u.shadow, 0);
      gl.drawArraysInstanced(gl.TRIANGLES, 0, bird.length / 10, N);
    }
    /** Which bird is under the pointer? Only answered once the flock has settled. */
    function at(px, py) {
      if (state.k < 1 || state.lift) return -1;
      const w = canvas.clientWidth, h = canvas.clientHeight;
      let best = -1, depth = 1e9;
      forms[state.to].forEach(([x, y, z, , s], i) => {
        y += Math.abs(s) * 0.55;
        const q = [0, 1, 3].map(r => M[r] * x + M[r + 4] * y + M[r + 8] * z + M[r + 12]);
        const sx = (q[0] / q[2] + 1) / 2 * w, sy = (1 - q[1] / q[2]) / 2 * h, reach = Math.abs(s) * 0.5 * h / (2 * 0.36 * q[2]);
        if (Math.hypot(sx - px, sy - py) < reach && q[2] < depth) { depth = q[2]; best = i; }
      });
      return best;
    }
    return { state, go, draw, at };
  }
  self.Flock = { create, N };
})();
