import { CanvasTexture, MeshStandardMaterial } from 'three';

export enum Stock {
  Tee,
  Core,
  Ochre,
  Red,
  Vane,
  Pine,
  Lime,
  Plug,
  String,
  Brass,
  Deck,
  Lip,
  Oxide,
  Yellow,
  Print,
  Shelf,
  Scroll,
  Split,
}

const varyings = 'varying vec4 vBlank, vStock; varying vec3 vRack;\n';
export function patternFinish() {
  const m = new MeshStandardMaterial();
  // Same condensed face and stencil bridges as kit/labels. Build only on the renderer.
  let digits: CanvasTexture | undefined;
  m.onBeforeCompile = (s) => {
    if (!digits) {
      const sheet = document.createElement('canvas');
      sheet.width = 640;
      sheet.height = 96;
      const ctx = sheet.getContext('2d')!;
      ctx.font = '700 96px "DIN Condensed", "Arial Narrow", "Roboto Condensed", Arial, sans-serif';
      ctx.textBaseline = 'middle';
      ctx.textAlign = 'center';
      for (let i = 0; i < 10; i++) {
        ctx.fillText(String(i), i * 64 + 32, 52, 53);
        ctx.clearRect(i * 64 + 31, 40, 2, 18);
      }
      digits = new CanvasTexture(sheet);
      m.addEventListener('dispose', () => digits?.dispose());
    }
    s.uniforms.jobs = { value: digits };
    s.vertexShader =
      varyings +
      'attribute vec4 grain, info;\n' +
      s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvBlank=grain; vStock=info; vRack=position;');
    s.fragmentShader =
      varyings +
      helpers +
      s.fragmentShader
        .replace('#include <color_fragment>', finish)
        .replace(
          '#include <lights_physical_fragment>',
          '#include <lights_physical_fragment>\nmaterial.specularColor *= mix(.48,1.,metal);',
        )
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=polish;')
        .replace('#include <metalnessmap_fragment>', 'float metalnessFactor=metal;')
        .replace(
          '#include <normal_fragment_maps>',
          `
      vec3 Sx=dFdx(-vViewPosition), Sy=dFdy(-vViewPosition);
      vec3 A=cross(Sy,normal), B=cross(normal,Sx);
      float det=dot(Sx,A);
      normal=normalize(normal-sign(det)*(dFdx(relief)*A+dFdy(relief)*B)/max(abs(det),1e-10));
      `,
        );
  };
  return m;
}
const helpers = `
float seed2(vec2 p){
 vec3 q=fract(p.xyx*vec3(.1031,.1030,.0973)); q+=dot(q,q.yzx+33.33);
 return fract((q.x+q.y)*q.z);
}
float grainNoise(vec2 p){
 vec2 a=floor(p),t=fract(p);t=t*t*(3.-2.*t);
 return mix(mix(seed2(a),seed2(a+vec2(1,0)),t.x),mix(seed2(a+vec2(0,1)),seed2(a+1.),t.x),t.y);
}
float pad(vec2 p,vec2 w){
 return 1.-smoothstep(0.,.046,length(max(abs(p)-w,vec2(0))));
}
uniform sampler2D jobs;
float stamp(vec2 p,float job){
 vec2 t=p*vec2(69.,41.)+vec2(1.5,.5);
 float i=floor(t.x);
 float digit=mod(floor((job+.5)/(i==0.?100.:i==1.?10.:1.)),10.);
 vec2 uv=vec2((digit+.5+(fract(t.x)-.5)*.66)*.1,t.y);
 float ink=textureGrad(jobs,uv,dFdx(t)*vec2(.1,1.),dFdy(t)*vec2(.1,1.)).a;
 return i<0.||i>2.||abs(t.y-.5)>.5?0.:ink;
}
`;
const finish = `
 vec3 p=vBlank.xyz;
 int type=int(vStock.x+.5);
 bool upright=(type==${Stock.Tee}&&p.y>.105&&abs(p.x)<.15)||(type==${Stock.Core}&&abs(p.x)>.187&&abs(p.y-.067)<.154);
 vec3 plank=upright?p.yxz:p;
 if(type==${Stock.Lime}||type==${Stock.Plug})plank=p.zyx;
 vec2 g=p.xy+vec2(.72,-.57)*p.z+vStock.y;
 float fleck=grainNoise(g*490.);
 float cloud=grainNoise(g*18.);
 float mottle=grainNoise(g*57.)*.47+grainNoise(g*142.)*.32+fleck*.21;
 float edge=max(0.,vBlank.w), dirt=smoothstep(.3,.95,-vBlank.w);
 vec2 board=plank.xy+vec2(.25,.35)*plank.z+vStock.y;
 board.y+=.005*grainNoise(board*vec2(8.,19.))+.0008*mottle;
 float wood=grainNoise(board*vec2(18.,370.))*.61+grainNoise(board*vec2(38.,740.))*.39;
 vec2 stroke=board;
 if(type==${Stock.Vane})stroke=vec2(p.x-p.z,length(p.xz-vec2(.064,-.126)));
 if(type==${Stock.Scroll})stroke=vec2(p.x-p.y,length(p.xy)+.15*p.z);
 if(type==${Stock.Red})stroke=vec2(p.x+p.z,length(p.xz)+p.y);
 if(type==${Stock.Ochre}&&p.y>.1)stroke=vec2(p.x,length(p.xy-vec2(0.,.2))+.43*p.z);
 if(type==${Stock.Tee})stroke=vec2(plank.x,plank.y+.24*plank.z-.059*(1.-smoothstep(.0,.12,abs(plank.x)))*smoothstep(.0,.06,plank.y));
 float brush=grainNoise((stroke+vStock.y+.001*mottle)*vec2(33.,520.));
 vec3 pine=vec3(.46,.176,.04),lime=vec3(.66,.36,.134),mahogany=vec3(.32,.092,.031);
 vec3 timber=type==${Stock.Tee}?mahogany:type==${Stock.Lime}?lime:type==${Stock.Plug}?vec3(.097,.034,.012):pine;
 float stain=1.;
 bool red=type==${Stock.Red}||type==${Stock.Vane}||type==${Stock.Tee}||type==${Stock.Oxide}||type==${Stock.Scroll}||type==${Stock.Split};
 bool painted=red||type==${Stock.Ochre}||type==${Stock.Yellow}||type==${Stock.Print};
 bool black=type==${Stock.Print};
 float crown=0.;
 if(type==${Stock.Tee}){
   float end=max(abs(p.x),p.y);
   black=end>.186;
   float flange=length(vec2(end==p.y?p.x:p.y,p.z));
   if(flange>.109&&end>.16)edge=max(edge,.55*smoothstep(.004,.011,abs(end-.174)));
   if(end<.162&&p.z<.003&&vStock.w<-.65)painted=false;
   float joint=abs(end-.162);
   stain*=.35+.65*smoothstep(.0,.019,joint);
   crown=smoothstep(.055,.085,p.z);
   float pin=min(length(p.xy-vec2(0.,.147)),length(vec2(abs(p.x)-.087,p.y)));
   if(p.z<.01)stain*=.21+.79*smoothstep(.01,.023,pin);
   if(p.z<.01&&end<.16)stain*=.61;
   vec2 plate=abs(p.xy+vec2(0.,p.z<.01?.046:.017));
   stain*=.42+.58*smoothstep(0.,.012,length(max(plate-vec2(.035,.015),0.)));
 }
 if(type==${Stock.Core}){
   painted=p.z<-.002&&abs(p.x)<.22&&p.y>-.076&&p.y<.22&&p.z>-.113;
   float joint=abs(abs(p.y-.067)-.154);
   if(!painted)stain*=.36+.64*smoothstep(0.,.0025,joint);
   if(abs(p.y-.067)<.154&&!painted)stain*=.39+.61*smoothstep(.0,.002,abs(abs(p.x)-.187));
   if(painted){stain*=.66+.34*smoothstep(.0,.032,.062+p.z);edge=0.;}
 }
 if(type==${Stock.Ochre}){
    stain*=.58+.42*smoothstep(.0,.002,abs(p.y-.2));
    stain*=.28+.72*smoothstep(.0,.11,p.z+.023);
 }
 if(type==${Stock.Vane}){
   stain*=.43+.57*smoothstep(.0,.041,p.y);
   edge=max(edge,smoothstep(.047,.056,p.y)*(1.-smoothstep(.057,.067,p.y)));
   edge=max(edge,smoothstep(.077,.086,p.y));
 }
 if(type==${Stock.Red})edge=max(edge,smoothstep(.208,.218,length(p.xz)));
 if(type==${Stock.Oxide}||type==${Stock.Yellow}){
    // Stepped brass tooling leaves a line around the rim, broken at each scarf.
    float radius=length(p.xy);
    if(radius>.39){
      float joint=abs(fract(atan(p.y,p.x)*1.91+.24)-.5);
      stain*=.42+.58*smoothstep(.0,.014,joint);
      edge+=.59*(1.-smoothstep(.0,.006,min(abs(radius-.458),abs(radius-.392))));
    }
    edge*=.8;
 }
 if(type==${Stock.Scroll}){
    float a=atan(p.y,p.x);
    float joint=abs(fract(a*1.91+.5)-.5);
    stain*=.56+.44*smoothstep(.0,.018,joint);
    edge=.23;
    stain*=.76+.24*smoothstep(.175,.26,length(p.xy));
    float seam=abs(p.z);
    stain*=.47+.53*smoothstep(.0008,.0035,seam);
    edge+=.54*(1.-smoothstep(.001,.009,seam));
    edge+=.68*(1.-smoothstep(.0,.024,joint));
 }
 if(type==${Stock.Split}){
    if(p.z>-.005)painted=false;
    float run=length(p.yz),stem=max(length(p.xz),.043-p.y);
    float fillet=max(.082-abs(run-stem),0.);
    if(p.z<-.004&&min(run,stem)-fillet*fillet/.328<.099){painted=false;stain*=.62;}
 }
 float chip=mottle+.35*cloud+.13*fleck;
 vec3 paint=black?vec3(.009,.007,.005):red?vec3(.207,.029,.009):vec3(.61,.245,.007);
 if(type==${Stock.Tee}||type==${Stock.Ochre})edge=min(1.,edge*(type==${Stock.Tee}?2.6:1.8));
 if(type==${Stock.Red}||type==${Stock.Vane})edge*=.72;
 float cut=chip+.42*min(edge,1.);
 // Small, short scars left by withdrawing the pattern from sand.
 float scratch=smoothstep(.84,.96,grainNoise((stroke+vStock.y+.0006*mottle)*vec2(95.,610.)))*smoothstep(.38,.65,cloud);

 float worn=painted?smoothstep(1.153,1.187,cut)*smoothstep(.1,.37,edge):1.;
 float rim=painted?smoothstep(1.105,1.15,cut)*smoothstep(.1,.37,edge)*(1.-worn):0.;
 vec3 base=timber*(.29+.35*cloud+.88*wood+.24*(fleck-.5));
 vec3 col=mix(paint*(.35+.5*mottle+.56*cloud+.21*brush+.06*wood+.24*crown+.32*edge),base,worn);
 col*=1.-.78*rim;
 if(type!=${Stock.Core})col=mix(col,lime,scratch*.31);
 float polish=mix(.31+.27*mottle+.15*cloud,.32+.21*cloud,worn);
 float metal=0.;
 float relief=.00019*(brush+fleck-scratch)+.0001*wood*worn-.00036*worn;
 float bottom=vRack.y<-.08?vRack.y+.58:vRack.y;
 if(type>=${Stock.Pine})bottom=vRack.y>.45&&vRack.y<1.1?1.:mod(vRack.y+.002,.58);
 float up=clamp(inverseTransformDirection(normalize(vNormal),viewMatrix).y,0.,1.);
 col=mix(col,vec3(.36,.26,.14),up*up*smoothstep(.36,.79,mottle)*.44);
 col*=.72*stain*(1.-.76*dirt)*(.33+.67*smoothstep(.0,.024,bottom));
 if(type>=${Stock.Oxide})col*=1.27;
 if(type==${Stock.Oxide}||type==${Stock.Yellow}||type==${Stock.Scroll}){
   float rub=grainNoise(g*vec2(131.,80.));
   col*=.79+.35*cloud+.24*(rub-.5);
   polish+=.17*(rub-.5);
 }
 if(type==${Stock.String}){col=lime*(.56+.38*fleck);polish=.85;}
 if(type==${Stock.Brass}){
   col=vec3(.75,.41,.085)*(.19+.86*mottle);metal=.56;polish=.43;
   if(vStock.z>0.&&vStock.w>.9){
     float d=length(vec2(abs(p.x)-.03,p.y));
     float border=max(abs(p.x)-.033,abs(p.y)-.013);
     float ink=max(stamp(p.xy,vStock.z),1.-smoothstep(.0027,.0036,d));
     col*=1.-.76*(1.-smoothstep(.0005,.0017,abs(border)));
     col*=1.-ink;relief=-ink*.0003+.0008*smoothstep(.0,.002,border);polish+=.52*ink;
     metal=mix(metal,1.,ink);
     if(d<.002){col=vec3(.38,.24,.1);polish=.31;relief=.002-d;}
   }
 }
 if(type==${Stock.Deck}||type==${Stock.Lip}||type==${Stock.Shelf}){
   col=vec3(.031,.034,.039)*(.55+.74*mottle);
   polish=.71;metal=.29;relief=.00009*fleck;
   if(type==${Stock.Lip}){
     float hit=smoothstep(.017,.024,abs(p.y)+.025*(mottle-.56))*smoothstep(.019,.031,p.z);
     col=mix(col,mix(vec3(.16,.046,.011),vec3(.21,.19,.16),smoothstep(.41,.62,cloud)),hit*.78);
   }
   if(type==${Stock.Shelf}){
     vec2 q=vRack.xz;
     float shade=0.;
     if(vStock.z==573.)shade=pad(q-vec2(.013,.29),vec2(.091,.117));
     if(vStock.z==305.)shade=pad(vec2(abs(q.x-.062)-.243,q.y-.30),vec2(.054,.145));
     if(vStock.z==728.)shade=pad(q-vec2(-.13,.297),vec2(.29,.15));
     if(vStock.z==482.)shade=pad(vec2(abs(q.x)-.125,q.y-.25-.26*q.x),vec2(.043,.13));
     if(vStock.z==517.)shade=max(pad(q-vec2(.377,.305),vec2(.215,.15)),pad(q-vec2(-.092,.382),vec2(.24,.048)));
     if(vStock.z==873.)shade=pad(vec2(abs(q.x+.124)-.178,q.y-.30),vec2(.055,.149));
     if(vStock.z==407.)shade=max(pad(q-vec2(-.321,.26),vec2(.193,.139)),pad(q-vec2(.219,.3),vec2(.113,.1)));
     if(vStock.z==961.)shade=max(pad(q-vec2(-.119,.29),vec2(.146,.131)),pad(q-vec2(.338,.26),vec2(.045,.112)));
     float dust=grainNoise(q*26.+vStock.y);
     float outline=length((q-vec2(0.,.29))*vec2(.48,1.));
     float clear=vStock.z<0.?1.-smoothstep(.165,.179,outline+.008*(fleck-.5)):0.;
     float sand=smoothstep(.26,.86,dust+.48*(fleck-.5))*(1.-clear);
     if(up>.5)col=mix(col,pine,(.079*sand+.54*smoothstep(.68,.92,fleck))*sand);
     col*=(1.-.91*shade)*(.24+.76*smoothstep(.04,.32,q.y));
     col+=vec3(.16,.081,.029)*sand*float(vStock.z<0.)*(1.-smoothstep(.19,.245,outline));
   }
   if(type==${Stock.Deck}){
     vec2 q=vRack.xz;
     float shade=vRack.y>-.3?max(max(pad(vec2(abs(q.x+.506)-.17,q.y-.353),vec2(.032,.103)),pad(vec2(abs(q.x+.021)-.17,q.y-.353),vec2(.032,.103))),pad(q-vec2(.49,.314),vec2(.237,.077))):
       max(max(pad(q-vec2(-.48,.35),vec2(.173,.135)),pad(q-vec2(.03,.365),vec2(.185,.076))),pad(q-vec2(.5,.32),vec2(.219,.132)));
     float debris=seed2(floor(q*376.));
     col=mix(col,pine,(.055+smoothstep(.73,.99,debris)*.66)*mottle);
     col*=1.-.91*smoothstep(.63,.83,fleck);
     col*=(1.-.78*shade)*(.24+.76*smoothstep(.04,.26,q.y));
   }
 }
 diffuseColor.rgb=col;
`;
