import { work } from './crew-work';
import { buildHydroponics } from '../levels/hydroponics/build';
import { buildLevel1 } from '../levels/wake-cycle/build';

work(JSON.parse(self.name).id === 'hydroponics' ? buildHydroponics : buildLevel1);
