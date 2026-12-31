import type { LevelBuilder } from '../../game/level';
import { RING, ringMaterial } from '../../render/materials/ring';
import { Part } from '../kit/paint';

export function placeGalleryPlates(b: LevelBuilder, plates: Part) {
  const name = b.derive('gallery-plates', 'steel', () => {
    const material = ringMaterial();
    const prepare = material.onBeforeCompile;
    material.customProgramCacheKey = () => 'gallery-plates';
    material.onBeforeCompile = function (shader, renderer) {
      prepare.call(this, shader, renderer);
      shader.fragmentShader = shader.fragmentShader.replace('diffuseColor.rgb = albedo;', `
        bool deck = W.y < 2.04 && abs(W.x+30.) < 1.72 && W.z > 8.64 && W.z < 10.97;
        vec2 at = deck ? vec2(W.x+30.,W.z-9.792) : W.xy;
        vec2 grain = deck ? vec2(2.1,0.23) : vec2(0.21,3.6);
        vec4 roll = texture2D(uRingMacro,at*grain);
        vec4 oxide = texture2D(uRingMacro,at*3.8);
        albedo = vec3(.113,.115,.113) * (.76+.53*roll.r+.27*oxide.g);
        rough = .59+.16*oxide.r;
        metal = .59;
        n.xy *= .25;
        if (deck) {
          vec2 d = abs(at);
          float lane = 1.-smoothstep(.105,.225,abs(d.x-.765+.06*sin(at.y*3.7)+.13*(oxide.b-.5)));
          albedo = mix(albedo,vec3(.18,.178,.167),lane*(.47+.47*roll.g));
          rough -= lane*.32;
          vec2 cell = fract(at/.084)-.5;
          cell *= mix(vec2(1.,2.8),vec2(2.8,1.),mod(dot(floor(at/.084),vec2(1.)),2.));
          float diamond = abs(cell.x+cell.y)+abs(cell.x-cell.y)*.62;
          float tread = (1.-smoothstep(.32,.49,diamond))*((.73+.27*oxide.b)*(1.-.87*lane));
          float relief = tread * (1.-smoothstep(.018,.06,length(fwidth(at))));
          albedo *= 1.+.38*relief;
          n.xy += clamp(vec2(dFdx(relief),dFdy(relief)),-1.,1.)*.31;
          float edge = min(1.641-d.x,1.087-d.y);
          float dirt = 1.-smoothstep(-.024,.029,edge+.009*(oxide.r-.5));
          albedo = mix(albedo,vec3(.023,.016,.011),dirt*.88);
          vec2 pocket = d-vec2(1.47,.867);
          float opening = length(pocket*vec2(1.,1.28));
          float lip = 1.-smoothstep(.072,.091,opening);
          albedo = mix(albedo,vec3(.28,.24,.195),lip*.8);
          float cup = 1.-smoothstep(.059,.071,opening);
          albedo = mix(albedo,vec3(.017,.012,.008),cup*.99);
          float pin = (1.-smoothstep(.008,.016,abs(pocket.y+.009)))*cup;
          albedo = mix(albedo,vec3(.25,.23,.2),pin*.85);
          rough = mix(rough,.8,dirt);
        } else {
          float y = W.y-2.;
          float rub = min(abs(y-.31),abs(y-1.067));
          float scars = (1.-smoothstep(.035,.22,rub)) * smoothstep(.45,.73,roll.r);
          float scarsLow = (1.-smoothstep(.035,.20,abs(y-.22+.045*(roll.b-.5))))*smoothstep(.37,.75,roll.g);
          albedo = mix(albedo,vec3(.23,.226,.212),scars*.64+scarsLow*.57);
          rough -= scars*.27+scarsLow*.21;
          n.xy += vec2(.11*(oxide.b-.5),.32*(roll.g-.5))*(.36+scars);
          float slot = mod(W.x+26.,2.)-1.;
          float bolt = abs(abs(slot)-.873);
          float below = min(.31-y,1.067-y);
          if (y>.31) below=1.067-y;
          float rust = (1.-smoothstep(.008,.065,bolt+.038*(oxide.r-.5)))
            * smoothstep(-.025,.04,below)*(1.-smoothstep(.08,.32,below))
            * (.45+.51*roll.b);
          float foot = (1.-smoothstep(.018,.17,y+.09*oxide.b))*.66;
          albedo = mix(albedo,vec3(.16,.064,.025),max(rust,foot*.68));
          albedo *= 1.-.49*foot;
        }
        diffuseColor.rgb = albedo;
      `);
    };
    return material;
  });
  const geo = b.geo;
  b.geo = (paint, geometry, options) => geo.call(b, paint === RING ? name : paint, geometry, options);
  try {
    plates.place(b, [0, 2, 8], 0, { shadow: false });
  } finally {
    b.geo = geo;
  }
}
