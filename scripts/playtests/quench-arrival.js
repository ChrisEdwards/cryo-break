// --intro --hud --sheet. Keep the live grip, the turn over the sill and the landing in the same take.
const track = [], grate = g.scene.getObjectByName('Quench feed grate');
for (let i = 0; i <= 16; i++) {
  if (i) p.step(0.25);
  const { pos, climb } = g.player;
  track.push([i / 4, +pos.y.toFixed(2), +pos.z.toFixed(2), climb.active, +grate.rotation.z.toFixed(2), g.guide.active?.id]);
  if (i % 2 === 0) await shot('feed-' + i);
}
if (!track[4][3] || track[8][1] < -3.1 || grate.rotation.z || g.guide.active || g.player.pos.distanceTo(new V(...g.level.start)) > 0.1) throw Error(JSON.stringify(track));
return track;
