import { CanvasTexture, MeshStandardMaterial } from 'three';

export enum Finish {
  Round,
  Hex,
  Tube,
  Canvas,
  Tie,
  Hide,
  Chalk,
  Cord,
  Cast,
  Oak,
  Splinter,
  Frame,
  Upright,
  Orange,
  Bed,
  Ghost,
  Crease,
  Scar,
  Crust,
  Contact,
  Wire,
  Scale,
}

const varying = '#define STRIP 1.9\nvarying vec4 vBlank,vExtent; varying vec3 vBay,vEye; varying float vHeat;\n';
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
      'attribute vec3 shelf; attribute vec4 blank,extent; attribute float heat,yaw;\n' +
      s.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\nvBlank=blank;vExtent=extent;vBay=shelf;vEye=(cameraPosition-modelMatrix[3].xyz)*mat3(modelMatrix)-position;vEye.xz=mat2(cos(yaw),sin(yaw),-sin(yaw),cos(yaw))*vEye.xz;vHeat=heat;',
      );
    s.fragmentShader =
      varying +
      helpers +
      s.fragmentShader
        .replace('#include <color_fragment>', finish)
        .replace(
          '#include <emissivemap_fragment>',
          `
        // Soft reflected light off the load reaches the underside of the folds.
        if (kind==${Finish.Bed}||kind==${Finish.Ghost}||kind==${Finish.Frame})
          totalEmissiveRadiance+=coat*.14*smoothstep(.0,.035,-vBlank.y);
        if (kind==${Finish.Bed}||kind==${Finish.Ghost})
          totalEmissiveRadiance+=vec3(.009,.008,.007)*smoothstep(.0,.35,vEye.y*-1.)*(.57+.56*bloom);
        // Only ten lamps burn at once, and the bend holds ten racks: each rack's own strip light is worked out here.
        vec3 strip=vec3(0.,5.9,-3.1)-vBay, turnedTo=normalize(cross(dFdx(vBay),dFdy(vBay)));
        turnedTo*=sign(dot(turnedTo,vEye));
        totalEmissiveRadiance+=coat*vec3(1.,.95,.88)*STRIP*max(0.,dot(turnedTo,normalize(strip)))/(1.+.09*dot(strip,strip));
        `,
        )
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
 float relief=.000036*(grain-.5)+.000028*(pits-.5);
 float roughStock=.56+.18*(grain-.5), metalStock=.38;
 vec3 steel=vec3(.166,.167,.177)*(.53+.92*flake);
 vec3 rust=mix(vec3(.09,.026,.009),vec3(.44,.158,.038),pits);
 vec3 coat=steel;
 float edge=max(min(gap.x,gap.y),min(max(gap.x,gap.y),gap.z));
 if(kind==${Finish.Canvas}){
   float weave=sNoise(q*vec2(115.,31.));
   coat=vec3(.104,.158,.132)*(.64+.36*bloom+.29*weave);
   roughStock=.93;metalStock=.02;relief+=.00013*weave;
 }else if(kind==${Finish.Round}||kind==${Finish.Cast}||kind==${Finish.Hex}||kind==${Finish.Tube}){
   bool roundBar=kind!=${Finish.Cast};
   float margin=roundBar?halfSize.x-length(p.xy):min(gap.x,gap.y);
   if(kind==${Finish.Hex})margin=halfSize.y-max(abs(p.y),dot(abs(p.xy),vec2(.8660254,.5)));
   float face=1.-smoothstep(.002,.009,gap.z);
   vec2 end=vec2(sign(p.z)*p.x,p.y);
   if(roundBar){
     // Reflect the strip across the tooth direction. Rotation and the
     // lubricant left on the cut change the width of its reflection.
     float angle=(seed-.5)*2.42;
     vec2 along=vec2(cos(angle),sin(angle));
     vec2 cut=vec2(dot(end,along),dot(end,vec2(-along.y,along.x)));
     float kerf=(sNoise(cut*vec2(7.,314.)+seed*43.)-.5)*crisp;
     vec3 halfway=normalize(normalize(vEye)+normalize(vec3(0.,5.38,-2.98)-vBay));
     float across=dot(halfway.xy,along);
     float sheen=exp(-12.*across*across);
     float oil=step(.76,seed)*smoothstep(.52,.75,bloom+.23*pits-.12);
     float oxide=1.-smoothstep(.009,.017,margin+.005*(pits-.5));
     float burr=(1.-smoothstep(.0006,.0026,abs(margin-.009)))*smoothstep(.23,.57,flake);
     vec3 cutSteel=vec3(.075,.08,.085)*(.56+.76*seed+.58*kerf+.84*sheen);
     cutSteel=mix(cutSteel,vec3(.039,.033,.023),oil*.67);
     cutSteel=mix(cutSteel,mix(vec3(.017,.016,.015),rust*.65,step(seed,.54)*smoothstep(.4,.69,flake)),oxide);
     coat=mix(steel*.34*(.78+.31*sNoise(vec2(p.z*90.,q.x*2.))),cutSteel,face);
     coat+=vec3(.18,.19,.20)*burr;
     metalStock=.69;roughStock=.46-.14*face-.08*sheen+.12*oxide+.024*kerf;
     relief+=face*(kerf*.000061+burr*.00022);
   }else{
     // Broad plates of scale overlap a second, finer fractured layer.
     vec2 scaleUV=q*vec2(24.,33.)+.32*vec2(pits,bloom);
     float scaleA=sNoise(scaleUV)+.23*(grain-.5);
     float scaleB=sNoise(scaleUV.yx*1.92+8.)+.18*(pits-.5);
     float layer=smoothstep(.44,.51,scaleA)+.68*smoothstep(.53,.6,scaleB);
     float curled=1.-smoothstep(.01,.064,min(abs(scaleA-.47),abs(scaleB-.56)));
     float low=halfSize.y+p.y, high=halfSize.y-p.y;
     float top=1.-smoothstep(.0,.039,high+.033*(flake-.5));
     float oxide=1.-smoothstep(.009,.055,low+.103*(flake-.5));
     float tone=sNoise(q*3.2);
     float temper=1.-smoothstep(.0,.155,length(vec2(halfSize.x-end.x,high))+.037*(bloom-.5));
     coat=mix(vec3(.059,.056,.054),vec3(.044,.057,.073),temper*.65)*(.78+.32*tone+.13*seed);
     coat=mix(coat,rust,oxide*(.46+.49*grain));
     coat*=.48+.52*smoothstep(0.,.029,low);
     relief+=crisp*(.00023*layer+(.00016+.00039*top)*curled);
     roughStock=.65+.06*(grain-.5)-.06*curled+.09*top;
   }
   // Cut ends in the skip face the lamp. The deep bin occludes the shafts.
   if(kind==${Finish.Round} && vHeat>60000.) coat*=1.35+.87*face;
   vec2 stamp=end-vec2(.03*(seed-.5),-.046+.018*seed);
   if(kind==${Finish.Tube}){
     float bore=length(end)/halfSize.x;
     coat*=.048+.952*smoothstep(.72,.76,bore);
     stamp=(end-vec2(0.,-.078))*1.6;
   }
   float ink=heatStamp(stamp)*face;
   coat=mix(coat,vec3(.004),ink);
   relief-=ink*.00021;roughStock=mix(roughStock,.75,ink);
   if((vHeat<60000. && roundBar && abs(vBay.x-p.x)>.47 && vBay.y>1.8) ||
      (vHeat>60000. && (abs(vBay.x-p.x)>.31 || !roundBar))){
     if(!roundBar)end+=vec2(.15,.006);
     if(kind==${Finish.Tube})end=(end-vec2(0.,.071))*2.8;
     float lot=floor(vHeat+.5);
     end.x*=mod(lot,2.)<1.?1.:-1.;
     float x=end.x-end.y*(vHeat<60000.?.49:.23+.072*mod(lot,7.))+.003*(grain-.5);
     float tick=1.-smoothstep(.002,.004,abs(x-.031*clamp(floor(x/.031+.5),-1.,vHeat<60000.?1.:mod(lot,3.)-1.)));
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
   float plank=1.-step(.015,halfSize.y);
   coat=mix(coat,vec3(.216,.116,.051),plank*.73);
   roughStock=.86;metalStock=.0;relief+=mix(.00091,.00012,plank)*fibre;
 }else if(kind==${Finish.Tie}){
   coat=steel*(.26+.18*pits);metalStock=.64;roughStock=.41;
 }else if(kind==${Finish.Hide}||kind==${Finish.Cord}||kind==${Finish.Chalk}){
   coat=(kind==${Finish.Chalk}?vec3(.79,.74,.61):kind==${Finish.Hide}?vec3(.15,.088,.046):vec3(.179,.102,.039))*(.57+.77*flake);
   roughStock=.91;metalStock=.0;relief+=.00025*grain;
 }else if(kind==${Finish.Wire}){
   coat=steel*(.91+.43*pits);metalStock=.67;roughStock=.33;
 }else if(kind==${Finish.Contact}){
   coat=vec3(.008,.006,.005);metalStock=0.;roughStock=1.;
 }else if(kind==${Finish.Scale}||kind==${Finish.Crust}){
   coat=mix(steel*(.09+.39*seed),rust*.46,step(.92,seed));roughStock=.53;
   if(kind==${Finish.Scale})coat*=.08+1.12*smoothstep(.00015,.0011,p.y);
   relief+=.00031*(grain-.5);
 }else{
   bool paint=kind==${Finish.Orange}||kind==${Finish.Crease};
   float lower=halfSize.y+p.y;
   float runoff=sNoise(vec2((p.x+seed)*78.,p.y*5.+p.z*3.));
   float grime=1.-smoothstep(.002,.041,lower+.012*(runoff-.5));
   float bleed=1.-smoothstep(.012,.107,gap.x+.06*(runoff-.5));
   float chip=(1.-smoothstep(.001,.024,edge+.018*(bloom-.5)))*smoothstep(.36,.72,flake);
   if(kind==${Finish.Upright}){
     float strike=min(abs(vBay.y-.51-.14*seed),abs(vBay.y-1.29+.19*seed));
     float cluster=1.-smoothstep(.035,.155,strike+.076*(bloom-.5));
     chip*=cluster*smoothstep(.31,.62,sNoise(q*vec2(23.,8.)));
   }
   if(paint){
     coat=vec3(.269,.062,.006)*(.71+.37*bloom+.21*pits);
     float rub=(1.-smoothstep(.004,.035,halfSize.y-p.y))*smoothstep(.42,.74,runoff);
     coat=mix(coat,vec3(.138,.103,.069),rub*.66);
     coat*=1.-.61*grime;
     coat=mix(coat,rust*.53,bleed*(.33+.6*runoff));
     if(kind==${Finish.Crease}){
       float split=abs(vBay.x+.09+.19*p.y+.012*(pits-.5));
       coat=mix(coat,rust*.68,1.-smoothstep(.003,.042,split+.024*(flake-.5)));
       coat*=.19+.81*smoothstep(.001,.006,split);
     }
     roughStock=.42+.07*grime;metalStock=.19;
   }else{
     coat=vec3(.107,.114,.118)*(.72+.32*bloom+.16*grain+.08*pits);
     roughStock=.41+.056*pits;metalStock=.58;
   }
   coat=mix(coat,rust*.64,smoothstep(.14,.45,chip));
   coat=mix(coat,vec3(.032,.035,.038),smoothstep(.42,.64,chip));
   float ice=(1.-smoothstep(.0,.006,halfSize.y-p.y))*smoothstep(.56,.8,flake)*crisp;
   coat=mix(coat,vec3(.33,.36,.38),ice*.48);
   if(kind==${Finish.Ghost}||kind==${Finish.Bed}||kind==${Finish.Scar}){
     float trapped=1.-smoothstep(.0,.046,gap.x+.023*(pits-.5));
     float pool=smoothstep(.43,.76,.48*bloom+.21*pits+.31*trapped);
     coat=mix(coat,rust*.66,pool);
     coat*=.76+.24*smoothstep(.0,.012,lower);
     if(kind==${Finish.Ghost}||kind==${Finish.Scar}){
       float bar=abs(fract((vBay.x+.014*bloom+.005*vBay.z)*4.35)-.5);
       float trace=(1.-smoothstep(.03,.12,abs(bar-.37)))*smoothstep(.2,.67,flake);
       coat=mix(coat,rust,(trace+.19*(1.-smoothstep(.32,.43,bar)))*(1.-smoothstep(.88,1.06,abs(vBay.z))));
     }
     if(kind==${Finish.Scar}){
       float track=abs(vBay.x+.095+vBay.z*.26+.004*(grain-.5));
       float score=(1.-smoothstep(.006,.024,track))*smoothstep(-.48,.46,-vBay.z);
       coat=mix(coat,vec3(.34,.31,.287)*(.54+.76*grain),score);
       coat*=.35+.65*smoothstep(.001,.005,abs(track-.017));
       roughStock-=.21*score;relief-=.002*score;
     }
     if(kind==${Finish.Bed}){
       float runner=max(abs(abs(vBay.x)-.47)-.086,abs(vBay.z+.026)-1.041);
       coat*=.17+.83*smoothstep(0.,.056,runner);
       coat*=.36+.64*smoothstep(.9,1.1,abs(vBay.z));
     }
   }
 }
 diffuseColor.rgb=coat;
`;
