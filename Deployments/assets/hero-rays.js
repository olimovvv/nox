// NOX landing-only adaptation of React Bits ParticleRays (David Haz, 2026).
// Source: https://reactbits.dev/r/ParticleRays-JS-CSS
// License: see particle-rays-LICENSE.txt. Shader adapted in this application;
// no React runtime, click ripples, tracking, or third-party runtime requests.
(() => {
'use strict';
const MAX_WAVES = 6;

const field = `#version 300 es
precision highp float;
uniform vec2 resolution;
uniform vec2 source;
uniform vec2 scale;
uniform mat2 rotation;
uniform float time;
uniform float reveal;
uniform float rays;
uniform float intensity;
uniform vec3 tint;
uniform bool light;
uniform vec4 waves[${MAX_WAVES}];
uniform int waveCount;

float bell(float x) { return exp(-x*x); }
float hash(float n) {
  vec3 v = fract(vec3(n) * vec3(.1031, .11369, .13787));
  v += dot(v, v.yzx + 19.19);
  return fract((v.x + v.y) * v.z);
}

// Project through a moving aperture. Each slit has a fine core and a diffuse shoulder.
float aperture(vec2 p) {
  float x = p.x * rays / (.52 * max(.45, 1. + 2.15 * p.y));
  x += .19 * sin(1.72 * x + 3.8) + .08 * sin(3.1 * x + .24 * time) - .16;
  float slit = floor(x + .5);
  float seed = hash(slit + 24.);
  float shift = .09 * sin(slit * 4.1 + time * .24) + .065 * sin(time * .51 + seed * 31.);
  float d = x - slit - shift;
  float shaft = bell(d / (.14 + .2 * seed)) + .29 * bell((d - .14) * 7.);
  float flutter = .7 + .30 * sin(time * .46 + seed * 47.);
  float edge = 1. - smoothstep(.3, .50, abs(x) / rays);
  float fringes = 1. - smoothstep(.31, .49, abs(x - slit));
  return shaft * flutter * (.58 + seed) * edge * fringes;
}

float illumination(vec2 p, float shafts) {
  float y = max(p.y, 0.);
  float a = bell(p.x / (.127 + .035 * y));
  float b = bell(p.x / (.249 + .105 * y));
  float c = bell(p.x / (.65 + .06 * y));
  float column = .71 * a * bell(y * 2.65) + .30 * b * bell(y * 1.83) + .088 * c * bell(y * 1.79);
  float plume = .24 * bell(p.x / (.056 + .108 * y)) * bell((y - .36) * 3.47);
  plume += .066 * bell(p.x / .19) * bell((y - .69) * 6.2);
  plume += .043 * bell(p.x / .08) * bell((y - .46) * 12.);
  float fan = bell(p.x / (.208 + .34 * y));
  float contrast = .33 - .17 * bell(p.x / (.060 + .14 * y));
  float streaks = (shafts - .19) * contrast * bell(y * 1.85) * fan;
  return max(0., column + plume + streaks) * smoothstep(-.2, .0, p.y) * (1. - smoothstep(.64, .99, y));
}

// Soft, screen-space attenuation keeps the landing copy readable without a visible panel.
float copyClearance(vec2 point) {
  vec2 uv = point * vec2(resolution.y / resolution.x, 1.);
  bool desktop = resolution.x / resolution.y > .92;
  float x = desktop ? (1. - smoothstep(.37,.56,uv.x)) : (1. - smoothstep(.76,.99,uv.x));
  float y = smoothstep(desktop ? .16 : .31, desktop ? .28 : .43, uv.y)
    * (1. - smoothstep(desktop ? .81 : .89, desktop ? .94 : 1.02, uv.y));
  return 1. - (desktop ? .81 : .78) * x * y;
}
float opening(float y) {
  float delay = max(y, 0.) * .395;
  float elapsed = reveal * 1.6;
  float front = smoothstep(-.065, .57, elapsed - delay);
  float ignition = .21 * bell((elapsed - .12) / .12) * bell(y / .067);
  return mix(front + ignition, 1., smoothstep(.4, .625, elapsed)) * smoothstep(0., .075, reveal);
}
`;

const screenVertex = `#version 300 es
void main() {
  vec2 p = vec2(gl_VertexID == 1 ? 3. : -1., gl_VertexID == 2 ? 3. : -1.);
  gl_Position = vec4(p, 0., 1.);
}`;

const beamFragment =
  field +
  `
out vec4 fragColor;
void main() {
  vec2 point = vec2(gl_FragCoord.x, resolution.y - gl_FragCoord.y) / resolution.y;
  vec2 bend = vec2(0.);
  float pulse = 0.;
  for (int i = 0; i < waveCount; i++) {
    vec2 delta = point - waves[i].xy;
    float r = length(delta);
    float t = waves[i].z - r / 1.38;
    if (t < -.25 || t > .45) continue;
    float attenuation = exp(-1.75 * r);
    float strength = waves[i].w * attenuation;
    // Refract the shafts away from the click, with a slight recoil behind the front.
    float phase = (t - .032) * 11.8;
    float bow = (1. - 1.18 * phase) * bell(phase) * smoothstep(0., .045, waves[i].z);
    bend += delta * (.0188 * strength * bow / max(r, .03));
    pulse += strength * attenuation * bell((t - .08) * 8.) * smoothstep(-.06,.04,t);
  }
  vec2 p = ((point - source - bend) * rotation) / scale;
  float beam = illumination(p, aperture(p));
  float energy = beam * opening(p.y) * intensity * (1. + .39 * pulse) * copyClearance(point);
  float grain = fract(52.982 * fract(dot(gl_FragCoord.xy, vec2(.06711056,.00583715)))) - .5;
  float y = max(0., p.y);
  float hot = bell(p.x / (.079 + .08 * y)) * (.147 + .30 * smoothstep(.79, 1.58, energy));
  float scatter = .056 * smoothstep(.025, .48, y) * bell(p.x / (.18 + .09 * y));
  vec3 chroma = tint * mix(tint, vec3(1.), .40 + .5 * smoothstep(.0, .75, energy));
  vec3 rgb = energy * mix(chroma, vec3(1.), .78 * hot + scatter);
  rgb.b += energy * .025 * (1. - tint.b) * (1. - smoothstep(.2, 1., energy));
  rgb = max(vec3(0.), rgb + grain * min(energy, .004));
  float alpha = max(max(rgb.r,rgb.g),rgb.b);
  if (light) {
    alpha = min(.94, energy * .83);
    rgb = mix(tint, vec3(1.), hot * .68) * alpha;
  }
  fragColor = vec4(rgb, alpha);
}`;

const dustVertex =
  field +
  `
uniform vec3 dustColor;
uniform float size;
uniform vec4 pointer;
uniform float clock;
out vec2 uv;
out vec4 ink;
out float focus;

void main() {
  float id = float(gl_InstanceID) + 1.;
  float phase = hash(id + 50231.) * 6.2831853;
  float depth = hash(id + 981.) * 2. - 1.;
  float z = depth * depth;
  float y = fract(hash(id * 1.21) + time * (.0019 + .0013 * depth)) * 1.24 - .12;
  float radius = sqrt(-2. * log(max(.00001, hash(id + 7777.))));
  float x = radius * cos(phase) * (.155 + .01 * y + .11 * z);
  x *= 1. - .37 * bell((y - .40) * 5.) * (1. - z);
  vec2 p = vec2(x,y);
  p.x += .018 * sin(16. * y + 6. * depth + .4 * time) * cos(39. * x + depth);
  p.y += .011 * cos(24. * x + .31 * time) * sin(43. * y + 7. * depth);
  vec2 drift = vec2(sin(time * .39 + y * 18. + phase), cos(time * .26 + x * 25. + phase));
  p += (.01 + .018 * z) * drift;
  vec2 point = source + rotation * (p * scale);
  float seed = hash(id + 2488.);
  float twinkle = .5 + .5 * sin(time * (1.2 + 2.1 * seed) + phase * 7.);
  vec2 offset = point - pointer.xy;
  float hover = .68 * pointer.w * (1. - smoothstep(.0, pointer.z, length(offset)));
  float flicker = .5 + .5 * sin(clock * (14. + seed * 22.) + phase);
  point += hover * (.038 * offset + .003 * vec2(sin(clock * 10. + phase), cos(clock * 7. + phase)));

  vec2 trail = vec2(.00048, .00041) * vec2(drift.x, sin(phase * 11.));
  vec2 velocity = vec2(0.);
  float flash = 0.;
  vec2 displacement = vec2(0.);
  for (int i = 0; i < waveCount; i++) {
    vec2 delta = point - waves[i].xy;
    float r = max(length(delta), .00001);
    float t = (waves[i].z - r / (1.38 + .26 * depth)) / .24;
    if (t <= 0. || t > 4.5) continue;
    vec2 dir = delta / r;
    float strength = waves[i].w * exp(-3.1 * r) * (.94 + .38 * depth + .2 * drift.y);
    // The derivative of the radial displacement sets the motion blur.
    float envelope = strength * exp(1. - t) * (1. - smoothstep(2.2, 4.5, t));
    displacement += dir * (.101 * t * envelope);
    velocity += dir * (.0046 * (1. - t) * envelope * smoothstep(.0, .08, t));
    flash += max(0., envelope * (1. - t)) * smoothstep(.0, .08, t);
  }
  point += displacement;
  trail += velocity;

  float shafts = aperture(p);
  float beam = illumination(p, shafts);
  float lit = (.34 + .66 * bell(p.x / (.17 + .25 * max(0.,p.y)))) * (1. - smoothstep(.53, 1.03, p.y));
  float power = (.16 + 1.05 * beam + .64 * lit + shafts * .58) * smoothstep(-.095, .03, p.y)
              * (1. - smoothstep(.78, 1.03, p.y)) * bell((p.y - .36) * 1.6);
  power *= smoothstep(.0, .13, reveal * 1.6 - .43 * max(p.y, 0.) - .15 * seed);
  power *= (.09 + .41 * seed * seed + .52 * pow(seed, 16.)) * (.54 + .46 * twinkle);
  power *= .22 + .44 * smoothstep(.02, .24, p.y) + .49 * smoothstep(.5,.8,p.y);
  power *= .855 + .82 * shafts - .40 * bell(p.x / (.035 + .07 * p.y)) * bell(p.y * 3.);
  power *= 1. + .43 * bell((p.y - .21) * 6.) * bell((abs(p.x) - .13) * 12.);
  power *= intensity * (1. + 3.2 * hover * pow(flicker, 3.) + .12 * flash) * copyClearance(point);
  // Let the moving motes pass through shafts and fall into shadow.
  float motion = smoothstep(.0008, .005, length(velocity));
  if (motion > 0.) {
    vec2 shifted = p + (displacement * rotation) / scale;
    float glint = illumination(shifted, aperture(shifted));
    power *= mix(1., .16 + .80 * smoothstep(.025, .73, glint), motion);
  }

  float blur = pow(z, 5.);
  float sharp = .00043 + .00079 * hash(id + 521.) + .0001 * seed;
  float width = size * (sharp + .0064 * blur);
  float sigma = max(.60 / resolution.y, width);
  float streak = length(trail);
  float major = sigma + streak;
  focus = 1. - blur;
  power *= (.88 / (1. + 6. * blur)) * min(1., width / sigma) * pow(sigma / major, .91);
  vec3 color = mix(tint, dustColor, .60 + .40 * seed);
  color = mix(color, vec3(1.), .49 * bell(p.x / .067) * smoothstep(.09, .32, p.y));
  color = mix(color, vec3(1.), min(.86, .32 * power + .35 * hover * flicker));
  if (light) {
    color = mix(dustColor, vec3(1.), min(1., smoothstep(.26, .63, beam) + .35 * flicker * hover));
    power *= 1.38;
  }
  ink = vec4(color, power);

  vec2 along = streak > .0000001 ? trail / streak : vec2(1., 0.);
  vec2 across = vec2(-along.y, along.x);
  // Trim the transparent margins on dim, out-of-focus particles before rasterization.
  float extent = min(5., 3.4 + 6. * power);
  uv = (vec2(gl_VertexID & 1, gl_VertexID >> 1) * 2. - 1.) * extent;
  point += along * (uv.x * major) + across * (uv.y * sigma);
  gl_Position = vec4(point * vec2(2. * resolution.y / resolution.x, -2.) + vec2(-1.,1.), 0., 1.);
}`;

const dustFragment = `#version 300 es
precision highp float;
in vec2 uv;
in vec4 ink;
in float focus;
uniform bool light;
out vec4 fragColor;
void main() {
  float d = dot(uv, uv);
  float soft = .54 * (1. - smoothstep(.36, 1.7, d));
  float spot = mix(soft, exp(-.72 * d), focus);
  float energy = ink.a * (spot + .155 * exp(-.14 * d));
  vec3 color = light ? ink.rgb : mix(ink.rgb * ink.rgb, ink.rgb, spot);
  fragColor = vec4(color * min(1.,energy), min(1., energy));
}`;

function createProgram(gl, vertex, fragment) {
  const program = gl.createProgram();
  if (!program) return null;
  for (const [type, source] of [
    [gl.VERTEX_SHADER, vertex],
    [gl.FRAGMENT_SHADER, fragment]
  ]) {
    const shader = gl.createShader(type);
    if (!shader) {
      gl.deleteProgram(program);
      return null;
    }
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
    gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    if (!gl.isContextLost()) {
      console.error(
        'ParticleRays:',
        gl.getProgramInfoLog(program),
        gl.getAttachedShaders(program)?.map(s => gl.getShaderInfoLog(s))
      );
    }
    gl.deleteProgram(program);
    return null;
  }
  const u = {};
  const count = gl.getProgramParameter(program, gl.ACTIVE_UNIFORMS);
  for (let i = 0; i < count; i++) {
    const name = gl.getActiveUniform(program, i).name;
    u[name.replace('[0]', '')] = gl.getUniformLocation(program, name);
  }
  return { program, u };
}


const NS = 'http://www.w3.org/2000/svg';
const svg = (tag, attrs = {}) => {
  const el = document.createElementNS(NS, tag);
  for (const [key, val] of Object.entries(attrs)) el.setAttribute(key, val);
  return el;
};

function start() {
  const landing = document.getElementById('view-landing');
  const hero = document.getElementById('hero-sec');
  const sky = document.getElementById('night-sky');
  const moon = document.getElementById('sky-moon');
  const core = moon?.querySelector('.moon-core');
  const crescent = core?.querySelector('path');
  if (!landing || !hero || !sky || !crescent || sky.querySelector('.nx-ray-field')) return;

  const layer = document.createElement('div');
  layer.className = 'nx-ray-field';
  layer.setAttribute('aria-hidden', 'true');
  const fallback = svg('svg', { class: 'nx-ray-fallback', preserveAspectRatio: 'none' });
  const canvas = document.createElement('canvas');
  canvas.className = 'nx-ray-canvas';
  layer.append(fallback, canvas);
  sky.insertBefore(layer, moon);
  // Silver illumination is clipped to the original crescent; no white hotspot.
  const defs = svg('defs');
  const lit = svg('radialGradient', { id: 'nx-lunar-light', gradientUnits: 'userSpaceOnUse',
    cx: 128, cy: 452, r: 550, fx: 111, fy: 455, gradientTransform: 'translate(0 88) scale(1 .81)' });
  for (const [offset, color] of [[0,'#b4b4b4'],[.24,'#929292'],[.53,'#5e5e5e'],[.79,'#353535'],[1,'#202020']]) {
    lit.append(svg('stop', {offset, 'stop-color':color}));
  }
  defs.append(lit);
  core.prepend(defs);
  crescent.setAttribute('fill', 'url(#nx-lunar-light)');
  landing.classList.add('nx-moonlight');

  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  let gl, beam, dust, raf = 0, time = 0, last = 0, active = false, changed = true;
  let geometry = null, lost = false, inside = true, attempted = false;
  const visible = () => inside && !document.hidden && !landing.classList.contains('hidden') &&
    !landing.closest('.light') && layer.clientWidth > 0 && layer.clientHeight > 0;
  function layout() {
    const box = layer.getBoundingClientRect(), m = moon.getBoundingClientRect();
    const w = box.width, h = box.height;
    if (!w || !h) return null;
    const sx = w * .035, sy = h * .96;
    // Endpoint is on the solid lower-left arc, not the cutout in the crescent.
    const tx = m.left - box.left + m.width * .25;
    const ty = m.top - box.top + m.height * .65;
    const dx = tx - sx, dy = ty - sy;
    const len = Math.hypot(dx, dy);
    const mobile = w <= 760;
    return {w,h,sx,sy,tx,ty,dx,dy,len,mobile,theta:Math.atan2(dx,dy)};
  }

  function drawFallback(g) {
    fallback.setAttribute('viewBox', `0 0 ${g.w} ${g.h}`);
    const d = svg('defs');
    const fade = svg('linearGradient', {id:'nx-ray-fade',gradientUnits:'userSpaceOnUse',
      x1:g.sx,y1:g.sy,x2:g.tx,y2:g.ty});
    for (const [offset, opacity] of [[0,.44],[.3,.65],[.73,.28],[1,0]]) {
      fade.append(svg('stop',{offset,'stop-color':'#fff','stop-opacity':opacity}));
    }
    d.append(fade);
    const lines = [d];
    const nx = -g.dy/g.len, ny = g.dx/g.len;
    const spread = Math.min(g.w * .16, g.h * .25);
    for(let i=0;i<12;i++) {
      const offset = (i-5.5)/5.5;
      const s = offset * spread;
      lines.push(svg('line',{x1:g.sx+nx*s*.13,y1:g.sy+ny*s*.13,
        x2:g.tx+nx*s,y2:g.ty+ny*s,stroke:'url(#nx-ray-fade)',
        'stroke-opacity': .09 + (i%3)*.05, 'stroke-width':i%3===0?2: .8}));
    }
    fallback.replaceChildren(...lines);
  }

  function initGL() {
    attempted = true;
    try {
      gl = canvas.getContext('webgl2',{alpha:true,premultipliedAlpha:true,antialias:false,
        depth:false,stencil:false,powerPreference:'low-power'});
      if (!gl) return false;
      beam = createProgram(gl,screenVertex,beamFragment);
      dust = createProgram(gl,dustVertex,dustFragment);
      if (!beam || !dust) return false;
      gl.bindVertexArray(gl.createVertexArray());
      return true;
    } catch (_) { return false; }
  }
  function frame(now) {
    raf = 0;
    if (!active || lost) return;
    if (changed) {
      geometry = layout();
      if (!geometry) return;
      drawFallback(geometry);
      if (beam && dust) {
        const {w,h} = geometry;
        const ratio = Math.min(devicePixelRatio || 1, 1.5, Math.sqrt(1200000 / (w*h)));
        canvas.width = Math.max(1,Math.round(w*ratio));
        canvas.height = Math.max(1,Math.round(h*ratio));
        gl.viewport(0,0,canvas.width,canvas.height);
      }
      changed = false;
    }
    if (!beam || !dust) return;
    const g = geometry;
    // Limit actual GPU drawing to 30fps; static frame for reduced motion.
    if (last && now-last < 32 && !motion.matches) {
      raf = requestAnimationFrame(frame); return;
    }
    time += motion.matches ? 0 : Math.min(.1,(now-(last||now))/1000)*.43;
    last = now;
    const sn=Math.sin(g.theta), cs=Math.cos(g.theta);
    const rotation=new Float32Array([cs,-sn,sn,cs]);
    const size = g.mobile ? .95 : 1.12;
    const bind = ({program,u}) => {
      gl.useProgram(program);
      gl.uniform2f(u.resolution,canvas.width,canvas.height);
      gl.uniform2f(u.source,g.sx/g.h,g.sy/g.h);
      gl.uniformMatrix2fv(u.rotation,false,rotation);
      gl.uniform2f(u.scale,Math.min(.74,g.w/g.h*.6),g.len/g.h*1.47);
      gl.uniform1f(u.time,time);
      gl.uniform1f(u.reveal,1);
      gl.uniform1f(u.rays,12);
      gl.uniform1f(u.intensity,g.mobile?.43:.56);
      gl.uniform3f(u.tint,1,1,1);
      gl.uniform1i(u.light,0);
      gl.uniform1i(u.waveCount,0);
    };
    gl.disable(gl.BLEND);
    bind(beam);
    gl.drawArrays(gl.TRIANGLES,0,3);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE,gl.ONE);
    bind(dust);
    gl.uniform3f(dust.u.dustColor,1,1,1);
    gl.uniform1f(dust.u.size,size);
    gl.uniform1f(dust.u.clock,time);
    gl.uniform4f(dust.u.pointer,0,0,.1,0);
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,g.mobile?1400:3800);
    if(!layer.classList.contains('is-webgl') && gl.getError() !== gl.NO_ERROR) {
      layer.classList.remove('is-webgl');
      beam = dust = null;
      return;
    }
    layer.classList.add('is-webgl');
    if(!motion.matches) raf=requestAnimationFrame(frame);
  }
  function sync() {
    active = visible();
    layer.classList.toggle('is-visible',active);
    if(!active) {cancelAnimationFrame(raf);raf=0;last=0;return;}
    if (!attempted) initGL();
    if(!raf && !lost) raf=requestAnimationFrame(frame);
  }
  function resize() { changed=true;sync(); }
  new ResizeObserver(resize).observe(layer);
  new ResizeObserver(resize).observe(moon);
  new IntersectionObserver(entries => {
    inside = entries[0].isIntersecting && entries[0].intersectionRatio > .12;
    sync();
  }, {threshold:[0,.12,.13]}).observe(hero);
  const stateObserver = new MutationObserver(resize);
  stateObserver.observe(landing,{attributes:true,attributeFilter:['class']});
  for(const el of [document.documentElement,document.body]) stateObserver.observe(el,{attributes:true,attributeFilter:['class']});
  document.addEventListener('visibilitychange',sync);
  motion.addEventListener('change',resize);
  canvas.addEventListener('webglcontextlost',event=>{
    event.preventDefault();lost=true;cancelAnimationFrame(raf);raf=0;
    layer.classList.remove('is-webgl');
  });
  canvas.addEventListener('webglcontextrestored',()=>{
    lost=false;attempted=false;beam=dust=null;changed=true;sync();
  });
  sync();
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded',start,{once:true});
else start();
})();
