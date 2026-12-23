// The page's first script: the first level's crew, then the game. The game is three megabytes to read, and the crew needn't wait
// for it. (Not the painters: they take the cores the crew starts on, and were hired just as soon as there was something to paint.)
import { hireCrewAhead } from './game/crew-staff';

try { hireCrewAhead(new URLSearchParams(location.search).get('level')); } catch { /* no workers here: the page does it all */ }
void import('./main');
