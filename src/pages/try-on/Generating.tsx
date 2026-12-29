import { useTranslation } from 'react-i18next';
import { PhotoStage } from '../../app/PhotoStage';
import { usePhotoUrl } from '../../app/usePhotoUrl';
import type { Product } from '../../domain/types';
import { Icon } from '../../ui/Icon';
import { useModal } from '../../ui/useModal';
import { inLayers } from './places';

interface Props {
  photoId: string;
  products: Product[];
  /** The finished picture. null: still working. */
  imageId: string | null;
  onCancel(): void;
}

const FROM_THE_RIGHT = ['tops', 'shoes', 'accessories'];

/** Covers the page while the clothes are put on: they fly to the person, then the finished picture is uncovered. */
export function Generating({ photoId, products, imageId, onCancel }: Props) {
  const { t } = useTranslation('tryOn');
  const image = usePhotoUrl(imageId);
  return (
    <dialog
      ref={useModal()}
      aria-label={t('making')}
      onCancel={(e) => {
        e.preventDefault();
        onCancel();
      }}
      className="fixed inset-0 m-0 flex h-full max-h-none w-full max-w-none animate-show flex-col overflow-hidden border-0 bg-bg p-0 pt-[env(safe-area-inset-top)] text-text"
    >
      <div className="mx-auto box-border flex h-16 w-full max-w-[1080px] shrink-0 items-center gap-1 pt-2 pr-4 pb-1 pl-1">
        <button type="button" aria-label={t('cancel')} onClick={onCancel} className="grid h-13 w-12 shrink-0 place-items-center text-white">
          <Icon name="close" />
        </button>
        <span role="status" className="text-[22px]/[28px] font-semibold tracking-[-0.02em]">
          {t(imageId ? 'done' : 'puttingOn')}
        </span>
      </div>
      <div className="mx-auto box-border w-full max-w-[600px] shrink-0 px-4 pt-3">
        <PhotoStage
          photoId={photoId}
          alt=""
          className="h-[min(500px,calc(100svh-88px))]"
          over={
            imageId ? (
              <span className="absolute inset-x-0 h-[3px] animate-edge bg-white shadow-[0_0_24px_10px_rgba(255,255,255,.9)] motion-reduce:hidden" />
            ) : (
              <span className="absolute inset-x-0 top-0 h-[90px] animate-sweep bg-linear-to-b from-white/0 to-white/85 motion-reduce:hidden" />
            )
          }
        >
          <div className="absolute inset-y-0 left-1/2 aspect-[148/420] -translate-x-1/2 motion-reduce:hidden">
            {inLayers(products).map((p, i) => (
              <img
                key={p.id}
                src={p.image.url}
                alt=""
                className={`absolute ${FROM_THE_RIGHT.includes(p.category) ? 'animate-fly-right' : 'animate-fly-left'}`}
                style={{ ...p.place, aspectRatio: p.image.ratio, animationDelay: `${i * 0.12}s` }}
              />
            ))}
          </div>
          {image && <img src={image} alt="" className="absolute inset-0 size-full animate-reveal bg-photo" />}
        </PhotoStage>
      </div>
    </dialog>
  );
}
