import type { Rgb } from './types';

const BLACK: Rgb = [0, 0, 0];
const WHITE: Rgb = [255, 255, 255];
const MIN_CONTRAST = 4.6;

const mix = (a: Rgb, b: Rgb, t: number) => a.map((x, i) => Math.round(x + (b[i]! - x) * t)) as Rgb;
const css = (c: Rgb) => `rgb(${c.join(', ')})`;
export const parseRgb = (text: string) => text.match(/\d+/g)!.map(Number) as Rgb;

function luminance(c: Rgb): number {
  const [r, g, b] = c.map((x) => {
    const v = x / 255;
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  }) as Rgb;
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function contrast(a: Rgb, b: Rgb): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x) as [number, number];
  return (hi + 0.05) / (lo + 0.05);
}

/**
 * Price tag colours for any photo, from the design. background = average colour of the photo under the tag.
 * The plate stays close to the background, the text keeps a readable contrast.
 */
export function tagColors(background: Rgb): { plate: string; text: string } {
  const l = luminance(background);
  const plate =
    l > 0.5 ? mix(background, BLACK, 0.08) : l > 0.2 ? mix(background, WHITE, 0.16) : l > 0.06 ? mix(background, BLACK, 0.24) : mix(background, WHITE, 0.13);
  const target = contrast(plate, BLACK) > contrast(plate, WHITE) ? BLACK : WHITE;
  let t = 0.5;
  let text = mix(plate, target, t);
  while (contrast(plate, text) < MIN_CONTRAST && t < 1) {
    t = Math.min(1, t + 0.05);
    text = mix(plate, target, t);
  }
  return { plate: css(plate), text: css(text) };
}
