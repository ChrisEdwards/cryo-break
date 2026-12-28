// The page's first script: the loading screen, the graphics card and the first level's crew, then the game. The game is three
// megabytes to fetch and eight to read, and none of these need wait for it. (Not the painters: they take the cores the crew
// starts on, and were hired just as soon as there was something to paint.) Keep three.js and the levels out of here.
import { fetchAll, fileList, missing } from './boot/downloads';
import { openGraphics } from './boot/graphics';
import { HOW_TO_ACCELERATE, LoadingScreen, params, preparePicture, safe } from './boot/screen';
import { FIRST_LEVEL, hireCrewAhead } from './game/crew-staff';

/** In index.html, for it must work when this file never came: on to a newer build, if there is one. */
declare function renew(): Promise<boolean>;

const graphics = openGraphics(), asked = params.get('level'), level = asked ?? FIRST_LEVEL;
const screen = new LoadingScreen(graphics, safe ? 'safe start' : `quality ${params.get('q') ?? 'high'}`);
const progress = screen.begin({
  id: level, kicker: 'AEGIS-9 DEEP STORAGE STATION · DECK 2', name: 'CRYO-BREAK',
  blurb: 'You are the one sleeper the station’s AI failed to keep asleep.',
}, ['download', 'engine', 'level', 'surfaces', 'shaders', 'frame']);
screen.recall();
addEventListener('error', (e) => screen.note(`error: ${e.message}`));
addEventListener('unhandledrejection', (e) => screen.note(`error: ${(e.reason as Error)?.message ?? e.reason}`));

if (!graphics.gl) screen.fail(`This browser isn’t giving the game WebGL 2, which it draws with. ${HOW_TO_ACCELERATE}`, 'no WebGL2');
else {
  graphics.canvas.addEventListener('webglcontextlost', (e) => {
    e.preventDefault();
    screen.fail('The graphics card stopped answering, and the browser took it away from the game. Reload to try again; if it happens again, take the safe start and send the load report.', 'graphics context lost');
  });
  try { hireCrewAhead(asked); } catch { /* no workers here: the page does it all */ }
  void load();
}

async function load() {
  try {
    const list = fileList(), files = missing(list, level, true);
    const fetching = list ? fetchAll(list, files, screen.received, preparePicture(level).here) : null;
    void fetching?.all.then(() => progress.finish('download'));
    // Whole first, then read: asked for twice at once, some browsers fetch it twice.
    await fetching?.each(list!.engine.find((f) => f.includes('/main-'))!);
    progress.count('engine', 0, 3);
    const { boot } = await import('./main');
    if (!list) progress.finish('download');
    progress.count('engine', 1, 3);
    await boot(screen, graphics, fetching?.all ?? Promise.resolve());
  } catch (e) {
    console.error(e); const what = e instanceof Error ? e.message : String(e);
    if (await renew()) return;
    screen.fail(`The game could not start: ${what}. Reload the page to try again.`, what);
  }
}
