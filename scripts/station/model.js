// Aegis-9 from outside, as a rough shape. Facts and sizes: docs/station.md. Photograph it with `node scripts/station/shot.mjs`.
// Metres, y up, y 0 = Level 1's floor. The axis is x 100, z -60 in the coordinates Levels 1 and 2 share.
import * as T from 'three';
const M=(c,r=.62,m=.25,x={})=>new T.MeshStandardMaterial({color:c,roughness:r,metalness:m,side:T.DoubleSide,...x});
const pan=(u,v,base)=>{const c=document.createElement('canvas');c.width=c.height=1024;const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,1024,1024);let s=7;const R=()=>(s=(s*16807)%2147483647)/2147483647;
 for(let i=0;i<14;i++)for(let j=0;j<8;j++){const g=205+R()*45|0;x.fillStyle=`rgb(${g},${g},${g})`;x.fillRect(i*73.2+1.5,j*128+1.5,70.2,125);if(R()>.6){x.fillStyle='rgba(60,66,74,.35)';x.fillRect(i*73.2+10+R()*30,j*128+20+R()*60,18,12+R()*20)}}
 const t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(u,v);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;return t};
const S=new T.Scene(),st=new T.Group();S.add(st);
const add=(g,m,x=0,y=0,z=0,p=st)=>{const o=new T.Mesh(g,m);o.position.set(x,y,z);o.castShadow=o.receiveShadow=true;p.add(o);return o};
const lathe=(p,m,n=96)=>add(new T.LatheGeometry(p.map(q=>new T.Vector2(...q)),n),m);
const around=(n,f,off=0)=>{for(let i=0;i<n;i++){const g=new T.Group();g.rotation.y=(i+off)/n*Math.PI*2;st.add(g);f(g,i)}};
const pearl=M(0xd9dee2,.55,.15,{map:pan(6,1)}),grey=M(0x8b949c,.5,.5),dark=M(0x565d66,.6,.45,{map:pan(5,1)}),iron=M(0x6d6761,.62,.45,{map:pan(5,1)}),black=M(0x3a4048,.5,.4,{map:pan(3,1)}),steel=M(0xaab2ba,.4,.7),glow=new T.MeshBasicMaterial({color:0xcfe9f2}),dim=new T.MeshBasicMaterial({color:0x90a9b8}),yellow=M(0xc9a227,.6,.2);
// cryo vault: the widest, a round disc of six wings
lathe([[0,-12],[118,-12],[140,-8],[153,2],[155,8],[155,18],[151,25],[138,30],[70,34],[0,34]],pearl,120);
around(48,g=>{add(new T.BoxGeometry(5,22,4.5),grey,154,9,0,g)});
around(12,g=>{add(new T.BoxGeometry(76,3,3.4),grey,113,31.5,0,g).rotation.z=-.055},.5);
around(6,g=>{add(new T.CylinderGeometry(21,24,7,48),grey,104,33,0,g);add(new T.SphereGeometry(19,48,20,0,7,0,1.35),pearl,104,32.5,0,g);add(new T.CylinderGeometry(8,8.6,2.4,40),steel,104,51,0,g);add(new T.CylinderGeometry(6.6,6.6,2.7,40),glow,104,51.1,0,g)});
around(96,(g,i)=>{if(i%2)add(new T.BoxGeometry(.6,1.4,3),dim,155.4,13,0,g)});
// hydroponics: six glasshouses, all frozen (the living garden is hidden in the middle)
lathe([[0,34],[62,34],[60,40],[56,68],[0,68]],grey);
around(6,g=>{const gl=M(0xb4ced8,.3,.1,{emissive:0x24404c,emissiveIntensity:.5}),w=20;
 const s=new T.CapsuleGeometry(w,38,14,40);s.rotateZ(Math.PI/2);s.scale(1,.92,1);add(s,gl,66,45,0,g);
 for(let k=0;k<8;k++){const r=add(new T.TorusGeometry(w+.4,1,8,48),dark,46+k*5.6,45,0,g);r.rotation.y=Math.PI/2;r.scale.y=.93}
 for(let k=0;k<6;k++){const h=add(new T.TorusGeometry(w+.3,.7,6,40,Math.PI),dark,85,45,0,g);h.rotation.set(k*Math.PI/6,0,0);h.rotateZ(-Math.PI/2);h.scale.set(1,1,1)}
 for(const a of[-1.5,-.75,0,.75,1.5]){const b=add(new T.BoxGeometry(44,1.3,1.3),steel,66,45+Math.cos(a*.8)*w*.94,Math.sin(a*.8)*w*1.02,g)}},.5);
// foundry: dark, heavy, two docks
lathe([[0,68],[78,68],[90,74],[93,80],[93,95],[88,102],[62,107],[0,107]],iron);
around(24,g=>{add(new T.BoxGeometry(8,24,5),dark,91,87,0,g)},.5);
around(12,g=>{add(new T.CylinderGeometry(3,3.6,9,20),dark,74,108,0,g)},.5);
around(2,g=>{add(new T.BoxGeometry(30,24,44),iron,104,87,0,g);add(new T.BoxGeometry(2,17,34),black,119.2,87,0,g);for(const z of[-19,19]){add(new T.BoxGeometry(34,2.6,2.6),yellow,134,100,z,g);add(new T.BoxGeometry(2.4,2.4,40),yellow,149,100,0,g)}add(new T.BoxGeometry(4,8,4),steel,143,95,0,g)});
// habitation: rows of windows
lathe([[0,107],[48,107],[56,113],[57,118],[57,142],[53,149],[34,156],[0,156]],pearl);
for(const y of[119,127,135,143]){lathe([[57.4,y-3.6],[58,y-3.6],[58,y-2.8],[57.4,y-2.8]],grey);if(y<143)around(56,(g,i)=>{if((i*7+y)%5)add(new T.BoxGeometry(.8,2.4,3.2),(i*13+y)%11?black:dim,57.3,y,0,g)})}
// boom with the tram tube inside it
const bar=(a,b,r,m=steel)=>{const A=new T.Vector3(...a),B=new T.Vector3(...b),o=add(new T.CylinderGeometry(r,r,A.distanceTo(B),8),m);o.position.copy(A).add(B).multiplyScalar(.5);o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),B.sub(A).normalize())};
add(new T.CylinderGeometry(5,5,186,32),pearl,0,246,0);
const c4=[0,1,2,3,4,5].map(i=>[Math.cos(i*Math.PI/3)*11,Math.sin(i*Math.PI/3)*11]);
for(let i=0;i<6;i++){const p=c4[i],q=c4[(i+1)%6];bar([p[0],154,p[1]],[p[0],340,p[1]],.9);for(let y=154,k=0;y<334;y+=15,k++){bar([p[0],y,p[1]],[q[0],y,q[1]],.45);const[a,b]=k%2?[p,q]:[q,p];bar([a[0],y,a[1]],[b[0],y+15,b[1]],.45)}}
// reactor, radiators folded
lathe([[0,336],[22,336],[31,344],[33,352],[33,372],[27,384],[14,391],[0,392]],dark);
around(18,g=>add(new T.BoxGeometry(3,30,2.4),steel,33,361,0,g));
around(6,g=>{add(new T.BoxGeometry(56,2.4,3),steel,56,349,0,g);for(let k=0;k<9;k++)add(new T.BoxGeometry(1.1,46,22),black,42+k*4.6,325,0,g)});
// seven clamps, command module, dish
add(new T.CylinderGeometry(34,34,8,64),dark,0,-15,0);
around(7,g=>add(new T.BoxGeometry(8,12,7),yellow,38,-16,0,g));
lathe([[0,-20],[42,-20],[50,-26],[51,-32],[51,-50],[44,-62],[20,-70],[0,-70]],black);
around(14,g=>add(new T.BoxGeometry(3,20,3),dark,51,-41,0,g));
add(new T.CylinderGeometry(4,6,14,24),steel,0,-76,0);
lathe(Array.from({length:15},(_,i)=>[i*2.7,-82-(i*2.7)**2/72]),steel);
for(let i=0;i<3;i++){const a=i*2.094;bar([Math.cos(a)*30,-94,Math.sin(a)*30],[0,-116,0],.6)}add(new T.CylinderGeometry(2,3,5,16),steel,0,-116,0);
const sun=new T.DirectionalLight(0xfff3e2,4.2);sun.position.set(-420,360,380);sun.target.position.set(0,130,0);S.add(sun,sun.target);sun.castShadow=true;sun.shadow.mapSize.set(4096,4096);Object.assign(sun.shadow.camera,{left:-320,right:320,top:320,bottom:-320,far:1400});sun.shadow.bias=-.0006;sun.shadow.normalBias=.6;
S.add(new T.HemisphereLight(0x28323e,0x8a7f74,1.1));
const earth=new T.DirectionalLight(0x9fb2c6,1.5);earth.position.set(-120,-600,260);S.add(earth);const rim=new T.DirectionalLight(0x7f9dc4,1);rim.position.set(500,120,-400);S.add(rim);
const pts=[];for(let i=0;i<2600;i++){const v=new T.Vector3().randomDirection().multiplyScalar(9000);if(v.y>-2200)pts.push(v)}S.add(new T.Points(new T.BufferGeometry().setFromPoints(pts),new T.PointsMaterial({color:0xb8c4d0,size:1.5,sizeAttenuation:false})));
S.background=new T.Color(0x05070b);
const r=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});r.toneMapping=T.ACESFilmicToneMapping;r.shadowMap.enabled=true;document.body.style.margin=0;document.body.append(r.domElement);
window.shot=(w,h,eye,at,fov)=>{r.setSize(w,h);const c=new T.PerspectiveCamera(fov,w/h,5,20000);c.position.set(...eye);c.lookAt(...at);r.render(S,c)};
window.ready=true;
