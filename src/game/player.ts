import * as THREE from 'three';
import { T } from '../tuning';
import { RAPIER, G_PLAYER, Q_FOOTING, Q_MOVE_PLAYER, Q_WORLD, PLAYER_CENTER } from './physics';
import { advanceMantle, Climb, findMantle } from './climb';
import type { Game } from './game';
import { audio } from '../audio';
import { rumble } from './rumble';

export class Input {
  keys = new Set<string>();
  mouseDX = 0; mouseDY = 0;
  strafe = 0; forward = 0;
  padKeys = new Set<string>();
  usingPad = false;
  padFire = false;
  /** L2: precision aim, and the visor's focus */
  padFocus = false;
  private mouseFire = false;
  get fire() { return this.mouseFire || this.padFire; }
  set fire(value: boolean) { this.mouseFire = value; }
  fire2 = false; fire2Pressed = false; firePressed = false;
  wheel = 0;
  pressed = new Set<string>();
  locked = false;
  private avg = 4;
  constructor(el: HTMLElement) {
    addEventListener('keydown', (e) => { if (!this.keys.has(e.code)) this.pressed.add(e.code); this.keys.add(e.code); if (e.code === 'Space' || e.code === 'Tab') e.preventDefault(); });
    addEventListener('keyup', (e) => this.keys.delete(e.code));
    addEventListener('mousemove', (e) => {
      if (!this.locked) return;
      // Chrome occasionally reports a bogus huge jump under pointer lock (esp. right after locking): drop outliers
      const m = Math.abs(e.movementX) + Math.abs(e.movementY);
      if (m > 250 && m > this.avg * 12) return;
      this.avg += (m - this.avg) * 0.1;
      this.mouseDX += e.movementX; this.mouseDY += e.movementY;
    });
    addEventListener('mousedown', (e) => { if (!this.locked) return; if (e.button === 0) { this.fire = true; this.firePressed = true; } if (e.button === 2) this.fire2 = this.fire2Pressed = true; });
    addEventListener('mouseup', (e) => { if (e.button === 0) this.fire = false; if (e.button === 2) this.fire2 = false; });
    addEventListener('wheel', (e) => { if (this.locked) this.wheel += Math.sign(e.deltaY); }, { passive: true });
    addEventListener('contextmenu', (e) => e.preventDefault());
    document.addEventListener('pointerlockchange', () => { this.locked = document.pointerLockElement === el; if (!this.locked) this.reset(); });
  }
  down(c: string) { return this.keys.has(c) || this.padKeys.has(c); }
  hit(c: string) { return this.pressed.has(c); }
  /** F or the right button; a click that came and went between two frames still counts */
  get focusKey() { return this.fire2 || this.fire2Pressed || this.down('KeyF') || this.hit('KeyF'); }
  reset() {
    this.keys.clear(); this.fire = this.fire2 = false;
    this.endFrame();
  }
  endFrame() {
    this.padKeys.clear(); this.padFire = this.padFocus = false; this.strafe = this.forward = 0;
    this.pressed.clear(); this.firePressed = this.fire2Pressed = false; this.mouseDX = 0; this.mouseDY = 0; this.wheel = 0;
  }
  /** take the accumulated mouse motion (consumed once, every rendered frame) */
  takeLook() { const r = [this.mouseDX, this.mouseDY]; this.mouseDX = 0; this.mouseDY = 0; return r; }
  lookDX = 0; lookDY = 0; // last frame's applied look, for weapon sway
}

/** no keys, no buttons, no mouse: what the body gets while its movement is held back (it still falls and settles) */
export const STILL = {
  keys: new Set<string>(), pressed: new Set<string>(), mouseDX: 0, mouseDY: 0, fire: false, fire2: false, firePressed: false, wheel: 0,
  lookDX: 0, lookDY: 0, locked: false, down: () => false, hit: () => false,
} as unknown as Input;

export class Player {
  pinImmuneUntil = 0;
  pos = new THREE.Vector3(); // feet
  vel = new THREE.Vector3();
  yaw = 0; pitch = 0;
  body!: RAPIER.RigidBody;
  collider!: RAPIER.Collider;
  cc!: RAPIER.KinematicCharacterController;
  grounded = false; lastGrounded = 0; jumpBuffered = -1;
  /** last time the feet touched down; unlike lastGrounded, a jump doesn't clear it (Grav-Lifts use it) */
  landedAt = -1;
  dashCharges = T.player.dashCharges; dashRecharge = 0; dashTime = 0; dashDir = new THREE.Vector3();
  launched = false;
  mantle: ReturnType<typeof findMantle> = null;
  climb = new Climb();
  get handsBusy() { return this.climb.active || this.mantle !== null; }
  health: number = T.player.maxHealth; shield = 0;
  dead = false;
  frostSlow = 0;
  /** an outside push (decompression, wind) in m/s: it moves you on top of your own speed; a dash outruns it */
  wind = new THREE.Vector3();
  /** a world tilt on the camera (the station lurching), radians: roll about your view, and pitch */
  worldRoll = 0; worldPitch = 0;
  /** a jolt (the deck jumping under you in an impact, a bulkhead clearing its doorway), m/s on top of your own speed:
   *  it dies away by itself in a fraction of a second */
  shove = new THREE.Vector3();
  onIce = false;
  /** thrown off something high: your view rolls over with you and comes level by the time you land. Seen only, never aimed by */
  private tumble = { t: 1, time: 1, side: 1 };
  throwOver(dir: THREE.Vector3, seconds: number) { this.tumble = { t: 0, time: seconds, side: Math.sign(dir.x * Math.cos(this.yaw) - dir.z * Math.sin(this.yaw)) || 1 }; audio.play('body_fall', { bypass: true, volume: 0.8 }); }
  // camera feel
  nod = 0; nodVel = 0; rollKick = 0; airLag = 0;
  landDip = 0; landVel = 0; bobPhase = 0; stepDist = 0; fovKick = 0; roll = 0;
  hurtFlash = 0; sinceHurt = 99;
  god = false;
  /** 0..1 how close to death (drives heartbeat, muffle, colour drain); smoothed */
  critical = 0; private beatT = 0; beatPulse = 0;
  private _wish = new THREE.Vector3();
  /** the way you are steering, level and of unit length; zero when you aren't */
  get wish(): Readonly<THREE.Vector3> { return this._wish; }

  constructor(private g: Game) {}

  init(start: THREE.Vector3, yaw: number) {
    const w = this.g.physics.world;
    this.body = w.createRigidBody(RAPIER.RigidBodyDesc.kinematicPositionBased().setTranslation(start.x, start.y + PLAYER_CENTER, start.z));
    this.collider = w.createCollider(RAPIER.ColliderDesc.capsule(T.player.halfHeight, T.player.radius).setCollisionGroups(G_PLAYER), this.body);
    this.g.physics.owners.set(this.collider.handle, this);
    this.cc = w.createCharacterController(0.02);
    this.cc.setUp({ x: 0, y: 1, z: 0 });
    this.cc.enableAutostep(0.45, 0.2, false); // forgiving: small lips/edges are stepped over
    this.cc.enableSnapToGround(0.5); // stay glued to ramps going down
    this.cc.setMaxSlopeClimbAngle((50 * Math.PI) / 180);
    this.cc.setMinSlopeSlideAngle((55 * Math.PI) / 180);
    this.cc.setApplyImpulsesToDynamicBodies(true);
    this.teleport(start, yaw);
  }

  teleport(p: THREE.Vector3, yaw: number, pitch = 0) {
    this.pos.copy(p); this.vel.set(0, 0, 0); this.yaw = yaw; this.pitch = pitch;
    this.footing.copy(p); this.hung = 0;
    this.body.setTranslation({ x: p.x, y: p.y + PLAYER_CENTER, z: p.z }, true);
    this.body.setNextKinematicTranslation({ x: p.x, y: p.y + PLAYER_CENTER, z: p.z });
    this.climb.reset(); this.mantle = null; this.launched = false; this.dashTime = 0;
    this.grounded = false; this.lastGrounded = -1; this.landedAt = -1; this.jumpBuffered = -1;
  }

  forward() { return new THREE.Vector3(-Math.sin(this.yaw) * Math.cos(this.pitch), Math.sin(this.pitch), -Math.cos(this.yaw) * Math.cos(this.pitch)); }
  eye() { return new THREE.Vector3(this.pos.x, this.pos.y + T.player.eye, this.pos.z); }

  launch(to: THREE.Vector3) {
    this.climb.release(); this.mantle = null; this.dashTime = 0;
    const g = T.player.gravity, y0 = this.pos.y;
    const apex = Math.max(y0, to.y) + 2.5;
    const vy = Math.sqrt(2 * g * (apex - y0));
    const t = vy / g + Math.sqrt((2 * (apex - to.y)) / g);
    this.vel.set((to.x - this.pos.x) / t, vy, (to.z - this.pos.z) / t);
    this.launched = true; this.grounded = false; this.lastGrounded = -1;
    this.fovKick = 12;
    this.g.fx.addTrauma(0.15);
    audio.play('gravlift');
  }

  /** a shove (blasts, rocket jumps): keeps air control, unlike a Grav-Lift launch */
  impulse(v: THREE.Vector3) {
    if (this.climb.active) this.climb.release();
    this.mantle = null;
    this.vel.add(v);
    if (v.y > 0.5) { this.grounded = false; this.lastGrounded = -1; this.vel.y = Math.max(this.vel.y, v.y); }
    this.fovKick = Math.max(this.fovKick, Math.min(10, v.length() * 0.5));
  }
  /** Take an Overcharge Shield, which stays until damage takes it. False if there is no room for any of it. */
  overcharge() {
    if (this.shield >= T.player.maxShield) return false;
    this.shield = Math.min(T.player.maxShield, this.shield + T.player.overcharge);
    return true;
  }

  damage(amount: number, from?: THREE.Vector3) {
    if (this.dead || this.god) return;
    amount *= this.g.diff.dmg;
    const struck = amount;
    this.sinceHurt = 0;
    this.g.focus?.drop();
    if (this.shield > 0) {
      const absorbed = Math.min(this.shield, amount * T.player.shieldAbsorb);
      this.shield -= absorbed; amount -= absorbed;
      audio.play('shield_hit');
    }
    this.health -= amount;
    this.hurtFlash = Math.min(1, this.hurtFlash + amount / 30);
    this.g.fx.addTrauma(Math.min(0.5, amount / 40));
    this.g.post.aberration(0.6);
    rumble.hit(Math.min(0.9, struck / 32), Math.min(1, struck / 22), 0.14 + Math.min(0.3, struck / 90));
    this.recoilFrom(Math.max(amount, struck * T.hurt.shielded), from);
    if (from) this.g.hud.damageFrom(from, this, struck);
    this.g.stats.damageTaken += amount;
    if (this.health <= 0) { this.health = 0; this.g.playerDied(); } // a guided moment sees the death and ends ('died')
    else this.g.guide?.hurt(amount); // a real hit (that you survive) breaks a guided moment
  }

  /** What a hit does to you: a blow you hear from its own side, your head thrown away from it, and on a heavy one the music
   *  drops out for a moment. The weight of the hit sets the size of all three. */
  private recoilFrom(amount: number, from?: THREE.Vector3) {
    const H = T.hurt, k = Math.min(1, amount / H.full), heavy = amount >= H.heavy;
    const to = from?.clone().sub(this.pos).setY(0);
    const aimed = to && to.lengthSq() > 0.01;
    if (aimed) to.normalize();
    const pos = aimed ? this.eye().addScaledVector(to, H.earshot) : undefined;
    audio.play(heavy ? 'player_hurt_heavy' : 'player_hurt', { pos, volume: H.volume[0] + (H.volume[1] - H.volume[0]) * k });
    if (heavy) audio.recoil(H.duck, H.duckFor);
    if (!aimed) return;
    const sin = Math.sin(this.yaw), cos = Math.cos(this.yaw);
    const side = to.x * cos - to.z * sin, ahead = -to.x * sin - to.z * cos; // 1: from your right, from straight ahead
    this.rollKick = THREE.MathUtils.clamp(this.rollKick + side * H.roll * k, -H.roll, H.roll);
    this.nodVel -= ahead * H.nod * k;
  }

  /** Mouse look runs every rendered frame, independent of game time: hitstop/slow-mo never freeze or batch up your aim.
   *  `scale` < 1 while look is easing back in (just after a guided moment hands the camera back). */
  look(input: Input, scale = 1) {
    const [dx, dy] = input.takeLook();
    input.lookDX = dx * scale; input.lookDY = dy * scale;
    if (this.dead) return;
    const s = this.g.settings, sens = s.sensitivity * scale;
    this.yaw -= dx * sens;
    this.pitch = THREE.MathUtils.clamp(this.pitch - dy * sens * (s.invertY ? -1 : 1), -1.5, 1.5);
  }

  update(dt: number, input: Input) {
    if (this.dead) return;
    const P = T.player;

    this.climb.animate(dt);
    const canMove = input !== STILL;
    if (!canMove) {
      if (this.climb.active) this.climb.release();
      this.mantle = null; this.dashTime = 0; this.jumpBuffered = -1;
    }

    // wish direction
    const f = new THREE.Vector3(-Math.sin(this.yaw), 0, -Math.cos(this.yaw));
    const r = new THREE.Vector3(-f.z, 0, f.x);
    const wish = this._wish.set(0, 0, 0);
    if (input.down('KeyW')) wish.add(f);
    if (input.down('KeyS')) wish.sub(f);
    if (input.down('KeyD')) wish.add(r);
    if (input.down('KeyA')) wish.sub(r);
    wish.addScaledVector(f, input.forward || 0).addScaledVector(r, input.strafe || 0);
    const throttle = Math.min(1, wish.length());
    if (throttle > 0) wish.normalize();

    const now = this.g.time.now;
    if (input.hit('Space')) this.jumpBuffered = now;

    // dash
    this.dashRecharge -= dt;
    if (this.dashCharges < P.dashCharges && this.dashRecharge <= 0) { this.dashCharges++; this.dashRecharge = P.dashRecharge; }
    if ((input.hit('ShiftLeft') || input.hit('ShiftRight')) && this.dashCharges > 0 && this.dashTime <= 0) {
      this.dashCharges--; this.g.flags?.add('did_dash'); if (this.dashRecharge <= 0) this.dashRecharge = P.dashRecharge;
      this.dashDir.copy(wish.lengthSq() > 0 ? wish : f);
      if (this.climb.active) this.climb.release();
      this.mantle = null;
      this.dashTime = P.dashTime; this.launched = false;
      this.fovKick = 8;
      audio.play('dash');
      this.g.fx.addTrauma(0.08);
      for (let i = 0; i < 14; i++) this.g.fx.smoke.spawn(this.pos.clone().add(new THREE.Vector3(Math.random() - 0.5, 0.3 + Math.random(), Math.random() - 0.5)), this.dashDir.clone().multiplyScalar(-3), new THREE.Color(0.5, 0.55, 0.6), 0.3, 0.5, 0, 3, 1.5, 0.25);
    }

    const speedMul = this.frostSlow > 0 ? 0.5 : 1;
    this.frostSlow -= dt;
    const dashing = this.dashTime > 0;
    // Teleport clears traversal. Restraint breaks it. A dash wins over jump, then climb, then mantle.
    if (!dashing && canMove) {
      if (this.climb.active && input.hit('Space')) {
        this.climb.kick(this.vel);
        this.jumpBuffered = -1;
      } else if (this.mantle) {
        const result = advanceMantle(this.g.physics, this.pos, this.mantle, dt);
        if (result !== 'moving') {
          this.mantle = null;
          if (result === 'landed') {
            this.grounded = true; this.lastGrounded = now; this.landedAt = now;
            this.vel.copy(wish).multiplyScalar(P.speed * 0.72);
            this.landVel -= 0.4;
          }
        }
        this.syncBody();
        this.updateFeel(dt, r);
        return;
      } else if (!this.launched && (this.climb.active || this.jumpBuffered < 0 || now - this.jumpBuffered >= P.jumpBuffer)) {
        const up = input.down('KeyW') || input.forward > 0;
        const descend = input.down('KeyS') || input.forward < 0 || (up && this.pitch < T.climb.lookDown);
        const ladderDir = descend ? -1 : up ? 1 : 0;
        if (!this.climb.active) this.climb.grab(this.g.physics, this.g.level?.ladders ?? [], this.pos, wish, descend);
        const ladder = this.climb.ladder;
        if (ladder) {
          const exit = this.climb.move(this.g.physics, this.pos, ladderDir, dt);
          this.vel.set(0, 0, 0);
          this.grounded = exit === 'top'; this.lastGrounded = this.grounded ? now : -1;
          if (this.grounded) {
            this.landedAt = now;
            this.vel.copy(ladder.out).multiplyScalar(-T.climb.speed);
            audio.play(this.g.stepSound(this.pos), { pos: this.pos, volume: 0.45 });
          }
          this.jumpBuffered = -1;
          this.syncBody();
          this.updateFeel(dt, r);
          return;
        }
      }
    }

    if (dashing) {
      this.dashTime -= dt;
      const sp = P.dashDist / P.dashTime;
      this.vel.set(this.dashDir.x * sp, 0, this.dashDir.z * sp);
      if (this.dashTime <= 0) this.vel.multiplyScalar((P.speed * 1.15) / sp);
    } else {
      const target = wish.clone().multiplyScalar(throttle * P.speed * speedMul * this.g.overclockMove());
      const hv = new THREE.Vector3(this.vel.x, 0, this.vel.z);
      if (this.grounded) {
        const rate = this.onIce ? 9 : wish.lengthSq() > 0 ? P.accel : P.decel;
        hv.add(target.sub(hv).clampLength(0, rate * dt));
      } else if (!this.launched && wish.lengthSq() > 0) {
        // air control: steer toward wish without killing momentum beyond speed
        const cur = hv.length();
        const add = wish.clone().multiplyScalar(throttle * P.accel * P.airControl * dt);
        hv.add(add);
        const cap = Math.max(cur, P.speed * speedMul);
        if (hv.length() > cap) hv.setLength(cap);
      }
      this.vel.x = hv.x; this.vel.z = hv.z;
      // a body in a hardsuit rises against gravity and drops heavier than it rose (grav-lift arcs keep true gravity)
      this.vel.y -= P.gravity * dt * (this.vel.y < 0 && !this.launched ? 1.25 : 1);
    }

    // jump (coyote + buffer)
    const canJump = this.grounded || now - this.lastGrounded < P.coyote;
    if (this.jumpBuffered > 0 && now - this.jumpBuffered < P.jumpBuffer && canJump && !dashing) {
      this.vel.y = Math.sqrt(2 * P.gravity * P.jumpHeight);
      this.grounded = false; this.lastGrounded = -1; this.jumpBuffered = -1;
      audio.play('jump', { volume: 0.6 }); audio.play('jump_effort', { volume: 0.7 });
      this.landVel -= 0.55; this.nodVel -= 0.9; // legs drive off the floor: a quick dip, the head tips back
      audio.play(this.g.stepSound(this.pos), { volume: 0.5, pitch: 1.1 }); audio.play('suit_foley', { volume: 0.7 });
    }

    // mantle check
    if (canMove && !dashing && !this.grounded && wish.dot(f) > 0.5 && this.vel.y < 5 && !this.launched) {
      this.mantle = findMantle(this.g.physics, this.pos, f);
      if (this.mantle) {
        this.vel.set(0, 0, 0);
        audio.play('mantle_grab', { volume: 0.75 });
        this.updateFeel(dt, r);
        return;
      }
    }

    // move with KCC
    const desired = this.vel.clone().multiplyScalar(dt);
    if (this.grounded && !dashing && !this.launched && wish.lengthSq() === 0 && (input.down('KeyE') || this.g.handGear?.walkingUp)) {
      this.g.handGear?.approach(dt, desired);
    }
    if (this.dashTime <= 0 && !this.launched) desired.add(this.g.doorFunnel(this.pos, this.vel).multiplyScalar(dt));
    if (this.dashTime <= 0) desired.addScaledVector(this.wind, dt);
    desired.addScaledVector(this.shove, dt); this.shove.multiplyScalar(Math.exp(-dt * 6));
    // on a slope, travel along the surface so the slope doesn't clip your ground speed (same pace up a ramp as on the flat)
    if (this.grounded && this.dashTime <= 0 && !this.launched) {
      desired.y = Math.max(desired.y, 0); // snap-to-ground keeps you glued; a downward nudge would slide you down a ramp when pressed against a wall
      const gh = this.g.physics.ray(this.pos.clone().add(new THREE.Vector3(0, 0.5, 0)), new THREE.Vector3(0, -1, 0), 1.2, Q_WORLD);
      if (gh && gh.normal.y > 0.55 && gh.normal.y < 0.995) desired.y += -(gh.normal.x * desired.x + gh.normal.z * desired.z) / gh.normal.y;
    }
    const wasGrounded = this.grounded;
    const fallSpeed = -this.vel.y;
    this.unhang(dt, canMove && !dashing && (wish.lengthSq() > 0 || input.down('Space')));
    // freed from inside something this frame: the controller still sees the old place until the physics steps
    let m = this.unembed() ? { x: 0, y: 0, z: 0 } : this.move(desired);
    // Rapier's controller can pin a capsule resting on a flat cuboid floor at exactly its skin offset: every sideways
    // move comes back zero against a floor-facing normal. A 2 mm lift frees it (snap-to-ground puts it back down).
    if (this.grounded && desired.x * desired.x + desired.z * desired.z > 1e-8 && m.x * m.x + m.z * m.z < 1e-10 && this.floorOnly()) m = this.move(desired.setY(desired.y + 0.002));
    // The same pin in the air, against a wall's face: neither falling nor steering moves you. So fall along it, a millimetre off.
    else if (desired.y < 0 && m.x === 0 && m.y === 0 && m.z === 0 && this.wallFacing(this._off) && !this.groundBelow(m)) m = this.move(desired.addScaledVector(this._off, 0.001 - desired.dot(this._off)));
    this.grounded = this.cc.computedGrounded() && this.groundBelow(m);
    this.pos.x += m.x; this.pos.y += m.y; this.pos.z += m.z;
    this.syncBody();
    if (this.grounded && m.x * m.x + m.z * m.z > (2 * dt) ** 2) this.footing.copy(this.pos);
    if (this.dashTime <= 0) { this.vel.x = m.x / dt; this.vel.z = m.z / dt; }
    if (desired.y > 0 && m.y < desired.y * 0.3) this.vel.y = Math.min(this.vel.y, 0);
    if (this.grounded) {
      this.lastGrounded = now; this.landedAt = now;
      if (this.vel.y < 0) this.vel.y = -1;
      this.launched = false;
      if (!wasGrounded && fallSpeed > 4) {
        const k = Math.min(1, (fallSpeed - 4) / 14);
        this.landVel -= 0.6 + k * 2.2;
        this.nodVel += 1.2 + k * 3.5; this.rollKick = (Math.random() < 0.5 ? -1 : 1) * (0.004 + k * 0.012); // head nods down with the impact
        audio.play(k > 0.5 ? 'land_heavy' : 'land', { volume: 0.4 + k * 0.6 });
        audio.play(this.g.stepSound(this.pos), { volume: 0.6 + k * 0.5, pitch: 0.85 }); audio.play('suit_foley', { volume: 0.6 + k * 0.4 });
        if (k > 0.5) this.g.fx.addTrauma(0.1 + k * 0.15);
      }
    }

    // footsteps + bob
    const hs = Math.hypot(this.vel.x, this.vel.z);
    if (this.grounded && hs > 1) {
      this.stepDist += hs * dt;
      this.bobPhase += hs * dt * 1.1;
      // stride: ~1.9 m when walking, longer when sprinting; left/right feet pitched a hair apart, suit foley every other step
      const stride = 1.6 + Math.min(1, hs / T.player.speed) * 0.8;
      if (this.stepDist > stride) {
        this.stepDist = 0; this.stepFoot = -this.stepFoot;
        audio.play(this.g.stepSound(this.pos), { volume: 0.22 + 0.2 * Math.min(1, hs / T.player.speed), pitch: 1 + this.stepFoot * 0.04 });
        if (this.stepFoot > 0) audio.play('suit_foley', { volume: 0.35 });
      }
    }
    this.updateFeel(dt, r);
  }

  private syncBody() {
    this.body.setNextKinematicTranslation({ x: this.pos.x, y: this.pos.y + PLAYER_CENTER, z: this.pos.z });
  }

  private updateFeel(dt: number, right: THREE.Vector3) {
    const P = T.player;
    // landing spring
    this.landVel += (-this.landDip * 120 - this.landVel * 14) * dt;
    this.landDip += this.landVel * dt;
    this.landDip = Math.max(-0.22, this.landDip);
    // head nod spring (pitch offset) and a little roll wobble on hard landings
    this.nodVel += (-this.nod * 170 - this.nodVel * 16) * dt; this.nod += this.nodVel * dt * 0.1;
    this.rollKick *= Math.max(0, 1 - dt * 7);
    // in the air the eye trails the body a touch: low while rising, high while falling
    const lagT = this.grounded ? 0 : THREE.MathUtils.clamp(-this.vel.y * 0.006, -0.05, 0.05);
    if (this.tumble.t < this.tumble.time) this.tumble.t = this.grounded && this.tumble.t > 0.25 ? this.tumble.time : this.tumble.t + dt;
    this.airLag += (lagT - this.airLag) * Math.min(1, dt * 10);
    this.fovKick *= Math.max(0, 1 - dt * 6);
    this.hurtFlash = Math.max(0, this.hurtFlash - dt * 1.5);
    this.sinceHurt += dt;
    if (this.sinceHurt > P.regenDelay && this.health < P.maxHealth) this.health = Math.min(P.maxHealth, this.health + P.regenRate * dt);
    this.updateCritical(dt);
    // strafe roll
    const side = this.vel.dot(right) / P.speed;
    this.roll += (-side * 0.012 - this.roll) * Math.min(1, dt * 10);
  }

  /** Something moved into you by teleport (a door, a dropped canister): the controller can't leave a collider it starts
   *  inside, and would sink you through the floor. Stand in the nearest place you fit instead (the world and its rails:
   *  robots shove, they don't trap). */
  private unembed() {
    const P = T.player, ph = this.g.physics;
    if (!ph.embedded(this.pos, P.halfHeight, P.radius, Q_FOOTING, this.collider)) return false;
    const to = ph.freeSpot(this.pos, P.halfHeight, P.radius, Q_FOOTING, this.collider);
    if (!to) return false;
    this.pos.copy(to).y += 0.03;
    this.body.setTranslation({ x: this.pos.x, y: this.pos.y + PLAYER_CENTER, z: this.pos.z }, true);
    this.syncBody();
    this.grounded = false; this.vel.y = Math.min(this.vel.y, 0);
    return true;
  }

  /** the last floor you walked on */
  private footing = new THREE.Vector3();
  private hung = 0; private hungAt = new THREE.Vector3();
  /** Dropped into a slot too narrow to fall through (between a guard and the wall behind it) you hang there, with no floor
   *  to jump from. In the air, pushing, and going nowhere: go back to the last floor you walked on. */
  private unhang(dt: number, pushing: boolean) {
    if (this.grounded || !pushing || this.pos.distanceTo(this.hungAt) > T.player.hangSlack) { this.hung = 0; this.hungAt.copy(this.pos); return; }
    if ((this.hung += dt) < T.player.hangTime) return;
    this.hung = 0;
    const P = T.player, ph = this.g.physics, fits = (at: THREE.Vector3) => !ph.embedded(at, P.halfHeight, P.radius, Q_FOOTING, this.collider);
    const to = this.footing.distanceTo(this.pos) > P.radius && fits(this.footing) ? this.footing : ph.freeSpot(this.pos, P.halfHeight, P.radius, Q_FOOTING, this.collider);
    if (to) this.teleport(to.clone().setY(to.y + 0.03), this.yaw, this.pitch);
  }

  /** pushed aside by something big, no further than there is room for */
  nudge(d: THREE.Vector3) {
    const m = this.move(d);
    this.pos.x += m.x; this.pos.z += m.z;
    this.body.setTranslation({ x: this.pos.x, y: this.pos.y + PLAYER_CENTER, z: this.pos.z }, true);
    this.syncBody();
  }

  private move(d: THREE.Vector3) {
    this.cc.computeColliderMovement(this.collider, d, RAPIER.QueryFilterFlags.EXCLUDE_SENSORS, Q_MOVE_PLAYER);
    const m = this.cc.computedMovement();
    return { x: m.x, y: m.y, z: m.z };
  }
  /**
   * Rapier can call a capsule grounded when all it touches is a wall: falling against a flat face while pressing into
   * it, snap-to-ground finds the wall at its skin offset. Grounded switches gravity off, so you'd hover on the wall.
   * Ground has to be under you: a ball a little narrower than the capsule's foot (so a wall at the skin can't count)
   * swept a few centimetres down from where this move leaves you.
   */
  private groundBelow(m: { x: number; y: number; z: number }) {
    const r = T.player.radius, c = this._foot.set(this.pos.x + m.x, this.pos.y + m.y + r, this.pos.z + m.z);
    return this.g.physics.groundUnder(c, r - 0.05, 0.16, Q_MOVE_PLAYER, this.collider);
  }
  private _foot = new THREE.Vector3();
  /** did the last move only touch floors (no wall in the way)? */
  private floorOnly() {
    const n = this.cc.numComputedCollisions();
    for (let i = 0; i < n; i++) if ((this.cc.computedCollision(i)?.normal1.y ?? 1) < 0.7) return false;
    return true;
  }

  private _off = new THREE.Vector3();
  /** the way out from the wall the last move touched, level; false if it touched none */
  private wallFacing(out: THREE.Vector3) {
    out.setScalar(0);
    for (let i = this.cc.numComputedCollisions(); i-- > 0;) { const n = this.cc.computedCollision(i)?.normal1; if (n) out.set(out.x + n.x, 0, out.z + n.z); }
    if (out.lengthSq() < 1e-6) return false;
    out.normalize();
    return true;
  }

  /** heartbeat that quickens as health falls; the rest of the world muffles under it */
  private stepFoot = 1;
  updateCritical(dt: number) {
    const want = this.dead ? 0 : THREE.MathUtils.clamp((35 - this.health) / 30, 0, 1);
    const was = this.critical;
    this.critical += (want - this.critical) * Math.min(1, dt * (want > this.critical ? 6 : 1.5));
    if (was > 0.25 && this.critical <= 0.25 && !this.dead) audio.play('exhale', { bypass: true });
    this.beatPulse = Math.max(0, this.beatPulse - dt * 3.2);
    if (this.critical > 0.05) {
      this.beatT -= dt;
      if (this.beatT <= 0) {
        const bpm = 72 + this.critical * 68;
        this.beatT = 60 / bpm;
        this.beatPulse = 1;
        audio.play('heartbeat', { bypass: true, volume: 0.45 + this.critical * 0.55 });
      }
    } else this.beatT = 0;
    audio.setCritical(this.critical);
    this.g.post.setCritical(this.critical, this.beatPulse);
  }

  private mag = 1;
  applyCamera(cam: THREE.PerspectiveCamera, alpha: number) {
    void alpha;
    const mag = this.g.focus?.magnification ?? 1; // zoomed in, every wobble of the head would be this much bigger
    const shake = this.g.fx.trauma ** 2 * this.g.settings.shake / mag;
    const gf = this.g.guide?.frame; // a guided moment banks into its turn and narrows the view on the hold
    const t = this.g.time.real;
    const tum = Math.sin(Math.PI * Math.min(1, this.tumble.t / this.tumble.time)) ** 1.5 * Math.min(1, this.g.settings.shake) / mag;
    const bobAmt = this.grounded ? Math.min(1, Math.hypot(this.vel.x, this.vel.z) / T.player.speed) / mag : 0;
    cam.position.set(this.pos.x, this.pos.y + T.player.eye + this.landDip + this.airLag + Math.abs(Math.sin(this.bobPhase * 1.4)) * 0.045 * bobAmt * (this.g.settings.bob ?? 1), this.pos.z);
    const grip = this.climb.cadence * Math.PI;
    const climbBob = this.climb.blend * (this.g.settings.bob ?? 1);
    cam.position.y += (0.5 - 0.5 * Math.cos(grip * 2)) * 0.025 * climbBob;
    cam.rotation.order = 'YXZ';
    cam.rotation.set(
      this.pitch - this.nod / mag + this.worldPitch - tum * 0.1 + shake * 0.05 * Math.sin(t * 37.1),
      this.yaw + shake * 0.05 * Math.sin(t * 29.3 + 1),
      this.roll + this.rollKick - tum * this.tumble.side * 0.42 + Math.sin(grip) * 0.009 * climbBob + this.worldRoll + (gf?.roll ?? 0) + shake * 0.06 * Math.sin(t * 23.7 + 2),
    );
    // settings.fov is horizontal (what players expect); three.js wants vertical
    const h = THREE.MathUtils.degToRad(this.g.settings.fov), vfov = THREE.MathUtils.radToDeg(2 * Math.atan(Math.tan(h / 2) / cam.aspect));
    cam.fov = (vfov + (this.fovKick + this.g.fx.fovPunch) * 0.7) * (1 - (gf?.zoom ?? 0));
    if (mag !== this.mag) cam.zoom = this.mag = mag; // (left alone otherwise: a playtest may set its own lens)
    cam.updateProjectionMatrix();
  }
}
