/** Local coordinates keep the patterns attached to tanks and panes, even when they are rotated. */
export const wetSurfaceVertex = /* glsl */ `
  varying vec3 vLocal, vEye;
  varying vec2 vUv;
  #include <fog_pars_vertex>
  void main() {
    vLocal = position;
    vUv = uv;
    vec3 world = (modelMatrix * vec4(position, 1.)).xyz;
    vEye = transpose(mat3(modelMatrix)) * (cameraPosition - world);
    vec4 mvPosition = modelViewMatrix * vec4(position, 1.);
    gl_Position = projectionMatrix * mvPosition;
    #include <fog_vertex>
  }
`;

const noise = /* glsl */ `
  vec2 hash22(vec2 p) {
    vec3 q = fract(p.xyx * vec3(.1031, .1030, .0973));
    q += dot(q, q.yzx + 33.33);
    return fract((q.xx + q.yz) * q.zy);
  }
  float noise2(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    f = f*f*(3.-2.*f);
    return mix(mix(hash22(i).x, hash22(i+vec2(1,0)).x, f.x),
               mix(hash22(i+vec2(0,1)).x, hash22(i+1.).x, f.x), f.y);
  }
  float clouds(vec2 p) {
    return .56 * noise2(p) + .29 * noise2(p * 2.07 + 13.) + .15 * noise2(p * 4.17 - 5.);
  }
`;

const finish = /* glsl */ `
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    #include <fog_fragment>
`;

export const tankFragment = /* glsl */ `
  uniform float uTime, uSeed, uDepth;
  uniform vec3 uTint, uLight, uLightColor;
  uniform vec4 uInlets[4];
  varying vec3 vLocal, vEye;
  #include <fog_pars_fragment>
  ${noise}

  // Two moving, refracted projections collect light along the boundaries between wave cells.
  float caustics(vec2 p, float time) {
    vec2 i = floor(p), f = fract(p);
    float d1 = 4., d2 = 4.;
    for (int y = -1; y <= 1; ++y) for (int x = -1; x <= 1; ++x) {
      vec2 cell = vec2(float(x), float(y));
      vec2 key = hash22(i + cell);
      vec2 delta = cell + .5 + .29 * sin(6.283 * key + time * vec2(.63,.47)) - f;
      float d = dot(delta, delta);
      d2 = min(d2, max(d1, d));
      d1 = min(d1, d);
    }
    return 1. - smoothstep(.012, .13, d2 - d1);
  }

  // Ray against a finite luminous strip, in tank space. Rougher ice spreads the same light.
  vec3 strip(vec3 reflected, float width) {
    if (reflected.y <= .01) return vec3(0.);
    vec2 hit = vLocal.xz + reflected.xz * (uLight.y / reflected.y);
    vec2 d = abs(hit - uLight.xz);
    float shape = (1. - smoothstep(.12, .12 + width, d.x))
                * (1. - smoothstep(1.05, 1.05 + width * 2., d.y));
    return uLightColor * shape;
  }

  vec3 bubbleLayer(vec2 p, float scale, float chance) {
    vec2 cell = floor(p * scale), key = hash22(cell);
    vec2 xy = (fract(p * scale) - .5 - (key - .5) * .55) * vec2(1., .81 + key.y * .43);
    float r = length(xy);
    float radius = mix(.055, .20, key.x);
    float aa = max(.008, fwidth(r));
    float body = 1. - smoothstep(radius - aa, radius + aa, r);
    float rim = smoothstep(radius * .48, radius * .88, r) * body;
    float gleam = 1. - smoothstep(.015, .065 + aa, length(xy - vec2(-.035, .05)));
    return vec3(-.14 * body + .32 * rim + .42 * gleam)
      * step(1. - chance, key.y) * (1. - smoothstep(.10, .26, aa));
  }

  void main() {
    vec2 p = vLocal.xz, sampleAt = p + uSeed;
    vec3 view = normalize(vEye);
  #ifdef LINER
    float below = clamp(-vLocal.y, 0., uDepth);
    vec2 projection = sampleAt - (uLight.xz - p) * below / max(.4, uLight.y) * .63;
    vec2 drift = projection + .12 * sin(projection.yx * vec2(7.1, 5.4) + uTime * .55);
    drift += .052 * cos(projection.xy * vec2(17.2, 11.1) - uTime * .8);
    float net = caustics(drift * 3.0, uTime);
    float detail = caustics(drift.yx * vec2(4.1, -4.1) + 21., uTime * .72);
    float scaleFade = 1. - smoothstep(.085, .30, length(fwidth(projection)));
    float pool = exp(-.24 * dot(p - uLight.xz, p - uLight.xz) - .94 * below);
    float grain = clouds(sampleAt * 2.5 + vLocal.y * 4.);
    vec2 laid = abs(fract((p + vec2(vLocal.y, -vLocal.y) * .74) * vec2(1.6, 2.55)) - .5);
    float seam = smoothstep(.455, .50, max(laid.x, laid.y));
    vec3 base = uTint * (.22 + .34 * grain) * mix(1., .72, seam) * exp(-.62 * below);
    vec3 projected = uLightColor * (net * .34 + detail * .12) * pool * scaleFade;
    gl_FragColor = vec4(base + projected, 1.);
  #elif defined(FROZEN)
    // Refract the view into fixed layers. Milky pockets and air stay suspended as the player moves.
    vec2 travel = refract(-view, vec3(0,1,0), .76).xz * min(uDepth, 1.3);
    vec2 top = sampleAt * vec2(1.65, 2.35);
    float nearCloud = clouds(top + travel * .18);
    float deepCloud = clouds((sampleAt + travel * .56) * vec2(3.9, 1.4) + 19.);
    float milk = smoothstep(.25, .80, nearCloud * .64 + deepCloud * .36);
    float rind = smoothstep(.56, .82, clouds(top * 2.6 + 4.));
    float pores = noise2(sampleAt * 98.) * (1. - smoothstep(.006, .035, length(fwidth(p))));
    vec3 base = mix(uTint * .32, vec3(.64, .81, .83), milk * .78 + rind * .14);
    vec3 air = bubbleLayer(sampleAt + travel * .17, 9.4, .31) * .96
             + bubbleLayer(sampleAt + travel * .45 + 23., 24., .24) * .72
             + bubbleLayer(sampleAt + travel * .80 - 4., 32., .26) * .37;
    float sheen = pow(1. - clamp(view.y, 0., 1.), 4.);
    vec2 grain = vec2(noise2(top * 5.), noise2(top.yx * 5. + 12.)) - .5;
    vec3 reflection = strip(reflect(-view, normalize(vec3(grain.x*.09, 1., grain.y*.09))), .39);
    gl_FragColor = vec4(max(vec3(0.), base + air * (1. - .58 * milk) + pores * .025
      + reflection * .34 + vec3(.17,.26,.29) * sheen), 1.);
  #else
    vec2 waves = vec2(sin(p.x*4.1+p.y*2.2+uTime*.75), cos(p.y*5.3-p.x*2.7-uTime*.56)) * .012;
    waves += vec2(cos(p.y*8.2-p.x*6.3-uTime*.94), sin(p.x*9.1+p.y*4.3+uTime*.85)) * .006;
    float ringLight = 0.;
    for (int i = 0; i < 4; ++i) {
      vec4 inlet = uInlets[i];
      if (inlet.z <= 0.) continue;
      float age = mod(uTime + inlet.w, inlet.z);
      vec2 delta = p - inlet.xy;
      float r = length(delta);
      float wave = r - age * .48;
      float crest = exp(-abs(wave) * 37.) * exp(-age * 2.8);
      waves += delta / max(.025, r) * sin(wave*65.) * crest * .043;
      ringLight += crest * .23;
    }
    vec3 n = normalize(vec3(waves.x, 1., waves.y));
    float fresnel = .035 + .83 * pow(1. - max(0., dot(n, view)), 4.6);
    vec3 reflected = reflect(-view, n);
    vec3 reflection = strip(reflected, .13) * .85 + strip(reflected, .42) * .12;
    vec3 surface = uTint * (.25 + fresnel * .83) + reflection + ringLight * uLightColor;
    gl_FragColor = vec4(surface, clamp(.19 + fresnel * .79 + length(reflection) * .38 + ringLight, .19, .91));
  #endif
  ${finish}
  }
`;

export const condensationFragment = /* glsl */ `
  uniform float uCoverage, uSeed;
  uniform vec2 uSize;
  uniform vec3 uTint;
  varying vec3 vEye;
  varying vec2 vUv;
  #include <fog_pars_fragment>
  ${noise}
  void main() {
    vec2 p = vUv * uSize + uSeed;
    vec3 view = normalize(vEye);
    float grazing = pow(1. - abs(view.z), 4.);
    float border = (1. - smoothstep(0., .19, min(vUv.x, 1.-vUv.x)))
                 + (1. - smoothstep(0., .24, vUv.y));
    // Film advances unevenly from the chilled frame, leaving thinner inspection patches.
    float patches = clouds(p * vec2(3.1, 2.1));
    float reach = uCoverage * 1.38 + border * .23 - vUv.y * .24;
    float film = smoothstep(.13, .78, reach + patches * .52 - .44) * (.38 + patches * .62);
    film *= min(1., uCoverage * 5.);

    vec2 cell = p * vec2(34., 43.);
    vec2 key = hash22(floor(cell));
    vec2 xy = fract(cell) - .5 - (key - .5) * .51;
    float d = length(xy);
    float aa = max(.018, fwidth(d));
    float bead = (1. - smoothstep(.17-aa, .17+aa, d)) * step(.58, key.x);
    float lens = (1. - smoothstep(.02, .09+aa, length(xy-vec2(-.047, .069)))) * bead;
    float beadDetail = 1. - smoothstep(.13, .34, length(fwidth(cell)));
    vec2 vertical = p * vec2(12., 1.9);
    vec2 streakKey = hash22(vec2(floor(vertical.x), 7.));
    float track = abs(fract(vertical.x) - (.27 + streakKey.x*.45) + .018*sin(p.y*13.+streakKey.y*15.));
    float streak = (1. - smoothstep(.017, .048 + fwidth(track), track))
      * smoothstep(.32,.81,noise2(vec2(floor(vertical.x), vertical.y)))
      * step(.63, streakKey.y) * (1. - smoothstep(.15, .38, fwidth(vertical.x)));
    float coldFace = gl_FrontFacing ? 1. : .45;
    float textureDetail = film * (bead * .31 + lens * .66) * beadDetail * coldFace;
    float diffuse = film * (.60 - .22 * streak);
    vec3 tint = mix(uTint * .48, uTint * 1.23, clamp(film + textureDetail + grazing * .31, 0., 1.));
    gl_FragColor = vec4(tint, clamp(.04 + diffuse + textureDetail + grazing * .22, .04, .84));
    ${finish}
  }
`;

export const waterFlowVertex = /* glsl */ `
  uniform float uTime, uFlight, uPeriod, uPhase, uWidth;
  uniform vec3 uEnd;
  varying vec2 vUv;
  varying float vAlpha;
  #ifdef MIST_BATCH
    attribute vec3 mistEnd;
    attribute vec4 mistTint;
    attribute vec2 mistStyle;
    varying vec4 vMistTint;
    varying float vMistPhase;
  #endif
  #include <fog_pars_vertex>
  void main() {
    vUv = uv;
    vec3 center = vec3(0.);
    vec2 offset = vec2(0.);
    vAlpha = 1.;
  #ifdef MIST
    float seed = position.x;
    #ifdef MIST_BATCH
      vec3 end = mistEnd;
      float phase = mistStyle.x, width = mistStyle.y;
      vMistTint = mistTint;
      vMistPhase = phase;
    #else
      vec3 end = uEnd;
      float phase = uPhase, width = uWidth;
    #endif
    float age = fract((uTime + phase) / (3.6 + seed * 1.3) + seed);
    vec3 drift = vec3(sin(seed*52.7)*.42, .28 + cos(seed*22.)*.19, cos(seed*31.9)*.42);
    center = end * age + drift * age;
    float roll = seed*13. + age*.4, c = cos(roll), s = sin(roll);
    offset = (mat2(c,s,-s,c) * ((uv-.5) * vec2(1.6,.72))) * width * (.50 + age*1.2);
    vAlpha = smoothstep(0., .26, age) * (1.-smoothstep(.46,1.,age)) * (.56+seed*.44);
  #elif defined(TRICKLE)
    float t = uv.y;
    center = uEnd * vec3(t,t*t,t);
    center.x += sin(t*19.-uTime*8.) * t * uWidth * .25;
    offset.x = (uv.x-.5) * uWidth * (1. - .47*t + .19*sin(t*31.-uTime*11.));
  #else
    float phase = mod(uTime + uPhase + uFlight, uPeriod);
    float fall = clamp(phase/uFlight, 0., 1.);
    center = uEnd * vec3(fall,fall*fall,fall);
    offset = (uv-.5) * uWidth * vec2(.8, 1.+2.1*fall);
    vAlpha = (1.-step(uFlight,phase)) * smoothstep(0.,.14,fall);
  #endif
    #ifdef MIST_BATCH
      center = (instanceMatrix * vec4(center, 1.)).xyz;
    #endif
    vec4 mvPosition = modelViewMatrix * vec4(center,1.);
    mvPosition.xy += offset;
    vAlpha *= smoothstep(.16,.58,-mvPosition.z);
    gl_Position = projectionMatrix * mvPosition;
    #include <fog_vertex>
  }
`;

export const waterFlowFragment = /* glsl */ `
  uniform float uTime, uPhase, uOpacity;
  uniform vec3 uTint;
  varying vec2 vUv;
  varying float vAlpha;
  #ifdef MIST_BATCH
    varying vec4 vMistTint;
    varying float vMistPhase;
  #endif
  #include <fog_pars_fragment>
  ${noise}
  void main() {
    vec2 xy = vUv*2.-1.;
    float alpha;
    #ifdef MIST_BATCH
      vec3 color = vMistTint.rgb;
      float phase = vMistPhase, opacity = vMistTint.a;
    #else
      vec3 color = uTint;
      float phase = uPhase, opacity = uOpacity;
    #endif
  #ifdef MIST
    float shape = max(0., 1.-dot(xy,xy));
    float wisps = clouds(vUv*vec2(4.,3.) + vec2(uTime*.25 + phase, -uTime*.15));
    alpha = shape*shape * smoothstep(.19,.83,wisps) * .24;
  #elif defined(TRICKLE)
    float stream = 1.-smoothstep(.21,.96,abs(xy.x));
    float pulses = .38 + .62*noise2(vec2(xy.x*2.1, vUv.y*19. - uTime*13.));
    alpha = stream * pulses * (1.-smoothstep(.90,1.,vUv.y));
    color *= .74 + .76*pulses;
  #else
    float body = 1.-smoothstep(.38,1.,length(xy));
    float shine = 1.-smoothstep(.07,.44,length(xy-vec2(-.27,.28)));
    alpha = body * (.51 + shine*.49);
    color *= 1. + shine * .57;
  #endif
    gl_FragColor = vec4(color, alpha * vAlpha * opacity);
    ${finish}
  }
`;
