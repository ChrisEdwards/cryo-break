# Animating the Foundry Titan

Run `npm run dev` and open [the showroom](http://localhost:5173/showroom.html). Press **W** for advance, **D** to sidestep, **C** for one full charge and **S** for quarter speed. Press the active movement key again to stop. Orbit down to player height to judge the silhouette. Use a side view to check toe clearance and a front view to check weight transfer.

## Start with what the player can see

Guerrilla describes using [posture, silhouette and timing](https://blog.playstation.com/2021/12/06/horizon-forbidden-west-outsmart-your-enemies/) to communicate a machine's next action in *Horizon Forbidden West*. Watch the shoulders here. A wide guard and one raised knee predict the jumpable stomp. One grab out and the chassis low predict a sweep. The charge tucks one arm back, compresses the legs and drives the shoulders forward while the visor stays level. Check from the side. In the rig’s negative-Z forward convention, forward pitch around X is negative. The charge speed ramps up and down, with travel computed from the area under that curve so frame rate cannot change the attack range.

The two grabs are independent. A broken arm takes that side's sweep out of rotation. The active grab's position governs damage, so a change to the shoulder pose can also change whether the attack connects. Check both hands against a standing player at six metres when changing the crouch.

## Rig and motion layers

1. Build rigid pieces in [the rig](../src/render/titan.ts). Put pivots on the mechanical pins. Each leg runs from pelvis through hip, thigh and shin to ankle. Local down follows the strut. Keep hoses and breakable parts attached to their owners.
2. Plan contacts in [TitanMotor](../src/game/titan.ts). Following the principle behind [Epic's stride warping](https://dev.epicgames.com/documentation/unreal-engine/pose-warping-in-unreal-engine), use actual displacement to fit the stride. A blocked body should stop stepping. Predict where the socket will be halfway through the next stance, including yaw. Keep one foot planted in world position and orientation while the other lifts, passes and lands.
3. Pose the body before solving the legs. Shift toward support, turn the pelvis with the forward leg and counter-turn the shoulders. Let the arms lag and the chassis compress on contact. Tune [T.titan](../src/tuning.ts) one change at a time.
4. As in [Wolfire's Overgrowth demonstration](https://www.youtube.com/watch?v=CkGf_etTFM4), use inverse kinematics to meet the terrain. Here the knee pole points forward and slightly outward. The two link lengths determine reachable distance. Cancel the shin's world rotation at the ankle, then apply the sole heading and pitch. Aim the pistons last.
5. Check the rendered sole, not just its target. Run `npm test -- tests/titan-motion.test.ts`. A planted target can be perfectly stationary while the mesh slides because the hip has moved beyond leg reach.

The rig samples ground height at the ankle. It assumes a mostly level deck and doesn't fit each corner of the tread to slopes. The showroom has no combat AI or obstacles. Check the actual fight for attack spacing, damage, interrupted actions and dodging.
