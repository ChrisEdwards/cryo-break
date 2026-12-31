// foundry-refit --sheet --run scripts/playtests/loader-dock.js
// Use -e 'globalThis.skipFoundry=true' or -e 'globalThis.rushHall=true' for the two interruptions.
g.player.god = true;
g.dialogue.sink.start = () => false;
g.player.teleport(new V(-24.8, 2.08, -4.75), 0);
p.step(.4);
const robot = () => { const r = g.scene.getObjectByName('HX-8 off shift'); return !!r && r.visible; };
const check = (ok, why) => { if (!ok) throw new Error(why); };
const leaf = g.script.bayLeaf;
const dock = g.script.dock;
let t = .4;
if (globalThis.skipFoundry || globalThis.rushHall) {
  p.step(1.4, { keys: ['Space'] });
  t += 1.4;
  check(g.flags.has('loader_seen') && robot(), 'skip lost crossing');
}
if (globalThis.rushHall) {
  g.player.teleport(new V(-44, .08, -55), 0);
  p.step(.3);
  check(g.zone.id === 'cast' && leaf.shut && !robot(), 'late closure on the floor');
} else {
  for (const [i, time] of [17.1, 18.4, 21.4, 23.3, 27, 31.3].entries()) {
    p.step(time - t);
    t = time;
    check(robot() && g.flags.has('loader_seen'), 'lost loader at ' + t);
    if (i === 3) {
      while (dock.plug.position.z < 2.089 && t < 24.6) {
        p.step(1/60);
        t += 1/60;
      }
      check(dock.liveArc, 'missed charging arc');
      p.step(.05);
      t += .05;
    }
    if (i === 4) check(!leaf.shut && dock.plug.position.z > 2 && dock.arms[0].pivot.rotation.y > .8, 'missed hookup');
    if (i === 5) check(leaf.at > .1 && leaf.at < .9, 'leaf did not descend');
    p.camera([-28.75, 3.62, -.92], [-57, 4.3, -71]);
    await shot('dock-' + (i + 1));
    if (globalThis.dockDetails) {
      p.camera([-53, 4.7, -62], [-57, 4.3, -71]);
      await shot('detail-' + (i + 1));
    }
    p.camera();
  }
  p.step(2);
  check(leaf.shut && !robot(), 'passive rig still on the floor');
}
g.cards.add('amber');
g.player.teleport(new V(-72.726, -3.92, -66.793), 0);
p.step(.35);
check(g.script.inbound && leaf.at === 0 && dock.plug.position.z === 1.25 && !robot(), 'dock still occupied on return');
return { zone: g.zone.id, inbound: g.script.inbound, shutter: leaf.at, slide: dock.plug.position.z };
