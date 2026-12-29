/** width / height. Narrower than this and it is one of the drawn full-length figures. */
const FIGURE_RATIO = 0.4;
export const isFigure = (ratio: number): boolean => ratio < FIGURE_RATIO;
