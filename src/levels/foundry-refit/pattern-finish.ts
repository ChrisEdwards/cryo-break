import { MeshStandardMaterial } from 'three';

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
  Back,
}

const varyings = 'varying vec4 vBlank, vStock; varying vec3 vRack;\n';
export function patternFinish() {
  const m = new MeshStandardMaterial();
  m.onBeforeCompile = (s) => {
    s.vertexShader =
      varyings +
      'attribute vec4 grain, info;\n' +
      s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvBlank=grain; vStock=info; vRack=position;');
    s.fragmentShader =
      varyings +
      helpers +
      s.fragmentShader
        .replace('#include <color_fragment>', finish)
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
// Five by seven punched figures on the small brass tickets.
float stamp(vec2 p,float job){
 p=p*vec2(70.,-48.)+vec2(1.5,.5);
 int i=int(floor(p.x));
 if(i<0||i>2||p.y<0.||p.y>=1.)return 0.;
 int digit=int(mod(floor((job+.5)/(i==0?100.:i==1?10.:1.)),10.));
 const int rows[70]=int[70](14,17,19,21,25,17,14,4,12,4,4,4,4,14,14,17,1,2,4,8,31,30,1,1,14,1,1,30,2,6,10,18,31,2,2,31,16,16,30,1,1,30,14,16,16,30,17,17,14,31,1,2,4,8,8,8,14,17,17,14,17,17,14,14,17,17,15,1,1,14);
 return float((rows[digit*7+int(p.y*7.)]>>(5-int(fract(p.x)*6.)))&1);
}
`;
const finish = `
 vec3 p=vBlank.xyz;
 int type=int(vStock.x+.5);
 // The branch and box stiles were cut along the fibres before glue-up.
 bool upright=(type==0&&p.y>.151)||(type==1&&abs(p.x)>.187&&abs(p.y-.067)<.154);
 vec3 plank=upright?p.yxz:p;
 vec2 g=plank.xy+vec2(.43,.76)*plank.z+vStock.y;
 if(type==4)plank=vec3(p.x,p.z+.04*sin(p.x*16.),p.y);
 if(type==6||type==7)plank=p.zyx;
 if(type==4)g=vec2(p.x,p.z+.43*p.y)+vStock.y;
 float longWave=grainNoise(g*vec2(13.,36.));
 float fleck=grainNoise(g*390.);
 float mottle=grainNoise(g*55.)*.46+grainNoise(g*139.)*.33+fleck*.21;
 float edge=max(0.,vBlank.w), dirt=max(0.,-vBlank.w);
 float r=length(vec2(plank.y+.06,plank.z+.13)+.006*longWave+.0015*grainNoise(g*vec2(17.,92.)));
 float wood=sin(r*962.+longWave*4.+sin(220.*r))*(1.-smoothstep(1.,4.,fwidth(r)));
 float brush=grainNoise(g*vec2(32.,580.));
 float tooth=grainNoise(g*vec2(48.,210.));
 vec3 pine=vec3(.5,.24,.085),lime=vec3(.72,.46,.216),mahogany=vec3(.34,.109,.043);
 vec3 timber=type==0?mahogany:type==6?lime:type==7?vec3(.097,.034,.012):pine;
 float stain=1.;
 bool red=type==3||type==4||type==0;
 bool painted=red||type==2;
 bool black=false;
 if(type==0){
   black=max(abs(p.x),p.y)>.186;
   if(!black&&p.z<.003&&vStock.w<-.65)painted=false;
   float joint=min(abs(abs(p.x)-.151),abs(p.y-.151));
   stain*=.57+.43*smoothstep(.0004,.0015+fwidth(joint),joint);
   edge+=.6*(1.-smoothstep(.0,.008,joint));
 }
 if(type==1){
   painted=p.z<-.002&&abs(p.x)<.219&&p.y>-.076&&p.y<.22&&p.z>-.113;
   float joint=abs(abs(p.y-.067)-.154);
   if(!painted)stain*=.42+.58*smoothstep(0.,.002,joint);
 }
 if(type==4||type==3)edge+=.38*smoothstep(.66,.97,abs(vStock.w));
 if(type==0){
    float pin=min(length(p.xy-vec2(0.,.147)),length(vec2(abs(p.x)-.087,p.y)));
    if(p.z<.01)stain*=.27+.73*smoothstep(.01,.023,pin);
    if(p.z<.01&&max(abs(p.x),p.y)<.185)stain*=.62;
 }
 if(type==1){
    float stile=abs(abs(p.x)-.187);
    if(abs(p.y-.067)<.154&&!painted)stain*=.39+.61*smoothstep(.0,.002,stile);
    if(painted)stain*=.57+.43*smoothstep(.0,.032,.062+p.z);
 }
 if(type==2){
    stain*=.4+.6*smoothstep(.0,.002,abs(p.y-.2));
    stain*=.27+.73*smoothstep(.0,.11,p.z+.023);
 }
 if(type==4)stain*=.53+.47*smoothstep(.0,.04,p.y);
 float chip=mottle+.46*edge+.12*smoothstep(.7,1.,longWave);
 vec3 paint=black?vec3(.011,.009,.008):red?vec3(.293,.033,.015):vec3(.444,.175,.009);
 float worn=painted?smoothstep(.794,.85,chip):1.;
 float rim=painted?smoothstep(.754,.8,chip)*(1.-worn):0.;
 vec3 base=timber*(.27+.62*longWave+.22*wood+.53*tooth+.21*(brush-.5));
 vec3 col=mix(paint*(.45+.62*mottle+.48*brush),base,worn);
 col=mix(col,lime,rim*.77);
 if(type==5){
    float ply=fract((p.y+.033)*219.);
    col*=.68+.32*smoothstep(.0,.24,ply);
    if(vRack.y<-.44&&vRack.y>-.46){
      vec2 q=vRack.xz;
      float vanes=max(pad(q-vec2(-.096,.359),vec2(.023,.078)),max(pad(q-vec2(.048,.359),vec2(.021,.077)),pad(q-vec2(.204,.359),vec2(.023,.078))));
      col*=1.-.64*vanes;
    }
 }
 float polish=mix(.50+.2*mottle,type==6?.8:.35+.15*tooth,worn);
 float metal=0.;
 float relief=.00015*(brush+fleck)+.00007*wood*worn-.00038*worn;
 float bottom=vRack.y<-.08?vRack.y+.58:vRack.y;
 float up=clamp(inverseTransformDirection(normalize(vNormal),viewMatrix).y,0.,1.);
 col=mix(col,vec3(.43,.34,.24),up*mottle*.23);
 col*=.76*stain*(1.-.69*dirt)*(.54+.46*smoothstep(.0,.076,bottom));
 if(type==4&&vRack.x>-.24)col*=.42+.58*smoothstep(-.449,-.419,vRack.y);
 if(type==8){col=lime*(.56+.38*fleck);polish=.85;}
 if(type==9){
   col=vec3(.62,.33,.073)*(.67+.54*mottle);metal=.56;polish=.52;
   if(vStock.z>0.&&vStock.w>.9){
     float ink=max(stamp(p.xy,vStock.z),1.-smoothstep(.002,.003,length(vec2(abs(p.x)-.03,p.y))));
     col*=1.-.996*ink;relief=-ink*.00009;polish+=.3*ink;
   }
 }
 if(type>=10){
   col=vec3(.062,.076,.095)*(.58+.64*mottle+.31*fleck);
   polish=.68;metal=.21;
   if(type==11){
     float hit=smoothstep(.031,.04,abs(p.y)+.012*(mottle-.6)); col*=.42;
     col+=vec3(.13,.052,.024)*smoothstep(.69,.86,mottle);
     col*=.48+.52*smoothstep(.0,.006,abs(p.y+.027));
     col=mix(col,vec3(.4,.36,.31),hit*.62+smoothstep(.733,.89,mottle)*.66);
   }
   if(type==12){ col*=.46;
     col*=.19+.81*smoothstep(.0,.15,.233-abs(p.y));
     float a=vRack.y>0.?min(length((vRack.xy-vec2(-.5,.18))*vec2(1.,1.4)),length((vRack.xy-vec2(-.02,.18))*vec2(1.,1.4))):length(vRack.xy-vec2(-.48,-.38));
     col*=.22+.78*smoothstep(.14,.32,a);
   }
   if(type==10){
     vec2 q=vRack.xz;
     float shade=vRack.y>-.3?max(max(pad(q-vec2(-.506,.352),vec2(.205,.092)),pad(q-vec2(-.021,.35),vec2(.206,.104))),pad(q-vec2(.49,.32),vec2(.226,.078))):
       max(max(pad(q-vec2(-.48,.25),vec2(.173,.135)),pad(q-vec2(.03,.365),vec2(.167,.064))),pad(q-vec2(.5,.32),vec2(.21,.128)));
     float debris=seed2(floor(g*680.));
     col=mix(col,pine,smoothstep(.71,.93,debris)*mottle);
     col*=1.-.91*smoothstep(.71,.93,fleck);
     col*=(1.-.82*shade)*(.24+.76*smoothstep(.04,.26,q.y));
   }
 }
 diffuseColor.rgb=col;
`;
