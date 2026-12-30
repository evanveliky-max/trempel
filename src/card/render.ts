import qrcode from 'qrcode-generator';
import { loadImage, newCanvas, toBlob } from '../photo/image';
import { demoAlexPhoto, demoYouPhoto } from '../state/demo';
import { encodeCard, VERSION, type CardData, type CardPhoto } from './codec';
import { cardSize, codePlace, contain, nameLine, photoSlots, type Rect } from './layout';

/** Pixels of the picture per pixel of the design. */
const SCALE = 3;
const SIZE = cardSize(VERSION);
const QR = codePlace(VERSION);
/** Fixed, not the tokens of the app: a saved card never changes. */
const BAG = '#ead9de';
const ACCENT = '#7a1430';
const INK = '#0d0d0d';
const SOFT = '#5d3a45';

export interface CardTexts {
  /** The name to show for each person. */
  names: string[];
  date: string;
  title: string;
  note: string;
}

export interface CardPicture {
  png: Blob;
  /** How many of the oldest likes had no room. */
  leftOut: number;
}

export async function renderCard(data: Omit<CardData, 'photo'>, photos: (Blob | null)[], texts: CardTexts): Promise<CardPicture> {
  const drawn = await Promise.all(photos.map(describe));
  const { text, leftOut } = await encodeCard({ ...data, photo: drawn.map((d) => d.photo) });

  const { canvas, ctx } = newCanvas(SIZE.w * SCALE, SIZE.h * SCALE);
  ctx.scale(SCALE, SCALE);
  ctx.imageSmoothingQuality = 'high';
  const font = await fonts(texts);
  const write = (value: string, x: number, top: number, lineHeight: number) => {
    const { fontBoundingBoxAscent: up, fontBoundingBoxDescent: down } = ctx.measureText(value);
    ctx.fillText(value, x, top + (lineHeight - up - down) / 2 + up);
  };

  // A garment bag on a hanger. What is around it stays transparent, so the hook has a light edge: photos are often looked at on black.
  const hook = new Path2D('M151 31a14 14 0 1 1 20 13c-5 3-6 6-6 13V74');
  ctx.lineCap = 'round';
  for (const [colour, width] of [[BAG, 10], [ACCENT, 6]] as const) {
    ctx.strokeStyle = colour;
    ctx.lineWidth = width;
    ctx.stroke(hook);
  }
  const { w, h } = SIZE;
  ctx.fillStyle = BAG;
  ctx.fill(new Path2D(`M145 68H185C202 84 258 96 296 110Q${w} 123 ${w} 154V${h - 20}Q${w} ${h} ${w - 20} ${h}H20Q0 ${h} 0 ${h - 20}V154Q0 123 34 110C72 96 128 84 145 68z`));

  ctx.fillStyle = ACCENT;
  ctx.textAlign = 'center';
  ctx.font = font(700, 30);
  write('Trempel', w / 2, 96, 39);
  ctx.font = font(500, 13);
  write(texts.date, w / 2, 136, 17);
  ctx.textAlign = 'left';

  const line = nameLine(photos.length);
  photoSlots(photos.length, VERSION).forEach((slot, i) => {
    drawPhoto(ctx, slot, drawn[i]!, i === 0);
    ctx.fillStyle = INK;
    ctx.font = font(600, line.size);
    write(shorten(ctx, texts.names[i]!, slot.w), slot.x, slot.y + slot.h + line.gap, line.height);
  });

  drawCode(ctx, text);

  // The words beside the code. A long translation gets smaller until it fits.
  for (let size = 1; ; size -= 0.1) {
    ctx.font = font(600, 16 * size);
    const title = wrap(ctx, texts.title, 124);
    ctx.font = font(400, 13 * size);
    const note = wrap(ctx, texts.note, 124);
    const height = (title.length * 21 + 5 + note.length * 18) * size;
    if (height > 148 && size > 0.5) continue;
    let y = QR.y + QR.size / 2 - height / 2;
    ctx.font = font(600, 16 * size);
    ctx.fillStyle = INK;
    for (const l of title) {
      write(l, 184, y, 21 * size);
      y += 21 * size;
    }
    y += 5 * size;
    ctx.font = font(400, 13 * size);
    ctx.fillStyle = SOFT;
    for (const l of note) {
      write(l, 184, y, 18 * size);
      y += 18 * size;
    }
    break;
  }
  return { png: await toBlob(canvas, 'image/png'), leftOut };
}

interface Drawn {
  photo: CardPhoto;
  image: HTMLImageElement | null;
}

async function describe(blob: Blob | null): Promise<Drawn> {
  if (!blob) return { photo: 'none', image: null };
  const image = await loadImage(blob);
  // The drawn people of the app need not be cut out later: the app has them.
  if (blob.type === 'image/svg+xml') {
    const text = await blob.text();
    if (text === (await demoYouPhoto().text())) return { photo: 'demo-you', image };
    if (text === (await demoAlexPhoto().text())) return { photo: 'demo-alex', image };
  }
  return { photo: { ratio: Math.round((image.naturalWidth / image.naturalHeight) * 1000) / 1000 }, image };
}

function drawPhoto(ctx: CanvasRenderingContext2D, slot: Rect, { photo, image }: Drawn, isYou: boolean) {
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(slot.x, slot.y, slot.w, slot.h, 14);
  ctx.fillStyle = '#ffffff';
  ctx.fill();
  ctx.clip();
  if (!image) {
    ctx.strokeStyle = '#8f8f98';
    drawIcon(ctx, 'M7 8a5 5 0 1 0 10 0a5 5 0 1 0-10 0M20 21a8 8 0 0 0-16 0', slot.x + slot.w / 2 - 20, slot.y + slot.h / 2 - 20, 40, 1.6);
  } else if (typeof photo === 'object') {
    // Whole, so that nothing is lost when it is cut out again.
    const r = contain(photo.ratio, slot);
    ctx.drawImage(image, r.x, r.y, r.w, r.h);
  } else {
    // As in the design: you see yourself whole, the others closer.
    const h = (slot.h * (isYou ? 200 : 612)) / 218;
    const w = (h * image.naturalWidth) / image.naturalHeight;
    ctx.drawImage(image, slot.x + (slot.w - w) / 2, isYou ? slot.y + (slot.h - h) / 2 : slot.y + (slot.h * 8) / 218, w, h);
  }
  ctx.restore();
}

function drawCode(ctx: CanvasRenderingContext2D, text: string) {
  ctx.beginPath();
  ctx.roundRect(QR.x - 9, QR.y - 9, QR.size + 18, QR.size + 18, 12);
  ctx.fillStyle = '#ffffff';
  ctx.fill();
  const qr = qrcode(0, 'M');
  qr.addData(text, 'Byte');
  qr.make();
  const count = qr.getModuleCount();
  // Whole pixels, otherwise the edges turn grey.
  const edge = (i: number) => Math.round((i * QR.size * SCALE) / count) / SCALE;
  ctx.fillStyle = INK;
  for (let row = 0; row < count; row++)
    for (let col = 0; col < count; col++)
      if (qr.isDark(row, col)) ctx.fillRect(QR.x + edge(col), QR.y + edge(row), edge(col + 1) - edge(col), edge(row + 1) - edge(row));
}

function drawIcon(ctx: CanvasRenderingContext2D, path: string, x: number, y: number, size: number, stroke: number) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(size / 24, size / 24);
  ctx.lineWidth = stroke;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.stroke(new Path2D(path));
  ctx.restore();
}

/** A canvas does not wait for a font, so it is loaded first, also for the letters of the names. */
async function fonts({ names, date, title, note }: CardTexts): Promise<(weight: number, size: number) => string> {
  const family = getComputedStyle(document.documentElement).fontFamily;
  const letters = `Trempel ${date} ${title} ${note} ${names.join(' ')}`;
  await Promise.all([400, 500, 600, 700].map((weight) => document.fonts.load(`${weight} 16px ${family}`, letters)));
  return (weight, size) => `${weight} ${size}px ${family}`;
}

const fits = (ctx: CanvasRenderingContext2D, text: string, width: number) => ctx.measureText(text).width <= width;

function shorten(ctx: CanvasRenderingContext2D, text: string, width: number): string {
  if (fits(ctx, text, width)) return text;
  const letters = [...new Intl.Segmenter().segment(text)].map((s) => s.segment);
  while (letters.length > 0 && !fits(ctx, `${letters.join('')}…`, width)) letters.pop();
  return `${letters.join('')}…`;
}

/** Lines between the words. A single word that is too long is broken. */
function wrap(ctx: CanvasRenderingContext2D, text: string, width: number): string[] {
  const lines: string[] = [];
  let line = '';
  for (const word of text.split(' ')) {
    const longer = line ? `${line} ${word}` : word;
    if (fits(ctx, longer, width)) {
      line = longer;
      continue;
    }
    if (line) lines.push(line);
    line = '';
    for (const { segment } of new Intl.Segmenter().segment(word)) {
      if (line && !fits(ctx, line + segment, width)) {
        lines.push(line);
        line = '';
      }
      line += segment;
    }
  }
  return line ? [...lines, line] : lines;
}
