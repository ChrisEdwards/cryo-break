// The page's first script: the load's workers, then the game. The game is three megabytes to read, and they needn't wait for it.
import { hireCrewAhead } from './game/crew-staff';

try { hireCrewAhead(new URLSearchParams(location.search).get('level')); } catch { /* no workers here: the page does it all */ }
void import('./main');
