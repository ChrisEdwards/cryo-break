import { CanvasTexture, MeshStandardMaterial } from 'three';

export enum Finish {
  Round,
  Cast,
  Oak,
  Splinter,
  Frame,
  Orange,
  Bed,
  Ghost,
  Wire,
  Scale,
}

const varying = 'varying vec4 vBlank,vExtent; varying vec3 vBay; varying float vHeat;\n';
export function stockFinish() {
  const m = new MeshStandardMaterial();
  let digits: CanvasTexture | undefined;
  m.onBeforeCompile = (s) => {
    if (!digits) {
      const sheet = document.createElement('canvas');
      sheet.width = 640;
      sheet.height = 96;
      const ctx = sheet.getContext('2d')!;
      ctx.font = 'bold 80px "Arial Narrow",sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      for (let i = 0; i < 10; i++) ctx.fillText(String(i), 32 + 64 * i, 51, 50);
      digits = new CanvasTexture(sheet);
      m.addEventListener('dispose', () => digits?.dispose());
    }
    s.uniforms.punch = { value: digits };
    s.vertexShader =
      varying +
      'attribute vec4 blank,extent; attribute float heat;\n' +
      s.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\nvBlank=blank;vExtent=extent;vBay=position;vHeat=heat;',
      );
    s.fragmentShader =
      varying +
      helpers +
      s.fragmentShader
        .replace('#include <color_fragment>', finish)
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=roughStock;')
        .replace('#include <metalnessmap_fragment>', 'float metalnessFactor=metalStock;')
        .replace(
          '#include <normal_fragment_maps>',
          `
        vec3 sx=dFdx(-vViewPosition), sy=dFdy(-vViewPosition);
        vec3 A=cross(sy,normal), B=cross(normal,sx);
        float det=dot(sx,A);
        normal=normalize(normal-sign(det)*(dFdx(relief)*A+dFdy(relief)*B)/max(abs(det),1e-10));
      `,
        );
  };
  return m;
}
const helpers = `
uniform sampler2D punch;
float sHash(vec2 p){
 vec3 q=fract(p.xyx*vec3(.1031,.1030,.0973));q+=dot(q,q.yzx+33.33);
 return fract((q.x+q.y)*q.z);
}
float sNoise(vec2 p){
 vec2 i=floor(p),t=fract(p);t=t*t*(3.-2.*t);
 return mix(mix(sHash(i),sHash(i+vec2(1,0)),t.x),mix(sHash(i+vec2(0,1)),sHash(i+1.),t.x),t.y);
}
float heatStamp(vec2 p){
 vec2 t=p*vec2(69.,39.)+vec2(2.5,.5);
 float i=floor(t.x);
 float place=i==0.?10000.:i==1.?1000.:i==2.?100.:i==3.?10.:1.;
 float digit=mod(floor((vHeat+.5)/place),10.);
 vec2 uv=vec2((digit+fract(t.x))*.1,t.y);
 float ink=textureGrad(punch,uv,dFdx(t)*vec2(.1,1.),dFdy(t)*vec2(.1,1.)).a;
 return i<0.||i>4.||abs(t.y-.5)>.5?0.:ink;
}
`;
const finish = `
 vec3 p=vBlank.xyz, halfSize=vExtent.xyz, gap=halfSize-abs(p);
 float seed=vBlank.w;
 int kind=int(vExtent.w+.5);
 vec2 q=p.xy+vec2(.73,-.61)*p.z+13.*seed;
 float px=max(length(dFdx(q)),length(dFdy(q)));
 float crisp=1.-smoothstep(.003,.013,px);
 float grain=mix(.5,sNoise(q*381.),crisp);
 float pits=sNoise(q*108.);
 float bloom=sNoise(q*17.);
 float flake=.38*bloom+.36*pits+.26*grain;
 float relief=.00058*(grain-.5)+.00042*(pits-.5);
 float roughStock=.56+.18*(grain-.5), metalStock=.38;
 vec3 steel=vec3(.166,.167,.177)*(.53+.92*flake);
 vec3 rust=mix(vec3(.09,.026,.009),vec3(.44,.158,.038),pits);
 vec3 coat=steel;
 float edge=max(min(gap.x,gap.y),min(max(gap.x,gap.y),gap.z));
 if(kind==${Finish.Round}||kind==${Finish.Cast}){
   bool roundBar=kind==${Finish.Round};
   float margin=roundBar?halfSize.x-length(p.xy):min(gap.x,gap.y);
   float face=1.-smoothstep(.002,.009,gap.z);
   vec2 end=vec2(sign(p.z)*p.x,p.y);
   float angle=roundBar?(seed-.5)*1.8:1.13+seed*.82;
   vec2 cut=mat2(cos(angle),sin(angle),-sin(angle),cos(angle))*end;
   cut.y+=cut.x*cut.x*.26;
   float stroke=sNoise(cut*vec2(5.,315.)+seed*43.);
   float kerf=sNoise(cut*vec2(12.,113.)+seed*21.);
   float saw=(stroke-.5)*crisp+.31*(kerf-.5);
   float scale=smoothstep(.21,.82,flake);
   coat=mix(vec3(.034,.039,.054),vec3(.154,.152,.151),scale);
   if(roundBar){
     coat*=.8+.23*sNoise(vec2(p.z*90.,q.x*2.));
     coat=mix(coat,vec3(.29,.27,.252)*(.8+.39*seed+.82*saw+.14*(grain-.5)),face);
     roughStock-=face*.17;
   }else{
     coat*=.95+.48*seed+1.38*saw*face;
     float low=halfSize.y+p.y;
     float oxide=1.-smoothstep(.014,.052,low+.122*(flake-.5));
     coat=mix(coat,rust*1.38,oxide*smoothstep(.18,.52,pits));
     coat*=.44+.56*smoothstep(0.,.038,low);
   }
   relief+=face*saw*(roundBar?.00083:.0016);
   float rim=1.-smoothstep(.0,.016,min(margin,gap.z)+.049*(flake-.5));
   rim*=1.-smoothstep(.005,.021,max(margin,gap.z));
   coat=mix(coat,mix(rust,vec3(.54),smoothstep(.57,.73,pits)),rim*(roundBar?.37:.51));
   vec2 stamp=end-vec2(.03*(seed-.5),-.046+.018*seed);
   float ink=heatStamp(stamp)*face;
   if(!roundBar) coat+=vec3(.088,.078,.065)*(1.-smoothstep(.0,.013,length(max(abs(stamp)-vec2(.036,.01),vec2(0)))))*face;
   coat=mix(coat,vec3(.004),ink);
   relief-=ink*.00048;
   if(roundBar && abs(vBay.x-p.x)>.47 && vBay.y>1.8){
     float x=end.x-end.y*.49+.003*(grain-.5);
     float tick=1.-smoothstep(.002,.004,abs(x-.031*clamp(floor(x/.031+.5),-1.,1.)));
     coat=mix(coat,vec3(.91,.82,.64),tick*face*(1.-smoothstep(.029,.037,abs(end.y-.019)))*(.85+.15*grain));
   }
 }else if(kind==${Finish.Oak}||kind==${Finish.Splinter}){
   vec2 knot=p.xy+vec2(.033,-.019)*seed;
   float ring=length(knot)+.008*bloom+.004*pits;
   float fibre=sNoise(vec2(ring*210.,p.z*5.));
   float split=abs(knot.x+.25*knot.y+.007*(pits-.5));
   coat=mix(vec3(.105,.044,.019),vec3(.62,.337,.134),.69*fibre+.31*grain);
   coat*=.3+.7*smoothstep(.001,.004,split);
   if(kind==${Finish.Oak})coat*=.43+.57*smoothstep(.0,.018,gap.y);
   roughStock=.86;metalStock=.0;relief+=.0012*fibre;
 }else if(kind==${Finish.Wire}){
   coat=steel*(.91+.43*pits);metalStock=.67;roughStock=.33;
 }else if(kind==${Finish.Scale}){
   coat=mix(steel*.45,rust,step(.83,seed));roughStock=.45;coat*=1.65;
 }else{
   bool paint=kind==${Finish.Orange};
   coat=paint?vec3(.55,.148,.021)*(.67+.34*bloom+.25*pits):steel*.73;
   float chip=(1.-smoothstep(.003,.032,edge+.013*(bloom-.5))) * smoothstep(.42,.72,flake);
   coat=mix(coat,rust,chip);
   coat=mix(coat,vec3(.74,.73,.69),smoothstep(.51,.86,chip));
   relief-=.00065*chip;
   if(kind==${Finish.Ghost}){
     float line=abs(fract((p.x+.017*bloom)*(4.8+seed*2.))- .5);
     coat=mix(coat,rust,(1.-smoothstep(.12,.31,line))*(.17+.53*pits)*smoothstep(.17,.54,bloom));
   }
   if(kind==${Finish.Bed}){
     float runner=max(abs(abs(p.x)-.47)-.086,abs(p.z+.026)-1.041);
     coat*=.17+.83*smoothstep(0.,.056,runner);
     coat*=.36+.64*smoothstep(.9,1.1,abs(p.z));
   }
 }
 diffuseColor.rgb=coat;
`;
