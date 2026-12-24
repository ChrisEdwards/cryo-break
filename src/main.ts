import * as THREE from 'three';
import { displayRatio, setOutputSize } from './render/output-size';
import { Warming, compileScene } from './render/moving-shadow-draws';
import { openStudio, paintsDry, staffed } from './render/painters';
import { ringDry } from './render/materials/ring';
import { Game } from './game/game';
import { Controller, B } from './game/controller';
import { ControllerMenu } from './ui/controller-menu';
import { Input } from './game/player';
import { Hud } from './ui/hud';
import { Post } from './render/post';
import { createMaterials, createEnvironment } from './render/materials';
import { audio } from './audio';
import { voice } from './audio/voice';
import { T, type Difficulty } from './tuning';
import { SettingsScreen, SENS_BASE, type Values } from './ui/settings';
import type { WeaponId } from './game/weapons';
import type { GuideLine, GuideOpts } from './game/guided';
import { HeatGraph } from './dev/heatgraph';
import { installLampShadows } from './render/lampshadows';
import { setSurfaceQuality } from './render/scene-snapshot';
import { impact, type ImpactOpts } from './game/impact';
import { buildScreen } from './render/screens';
import { YOUR_POD } from './game/sleepers';
import type { Bake } from './game/level-bake';
import { LevelCrew, Refused } from './game/level-crew';
import { bakedAt } from './game/crew-staff';
import { CREWED } from './levels/crewed';
import { LEVELS, levelById, nextLevel, upcoming, reachable } from './levels';
import type { LevelDef, Loadout } from './levels/types';
import { newRun, advance, saveRun, loadRun, heatReadoutOnEntry, type RunState, type LevelResult } from './game/campaign';

const $ = (id: string) => document.getElementById(id)!;
const params = new URLSearchParams(location.search);
const quality = (params.get('q') as 'high' | 'medium' | 'low') ?? 'high';
setSurfaceQuality(quality);
/** dev mode: work-in-progress (blockout) levels are reachable. ?dev, or jump straight in with ?level=<id> */
const dev = params.has('dev') || params.has('level');
/** driven by scripts/playtest.ts: the game only advances when the script steps it (src/dev/playtest.ts) */
const playtest = params.has('playtest');
/** still partly blockout art: the menus say so */
const unfinished = (l: LevelDef) => l.status === 'blockout';
const mmss = (t: number) => `${Math.floor(t / 60)}:${Math.floor(t % 60).toString().padStart(2, '0')}`;

const baked = (id: string): Promise<Bake | null> => fetch(bakedAt(id)).then((r) => (r.ok ? r.json() : null)).catch(() => null);

/** One step of a load, for `npm run load-time` to print. */
const took = (what: string, start: number) => { performance.measure(`load:${what}`, { start }); return performance.now(); };

async function boot() {
  let clock = took('code', 0);
  // the level shown behind the title (and started by its first button)
  const requested = params.get('level') ?? '';
  const shaft = requested === 'climb-course' ? await import('./dev/climb-course') : null;
  const range = requested === 'heat-range' ? await import('./dev/heat-range') : null;
  const trial = requested === 'foliage-lab' ? await import('./dev/foliage-lab') : null;
  const garden = requested === 'garden-lab' ? await import('./dev/garden-lab') : null;
  const kit = requested === 'kit-lab' ? await import('./dev/kit-lab') : null;
  const course = shaft?.climbCourse ?? range?.heatRange ?? trial?.foliageLab ?? garden?.gardenLab ?? kit?.kitLab ?? null;
  const asked = course ?? levelById(requested);
  // ?level=<id> is a preview: it never writes the campaign save (`asked` is checked before every saveRun)
  const first = asked && reachable(asked, true) ? asked : LEVELS[0]!;

  /** the crew's work can start before anyone asks for the level: at page open, behind the title, on the report screen */
  let early: { id: string; crew: LevelCrew | null } | null = null;
  function startAhead(def: LevelDef) { early?.crew?.dismiss(); early = def.id in CREWED ? { id: def.id, crew: LevelCrew.hire(def.id) } : null; }
  openStudio(); startAhead(first);

  const renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance', stencil: false, depth: true });
  const fitOutput = () => { const ratio = displayRatio(quality, devicePixelRatio); setOutputSize(innerWidth, innerHeight, ratio); return ratio; };
  let drawnShare = 1; // of the screen's pixels: the player's render resolution
  const fitPixels = () => { const ratio = fitOutput() * drawnShare; if (Math.abs(renderer.getPixelRatio() - ratio) > 0.01) renderer.setPixelRatio(ratio); };
  renderer.setPixelRatio(fitOutput());
  renderer.setSize(innerWidth, innerHeight);
  renderer.toneMapping = THREE.NoToneMapping;
  renderer.shadowMap.enabled = quality === "high"; renderer.shadowMap.type = THREE.PCFShadowMap; // the pooled lamps and spots cast shadows
  const lampShadows = installLampShadows(renderer);
  document.body.prepend(renderer.domElement);

  // ---- shared across every level: input, HUD, the station's material set and environment map, audio
  const input = new Input(renderer.domElement);
  const pad = new Controller();
  const padMenu = new ControllerMenu();
  const hud = new Hud();
  const mats = createMaterials(renderer) as unknown as Record<string, THREE.Material>;
  const env = createEnvironment(renderer);
  const keepTex = new Set<THREE.Texture>([env]);
  clock = took('page', clock);

  // ---- per level: a fresh Game (scene, physics world, robots...) and the Post chain that draws it
  let game!: Game, post!: Post, loading = false, warming: Warming | null = null;
  let difficulty: Difficulty = 'veteran';
  let run: RunState | null = null;
  let settings: SettingsScreen | null = null;

  /** tear down the current level (if any) and build `def`, carrying `loadout` */
  async function loadLevel(def: LevelDef, loadout: Loadout) {
    if (early?.id !== def.id) startAhead(def);
    const crew = early?.crew ?? null; early = null;
    try { await tryLevel(def, loadout, crew); }
    // Only while developing: the level has changed since it was last worked out. Build it here, which works it out again.
    catch (e) { if (!(e instanceof Refused)) throw e; console.warn(`${def.id}: ${e.message} since its bake; building it on the page`); await tryLevel(def, loadout, null, true); }
  }
  async function tryLevel(def: LevelDef, loadout: Loadout, crew: LevelCrew | null, afresh = false) {
    loading = true; openStudio(); warming?.dispose(); warming = null;
    // the shared set grows as levels generate their own surfaces: everything in it survives the swap
    if (game) { game.dispose(new Set(Object.values(mats)), keepTex); post.dispose(); }
    hud.reset();
    clock = performance.now();
    const g = new Game(input, hud, def);
    g.difficulty = difficulty;
    const [from] = await Promise.all([baked(def.id), g.physics.init(), def.preload?.(renderer, keepTex), staffed()]);
    g.bake = { from: afresh ? null : from, keep: import.meta.env.DEV ? (made) => { void fetch(`/baked/${def.id}.json`, { method: 'POST', body: JSON.stringify({ ...made, exact: true }) }); } : undefined };
    if (from?.lots) g.crew = crew; else crew?.dismiss();
    clock = took('waited to begin', clock);
    const p = new Post(renderer, g.scene, g.camera, quality, g.vmScene, g.vmCam, def.samples);
    clock = took('post', clock);
    await g.init(renderer, mats, env, p);
    clock = took('game', clock);
    g.applyLoadout(loadout);
    g.onFinish = onFinish;
    game = g; post = p;
    if (settings) applySettings(settings.values);
    g.camera.aspect = g.vmCam.aspect = innerWidth / innerHeight; g.camera.updateProjectionMatrix(); g.vmCam.updateProjectionMatrix();
    // precompile shaders so the first fight doesn't hitch. As they will be used: a shader for a render target isn't the one for the screen
    const target = new THREE.WebGLRenderTarget(1, 1);
    renderer.setRenderTarget(target);
    g.rehearse();
    compileScene(renderer, g.scene, g.camera);
    renderer.compile(g.vmScene, g.vmCam);
    renderer.setRenderTarget(null); target.dispose();
    clock = took('shaders', clock);
    const began = clock, each = (what: string, p?: Promise<unknown>) => p?.then(() => took(`· ${what}`, began));
    await Promise.all([paintsDry(), each('ring', ringDry()), g.standing, each('visor', hud.ready), each('pod', g.podWindow?.ready)]); // the drivers have been linking those shaders meanwhile
    clock = took('last of it', clock);
    g.movingShadows.update(g.camera, renderer.shadowMap.enabled); // so that this draws with the same shaders as the game will
    if (g.foliage) { g.foliage.prewarm(renderer, g.scene, g.camera, g.spotPool, p.composer.inputBuffer); clock = took('foliage', clock); }
    warming = new Warming(renderer, g.scene, g.camera, p.composer.inputBuffer);
    loading = false;
  }

  await loadLevel(first, first.coldLoadout);

  addEventListener('resize', () => {
    fitPixels(); renderer.setSize(innerWidth, innerHeight); post.setSize(innerWidth, innerHeight);
    game.camera.aspect = innerWidth / innerHeight; game.camera.updateProjectionMatrix(); game.vmCam.aspect = game.camera.aspect; game.vmCam.updateProjectionMatrix();
  });

  // ---- menus
  $('loading').style.display = 'none'; $('menu').style.display = 'block';
  const startBtn = $('startBtn');
  startBtn.querySelector('small')!.textContent = course ? `Enter the ${course.name.toLowerCase()}`
    : `Begin level ${first.number} · ${first.name[0]}${first.name.slice(1).toLowerCase()}${unfinished(first) ? ' (blockout)' : ''}`;
  document.querySelectorAll<HTMLButtonElement>('.diff .btn').forEach((b) => b.addEventListener('click', () => {
    document.querySelectorAll('.diff .btn').forEach((x) => x.classList.remove('sel')); b.classList.add('sel');
    difficulty = b.dataset.d as Difficulty;
  }));
  const pickDifficulty = (d: Difficulty) => { difficulty = d; document.querySelectorAll<HTMLButtonElement>('.diff .btn').forEach((x) => x.classList.toggle('sel', x.dataset.d === d)); };
  document.querySelectorAll<HTMLElement>('.btn').forEach((b) => b.addEventListener('mouseenter', () => audio.play('ui_click', { volume: 0.25 })));
  // ---- settings (schema-driven, persisted, applied live to whichever level is loaded)
  const fpsEl = $('fps');
  renderer.info.autoReset = false;
  let showFps = false, rawInput = true;
  let settingsReturn: HTMLElement | null = null;
  function applySettings(v: Values) {
    game.settings.sensitivity = SENS_BASE * (v.sens as number);
    game.settings.fov = v.fov as number; game.settings.invertY = v.invertY as boolean;
    game.settings.shake = v.shake as number; game.settings.bob = v.bob as number; game.settings.doorAssist = v.doorAssist as boolean;
    pad.sensitivity = v.stick as number;
    pad.dead = v.dead as number;
    rawInput = v.raw as boolean;
    game.settings.pace = Number(v.pace); voice.enabled = v.voice as boolean; voice.volume = v.master as number;
    if (!voice.enabled) voice.stop();
    audio.setVolumes({ master: v.master as number, music: v.music as number, sfx: v.sfx as number });
    post.configure({ gamma: v.gamma as number, bloom: v.bloom as number, grain: v.grain as boolean, aberration: v.aberration as boolean, ao: v.ao as boolean });
    drawnShare = v.scale as number; fitPixels();
    post.setSize(innerWidth, innerHeight);
    showFps = v.fps as boolean; fpsEl.style.display = showFps ? 'block' : 'none';
    document.body.dataset.subs = v.subs as string;
    $('hud').style.setProperty('--hud', String(v.hud ?? 1));
    const xh = $('crosshair'); xh.dataset.style = v.xhair as string; xh.style.setProperty('--xc', v.xcolor as string);
  }
  settings = new SettingsScreen($('settings'), applySettings, () => { $('settings').classList.remove('on'); settingsReturn?.classList.add('on'); });
  const openSettings = (from: HTMLElement) => { settingsReturn = from; from.classList.remove('on'); settings!.render(); $('settings').classList.add('on'); };
  $('setBtn').addEventListener('click', () => openSettings($('title')));
  $('setBtn2').addEventListener('click', () => openSettings($('pause')));

  // raw mouse input (bypasses OS pointer acceleration) where the browser supports it; fall back silently
  const lock = () => {
    const el = renderer.domElement as HTMLCanvasElement & { requestPointerLock(o?: { unadjustedMovement?: boolean }): Promise<void> | void };
    const r = el.requestPointerLock(rawInput ? { unadjustedMovement: true } : undefined);
    if (r && 'catch' in r) return r.catch(() => el.requestPointerLock());
    return Promise.resolve();
  };
  // pointer lock can be refused for ~1 s after Esc (browser rule): say so instead of silently doing nothing
  const lock2 = () => { if (usingPad) return setPaused(false); void lock().catch(() => { $('relock').style.opacity = '.8'; }); };
  let paused = false, usingPad = false;
  const enableSound = $('enableSound');
  enableSound.onclick = () => audio.unlock();
  function device(controller: boolean) {
    if (usingPad === controller) return;
    usingPad = input.usingPad = controller;
    document.body.classList.toggle('controller', controller);
    if (!controller) padMenu.clear();
    for (const el of document.querySelectorAll<HTMLElement>('[data-pad]')) {
      el.dataset.keyboard ??= el.textContent!;
      el.textContent = controller ? el.dataset.pad! : el.dataset.keyboard;
    }
  }
  addEventListener('keydown', e => {
    if (e.code === 'Escape' && !input.locked && !paused) setPaused(true);
    device(false);
  });
  addEventListener('pointerdown', e => { if (e.target !== enableSound) device(false); });
  addEventListener('mousemove', e => { if (e.movementX || e.movementY) device(false); });
  addEventListener('blur', () => { if (!paused) setPaused(true); });
  function controllerFrame(now: number, dt: number) {
    let pads: (Gamepad | null)[] = [];
    try { pads = navigator.getGamepads?.() ?? []; } catch { /* blocked by embedding policy */ }
    pad.poll(pads);
    if (pad.lost && usingPad) {
      device(false);
      if (!paused) setPaused(true);
    }
    if (!document.hasFocus() || document.hidden) { pad.suppressHeld(); return; }
    if (pad.active) device(true);
    const blocked = game.started && !game.finished && !paused && audio.needsGesture;
    if (enableSound.hidden === blocked) enableSound.hidden = !blocked;
    if (game.started && !game.finished && !paused) {
      if (pad.hit(B.options)) setPaused(true);
      else pad.apply(input, dt, game.settings.sensitivity);
    } else if (usingPad) {
      if (paused && pad.hit(B.options)) setPaused(false);
      else padMenu.update(pad, now);
    }
  }

  /** the loaded level begins: you're in control. Saves the run so Continue brings you back to this level's start. */
  function begin() {
    if (!run) return;
    const from = performance.now(); warming?.finish(); warming = null; took('card', from);
    const g = game;
    const heatReadout = heatReadoutOnEntry(run, g.def.heatReadout);
    run = { ...run, heatReadout };
    if (heatReadout) g.unlockHeatReadout(false);
    g.onHeatReadoutUnlocked = () => {
      if (!run || game !== g) return;
      run = { ...run, heatReadout: true };
      if (!asked) saveRun(run);
    };
    if (!asked) saveRun(run);
    game.difficulty = run.difficulty;
    void audio.init().then(() => voice.warm()); // never block the game on audio
    for (const id of ['title', 'report', 'pause', 'settings']) $(id).classList.remove('on');
    input.reset(); pad.suppressHeld(); padMenu.clear();
    paused = false; audio.setPaused(false); voice.pause(false);
    hud.show(true);
    game.start();
    if (g.def === course && params.has('heat-readout')) shaft?.previewHeatReadout(g);
    // nobody is at the mouse, and waiting on voice clips would tie dialogue to the wall clock
    if (playtest) { voice.enabled = false; return; }
    if (usingPad) return;
    // after a level load the click that asked for it may have gone stale: then wait on the pause screen for a fresh click
    void lock().catch(() => { if (!document.pointerLockElement) setPaused(true); });
  }
  /** load a level and go straight into it (next level, restart, continue) */
  async function play(def: LevelDef, r: RunState) {
    if (loading) return;
    run = r; pickDifficulty(r.difficulty);
    const built = !game.started && game.def === def;
    if (!built || (!playtest && warming && !warming.done)) {
      loading = true;
      // take the mouse while the click still counts: a browser forgets it after a few seconds
      if (!playtest && !usingPad) void lock().catch(() => {});
      audio.setPaused(true); voice.stop();
      await loadingScreen(def);
      try { if (!built) await loadLevel(def, r.loadout); }
      catch (e) { console.error(e); document.exitPointerLock(); $('swap').classList.add('failed'); swapLine('This deck would not load. Reload the page to try again.'); return; }
      input.endFrame();
      begin(); loading = false;
      requestAnimationFrame(() => requestAnimationFrame(() => $('swap').classList.remove('on')));
      return;
    }
    begin();
  }
  const swapLine = (text: string) => { $('swap').querySelector('.loadbar span')!.textContent = text; };
  /** Say at once that the click was heard. Resolves when it is on screen: loading then holds the page for seconds. */
  async function loadingScreen(def: LevelDef) {
    const el = $('swap'), put = (what: string, text: string) => { el.querySelector(what)!.textContent = text; };
    put('.kicker', `LEVEL ${def.number}`); put('.logo', def.name); put('.lede', def.blurb); swapLine('Initialising station systems…');
    el.querySelector<HTMLElement>('.shot')!.style.backgroundImage = `url('${import.meta.env.BASE_URL}levels/${def.id}.jpg')`;
    el.classList.remove('failed'); el.classList.add('on');
    // a hidden tab draws no frames: don't wait for one there
    await Promise.race([new Promise<void>((r) => requestAnimationFrame(() => requestAnimationFrame(() => r()))), new Promise<void>((r) => setTimeout(r, 200))]);
  }

  // Continue: the saved run, at the start of the level you'd reached (only offered beyond level 1)
  const saved = loadRun((id) => { const d = levelById(id); return !!d && reachable(d, dev); });
  if (saved && saved.level !== LEVELS[0]!.id && !asked) {
    const d = levelById(saved.level)!;
    const c = $('contBtn'); c.style.display = '';
    c.querySelector('small')!.textContent = `Level ${d.number} · ${d.name[0]}${d.name.slice(1).toLowerCase()}`;
    startBtn.classList.remove('primary'); startBtn.querySelector('b')!.textContent = 'New game';
    pickDifficulty(saved.difficulty);
    startAhead(d);
    c.addEventListener('click', () => void play(d, saved));
  }
  startBtn.addEventListener('click', () => void play(first, newRun(first.id, difficulty, first.coldLoadout)));

  // level select: any level, a fresh run from its start with the loadout it expects you to carry in
  const grid = $('lvlgrid');
  for (const d of LEVELS) {
    if (!reachable(d, dev)) continue;
    const b = document.createElement('button');
    b.className = 'btn lcard';
    b.innerHTML = `<div class="shot" style="background-image:url('${import.meta.env.BASE_URL}levels/${d.id}.jpg')"><span class="num">${String(d.number).padStart(2, '0')}</span>${unfinished(d) ? '<span class="wip">BLOCKOUT</span>' : ''}</div><div class="body"><b>${d.name}</b><small>${d.blurb}</small></div>`;
    b.addEventListener('mouseenter', () => audio.play('ui_click', { volume: 0.25 }));
    b.addEventListener('click', () => {
      void play(d, newRun(d.id, difficulty, d.coldLoadout));
    });
    grid.append(b);
  }
  $('lvlBtn').addEventListener('click', () => $('lvlsel').classList.toggle('on'));

  $('resumeBtn').addEventListener('click', lock2);
  // two-step confirm for anything that throws progress away
  const armed = (b: HTMLElement, go: () => void) => b.addEventListener('click', () => {
    if (!b.classList.contains('armed')) { b.dataset.label = b.innerHTML; b.innerHTML = `<b>${b.dataset.confirm ?? 'SURE?'}</b><small>Select again to confirm</small>`; b.classList.add('armed'); return; }
    go();
  });
  const disarm = () => document.querySelectorAll<HTMLElement>('.btn.armed').forEach((b) => { b.classList.remove('armed'); b.innerHTML = b.dataset.label ?? b.innerHTML; });
  // restart: this level again, carrying what you carried in
  const restartLevel = () => { disarm(); if (run) void play(game.def, { ...run, level: game.def.id }); };
  armed($('cpBtn'), () => { disarm(); game.restartCheckpoint(); lock2(); });
  armed($('restartBtn'), restartLevel);
  armed($('quitBtn'), () => location.reload());
  $('againBtn').addEventListener('click', () => { if (run) void play(game.def, entry ?? run); });
  $('titleBtn').addEventListener('click', () => location.reload());
  /** pause (pointer released) or resume (pointer captured) */
  function setPaused(p: boolean) {
    if (loading || !game.started || game.finished) return;
    if (paused === p) return;
    paused = p;
    input.reset(); pad.suppressHeld(); padMenu.clear();
    if (p && document.pointerLockElement) document.exitPointerLock();
    if (!paused) $('settings').classList.remove('on');
    if (paused) { disarm(); $('relock').style.opacity = '0'; }
    if (paused) game.weapons.letDown(); // the button is released unseen: never swing on resume, or come back to a charge nobody is holding
    hud.show(!paused);
    audio.setPaused(paused); voice.pause(paused);
    $('pause').classList.toggle('on', paused);
    if (paused) {
      const st = game.stats, t = game.time.now - st.start;
      $('p-zone').textContent = game.zone ? game.zone.name : 'PAUSED';
      $('p-obj').textContent = game.objectiveText();
      $('p-stats').innerHTML = [['Time', mmss(t)], ['Robots', st.kills], ['Cryo-breaks', st.cryo], ['Secrets', `${st.secrets.size}/${game.def.secrets}`]].map(([a, b]) => `<div><b>${b}</b>${a}</div>`).join('');
    }
  }
  document.addEventListener('pointerlockchange', () => setPaused(document.pointerLockElement !== renderer.domElement));
  renderer.domElement.addEventListener('click', () => {
    void audio.init().then(() => voice.warm()); if (!loading && game.started && !game.finished && !document.pointerLockElement) void lock().catch(() => {}); });

  // switching tabs mid-game pauses too (pointer lock drops), but also keep silence if the tab hides while on a menu
  document.addEventListener('visibilitychange', () => { if (document.hidden) audio.setPaused(true); else audio.setPaused(paused && game.started && !game.finished); });

  // ---- end of a level: the report, and the way on
  /** the run as it was when the finished level began (PLAY AGAIN replays it from there) */
  let entry: RunState | null = null;
  function onFinish() {
    document.exitPointerLock();
    const g = game, def = g.def, s = g.stats, t = s.end - s.start, grade = g.grade();
    const result: LevelResult = { grade, time: t, kills: s.kills, cryo: s.cryo, secrets: s.secrets.size, deaths: s.deaths };
    $('r-title').textContent = `LEVEL ${def.number} COMPLETE · ${def.name}`;
    $('grade').textContent = grade;
    $('stats').innerHTML = [
      ['TIME', `${mmss(t)}  (PAR ${mmss(def.par)})`], ['ROBOTS DESTROYED', s.kills], ['CRYO-BREAKS', s.cryo], ['BEST CHAIN', `×${s.bestChain}`],
      ['SECRETS', `${s.secrets.size} / ${def.secrets}`], ['DAMAGE TAKEN', Math.round(s.damageTaken)], ['DEATHS', s.deaths],
    ].map(([a, b]) => `<tr><td>${a}</td><td>${b}</td></tr>`).join('');
    const next = nextLevel(def.id, dev), later = upcoming(def.id), nextBtn = $('nextBtn');
    entry = run;
    if (run && next) {
      // save now: closing the tab on the report still lets you Continue into the next level
      run = advance(run, def.id, result, next.id, g.loadout());
      if (!asked) saveRun(run);
      nextBtn.style.display = ''; nextBtn.textContent = `CONTINUE — LEVEL ${next.number} · ${next.name}`;
      $('r-next').textContent = unfinished(next) ? 'WORK IN PROGRESS: PLAYABLE START TO FINISH, ROOMS STILL IN BLOCKOUT' : '';
      startAhead(next);
      nextBtn.onclick = () => void play(next, run!);
    } else {
      if (run) { run = { ...run, results: { ...run.results, [def.id]: result } }; if (!asked) saveRun(run); }
      nextBtn.style.display = 'none';
      $('r-next').textContent = later ? `LEVEL ${later.number} — ${later.name} — COMING SOON` : 'END OF THE CAMPAIGN SO FAR';
    }
    hud.show(false); $('report').classList.add('on');
  }

  // ---- debug API
  const loadout = (): Loadout => game.loadout();
  const heatGraph = new HeatGraph(() => game?.stationHeat ?? null);
  if (params.has('heat')) heatGraph.toggle(true);
  (window as unknown as { __cryo: unknown }).__cryo = {
    get game() { return game; }, get post() { return post; }, audio, voice, levels: LEVELS.map((l) => l.id),
    teleport(id: string) { const z = game.level.zones.find((zz) => zz.id === id); if (z) game.player.teleport(new THREE.Vector3(...z.checkpoint), z.yaw); },
    god(on = true) { game.player.god = on; },
    /** the heat Director: squads drawn, the one inbound, its budget */
    squads() { const d = game.director, c = d.core; return { called: d.called, budget: d.budget, pending: c?.pending ? { ...c.pending } : null, out: c?.out ?? 0, cooldown: c?.cooldown ?? 0, live: d.live().length, lastDispatch: d.lastDispatch }; },
    give() { for (const w of ['wrench', 'pulse', 'scatter', 'lance'] as WeaponId[]) game.weapons.give(w); game.weapons.cells = 200; game.weapons.lanceAmmo = 20; game.cards.add('cyan'); game.cards.add('amber'); game.flags.add('has_amber'); hud.cards(game.cards); },
    spawn(type: 'wasp' | 'bulwark' | 'strider' | 'prime', x: number, y: number, z: number) { return game.spawnEnemy(type, new THREE.Vector3(x, y, z), true); },
    freezeAll() { for (const e of game.enemies) e.freeze(); },
    killAll() { for (const e of game.enemies) e.damage({ amount: 9999, point: e.chest, dir: new THREE.Vector3(0, 0, -1), kind: 'lance' }); },
    emit(id: string) { game.emit(id); },
    /** jump into any level (blockouts too), carrying what you have now, or its cold loadout before you've started */
    async load(id: string) {
      const d = course?.id === id ? course : levelById(id);
      if (!d) return false;
      await play(d, newRun(d.id, difficulty, game.started ? loadout() : d.coldLoadout));
      return true;
    },
    finish() { game.finishLevel(); },
    /** GPU memory in use (geometries, textures): should not grow as levels are swapped */
    gpu() { return { ...renderer.info.memory, programs: renderer.info.programs?.length ?? 0 }; },
    state() { const p = game.player; return { level: game.def.id, pos: p.pos.toArray(), hp: p.health, zone: game.zone?.id, enemies: game.enemies.length, flags: [...game.flags], loadout: loadout(), held: game.restraint.who(), guide: game.guide.frame.id, heat: +game.stationHeat.level.toFixed(3), stats: { ...game.stats, secrets: [...game.stats.secrets] } }; },
    look(yaw: number, pitch: number) { game.player.yaw = yaw; game.player.pitch = pitch; },
    /**
     * Put a live HULL ΔT screen in front of you, facing you 1.8 m away (Level 1 has six of its own: F.hullMonitor).
     *   __cryo.hullScreen()            a wall panel reading DECK 2
     *   __cryo.hullScreen('DECK 6', 1.6, 0.6)   deck label, width (m), height (m; default 0.94 × width)
     */
    hullScreen(deck = 'DECK 2', w = 1.2, h = w * 0.94) {
      const g = game, eye = g.player.eye(), f = g.player.forward().setY(0).normalize();
      const pos = eye.clone().addScaledVector(f, 1.8);
      const sc = buildScreen({ kind: 'hullDT', pos: [pos.x, pos.y, pos.z], w, h, yaw: g.player.yaw, deck }, g.screenFeeds, g.sleepers);
      g.scene.add(sc.root); g.screens.push(sc);
      return sc;
    },
    /**
     * The count (src/game/sleepers.ts) and the screens that show it. No argument: a snapshot.
     *   __cryo.sleepers('drop')            the strike: 712 lost, the board rolling down from 2,184 to 1,472
     *   __cryo.sleepers('drop', 300, 3)    any number, over any seconds (0: at once)
     *   __cryo.sleepers('look')            the guided moment: turn to the atrium board as it drops (todo 6.d's preview)
     *   __cryo.sleepers('sleep')           the ending: you lie down, AWAKE 1 → 0     'wake'   you're up again
     *   __cryo.sleepers('reset')           everyone back, you awake
     *   __cryo.sleepers('power')           cut the room's power for a moment: the panels die, boot and resync
     */
    sleepers(what?: 'drop' | 'look' | 'sleep' | 'wake' | 'reset' | 'power', n = 712, secs?: number) {
      const g = game, s = g.sleepers;
      if (what === 'drop') s.lose(n, { duration: secs });
      else if (what === 'sleep') s.sleep(YOUR_POD);
      else if (what === 'wake') s.wake(YOUR_POD);
      else if (what === 'reset') s.reset();
      else if (what === 'power') { g.mains = 0.1; g.after(secs ?? 1.2, () => { g.mains = 1; }); }
      else if (what === 'look') {
        const board = g.screens.find((sc) => (sc.root.userData.sleepers as { layout?: string } | undefined)?.layout === 'board');
        if (!board) return 'no sleeper board in this level';
        g.guided(board.root, [{ who: 'spark', text: 'The board. It read twenty-one eighty-four. Now it reads fourteen seventy-two. Engineer… something just killed seven hundred and twelve people.' }],
          // held for the whole drop; a skip (or a hit) lands the rest at once
          { id: 'dev-board', zoom: 0.14, hold: (secs ?? T.sleepers.dropFor) + 1.2, onStart: () => s.lose(n, { duration: secs }), onEnd: (r) => { if (r !== 'done') s.finishRun(); console.log(`[board] ended: ${r}`); } });
      }
      return { ...s.snapshot(), version: s.version };
    },
    /**
     * Put a live vault screen in front of you, facing you 2.5 m away (the ending's vault has none yet: todo 3.f).
     *   __cryo.board()                 the sleeper board, 3.2 m wide
     *   __cryo.board('pods', 3)   __cryo.board('status', 0.9, 0.85)
     */
    board(kind: 'halcyon' | 'pods' | 'status' = 'halcyon', w = 3.2, h = kind === 'halcyon' ? w * 0.354 : kind === 'pods' ? w * 0.4 : w * 0.62) {
      const g = game, eye = g.player.eye(), f = g.player.forward().setY(0).normalize();
      const pos = eye.clone().addScaledVector(f, 2.5);
      const sc = buildScreen({ kind, pos: [pos.x, pos.y, pos.z], w, h, yaw: g.player.yaw }, g.screenFeeds, g.sleepers);
      g.scene.add(sc.root); g.screens.push(sc);
      return sc;
    },
    /**
     * Station heat (hidden in Level 1). No argument: toggle the dev graph and return a snapshot. A number: set the
     * level (0 cold, 1 full, 1.6 off the scale) to see what the screens do. (?heat opens the game with the graph on.)
     */
    heat(level?: number) {
      const h = game.stationHeat;
      if (typeof level === 'number') h.set(level); else heatGraph.toggle();
      return { level: +h.level.toFixed(3), band: h.band, kelvin: +h.reading().toFixed(2), trendKPerMin: +h.trendK().toFixed(2), plume: +h.plume.toFixed(3), soak: +h.soak.toFixed(3), blame: h.blame(30), stats: h.stats, hullTicks: { ...game.hullTicks.played } };
    },
    /**
     * Run a guided moment. No arguments: turn to the nearest screen in sight more than 3 m away, with two test lines.
     *   __cryo.guide('behind')                                   a point 8 m behind you (the longest turn)
     *   __cryo.guide([x, y, z], [{ who: 'spark', text: '…' }], { zoom: 0.1, skippable: false })
     * Logs how it ended; the handle's .cancel() ends it early.
     */
    guide(target?: [number, number, number] | 'behind', lines?: GuideLine[], opts: Omit<GuideOpts, 'target' | 'lines'> = {}) {
      const g = game, eye = g.player.eye();
      let aim: THREE.Vector3 | THREE.Object3D;
      if (Array.isArray(target)) aim = new THREE.Vector3(...target);
      else {
        const far = g.screens.map((sc) => ({ o: sc.root, p: sc.root.getWorldPosition(new THREE.Vector3()) })).map((x) => ({ ...x, d: x.p.distanceTo(eye) }))
          .filter((x) => x.d > 3 && g.physics.los(eye, x.p)).sort((a, b) => a.d - b.d);
        aim = target !== 'behind' && far.length ? far[0].o : eye.clone().addScaledVector(g.player.forward().setY(0).normalize(), -8);
      }
      const demo: GuideLine[] = [
        { who: 'spark', text: 'The board. It read twenty-one eighty-four. Now it reads fourteen seventy-two.' },
        { who: 'halcyon', text: 'Your fire was seen. They will not wake.' },
      ];
      return g.guided(aim, lines ?? demo, { id: 'dev', ...opts, onEnd: (r) => { console.log(`[guide] ended: ${r}`); opts.onEnd?.(r); } });
    },
    /**
     * An impact (src/game/impact.ts): a satellite strike on another section, behind you and to your left, felt where
     * you stand. A number sets its power (0..1); 'near' puts it on this room; an object passes any ImpactOpts.
     *   __cryo.impact()   __cryo.impact(0.5)   __cryo.impact('near')
     *   __cryo.impact({ bulkheads: ['dB', 'dCD', 'dCE', 'dCG'] })   then __cryo.unseal()
     */
    impact(o: number | 'near' | Partial<ImpactOpts> = {}) {
      const g = game, p = g.player, a = p.yaw + Math.PI * 0.75; // behind-left: (-sin a, -cos a) is that way
      const origin = p.pos.clone().add(new THREE.Vector3(-Math.sin(a) * 120, 10, -Math.cos(a) * 120));
      const opts: ImpactOpts = typeof o === 'number' ? { origin, power: o } : o === 'near' ? { origin, far: false } : { origin, ...o };
      return impact(g, { ...opts, onSettled: () => console.log('[impact] settled') });
    },
    unseal(ids?: string[]) { game.unseal(ids); },
    /** Level 1: HALCYON's core array turns to look at you (her first warning's gaze), for `secs` (default 4) */
    gaze(secs = 4) {
      const ca = (game.script as { coreArray?: { lookAtYou(h: () => boolean): void } }).coreArray; if (!ca) return 'no core array in this level';
      const until = game.time.now + secs; ca.lookAtYou(() => game.time.now < until); return 'looking';
    },
    /** Level 1's cold open: skip the thaw (the capsule stands, the restraints let go); 'restart' plays it again from the top */
    thaw() { const co = (game.script as { coldOpen?: { skip(): void } }).coldOpen; if (!co) return 'no cold open in this level'; co.skip(); return 'thawed'; },
    start() { startBtn.click(); },
    /** run without pointer lock (screenshots, automated checks): un-pause and hide the menu */
    resume() { paused = false; $('pause').classList.remove('on'); hud.show(true); audio.setPaused(false); },
    /** stand anywhere: x, y, z (feet), looking yaw / pitch */
    tp(x: number, y: number, z: number, yaw = game.player.yaw, pitch = 0) { game.player.teleport(new THREE.Vector3(x, y, z), yaw); game.player.pitch = pitch; },
    /** what the last frame cost: draw calls and triangles */
    render() { const r = renderer.info.render; return { calls: r.calls, triangles: r.triangles, fps: fpsEl.textContent, shadowCalls: lampShadows.calls, shadowTriangles: lampShadows.triangles }; },
    renderer,
  };
  const renderFrame = (dt: number) => {
    renderer.info.reset(); // counted across scene, shadows and post, read by __cryo.render()
    game.movingShadows.update(game.camera, renderer.shadowMap.enabled);
    lampShadows.beginFrame(game.scene, game.time.real, game.shadowVisibilityVersion);
    post.render(dt);
  };

  // ---- loop
  let last = performance.now(), fpsAcc = 0, fpsN = 0;
  const frame = (now: number) => {
    const dt = (now - last) / 1000; last = now;
    if (!loading) controllerFrame(now, dt);
    if (loading) { requestAnimationFrame(frame); return; }
    if (showFps) { fpsAcc += dt; fpsN++; if (fpsAcc > 0.5) { fpsEl.textContent = `${Math.round(fpsN / fpsAcc)} FPS`; fpsAcc = 0; fpsN = 0; } }
    if (!paused || !game.started) {
      if (!game.started) { game.idle(dt); game.player.yaw = Math.sin(game.time.real * 0.1) * 0.6; game.player.applyCamera(game.camera, 1); }
      else if (!game.finished) game.update(dt);
    }
    renderFrame(dt);
    if (!game.started && warming && !warming.done) warming.step(); // behind the title
    requestAnimationFrame(frame);
  };
  if (!playtest) { requestAnimationFrame(frame); return; }
  const { installPlaytest } = await import('./dev/playtest');
  Object.assign((window as unknown as { __cryo: object }).__cryo, {
    playtest: installPlaytest({ game: () => game, input, render: () => renderFrame(1 / 60) }),
  });
}

boot().catch((e) => { console.error(e); $('loading').textContent = 'BOOT FAILURE: ' + (e?.message ?? e); });
