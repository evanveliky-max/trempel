import { useEffect, useEffectEvent, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate, useNavigationType } from 'react-router';
import { PageHeader } from '../../app/PageHeader';
import { Shell } from '../../app/Shell';
import { useProducts } from '../../app/useProducts';
import { sameIds } from '../../domain/picks';
import { usePhotoFile } from '../../photo/usePhotoFile';
import { useApp } from '../../state/store';
import { currentOutfit } from '../../state/thread';
import { useTryOn } from '../../state/useTryOn';
import { putPhoto } from '../../storage/photos';
import { Button, LinkButton } from '../../ui/Button';
import { Icon } from '../../ui/Icon';
import { LoadState } from '../../ui/LoadState';
import { ClothesRow } from './ClothesRow';
import { Generating } from './Generating';
import { PersonStage } from './PersonStage';

/** Length of the reveal in the design. */
const REVEAL_MS = 560;

export function TryOnPage() {
  const { t } = useTranslation(['tryOn', 'common']);
  const navigate = useNavigate();
  const { people, activePersonId, updatePerson, picks, togglePick } = useApp();
  const person = people.find((p) => p.id === activePersonId)!;
  const other = useOtherPhoto(activePersonId);
  const clothes = useProducts(picks);
  const tryOn = useTryOn(() => void navigate('/try-on/result'), REVEAL_MS);
  // Another person in the menu: what went wrong was about the one before.
  const cancel = useEffectEvent(tryOn.cancel);
  useEffect(() => cancel(), [activePersonId]);

  const photoId = other.photoId ?? person.photoId;
  const products = clothes.data;

  const generate = () => {
    if (!photoId || !products?.length) return;
    const productIds = products.map((p) => p.id);
    const inChat = currentOutfit(useApp.getState().thread)?.products.map((p) => p.id) ?? [];
    void tryOn.run({ photoId, productIds, personId: other.photoId ? null : person.id, fromChat: sameIds(productIds, inChat) });
  };

  return (
    <Shell
      header={<PageHeader title={t('common:title.tryOn')} />}
      bar={
        <>
          {tryOn.state === 'error' && (
            <div role="alert" className="grid grid-cols-[24px_minmax(0,1fr)] gap-3 rounded-[18px] bg-surface px-4 py-3 text-[15px]/[21px]">
              <Icon name="warning" size={21} className="text-danger" />
              {t('failed')}
            </div>
          )}
          {products?.length === 0 ? (
            <LinkButton look="primary" to="/catalog">
              {t('pickClothes')}
            </LinkButton>
          ) : (
            <Button look="primary" onClick={generate} disabled={!photoId || !products}>
              <Icon name="wand" size={18} />
              {t(tryOn.state === 'error' ? 'common:tryAgain' : 'generate')}
            </Button>
          )}
        </>
      }
    >
      {other.field}
      <PersonStage
        key={person.id}
        person={person}
        otherPhotoId={other.photoId}
        readingOther={other.reading}
        onPhoto={(id) => {
          tryOn.cancel();
          updatePerson(person.id, { photoId: id });
        }}
        onOther={() => {
          tryOn.cancel();
          other.choose();
        }}
        onBack={() => {
          tryOn.cancel();
          other.leave();
        }}
      />
      {products ? (
        <ClothesRow
          products={products}
          onRemove={(id) => {
            tryOn.cancel();
            togglePick(id);
          }}
        />
      ) : (
        <LoadState state={clothes.state === 'error' ? 'error' : 'loading'} onRetry={clothes.retry} />
      )}
      {photoId && products && (tryOn.state === 'generating' || tryOn.state === 'reveal') && (
        <Generating photoId={photoId} products={products} imageId={tryOn.imageId} onCancel={tryOn.cancel} />
      )}
    </Shell>
  );
}

/** A photo for one time. It belongs to nobody, so it is deleted with this page unless the result shows it. */
function useOtherPhoto(activePersonId: string) {
  const cameBack = useNavigationType() === 'POP';
  // Choosing a person in the menu ends it, so it holds for one active person only.
  const [other, setOther] = useState<{ photoId: string; over: string } | null>(() => {
    const { result } = useApp.getState();
    return cameBack && result && result.personId === null ? { photoId: result.beforeId, over: activePersonId } : null;
  });
  const photoId = other?.photoId;
  useEffect(() => {
    if (photoId) return () => useApp.getState().dropPhoto(photoId);
  }, [photoId]);
  const { field, choose, reading } = usePhotoFile(async (photo) => setOther({ photoId: await putPhoto(photo), over: activePersonId }));
  return { photoId: other?.over === activePersonId ? other.photoId : null, field, choose, reading, leave: () => setOther(null) };
}
