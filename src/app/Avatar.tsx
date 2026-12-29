import { useState } from 'react';
import type { Person } from '../domain/types';
import { Icon } from '../ui/Icon';
import { usePhotoUrl } from './usePhotoUrl';

/** Taller than this and it is a full-length figure: then the design zooms in on the face. */
const FIGURE_RATIO = 2.5;

/** Round face of a person. Decoration: the name stands next to it or in the label around it. */
export function Avatar({ person, size }: { person: Person; size: number }) {
  const url = usePhotoUrl(person.photoId);
  const [ratio, setRatio] = useState<number | null>(null);
  const figure = ratio !== null && ratio > FIGURE_RATIO;
  return (
    <span
      className={`relative grid shrink-0 place-items-center overflow-hidden rounded-full ${url ? 'bg-photo' : 'bg-control text-muted'}`}
      style={{ width: size, height: size }}
    >
      {url ? (
        <img
          src={url}
          alt=""
          onLoad={(e) => setRatio(e.currentTarget.naturalHeight / e.currentTarget.naturalWidth)}
          className={`absolute max-w-none ${ratio === null ? 'opacity-0' : ''} ${figure ? '' : 'size-full object-cover object-top'}`}
          style={figure ? { left: size * -0.6625, top: size * -0.0938, width: size * 2.322 } : undefined}
        />
      ) : (
        <Icon name="person" size={size * 0.6} />
      )}
    </span>
  );
}
