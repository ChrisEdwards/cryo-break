import * as THREE from 'three';
import { Game } from './game/game';
import { Input } from './game/player';
import { Hud } from './ui/hud';
import { Post } from './render/post';
import { createMaterials, createEnvironment } from './render/materials';
import { audio } from './audio';
import { voice } from './audio/voice';
import { type Difficulty } from './tuning';
import { SettingsScreen, SENS_BASE } from './ui/settings';
import type { WeaponId } from './game/weapons';

const $ = (id: string) => document.getElementById(id)!;
const params = new URLSearchParams(location.search);
const quality = (params.get('q') as 'high' | 'medium' | 'low') ?? 'high';

async function boot() {
  const renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance', stencil: false, depth: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, quality === 'high' ? 1.5 : 1));
  renderer.setSize(innerWidth, innerHeight);
  renderer.toneMapping = THREE.NoToneMapping;
  renderer.shadowMap.enabled = quality === "high"; renderer.shadowMap.type = THREE.PCFShadowMap; // only the 4 pooled spots cast shadows
  document.body.prepend(renderer.domElement);

  const input = new Input(renderer.domElement);
  const hud = new Hud();
  const game = new Game(input, hud);
  await game.physics.init();
  const mats = createMaterials(renderer) as unknown as Record<string, THREE.Material>;
  const env = createEnvironment(renderer);
  const post = new Post(renderer, game.scene, game.camera, quality, game.vmScene, game.vmCam);
  await game.init(renderer, mats, env, post);
  // precompile shaders so the first fight doesn't hitch
  renderer.compile(game.scene, game.camera);

  addEventListener('resize', () => {
    renderer.setSize(innerWidth, innerHeight); post.setSize(innerWidth, innerHeight);
    game.camera.aspect = innerWidth / innerHeight; game.camera.updateProjectionMatrix(); game.vmCam.aspect = game.camera.aspect; game.vmCam.updateProjectionMatrix();
  });

  // ---- menus
  $('loading').style.display = 'none'; $('menu').style.display = 'block';
  let difficulty: Difficulty = 'veteran';
  document.querySelectorAll<HTMLButtonElement>('.diff .btn').forEach((b) => b.addEventListener('click', () => {
    document.querySelectorAll('.diff .btn').forEach((x) => x.classList.remove('sel')); b.classList.add('sel');
    difficulty = b.dataset.d as Difficulty;
  }));
  document.querySelectorAll<HTMLElement>('.btn').forEach((b) => b.addEventListener('mouseenter', () => audio.play('ui_click', { volume: 0.25 })));
  // ---- settings (schema-driven, persisted, applied live)
  const fpsEl = $('fps');
  let showFps = false, rawInput = true;
  let settingsReturn: HTMLElement | null = null;
  const settings = new SettingsScreen($('settings'), (v) => {
    game.settings.sensitivity = SENS_BASE * (v.sens as number);
    game.settings.fov = v.fov as number; game.settings.invertY = v.invertY as boolean;
    game.settings.shake = v.shake as number; game.settings.bob = v.bob as number; game.settings.doorAssist = v.doorAssist as boolean;
    rawInput = v.raw as boolean;
    game.settings.pace = Number(v.pace); voice.enabled = v.voice as boolean; voice.volume = v.master as number;
    if (!voice.enabled) voice.stop();
    audio.setVolumes({ master: v.master as number, music: v.music as number, sfx: v.sfx as number });
    post.configure({ gamma: v.gamma as number, bloom: v.bloom as number, grain: v.grain as boolean, aberration: v.aberration as boolean, ao: v.ao as boolean });
    const ratio = Math.min(devicePixelRatio, quality === 'high' ? 1.5 : 1) * (v.scale as number);
    if (Math.abs(renderer.getPixelRatio() - ratio) > 0.01) { renderer.setPixelRatio(ratio); post.setSize(innerWidth, innerHeight); }
    showFps = v.fps as boolean; fpsEl.style.display = showFps ? 'block' : 'none';
    document.body.dataset.subs = v.subs as string;
    $('hud').style.setProperty('--hud', String(v.hud ?? 1));
    const xh = $('crosshair'); xh.dataset.style = v.xhair as string; xh.style.setProperty('--xc', v.xcolor as string);
  }, () => { $('settings').classList.remove('on'); settingsReturn?.classList.add('on'); });
  const openSettings = (from: HTMLElement) => { settingsReturn = from; from.classList.remove('on'); settings.render(); $('settings').classList.add('on'); };
  $('setBtn').addEventListener('click', () => openSettings($('title')));
  $('setBtn2').addEventListener('click', () => openSettings($('pause')));

  // raw mouse input (bypasses OS pointer acceleration) where the browser supports it; fall back silently
  const lock = () => {
    const el = renderer.domElement as HTMLCanvasElement & { requestPointerLock(o?: { unadjustedMovement?: boolean }): Promise<void> | void };
    const r = el.requestPointerLock(rawInput ? { unadjustedMovement: true } : undefined);
    if (r && 'catch' in r) return r.catch(() => el.requestPointerLock());
    return Promise.resolve();
  };
  let paused = false;
  $('startBtn').addEventListener('click', async () => {
    game.difficulty = difficulty;
    void audio.init().then(() => voice.warm()); // never block the game on audio
    $('title').classList.remove('on');
    hud.show(true);
    void lock().catch(() => {});
    game.start();
  });
  // pointer lock can be refused for ~1 s after Esc (browser rule): say so instead of silently doing nothing
  const lock2 = () => { void lock().catch(() => { $('relock').style.opacity = '.8'; }); };
  $('resumeBtn').addEventListener('click', lock2);
  // two-step confirm for anything that throws progress away
  const armed = (b: HTMLElement, go: () => void) => b.addEventListener('click', () => {
    if (!b.classList.contains('armed')) { b.dataset.label = b.innerHTML; b.innerHTML = `<b>${b.dataset.confirm ?? 'SURE?'}</b><small>Click again to confirm</small>`; b.classList.add('armed'); return; }
    go();
  });
  const disarm = () => document.querySelectorAll<HTMLElement>('.btn.armed').forEach((b) => { b.classList.remove('armed'); b.innerHTML = b.dataset.label ?? b.innerHTML; });
  const restartLevel = () => { sessionStorage.setItem('cb.restart', difficulty); location.reload(); };
  armed($('cpBtn'), () => { disarm(); game.restartCheckpoint(); lock2(); });
  armed($('restartBtn'), restartLevel);
  armed($('quitBtn'), () => location.reload());
  $('againBtn').addEventListener('click', restartLevel);
  $('titleBtn').addEventListener('click', () => location.reload());
  document.addEventListener('pointerlockchange', () => {
    const locked = document.pointerLockElement === renderer.domElement;
    if (!game.started || game.finished) return;
    paused = !locked;
    if (!paused) $('settings').classList.remove('on');
    if (paused) { disarm(); $('relock').style.opacity = '0'; }
    hud.show(!paused);
    audio.setPaused(paused); voice.pause(paused);
    $('pause').classList.toggle('on', paused);
    if (paused) {
      const st = game.stats, t = game.time.now - st.start, mm = Math.floor(t / 60), ss = Math.floor(t % 60).toString().padStart(2, '0');
      $('p-zone').textContent = game.zone ? game.zone.name : 'PAUSED';
      $('p-obj').textContent = game.objectiveText();
      $('p-stats').innerHTML = [['Time', `${mm}:${ss}`], ['Robots', st.kills], ['Cryo-breaks', st.cryo], ['Secrets', `${st.secrets.size}/4`]].map(([a, b]) => `<div><b>${b}</b>${a}</div>`).join('');
    }
  });
  renderer.domElement.addEventListener('click', () => {
    void audio.init().then(() => voice.warm()); if (game.started && !game.finished && !document.pointerLockElement) void lock().catch(() => {}); });

  // switching tabs mid-game pauses too (pointer lock drops), but also keep silence if the tab hides while on a menu
  document.addEventListener('visibilitychange', () => { if (document.hidden) audio.setPaused(true); else audio.setPaused(paused && game.started && !game.finished); });

  game.onFinish = () => {
    document.exitPointerLock();
    const s = game.stats, t = s.end - s.start;
    const mm = Math.floor(t / 60), ss = Math.floor(t % 60).toString().padStart(2, '0');
    $('grade').textContent = game.grade();
    $('stats').innerHTML = [
      ['TIME', `${mm}:${ss}  (PAR 6:00)`], ['ROBOTS DESTROYED', s.kills], ['CRYO-BREAKS', s.cryo], ['BEST CHAIN', `×${s.bestChain}`],
      ['SECRETS', `${s.secrets.size} / 4`], ['DAMAGE TAKEN', Math.round(s.damageTaken)], ['DEATHS', s.deaths],
    ].map(([a, b]) => `<tr><td>${a}</td><td>${b}</td></tr>`).join('');
    hud.show(false); $('report').classList.add('on');
  };

  // RESTART LEVEL reloads the page; come straight back to a one-click start with the same difficulty
  const again = sessionStorage.getItem('cb.restart') as Difficulty | null;
  if (again) {
    sessionStorage.removeItem('cb.restart');
    difficulty = again;
    document.querySelectorAll<HTMLButtonElement>('.diff .btn').forEach((x) => x.classList.toggle('sel', x.dataset.d === again));
    $('startBtn').querySelector('b')!.textContent = 'Wake up again';
  }

  // ---- debug API
  const zones = Object.fromEntries(game.level.zones.map((z) => [z.id, z]));
  (window as unknown as { __cryo: unknown }).__cryo = {
    game, audio, voice,
    teleport(id: string) { const z = zones[id]; if (z) game.player.teleport(new THREE.Vector3(...z.checkpoint), z.yaw); },
    god(on = true) { game.player.god = on; },
    give() { for (const w of ['wrench', 'pulse', 'scatter', 'lance'] as WeaponId[]) game.weapons.give(w); game.weapons.cells = 200; game.weapons.lanceAmmo = 20; game.cards.add('cyan'); game.cards.add('amber'); game.flags.add('has_amber'); hud.cards(game.cards); },
    spawn(type: 'wasp' | 'bulwark' | 'strider' | 'prime', x: number, y: number, z: number) { return game.spawnEnemy(type, new THREE.Vector3(x, y, z), true); },
    freezeAll() { for (const e of game.enemies) e.freeze(); },
    killAll() { for (const e of game.enemies) e.damage({ amount: 9999, point: e.chest, dir: new THREE.Vector3(0, 0, -1), kind: 'lance' }); },
    emit(id: string) { game.emit(id); },
    state() { const p = game.player; return { pos: p.pos.toArray(), hp: p.health, zone: game.zone?.id, enemies: game.enemies.length, flags: [...game.flags], stats: { ...game.stats, secrets: [...game.stats.secrets] } }; },
    look(yaw: number, pitch: number) { game.player.yaw = yaw; game.player.pitch = pitch; },
    start() { $('startBtn').click(); },
  };

  // ---- loop
  let last = performance.now(), fpsAcc = 0, fpsN = 0;
  const frame = (now: number) => {
    const dt = (now - last) / 1000; last = now;
    if (showFps) { fpsAcc += dt; fpsN++; if (fpsAcc > 0.5) { fpsEl.textContent = `${Math.round(fpsN / fpsAcc)} FPS`; fpsAcc = 0; fpsN = 0; } }
    if (!paused || !game.started) {
      if (!game.started) { game.idle(dt); game.player.yaw = Math.sin(game.time.real * 0.1) * 0.6; game.player.applyCamera(game.camera, 1); }
      else game.update(dt);
    }
    post.render(dt);
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}

boot().catch((e) => { console.error(e); $('loading').textContent = 'BOOT FAILURE: ' + (e?.message ?? e); });
