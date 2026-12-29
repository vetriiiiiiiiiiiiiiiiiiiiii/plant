/** Small switches the owner may want to change. */
export const SITE = {
  /** Rover-shaped cursor: 'farm' = farm section and farm page only, 'all' = everywhere, 'off' = never. */
  roverCursor: 'farm' as 'farm' | 'all' | 'off',
  /** ?review=1 opens the design review tools (grid, greyscale, sample prices). Off on a normal live site. */
  reviewTools: process.env.NEXT_PUBLIC_REVIEW_TOOLS === '1' || process.env.NODE_ENV !== 'production',
  /** Change when pictures are re-exported, so browsers fetch the new ones. */
  media: '/media/v1',
};
