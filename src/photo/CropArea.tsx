import { useEffect, useRef, type PointerEvent } from 'react';
import { dragCorner, dragFrame, type Corner, type Crop } from './crop';

interface Props {
  picture: HTMLCanvasElement;
  crop: Crop;
  onCrop(crop: Crop): void;
  label: string;
}

/** The least size of the frame, in pixels on the screen: its four corners must still fit. */
const LEAST = 96;
const CORNERS: Record<Corner, string> = {
  nw: 'top-0 left-0 cursor-nwse-resize',
  ne: 'top-0 right-0 cursor-nesw-resize',
  sw: 'bottom-0 left-0 cursor-nesw-resize',
  se: 'bottom-0 right-0 cursor-nwse-resize',
};
const MARKS: Record<Corner, string> = {
  nw: 'top-0 left-0 border-t-4 border-l-4',
  ne: 'top-0 right-0 border-t-4 border-r-4',
  sw: 'bottom-0 left-0 border-b-4 border-l-4',
  se: 'bottom-0 right-0 border-b-4 border-r-4',
};

/** The picture as large as the box allows, with a frame: its corners change the size, the inside moves it. */
export function CropArea({ picture, crop, onCrop, label }: Props) {
  const box = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const drag = useRef<{ x: number; y: number; crop: Crop; corner: Corner | null } | null>(null);

  useEffect(() => {
    const own = canvas.current!;
    own.width = picture.width;
    own.height = picture.height;
    own.getContext('2d')!.drawImage(picture, 0, 0);
  }, [picture]);

  const start = (e: PointerEvent, corner: Corner | null) => {
    e.stopPropagation();
    e.currentTarget.setPointerCapture(e.pointerId);
    drag.current = { x: e.clientX, y: e.clientY, crop, corner };
  };
  const move = (e: PointerEvent) => {
    const from = drag.current;
    if (!from) return;
    // Counted from where the finger went down, so that nothing drifts.
    const { width, height } = box.current!.getBoundingClientRect();
    const dx = (e.clientX - from.x) / width;
    const dy = (e.clientY - from.y) / height;
    onCrop(from.corner ? dragCorner(from.crop, from.corner, dx, dy, Math.min(1, LEAST / width), Math.min(1, LEAST / height)) : dragFrame(from.crop, dx, dy));
  };
  const end = () => (drag.current = null);

  const ratio = picture.width / picture.height;
  return (
    <div className="relative min-h-0 flex-1 overflow-hidden rounded-[28px] bg-photo [container-type:size]">
      <div
        ref={box}
        className="absolute inset-0 m-auto touch-none overflow-hidden select-none"
        style={{ width: `min(100cqw, ${100 * ratio}cqh)`, aspectRatio: ratio }}
      >
        <canvas ref={canvas} role="img" aria-label={label} className="block size-full" />
        <div
          data-testid="crop-frame"
          onPointerDown={(e) => start(e, null)}
          onPointerMove={move}
          onPointerUp={end}
          onPointerCancel={end}
          className="absolute cursor-move border-2 border-surface shadow-[0_0_0_9999px_color-mix(in_srgb,var(--color-text)_55%,transparent)]"
          style={{ left: `${crop.x * 100}%`, top: `${crop.y * 100}%`, width: `${crop.w * 100}%`, height: `${crop.h * 100}%` }}
        >
          {/* Thirds, to place a person. */}
          <span className="absolute inset-y-0 left-1/3 w-px bg-surface/50" />
          <span className="absolute inset-y-0 left-2/3 w-px bg-surface/50" />
          <span className="absolute inset-x-0 top-1/3 h-px bg-surface/50" />
          <span className="absolute inset-x-0 top-2/3 h-px bg-surface/50" />
          {(Object.keys(CORNERS) as Corner[]).map((corner) => (
            <span
              key={corner}
              data-testid={`crop-${corner}`}
              onPointerDown={(e) => start(e, corner)}
              onPointerMove={move}
              onPointerUp={end}
              onPointerCancel={end}
              className={`absolute size-11 ${CORNERS[corner]}`}
            >
              <span className={`absolute -m-0.5 size-5.5 border-surface ${MARKS[corner]}`} />
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}
