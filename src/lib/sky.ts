// A tiny bridge so the toolbox, top bar and keyboard shortcuts can ask the sky to do things
// that need its DOM (screen positions of background stars, the world rectangle).
export const skyApi = {
  newStarRandom: () => {},
  /** Screen point → sky position in % (accounts for zoom and the panel offset). */
  toWorld: (_x: number, _y: number) => ({ x: 50, y: 50 }),
};
