export const MIN_TEMPERATURE = -30;
export const MAX_TEMPERATURE = 45;
const FIRST = 20;

export const stepTemperature = (current: number | null, delta: 1 | -1): number =>
  current === null ? FIRST : Math.min(MAX_TEMPERATURE, Math.max(MIN_TEMPERATURE, current + delta));
