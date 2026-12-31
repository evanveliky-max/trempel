import { useRef, type PointerEvent } from 'react';
import { LoadingImage } from './LoadingImage';
import { pan, pinch, type Point, type Sizes, type View } from './zoom';

interface Props {
  src: string;
  view: View;
  onView(view: View): void;
}

/** The picture as large as the box allows. Two fingers zoom it, one finger moves it once it is zoomed. */
export function ZoomArea({ src, view, onView }: Props) {
  const box = useRef<HTMLDivElement>(null);
  const picture = useRef<HTMLImageElement>(null);
  const fingers = useRef(new Map<number, Point>());
  // Each finger that goes down or up starts the gesture anew, from the view of that moment.
  const gesture = useRef<{ view: View; points: Point[] }>({ view, points: [] });

  const sizes = (): Sizes => ({
    box: { w: box.current!.clientWidth, h: box.current!.clientHeight },
    // The size before the zoom: a transform does not change it.
    picture: { w: picture.current?.offsetWidth ?? 0, h: picture.current?.offsetHeight ?? 0 },
  });
  const pointOf = (e: PointerEvent): Point => {
    const r = box.current!.getBoundingClientRect();
    return { x: e.clientX - r.left - r.width / 2, y: e.clientY - r.top - r.height / 2 };
  };
  const restart = () => {
    gesture.current = { view, points: [...fingers.current.values()] };
  };
  const end = (e: PointerEvent) => {
    if (!fingers.current.delete(e.pointerId)) return;
    restart();
  };

  return (
    <div
      ref={box}
      onPointerDown={(e) => {
        fingers.current.set(e.pointerId, pointOf(e));
        restart();
      }}
      onPointerMove={(e) => {
        if (!fingers.current.has(e.pointerId)) return;
        fingers.current.set(e.pointerId, pointOf(e));
        const now = [...fingers.current.values()];
        const { view: start, points } = gesture.current;
        if (now.length >= 2 && points.length >= 2) onView(pinch(start, { a: points[0]!, b: points[1]! }, { a: now[0]!, b: now[1]! }, sizes()));
        else if (now.length === 1 && points.length === 1 && start.scale > 1) onView(pan(start, points[0]!, now[0]!, sizes()));
      }}
      // A finger stays with the box until it leaves the glass, a mouse only while it is over the box.
      onPointerUp={end}
      onPointerCancel={end}
      onPointerLeave={end}
      // touch-none: the fingers belong to the picture, the browser neither scrolls nor zooms the page.
      className="relative flex min-h-0 flex-1 touch-none items-center justify-center overflow-hidden select-none"
    >
      <LoadingImage
        ref={picture}
        hanger={84}
        src={src}
        alt=""
        draggable={false}
        className="max-h-full max-w-full"
        style={{ transform: `translate(${view.x}px, ${view.y}px) scale(${view.scale})` }}
      />
    </div>
  );
}
