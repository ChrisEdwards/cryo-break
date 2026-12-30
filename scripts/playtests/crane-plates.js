// npm run -s playtest -- foundry-refit --run scripts/playtests/crane-plates.js --size 1600x900 --out <dir>
p.clearRobots();
g.flags.add('casting_clear');
p.pose([-37.5,18.4,-3.1]);
g.spark.visible=false;
const eye=1.62, walk=18.4+eye, beam=23.1+eye, cab=16+eye;
const views={
  CW1:[[-37.5,walk,-3.1],[-57,7,-32]],
  CW2:[[-24.27,walk,-17.07],[-32,17,-39]],
  CW3:[[-32,beam,-30],[-72,21.7,-30]],
  CW4:[[-55.2,beam,-25.88],[-59.1,10,-26.75]],
  CW5:[[-73.36,cab,-29.61],[-89,2,-30]],
  CW6:[[-69.62,cab,-31.35],[-51,9,-24]],
  CW7:[[-29.652, walk, -7.73],[-28.35, 12.6, -13.44]],
  // Clip the roof and near wall at the lens. Keep the entire runway and its supports.
  plan:[[-52,86,-30],[-52,0,-30.0001],60],
  level:[[-52,18.6,60],[-52,18.6,-30],86.9],
};
const masks = g.zoneMeshes.map(mesh=>mesh.layers.mask);
const {camera}=g, zoom=camera.zoom, near=camera.near, cost={};
try {
  for(const [k,[from,at,cut]] of Object.entries(views)){
    // Light selection follows the player. For the lean over the ladle stand inside the guard.
    if(!cut) p.pose([from[0],from[1]-eye,k==='CW4'?-27.4:from[2]]);
    if(k==='CW5') {g.emit('freight_open');p.step(0.93);}
    camera.zoom=k==="level"?2.63:k==="plan"?1.23:zoom;camera.near=cut??near;camera.updateProjectionMatrix();
    // For the two section cuts isolate the casting hall from the neighbouring rooms.
    if(cut) for(const mesh of g.zoneMeshes) if(mesh.userData.zone!=='cast') mesh.layers.disable(0);
    p.camera(from,at);
    for(let i=0;i<20;i++){p.step(1/60);p.render();}
    const {calls,triangles}=c.renderer.info.render;
    cost[k]=[calls,triangles,calls-c.render().shadowCalls];
    await shot(k);
  }
} finally {
  g.zoneMeshes.forEach((mesh,i)=>mesh.layers.mask=masks[i]);
  camera.zoom=zoom;camera.near=near;camera.updateProjectionMatrix();p.camera();
}
return cost;
