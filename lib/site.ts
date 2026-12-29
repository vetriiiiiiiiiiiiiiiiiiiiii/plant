/** Small switches the owner may want to change. */
export const SITE = {
  /** Rover-shaped cursor: 'farm' = farm section and farm page only, 'all' = everywhere, 'off' = never. */
  roverCursor: 'farm' as 'farm' | 'all' | 'off',
  /** ?review=1 opens the design review tools (grid, greyscale, sample prices). Off on a normal live site. */
  reviewTools: process.env.NEXT_PUBLIC_REVIEW_TOOLS === '1' || process.env.NODE_ENV !== 'production',
  /**
   * The 3D scenes: models and surfaces (studio/ship.py) and their still pictures (studio/posters.mjs).
   * Browsers keep both folders for a year, so give them a new number when files are made again.
   */
  world: '/media/v3/world',
  /** Plants and products on clear ground (studio/plans.py), product pictures and close-ups. */
  pics: '/media/v3/pics',
};
