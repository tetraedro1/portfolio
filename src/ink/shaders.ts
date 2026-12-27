/** Each instance is one short segment between two points, drawn as a rectangle around it. */
export const VERTEX = `#version 300 es
layout(location=0) in vec4 a;      // first point: x, y, width, ink
layout(location=1) in float alongA;
layout(location=2) in vec4 b;      // second point
layout(location=3) in float alongB;
uniform vec2 size;
uniform float bare;
out vec2 position;
flat out vec2 from, to, radius;
out float along, ink;

void main() {
  vec2 corner = vec2(gl_VertexID & 1, gl_VertexID >> 1);
  float inked = min(a.z, b.z);
  vec2 p = a.xy, q = b.xy;
  float r0 = a.z * .5, r1 = b.z * .5;
  if (bare > .5) {
    // one dot every eight pixels of line
    q = p;
    r0 = r1 = (floor(alongA / 8.) != floor(alongB / 8.) ? 1.7 : 0.) * step(.01, inked);
    inked = r0;
  }
  vec2 d = q - p;
  float len = length(d);
  d = len > .001 ? d / len : vec2(1., 0.);
  float r = max(r0, r1) + 1.2;
  position = mix(p - d * r, q + d * r, corner.x) + vec2(-d.y, d.x) * r * (corner.y * 2. - 1.);
  if (inked <= .01) position = vec2(-99.);
  from = p;
  to = q;
  radius = vec2(r0, r1);
  along = mix(alongA, alongB, corner.x);
  ink = mix(a.w, b.w, corner.x);
  vec2 clip = position / size * 2. - 1.;
  gl_Position = vec4(clip.x, -clip.y, 0., 1.);
}`;

export const FRAGMENT = `#version 300 es
precision highp float;
in vec2 position;
flat in vec2 from, to, radius;
in float along, ink;
uniform vec3 blue, red;
uniform float density;
out vec4 colour;

float hash(vec2 v) {
  v = fract(v * vec2(.1031, .1030));
  v += dot(v, v.yx + 33.33);
  return fract((v.x + v.y) * v.x);
}

float noise(vec2 v) {
  vec2 i = floor(v), f = fract(v);
  f = f * f * (3. - 2. * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x),
             mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}

void main() {
  vec2 d = to - from;
  float t = clamp(dot(position - from, d) / max(dot(d, d), 1e-4), 0., 1.);
  float outside = length(position - from - d * t) - mix(radius.x, radius.y, t);
  float alpha = 1. - smoothstep(-.5 / density, .5 / density, outside);
  // a ballpoint rolls: it leaves thin dry streaks and now and then a fuller patch
  float side = dot(position - from, normalize(vec2(-d.y, d.x) + 1e-5));
  alpha *= 1. - .34 * smoothstep(.56, .86, noise(vec2(along * .035, side * 1.3)))
              - .12 * noise(position * 1.7);
  if (alpha < .01) discard;
  colour = vec4(mix(blue, red, ink) * alpha, alpha);
}`;
