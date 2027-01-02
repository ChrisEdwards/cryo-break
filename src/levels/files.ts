// The pictures each level draws with, so that they can be fetched, and their megabytes counted, before anything asks for them.
// One missing here still loads, only later and uncounted: `npm run load-time` names it. Paths are from `public/`.
const ring = (...names: string[]) => names.flatMap((n) => [`textures/ring/${n}.color.avif`, `textures/ring/${n}.data.avif`]);
const STATION = ['textures/ice/visor.avif', 'textures/ice/photo.avif', ...ring('enamel', 'frost', 'steel', 'cast', 'rubber', 'plastic', 'brushed', 'galv', 'tank', 'jacket')];

export const LEVEL_FILES: Record<string, readonly string[]> = {
  'wake-cycle': [...STATION, 'textures/ice/pod.avif', 'textures/ice/canopy.avif'],
  hydroponics: [...STATION, ...ring('basinIce', 'clad', 'lining', 'paver', 'perf', 'quilt', 'soil'), 'textures/leaves-color.webp', 'textures/leaves-mask.webp'],
  'foundry-refit': [...STATION, ...ring('ceramic', 'graphite', 'kilnEnamel', 'oxide', 'treadSteel', 'patternWood', 'lining', 'perf'), 'textures/foundry-twill.webp', 'textures/inspection-film.avif', 'textures/bay-papers.webp'],
  habitation: [...STATION],
};
