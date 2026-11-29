export const postVertex = `
varying vec2 vUv;
void main() { vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }
`

export const postFragment = `
uniform sampler2D tDiffuse;
uniform float time, shock, night, exposure, vhs;
uniform vec2 res;
varying vec2 vUv;

float rand(vec2 c) { return fract(sin(dot(c, vec2(12.9898, 78.233))) * 43758.5453); }
vec3 aces(vec3 x) { return clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0., 1.); }
vec3 grab(vec2 uv) { return aces(texture2D(tDiffuse, uv).rgb * exposure); }

vec3 camcorder(inout vec2 uv, vec2 cc, out float band) {
  uv = 0.5 + cc * (1.0 + 0.07 * dot(cc, cc));
  float line = floor(uv.y * res.y / 2.0);
  uv.x += (rand(vec2(line, floor(time * 15.))) - .5) * (0.0016 + shock * 0.05);
  float roll = fract(time * 0.045);
  band = 1.0 - smoothstep(0.0, 0.025, abs(uv.y - roll));
  uv.x += band * 0.006 * sin(uv.y * 300.);
  float ca = 0.0018 + shock * 0.02;
  vec3 col = vec3(grab(uv + vec2(ca, 0)).r, grab(uv).g, grab(uv - vec2(ca, 0)).b);
  col = mix(col, grab(uv + vec2(0.004, 0)), 0.25);
  float l = dot(col, vec3(.299, .587, .114));
  col = mix(vec3(l), col, 0.82) * vec3(1.05, 1.0, 0.86);
  if (night > 0.5) col = vec3(0.15, 1.0, 0.3) * pow(l, 0.7) * 1.15;
  return col;
}

vec3 nakedEye(vec2 uv) {
  float ca = shock * 0.02;
  return vec3(grab(uv + vec2(ca, 0)).r, grab(uv).g, grab(uv - vec2(ca, 0)).b);
}

void main() {
  vec2 cc = vUv - 0.5;
  vec2 uv = vUv;
  float band = 0.0;
  bool tape = vhs > 0.5;
  vec3 col = tape ? camcorder(uv, cc, band) : nakedEye(uv);
  col = pow(col, vec3(1.0 / 2.2));
  col += (rand(vUv * res + fract(time)) - .5) * (tape ? (night > .5 ? 0.16 : 0.08) : 0.025);
  if (tape) { col += band * 0.06; col *= 0.94 + 0.06 * sin(vUv.y * res.y * 3.1416); }
  col *= smoothstep(tape ? 0.9 : 1.1, 0.3, length(cc * vec2(1.0, 1.15)));
  col = mix(col, vec3(rand(vUv * 300. + time)), clamp(shock, 0., 1.));
  if (uv.x < 0. || uv.x > 1. || uv.y < 0. || uv.y > 1.) col = vec3(0);
  gl_FragColor = vec4(col, 1.0);
}
`
